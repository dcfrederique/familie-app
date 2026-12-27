// De films staan enkel op deze tablet (IndexedDB), per kind apart. Beelden worden één keer weggeschreven; schuiven of plakken
// verandert alleen het kleine lijstje van de film. Bij proberen door een ouder blijft alles in het geheugen.
import type { Film } from './film.ts'

export interface FilmOpslag {
  films(): Promise<Film[]>
  beelden(film: Film): Promise<Map<string, Blob>>
  /** Bewaart de film, met het beeld van een nieuw stukje erbij. Geeft false als dat niet lukt (geen plaats, geen toegang). */
  bewaar(film: Film, beeld?: { id: string; blob: Blob }): Promise<boolean>
  /** Gooit beelden weg die in de film niet meer voorkomen. */
  ruimOp(film: Film): Promise<void>
  weg(filmId: string): Promise<void>
}
interface Rij { kind: string; film: Film }
interface Beeld { film: string; blob: Blob }

export function geheugenOpslag(): FilmOpslag {
  const films = new Map<string, Film>(), beelden = new Map<string, Beeld>()
  const wis = (goed: (id: string, b: Beeld) => boolean) => { for (const [id, b] of beelden) if (goed(id, b)) beelden.delete(id) }
  return {
    films: async () => nieuwsteEerst([...films.values()]),
    beelden: async (f) => new Map([...beelden].filter(([, b]) => b.film === f.id).map(([id, b]) => [id, b.blob])),
    async bewaar(f, b) { films.set(f.id, structuredClone(f)); if (b) beelden.set(b.id, { film: f.id, blob: b.blob }); return true },
    async ruimOp(f) { wis((id, b) => b.film === f.id && !f.stukjes.some((s) => s.id === id)) },
    async weg(id) { films.delete(id); wis((_, b) => b.film === id) },
  }
}
const nieuwsteEerst = (f: Film[]) => f.sort((a, b) => b.gewijzigd - a.gewijzigd)

let db: Promise<IDBDatabase> | null = null
const open = () => (db ??= new Promise<IDBDatabase>((goed, fout) => {
  const v = indexedDB.open('filmstudio', 1)
  v.onupgradeneeded = () => {
    v.result.createObjectStore('films').createIndex('kind', 'kind')
    v.result.createObjectStore('beelden').createIndex('film', 'film')
  }
  v.onsuccess = () => { v.result.onclose = () => { db = null }; v.result.onversionchange = () => { v.result.close(); db = null }; goed(v.result) }
  v.onerror = () => { db = null; fout(v.error) }
}))
/** Eén transactie op beide lijsten; ze lopen in de volgorde waarin ze gevraagd zijn. */
async function doe<T>(wijze: IDBTransactionMode, werk: (films: IDBObjectStore, beelden: IDBObjectStore) => IDBRequest<T> | void): Promise<T> {
  const d = await open()
  return new Promise<T>((goed, fout) => {
    const t = d.transaction(['films', 'beelden'], wijze), v = werk(t.objectStore('films'), t.objectStore('beelden'))
    t.oncomplete = () => goed(v ? v.result : undefined as T); t.onabort = t.onerror = () => fout(t.error)
  })
}
const wisBeelden = (beelden: IDBObjectStore, film: string, blijft: ReadonlySet<string>) => {
  beelden.index('film').openKeyCursor(IDBKeyRange.only(film)).onsuccess = (e) => {
    const c = (e.target as IDBRequest<IDBCursor | null>).result
    if (!c) return
    if (!blijft.has(String(c.primaryKey))) beelden.delete(c.primaryKey)
    c.continue()
  }
}

export function tabletOpslag(kindId: string): FilmOpslag {
  let gevraagd = false
  return {
    async films() { return nieuwsteEerst((await doe<Rij[]>('readonly', (f) => f.index('kind').getAll(kindId))).map((r) => r.film)) },
    async beelden(film) {
      const uit = new Map<string, Blob>()
      await doe('readonly', (_, b) => {
        for (const s of film.stukjes) b.get(s.id).onsuccess = (e) => { const r = (e.target as IDBRequest<Beeld | undefined>).result; if (r) uit.set(s.id, r.blob) }
      })
      return uit
    },
    async bewaar(film, beeld) {
      // Vraag de tablet om de films niet zomaar op te ruimen als er plaats tekort is.
      if (!gevraagd) { gevraagd = true; void navigator.storage?.persist?.().catch(() => false) }
      try { await doe('readwrite', (f, b) => { if (beeld) b.put({ film: film.id, blob: beeld.blob } satisfies Beeld, beeld.id); f.put({ kind: kindId, film } satisfies Rij, film.id) }); return true } catch { return false }
    },
    async ruimOp(film) { await doe('readwrite', (_, b) => wisBeelden(b, film.id, new Set(film.stukjes.map((s) => s.id)))).catch(() => {}) },
    async weg(id) { await doe('readwrite', (f, b) => { f.delete(id); wisBeelden(b, id, new Set()) }) },
  }
}

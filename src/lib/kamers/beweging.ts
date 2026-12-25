// Kleine rekenhulpjes en een loopband voor bewegingen: waarden lopen in een paar tellen naar een doel.
export const klem = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
export const mix = (a: number, b: number, t: number) => a + (b - a) * t
export const kans = (a = 0, b = 1) => a + Math.random() * (b - a)
export const kleurMix = (a: number, b: number, t: number) => (Math.round(mix(a >> 16, b >> 16, t)) << 16) | (Math.round(mix(a >> 8 & 255, b >> 8 & 255, t)) << 8) | Math.round(mix(a & 255, b & 255, t))

export type Vorm = (t: number) => number
export const uit: Vorm = (t) => 1 - (1 - t) ** 3
export const inuit: Vorm = (t) => (t < .5 ? 4 * t ** 3 : 1 - ((-2 * t + 2) ** 3) / 2)
export const veer: Vorm = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2
export const recht: Vorm = (t) => t

/** Alleen de getallen van een voorwerp kunnen bewegen. */
type Doel<T> = Partial<{ [K in keyof T as T[K] extends number ? K : never]: number }>
type Getallen = Record<string, number>
interface Baan { o: Getallen; doel: Getallen; van: Getallen | null; t: number; duur: number; vorm: Vorm; ok: () => void; klaar: boolean }

export function maakBeweging() {
  let banen: Baan[] = []
  /** Laat waarden van `o` naar `doel` lopen; de belofte is klaar als ze er zijn. */
  const loop = <T extends object>(o: T, doel: Doel<T>, duur: number, vorm: Vorm = uit, wacht = 0) => new Promise<void>((ok) => {
    const d = doel as Getallen, q = o as unknown as Getallen
    banen = banen.filter((w) => w.o !== q || !Object.keys(d).some((k) => k in w.doel) || (w.ok(), false))
    banen.push({ o: q, doel: d, van: null, t: -wacht, duur, vorm, ok, klaar: false })
  })
  return {
    loop,
    pauze: (s: number) => loop({}, {}, s),
    stap(dt: number) {
      for (const w of banen) {
        w.t += dt
        if (w.t < 0 || w.klaar) continue
        if (!w.van) { w.van = {}; for (const k in w.doel) w.van[k] = w.o[k] }
        const p = klem(w.t / w.duur, 0, 1), e = w.vorm(p)
        for (const k in w.doel) w.o[k] = mix(w.van[k], w.doel[k], e)
        if (p >= 1) { w.klaar = true; w.ok() }
      }
      banen = banen.filter((w) => !w.klaar)
    },
    stop() { banen = [] },
  }
}
export type Beweging = ReturnType<typeof maakBeweging>

// Treinrennen: vragen maken. Elke vraag heeft een bord en drie wagons, waarvan er één juist is.
import { treinKleuren, treinOefeningen, treinWoorden, type TreinKleur, type TreinOefening, type TreinPrent } from '../../data/treinrennen.ts'
import { schud, type Willekeur } from '../spelletjes/kans.ts'
import { maakSom } from '../spelletjes/rekenen.ts'

/** Wat er op het bord of op een wagon staat. */
export interface Teken { tekst?: string; prent?: TreinPrent; kleur?: TreinKleur; aantal?: number }
export interface Vraag {
  bord: Teken
  keuzes: Teken[]
  goed: number
  /** Het bord na het juiste antwoord. */
  klaar: Teken
  /** Wat er voorgelezen wordt; leeg als het kind zelf moet lezen. */
  zeg: string
  /** Een som waar je langer over nadenkt: Krokoniet komt trager dichterbij. */
  zwaar?: boolean
}

const maak = (goed: Teken, fout: Teken[], rest: Omit<Vraag, 'keuzes' | 'goed'>, rnd: Willekeur): Vraag => {
  const keuzes = schud([goed, ...fout], rnd)
  return { ...rest, keuzes, goed: keuzes.indexOf(goed) }
}

/** Twee foute antwoorden die je alleen uitsluit als je echt rekent. */
function lijktOp(goed: number, stappen: number[], rnd: Willekeur): number[] {
  const uit = new Set<number>()
  for (const st of schud(stappen.flatMap((v) => [v, -v]), rnd)) if (uit.size < 2 && st && goed + st > 0 && goed + st <= 1000) uit.add(goed + st)
  for (let n = 1; uit.size < 2; n++) uit.add(goed + n)
  return [...uit]
}

function som(soort: 'tafels' | 'tot1000', rnd: Willekeur): Vraag {
  let v = maakSom(soort, rnd)
  // de tafels van 1 en 2 zijn te makkelijk voor wie al in het derde leerjaar rekent
  while (soort === 'tafels' && v.vraag.split(' ').some((q) => q === '1' || q === '2') || soort === 'tafels' && v.antwoord < 3) v = maakSom(soort, rnd)
  const [a, op, b] = v.vraag.split(' '), x = Number(a), y = Number(b)
  let vraag = `${v.vraag} = ?`, antwoord = v.antwoord, stappen = op === '÷' ? [1, 2] : op === '×' ? [x, y, 10, 2] : v.antwoord % 10 && y % 10 ? [10, 100, 20, 2] : [10, 100, 20, 90]
  // omgekeerd denken: welk getal ontbreekt er?
  if (op === '×' && rnd() < .3) { vraag = `${a} × ? = ${v.antwoord}`; antwoord = y; stappen = [1, 2] }
  const t = (n: number): Teken => ({ tekst: String(n) })
  return maak(t(antwoord), lijktOp(antwoord, stappen, rnd).map(t), { bord: { tekst: vraag }, klaar: { tekst: vraag.replace('?', String(antwoord)) }, zeg: '', zwaar: soort === 'tot1000' }, rnd)
}

function woord(w: (typeof treinWoorden)[number], letter: boolean, rnd: Willekeur): Vraag {
  const prent = w.woord, klaar: Teken = { prent, tekst: w.woord }
  if (letter) return maak({ tekst: w.woord[0] }, w.letters.map((tekst) => ({ tekst })), { bord: { prent, tekst: `_${w.woord.slice(1)}` }, klaar, zeg: `Met welke letter begint ${w.woord}?` }, rnd)
  return maak({ tekst: w.woord }, w.lijktOp.map((tekst) => ({ tekst })), { bord: { prent }, klaar, zeg: `Zoek het woord ${w.woord}.` }, rnd)
}

function kleur(goed: TreinKleur, rnd: Willekeur): Vraag {
  const fout = schud((Object.keys(treinKleuren) as TreinKleur[]).filter((q) => q !== goed), rnd).slice(0, 2)
  const bord: Teken = { kleur: goed }
  return maak(bord, fout.map((q) => ({ kleur: q })), { bord, klaar: bord, zeg: `Spring op de ${treinKleuren[goed].zeg} wagon!` }, rnd)
}
const telwoord = ['', 'één', 'twee', 'drie', 'vier', 'vijf', 'zes']
function tel(n: number, rnd: Willekeur): Vraag {
  const fout = schud([1, 2, 3, 4, 5, 6].filter((q) => q !== n && Math.abs(q - n) <= 2), rnd).slice(0, 2)
  const bord: Teken = { aantal: n, prent: 'ster' }, op = (aantal: number): Teken => ({ aantal, prent: 'hart' })
  return maak(op(n), fout.map(op), { bord, klaar: { ...bord, tekst: String(n) }, zeg: n === 1 ? 'Eén ster! Waar zie je ook één hartje?' : `Tel de sterren. Waar zie je ook ${telwoord[n]} hartjes?` }, rnd)
}

/** Alle vragen voor één rit, zonder dubbele. */
export function maakVragen(oefening: TreinOefening, rnd: Willekeur = Math.random): Vraag[] {
  const n = treinOefeningen[oefening].vragen
  if (oefening === 'lezen' || oefening === 'woorden') return schud(treinWoorden, rnd).slice(0, n).map((w, i) => woord(w, oefening === 'lezen' && i < n / 2, rnd))
  if (oefening === 'kijken' || oefening === 'tellen') {
    const kleuren = schud(Object.keys(treinKleuren) as TreinKleur[], rnd), aantallen = schud([2, 3, 4, 5, 6, 1], rnd)
    return Array.from({ length: n }, (_, i) => oefening === 'kijken' && i % 2 === 0 ? kleur(kleuren[i], rnd) : tel(aantallen[i], rnd))
  }
  const uit: Vraag[] = []
  while (uit.length < n) {
    const v = som(oefening === 'sommen' ? (uit.length % 2 ? 'tot1000' : 'tafels') : oefening, rnd)
    if (!uit.some((q) => q.bord.tekst === v.bord.tekst)) uit.push(v)
  }
  return uit
}

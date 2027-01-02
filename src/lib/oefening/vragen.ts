// Oefening van vandaag: vragen maken. Elke vraag heeft een sleutel ('tafels:7 × 8'), waaruit ze later precies opnieuw te maken is:
// zo bewaart de server van een fout alleen die korte tekst.
import { maten, oefenZeg, vraagstukken, type OefenSoort } from '../../data/oefening.ts'
import { treinWoorden, treinZeg, type TreinPrent } from '../../data/treinrennen.ts'
import { geheelGetal, schud, type Willekeur } from '../spelletjes/kans.ts'

export type Beeld = { soort: 'tel'; groepen: number[] } | { soort: 'klok'; uur: number; min: number } | { soort: 'taart'; deel: number; geheel: number }
  | { soort: 'munten'; munten: number[] } | { soort: 'prent'; prent: TreinPrent }
export interface Oefenvraag {
  soort: OefenSoort
  sleutel: string
  /** De opgave; met een '?' erin komt het antwoord op die plaats. */
  tekst: string
  /** Een rekensom staat groot, een zin leest als een zin. */
  som?: boolean
  beeld?: Beeld
  antwoord: string
  /** Zonder keuzes typt het kind het antwoord op het klavier. */
  keuzes?: string[]
  /** De keuzes zijn groepjes sterren in plaats van tekst. */
  keuzeBeeld?: boolean
  /** Voorlezen: wat er gezegd wordt. */
  zeg?: string
  /** Een tip na een fout antwoord. */
  tip: string
}

type Som = [a: number, op: '+' | '−' | '×' | '÷', b: number]
const rekenUit = (a: number, op: string, b: number) => (op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : a / b)
const leesSom = (s: string): Som | null => {
  const m = /^(\d{1,4}) ([+−×÷]) (\d{1,4})$/.exec(s)
  return m ? [Number(m[1]), m[2] as Som[1], Number(m[3])] : null
}

/** Uitleg in de stappen die de kinderen op school leren: via het tiental, splitsen, of een tafel die je al kent. */
export function rekenTip([a, op, b]: Som): string {
  if (op === '×') {
    const [x, y] = a > 10 ? [b, a] : [a, b]
    if (y > 10) {
      if (y % 10 === 0) return `Denk aan ${x} × ${y / 10} = ${x * y / 10}. Dan nog × 10.`
      const t = Math.floor(y / 10) * 10
      return `Splits ${y}: ${x} × ${t} = ${x * t} en ${x} × ${y - t} = ${x * (y - t)}. Samen?`
    }
    if (x === 9) return `10 × ${y} = ${10 * y}. Eén keer ${y} eraf.`
    if (x > 5 && x < 9) return `5 × ${y} = ${5 * y} en ${x - 5} × ${y} = ${(x - 5) * y}. Samen?`
    return x === 10 ? `${y} × 1 tiental.` : `Tel ${x} sprongen van ${y}.`
  }
  if (op === '÷') return a > 100 && a % 10 === 0 ? `Denk aan ${a / 10} ÷ ${b}. Dan nog × 10.` : `Hoeveel keer past ${b} in ${a}? Denk aan ? × ${b} = ${a}.`
  const s = op === '+' ? a + b : a - b, plus = op === '+'
  if (Math.max(a, b) >= 100) {
    if (b < 10 || (b % 10 === 0 && b < 100) || b % 100 === 0) return plus ? 'Kijk goed naar de honderdtallen, de tientallen en de eenheden.' : 'Trek af van de juiste cijfers: honderdtallen, tientallen of eenheden.'
    const h = Math.floor(b / 100) * 100, t = Math.floor((b % 100) / 10) * 10, e = b % 10, teken = plus ? 1 : -1, delen = [h, t, e].filter(Boolean)
    let nu = a; return delen.slice(0, -1).map((d) => `${nu} ${op} ${d} = ${nu += teken * d}`).join(', ') + `, en dan nog ${op} ${delen.at(-1)}.`
  }
  if (b > 10 && b % 10) { const t = b - (b % 10); return `Eerst ${a} ${op} ${t} = ${plus ? a + t : a - t}. Dan nog ${op} ${b % 10}.` }
  if (b < 10 && a % 10 && Math.floor(a / 10) !== Math.floor(s / 10)) {
    const naar = plus ? 10 - (a % 10) : a % 10, rest = b - naar
    if (rest > 0) return `Eerst naar ${plus ? a + naar : a - naar}: ${a} ${op} ${naar}. Dan nog ${op} ${rest}.`
  }
  return plus ? `Begin bij ${Math.max(a, b)} en tel ${Math.min(a, b)} verder.` : `Begin bij ${a} en tel ${b} terug.`
}

/** Foute keuzes rond het juiste antwoord: twee verschillende, nooit het goede en niet negatief. */
const drie = (goed: string, fout: string[], rnd: Willekeur) => schud([goed, ...schud([...new Set(fout)].filter((f) => f !== goed), rnd).slice(0, 2)], rnd)
const rond = (n: number, tot: number) => [n - 2, n - 1, n + 1, n + 2].filter((k) => k >= 1 && k <= tot).map(String)

/** '5 voor half 4': zoals we het in Vlaanderen zeggen. */
export function klokTekst(uur: number, min: number): string {
  const u = (uur + 11) % 12 + 1, v = u % 12 + 1
  if (min === 0) return `${u} uur`
  if (min === 15) return `kwart over ${u}`
  if (min === 30) return `half ${v}`
  if (min === 45) return `kwart voor ${v}`
  if (min <= 20) return `${min} over ${u}`
  if (min < 30) return `${30 - min} voor half ${v}`
  if (min < 40) return `${min - 30} over half ${v}`
  return `${60 - min} voor ${v}`
}
export const euro = (cent: number) => `€ ${Math.floor(cent / 100)},${String(cent % 100).padStart(2, '0')}`
const vul = (t: string, g: number[]) => t.replace(/\{([abc])\}/g, (_, l: string) => String(g['abc'.indexOf(l)]))
const getallen = (s: string, n: number) => { const g = s.split(',').map(Number); return g.length === n && g.every((x) => Number.isInteger(x) && x >= 0) ? g : null }

/** Maakt de vraag bij een sleutel; null als de sleutel (niet meer) bestaat. */
export function vraagUit(sleutel: string, rnd: Willekeur = Math.random): Oefenvraag | null {
  const knip = sleutel.indexOf(':'), soort = sleutel.slice(0, knip) as OefenSoort, rest = sleutel.slice(knip + 1), b = { soort, sleutel }
  switch (soort) {
    case 'tellen': {
      const n = Number(rest); if (!(n >= 1 && n <= 12)) return null
      return { ...b, tekst: 'Hoeveel sterren?', zeg: oefenZeg.tellen, beeld: { soort: 'tel', groepen: [n] }, antwoord: rest, keuzes: drie(rest, rond(n, 12), rnd), tip: 'Wijs elke ster aan terwijl je telt.' }
    }
    case 'cijfer': {
      const n = Number(rest); if (!(n >= 1 && n <= 10)) return null
      return { ...b, tekst: '', zeg: oefenZeg.cijfer(n), antwoord: rest, keuzes: drie(rest, Array.from({ length: n <= 5 ? 5 : 10 }, (_, i) => String(i + 1)), rnd), tip: 'Luister nog eens.' }
    }
    case 'meer': {
      const g = getallen(rest, 2); if (!g || g[0] === g[1] || Math.max(...g) > 10 || Math.min(...g) < 1) return null
      return { ...b, tekst: 'Waar zijn er meer?', zeg: oefenZeg.meer, antwoord: String(Math.max(...g)), keuzes: g.map(String), keuzeBeeld: true, tip: 'Tel de twee groepjes.' }
    }
    case 'erbij': {
      const g = getallen(rest, 2); if (!g || g[0] + g[1] > 10 || Math.min(...g) < 1) return null
      const s = g[0] + g[1]
      return { ...b, tekst: 'Hoeveel samen?', zeg: oefenZeg.erbij(g[0], g[1]), beeld: { soort: 'tel', groepen: g }, antwoord: String(s), keuzes: drie(String(s), rond(s, 10), rnd), tip: 'Tel alle sterren samen.' }
    }
    case 'tot10': case 'tot20': case 'tot100': case 'tot1000': case 'tafels': case 'groot': {
      const d = /^(\d) \+ (\d) \+ (\d)$/.exec(rest)
      if (d) { const [x, y, z] = d.slice(1).map(Number); return { ...b, som: true, tekst: `${rest} = ?`, antwoord: String(x + y + z), tip: `Eerst ${x} + ${y} = ${x + y}. Dan nog + ${z}.` } }
      const open = /^(\d+) × \? = (\d+)$/.exec(rest)
      if (open) { const [x, p] = [Number(open[1]), Number(open[2])]; return x && p % x === 0 ? { ...b, som: true, tekst: rest, antwoord: String(p / x), tip: `Zeg de tafel van ${x} op tot je bij ${p} bent.` } : null }
      const som = leesSom(rest); if (!som) return null
      const uit = rekenUit(...som); if (!Number.isInteger(uit) || uit < 0 || uit > 9999) return null
      return { ...b, som: true, tekst: `${rest} = ?`, antwoord: String(uit), tip: rekenTip(som) }
    }
    case 'splitsen': {
      const g = getallen(rest, 2); if (!g || g[1] >= g[0]) return null
      return { ...b, som: true, tekst: `${g[0]} = ${g[1]} + ?`, antwoord: String(g[0] - g[1]), tip: `Begin bij ${g[1]} en tel verder tot ${g[0]}.` }
    }
    case 'lezen': {
      const [wat, woord] = rest.split(','), w = treinWoorden.find((x) => x.woord === woord); if (!w) return null
      const beeld: Beeld = { soort: 'prent', prent: w.woord as TreinPrent }
      if (wat === 'letter') return { ...b, tekst: `_${woord.slice(1)}`, zeg: treinZeg.letter(woord), beeld, antwoord: woord[0], keuzes: schud([woord[0], ...w.letters], rnd), tip: 'Zeg het woord traag. Wat hoor je eerst?' }
      return { ...b, tekst: 'Welk woord hoort erbij?', zeg: 'Welk woord hoort bij de prent?', beeld, antwoord: woord, keuzes: schud([woord, ...w.lijktOp], rnd), tip: 'Lees elk woord letter per letter.' }
    }
    case 'klok': {
      const g = getallen(rest, 2); if (!g || g[0] < 1 || g[0] > 12 || g[1] > 59) return null
      const [u, m] = g, cijfers = m % 5 !== 0, toon = (x: number, y: number) => { const t = ((x % 12) * 60 + y + 720) % 720, h = Math.floor(t / 60) || 12; return cijfers ? `${h}:${String(t % 60).padStart(2, '0')}` : klokTekst(h, t % 60) }
      // de fouten die kinderen echt maken: een uur ernaast, de wijzers verwisseld, of de minuten gespiegeld
      const fout = [toon(u + 1, m), toon(u - 1, m), toon(m ? Math.round(m / 5) || 12 : u + 2, m ? (u * 5) % 60 : 30), toon(u, m ? 60 - m : 30), toon(u, m + (cijfers ? 5 : 10))]
      return { ...b, tekst: 'Hoe laat is het?', zeg: 'Hoe laat is het?', beeld: { soort: 'klok', uur: u, min: m }, antwoord: toon(u, m), keuzes: drie(toon(u, m), fout, rnd), tip: m ? 'De korte wijzer zegt het uur, de lange de minuten.' : 'De lange wijzer staat op 12. Kijk naar de korte.' }
    }
    case 'rest': {
      const som = leesSom(rest); if (!som || som[1] !== '÷' || !som[2] || som[0] % som[2] === 0) return null
      const [a, , d] = som, q = Math.floor(a / d)
      return { ...b, som: true, tekst: `${a} ÷ ${d} = ${q} rest ?`, antwoord: String(a % d), tip: `${q} × ${d} = ${q * d}. Hoeveel blijft er over tot ${a}?` }
    }
    case 'geld': {
      const [wat, ...x] = rest.split(','), g = x.map(Number); if (!g.length || g.some((n) => !Number.isInteger(n) || n <= 0)) return null
      if (wat === 'tel') {
        const s = g.reduce((p, n) => p + n, 0), fout = [s + 100, s - 100, s + 50, s + 10, s - 10, s - 50].filter((n) => n > 0 && (s % 100 || n % 100 === 0 || Math.abs(n - s) >= 50))
        return { ...b, tekst: 'Hoeveel geld is dit samen?', zeg: 'Hoeveel geld is dit samen?', beeld: { soort: 'munten', munten: g }, antwoord: euro(s), keuzes: drie(euro(s), fout.map(euro), rnd), tip: 'Begin met de grootste munten.' }
      }
      const [prijs, betaald] = g; if (wat !== 'terug' || !(betaald > prijs)) return null
      const t = betaald - prijs, heel = Math.ceil(prijs / 100) * 100
      return { ...b, tekst: `Je koopt iets van ${euro(prijs)}. Je betaalt met ${euro(betaald)}. Hoeveel krijg je terug?`, antwoord: euro(t), keuzes: drie(euro(t), [t + 100, t - 100, t + 10, t - 10].filter((n) => n > 0).map(euro), rnd),
        tip: heel === prijs ? `Tel verder van ${euro(prijs)} tot ${euro(betaald)}.` : `Van ${euro(prijs)} naar ${euro(heel)} is ${euro(heel - prijs)}. En dan tot ${euro(betaald)}?` }
    }
    case 'maten': {
      const [n, extra, gr, kl] = rest.split(','), m = maten.find((q) => q[0] === gr && q[1] === kl), x = Number(n), y = Number(extra); if (!m || !(x > 0) || !(y >= 0)) return null
      return { ...b, som: true, tekst: `${x} ${gr}${y ? ` ${y} ${kl}` : ''} = ? ${kl}`, antwoord: String(x * m[2] + y), tip: `1 ${gr} = ${m[2]} ${kl}.${x > 1 || y ? ` Dus ${x} ${gr} = ${x} × ${m[2]}${y ? `, en dan nog ${y}` : ''}.` : ''}` }
    }
    case 'breuken': {
      const g = getallen(rest, 3); if (!g || g[0] < 1 || g[0] >= g[1]) return null
      const [t, n, van] = g
      if (!van) return { ...b, tekst: 'Welk deel is gekleurd?', zeg: 'Welk deel is gekleurd?', beeld: { soort: 'taart', deel: t, geheel: n }, antwoord: `${t}/${n}`, keuzes: drie(`${t}/${n}`, [`${n - t}/${n}`, `${t}/${n + 1}`, `${t}/${n - t}`, `${t + 1}/${n}`, '1/3', '1/4', '2/3'].filter((f) => { const [p, q] = f.split('/').map(Number); return q > 1 && p < q && p * n !== t * q }), rnd), tip: `Tel alle stukken. Hoeveel daarvan zijn gekleurd?` }
      if (van % n) return null
      return { ...b, som: true, tekst: `${t}/${n} van ${van} = ?`, antwoord: String(van / n * t), tip: t === 1 ? `Verdeel ${van} in ${n} gelijke delen: ${van} ÷ ${n}.` : `Eerst 1/${n} van ${van}: ${van} ÷ ${n} = ${van / n}. Dan × ${t}.` }
    }
    case 'vraagstuk': {
      const [id, ...x] = rest.split(','), v = Object.hasOwn(vraagstukken, id) ? vraagstukken[id] : null, g = x.map(Number); if (!v || g.length !== v.getallen.length || g.some((n) => !(n > 0))) return null
      const tekst = vul(v.tekst, g); return { ...b, tekst, zeg: tekst, antwoord: String(v.som(g[0], g[1], g[2] ?? 0)), tip: `Reken uit: ${vul(v.zo, g)}.` }
    }
  }
  return null
}

/** Een nieuwe sleutel van een soort op een trap (1 = makkelijkst). */
export function nieuweSleutel(soort: OefenSoort, trap: number, rnd: Willekeur = Math.random): string {
  const r = (a: number, b: number) => geheelGetal(a, b, rnd), kies = <T,>(l: readonly T[]) => l[r(0, l.length - 1)], munt = rnd() < .5
  /** Trekt tot het past; elke voorwaarde hieronder komt vaak genoeg voor. */
  const tot = <T,>(maak: () => T, past: (t: T) => boolean) => { for (;;) { const t = maak(); if (past(t)) return t } }
  const plusmin = (laag: number, hoog: number, past: (s: Som) => boolean) => tot((): Som => [r(laag, hoog), munt ? '+' : '−', r(1, hoog)], (s) => { const u = rekenUit(...s); return u >= (munt ? laag : 0) && u <= hoog && past(s) }).join(' ')
  const brug = ([a, op, b]: Som) => (op === '+' ? a % 10 + b % 10 > 10 : a % 10 < b % 10)
  const uit = (): string => {
    switch (soort) {
      case 'tellen': return String(trap === 1 ? r(1, 5) : trap === 2 ? r(4, 9) : r(7, 12))
      case 'cijfer': return String(trap === 1 ? r(1, 5) : r(4, 10))
      case 'meer': return tot(() => [r(1, trap === 1 ? 5 : trap === 2 ? 7 : 10), r(1, trap === 1 ? 5 : trap === 2 ? 7 : 10)], ([a, b]) => (trap === 1 ? Math.abs(a - b) >= 2 : trap === 2 ? a !== b : Math.abs(a - b) === 1 && a > 3)).join(',')
      case 'erbij': return tot(() => [r(1, 7), r(1, 5)], ([a, b]) => (trap === 1 ? a + b <= 5 : trap === 2 ? a + b > 4 && a + b <= 7 : a + b > 6 && a + b <= 10)).join(',')
      case 'tot10':
        if (trap === 1) return tot((): Som => [r(1, 9), '+', r(1, 9)], ([a, , b]) => a + b <= 10).join(' ')
        return trap === 2 ? plusmin(2, 10, () => true) : tot(() => [r(1, 6), r(1, 6), r(1, 6)], (g) => g[0] + g[1] + g[2] <= 10).join(' + ')
      case 'tot20':
        if (trap === 1) return tot((): Som => [r(10, 18), '+', r(1, 9)], ([a, , b]) => a + b <= 20).join(' ')
        return trap === 2 ? plusmin(10, 20, (s) => s[2] < 10 && !brug(s)) : plusmin(3, 20, (s) => s[2] > 1 && s[2] < 10 && s[0] !== 20 && brug(s))
      case 'splitsen': { const n = trap === 1 ? r(4, 6) : trap === 2 ? r(7, 9) : 10; return `${n},${r(1, n - 1)}` }
      case 'lezen': return `${trap === 1 ? 'letter' : 'woord'},${kies(treinWoorden).woord}`
      case 'klok': return `${r(1, 12)},${trap === 1 ? 0 : trap === 2 ? 30 : trap === 3 ? kies([15, 45]) : trap === 4 ? kies([5, 10, 20, 25, 35, 40, 50, 55]) : tot(() => r(1, 59), (m) => m % 5 !== 0)}`
      case 'tot100': return trap === 1 ? plusmin(10, 100, ([, , b]) => b % 10 === 0) : trap === 2 ? plusmin(12, 100, (s) => s[2] > 2 && !brug(s) && s[2] % 10 !== 0) : plusmin(12, 99, (s) => s[2] > 12 && brug(s))
      case 'tafels': {
        const a = trap === 1 ? kies([2, 5, 10, 3, 4]) : r(3, 9), b = trap === 1 ? r(2, 10) : r(4, 9), p = a * b
        if (trap === 3) return kies([`${p} ÷ ${a}`, `${a} × ? = ${p}`, `${kies([6, 7, 8, 9])} × ${kies([6, 7, 8, 9])}`])
        return trap === 2 && rnd() < .4 ? `${p} ÷ ${a}` : `${a} × ${b}`
      }
      case 'tot1000':
        if (trap === 1) return tot((): Som => [r(100, 999), munt ? '+' : '−', r(1, 9) * kies([10, 100])], (s) => { const u = rekenUit(...s); return u >= 0 && u <= 1000 }).join(' ')
        return plusmin(110, 999, (s) => (trap === 2 ? s[2] > 20 && s[2] < 100 : s[2] > 120) && brug(s))
      case 'groot': {
        const a = r(3, 9), b = r(3, 9)
        return trap === 1 ? `${a} × ${b * 10}` : trap === 2 ? `${a * b * 10} ÷ ${a}` : `${r(3, 8)} × ${tot(() => r(12, 49), (n) => n % 10 !== 0)}`
      }
      case 'rest': { const d = trap === 1 ? r(2, 5) : r(6, 9), q = r(2, 9); return `${q * d + r(1, d - 1)} ÷ ${d}` }
      case 'geld': {
        if (trap === 3) { const prijs = r(5, 185) * 10; return `terug,${prijs},${prijs < 500 ? 500 : prijs < 1000 ? 1000 : 2000}` }
        const keus = trap === 1 ? [100, 200, 500] : [200, 100, 50, 20, 10]
        return `tel,${tot(() => Array.from({ length: r(3, trap === 1 ? 4 : 5) }, () => kies(keus)), (l) => trap === 1 || l.some((m) => m < 100)).sort((x, y) => y - x).join(',')}`
      }
      case 'maten': { const m = kies(trap === 1 ? maten : maten.filter((q) => q[2] >= 60)); return `${r(1, m[3])},${trap === 1 ? 0 : m[2] === 60 ? r(1, 11) * 5 : m[2] === 1000 ? r(1, 9) * 100 : r(1, 99)},${m[0]},${m[1]}` }
      case 'breuken': {
        const n = trap === 1 ? kies([2, 3, 4, 5, 6, 8]) : trap === 2 ? kies([2, 3, 4, 5, 6, 8, 10]) : kies([3, 4, 5, 6, 8])
        return trap === 1 ? `${r(1, n - 1)},${n},0` : `${trap === 2 ? 1 : r(2, n - 1)},${n},${n * r(2, 9)}`
      }
      case 'vraagstuk': {
        const [id, v] = kies(Object.entries(vraagstukken).filter(([, q]) => q.trap === trap))
        return `${id},${tot(() => v.getallen.map(([a, b]) => r(a, b)), ([a, b, c]) => (!v.mag || v.mag(a, b, c)) && v.som(a, b, c ?? 0) > 0).join(',')}`
      }
    }
  }
  return `${soort}:${uit()}`
}

/** Korte tekst voor de ouders: '7 × 8', 'Klok: kwart over 3'. */
export function leesbaar(sleutel: string): string {
  const v = vraagUit(sleutel, () => 0); if (!v) return sleutel
  if (v.som) return v.tekst.replace(/ = \?$/, '')
  if (v.soort === 'klok') return `Klok: ${v.antwoord}`
  if (v.soort === 'lezen') return sleutel.startsWith('lezen:letter') ? `Eerste letter van ${sleutel.split(',')[1]}` : `Woord: ${v.antwoord}`
  if (v.soort === 'breuken') return `Breuk: ${v.antwoord}`
  if (v.soort === 'geld' && v.beeld) return `Munten: ${v.antwoord}`
  if (v.soort === 'tellen') return `Tellen: ${v.antwoord}`
  if (v.soort === 'cijfer') return `Het cijfer ${v.antwoord}`
  if (v.soort === 'meer') return `Meer: ${v.keuzes!.join(' of ')}`
  return v.soort === 'erbij' ? sleutel.slice(6).replace(',', ' + ') : v.tekst
}

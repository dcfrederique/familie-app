import { describe, expect, it } from 'vitest'
import { treinOefeningen, treinPrenten, treinWoorden, type TreinOefening } from '../../data/treinrennen.ts'
import { STAP } from '../springland/motor.ts'
import { maakRit, type RitGebeurtenis } from './rit.ts'
import { maakVragen } from './vragen.ts'

const toeval = (z: number) => () => (z = (z * 16807) % 2147483647) / 2147483647
const oefeningen = Object.keys(treinOefeningen) as TreinOefening[]

describe('Treinrennen: vragen', () => {
  it('heeft altijd drie verschillende antwoorden en geen dubbele vragen', () => {
    for (const o of oefeningen) for (let z = 1; z < 80; z++) {
      const vragen = maakVragen(o, toeval(z))
      expect(vragen).toHaveLength(treinOefeningen[o].vragen)
      expect(new Set(vragen.map((v) => JSON.stringify(v.bord))).size).toBe(vragen.length)
      for (const v of vragen) { expect(new Set(v.keuzes.map((q) => JSON.stringify(q))).size).toBe(3); expect(v.goed).toBeGreaterThanOrEqual(0) }
    }
  })
  it('sommen kloppen met het juiste antwoord en geen ander', () => {
    const reken = (t: string) => { const [a, op, b, , c] = t.split(' '), x = +a, y = +b; return (op === '+' ? x + y : op === '−' ? x - y : op === '×' ? x * y : x / y) === +c }
    for (let z = 1; z < 200; z++) for (const v of maakVragen('sommen', toeval(z)))
      v.keuzes.forEach((k, i) => expect(reken(v.bord.tekst!.replace('?', k.tekst!)), `${v.bord.tekst} ${k.tekst}`).toBe(i === v.goed))
  })
  it('elk woord heeft een prentje, en de foute letters maken geen verwarring', () => {
    for (const w of treinWoorden) { expect(treinPrenten[w.woord], w.woord).toBeDefined(); expect([...w.lijktOp, ...w.letters]).not.toContain(w.woord); expect(w.letters).not.toContain(w.woord[0]) }
  })
})

describe('Treinrennen: een rit', () => {
  it.each([1, 2, 3, 4, 5])('met tikken: eerst altijd fout, dan goed (%i)', (z) => {
    const vragen = maakVragen('kijken', toeval(z)), gezien: RitGebeurtenis[] = []
    const r = maakRit({ vragen, tikken: true, kroko: false, zaad: z, opGebeurtenis: (g) => gezien.push(g) })
    for (let i = 0; i < 180 / STAP && !gezien.includes('klaar'); i++) {
      r.stap(STAP)
      if (r.rit.wacht && r.rit.gekozen < 0) { const v = vragen[r.rit.nr], j = r.rit.fouten ? v.goed : (v.goed + 1) % 3, w = r.wagons[r.antwoord(r.rit.nr, j)]; r.kies(w.x + 5) }
    }
    expect(gezien).toContain('klaar'); expect(r.rit.uitslagen).toEqual(vragen.map(() => false)); expect(gezien.filter((g) => g === 'fout')).toHaveLength(6)
  })
  /** Een speler die naar het randje loopt, even nadenkt en springt met de knoppen van het spel. */
  function speel(z: number, denk: number, kroko: boolean) {
    const vragen = maakVragen('sommen', toeval(z)), gezien: RitGebeurtenis[] = []
    const r = maakRit({ vragen, tikken: false, kroko, zaad: z, opGebeurtenis: (g) => gezien.push(g) }), { h } = r.M
    let gewacht = 0, dubbel = false, t = 0, vanaf = 0
    for (; t < 300 && !gezien.includes('klaar') && !gezien.includes('op'); t += STAP) {
      r.stap(STAP)
      if (r.bezig() || r.M.spel.klaar) { r.loop(false, false); r.los(); gewacht = 0; continue }
      const w = r.wagons[h.plaat]
      if (h.grond && w) {
        const vraagt = r.rit.nr < vragen.length && h.plaat === r.wachtWagon(r.rit.nr), rand = w.x + w.b
        const start = rand - 200
        if (vraagt && gewacht < denk) { r.loop(h.x > start + 12, h.x < start - 12); if (Math.abs(h.x - start) < 40) gewacht += STAP; r.los(); continue }
        r.loop(false, true); if (h.x > rand - 16) { r.spring(); vanaf = h.plaat; dubbel = vraagt && vragen[r.rit.nr].goed === 2 }
      } else {
        // op een paddenstoel geveerd: door naar de volgende wagon
        if (h.vy < -1200) vanaf = r.wagons.findIndex((q) => h.x > q.x && h.x < q.x + q.b)
        const v = vragen[r.rit.nr], doel = r.wagons[v && vanaf === r.wachtWagon(r.rit.nr) ? r.antwoord(r.rit.nr, v.goed) : vanaf + 1], ver = doel.x + doel.b / 2 - h.x
        if (dubbel && h.vy > 100) { r.los(); r.spring(); dubbel = false }
        r.loop(ver < -10, ver > 10)
      }
      if (h.grond && w && w.vraag !== r.rit.nr) gewacht = 0
    }
    return { r, gezien, t }
  }
  it.each([1, 2, 3, 4, 5, 6, 7, 8])('zelf springen is haalbaar (%i)', (z) => {
    const { r, gezien, t } = speel(z, 1.5, true)
    expect(gezien, `vraag ${r.rit.nr}, ${r.rit.uitslagen} t=${t.toFixed(0)}`).toContain('klaar'); expect(r.rit.goedMeteen).toBeGreaterThanOrEqual(8)
  })
  it('zes seconden nadenken mag, wie te lang wacht wordt door Krokoniet gepakt', () => {
    expect(speel(3, 6, true).gezien).toContain('klaar')
    expect(speel(3, 60, true).gezien).toContain('op')
    expect(speel(3, 12, false).gezien).toContain('klaar')
  })
})

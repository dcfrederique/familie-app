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
  /** Een kind dat bij elke vraag `denk` seconden nadenkt en eerst `mis` keer fout tikt. */
  function speel(z: number, denk: number, kroko: boolean, mis = 0) {
    const vragen = maakVragen(kroko ? 'sommen' : 'kijken', toeval(z)), gezien: RitGebeurtenis[] = []
    const r = maakRit({ vragen, kroko, zaad: z, opGebeurtenis: (g) => gezien.push(g) })
    let gewacht = 0
    for (let t = 0; t < 400 && !gezien.includes('klaar') && !gezien.includes('op'); t += STAP) {
      r.stap(STAP)
      gewacht = r.rit.wacht && r.rit.gekozen < 0 ? gewacht + STAP : 0
      if (gewacht > denk) { const v = vragen[r.rit.nr]; r.kies(r.wagons[r.antwoord(r.rit.nr, r.rit.fouten < mis ? (v.goed + 1 + r.rit.fouten) % 3 : v.goed)].x + 5) }
    }
    return { r, vragen, einde: gezien.at(-1), happen: gezien.filter((g) => g === 'hap').length, gezien }
  }
  it.each([1, 2, 3, 4, 5])('eerst altijd fout, dan goed: de rit komt aan (%i)', (z) => {
    const { r, vragen, einde, gezien } = speel(z, .2, false, 1)
    expect(einde).toBe('klaar'); expect(r.rit.uitslagen).toEqual(vragen.map(() => false)); expect(gezien.filter((g) => g === 'fout')).toHaveLength(6)
  })
  it.each([1, 2, 3, 4])('Krokoniet laat tijd om te rekenen, maar niet eindeloos (%i)', (z) => {
    const q = speel(z, 6, true); expect([q.einde, q.happen]).toEqual(['klaar', 0])
    expect(speel(z, 20, true).einde).toBe('op')
  })
  it('een fout antwoord geeft niet meteen een hap', () => {
    const q = speel(2, 2, true, 1); expect([q.einde, q.happen]).toEqual(['klaar', 0])
  })
  it('gokken bij elke vraag haalt het einde niet', () => {
    expect(speel(2, 1, true, 2).einde).toBe('op')
  })
})

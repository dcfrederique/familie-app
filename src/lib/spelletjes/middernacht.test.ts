import { describe, expect, it } from 'vitest'
import { middernachtInstellingen, type MiddernachtNiveau } from '../../data/middernacht.ts'
import {
  buren, herstart, maakPuzzel, nieuwBord, nieuwSpel, opgelost, oplossing, par, pluimen, tik, tikSpel, tipVakje, volgendeRonde,
  type MiddernachtSpel,
} from './middernacht.ts'

/** Vast toeval, zodat de tests elke keer hetzelfde doen. */
function zaad(s: number) {
  return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

describe('Middernachtlampjes', () => {
  it('een tik wisselt het lampje en zijn buren (midden, hoek en rand)', () => {
    expect(buren(3, 'plus', 4).sort()).toEqual([1, 3, 4, 5, 7])
    expect(buren(3, 'plus', 0).sort()).toEqual([0, 1, 3])
    expect(buren(3, 'plus', 1).sort()).toEqual([0, 1, 2, 4])
    const b = tik(nieuwBord(3, 'plus'), 4)
    expect(b.aan.map((a) => (a ? 1 : 0)).join('')).toBe('101000101')
  })

  it('de kruisvorm wisselt het lampje en de vier schuine buren', () => {
    expect(buren(4, 'kruis', 5).sort((a, b) => a - b)).toEqual([0, 2, 5, 8, 10])
    expect(buren(4, 'kruis', 0).sort((a, b) => a - b)).toEqual([0, 5])
  })

  it('tweemaal dezelfde tik is niets gedaan', () => {
    for (const regel of ['plus', 'kruis'] as const) {
      const b = nieuwBord(5, regel)
      expect(tik(tik(b, 7), 7).aan).toEqual(b.aan)
    }
  })

  it('kapotte lampjes wisselen nooit en hoeven niet te branden', () => {
    const b = tik(nieuwBord(3, 'plus', [1]), 4)
    expect(b.aan[1]).toBe(true)
    expect(b.aan[4]).toBe(false)
    const klaar = tik(b, 4)
    expect(opgelost(klaar)).toBe(true)
    const donker = { ...klaar, aan: klaar.aan.map((a, v) => (v === 1 ? false : a)) }
    expect(opgelost(donker)).toBe(true)
  })

  it('par klopt met een bekende puzzel', () => {
    expect(par(tik(nieuwBord(3, 'plus'), 4))).toBe(1)
    expect(par(nieuwBord(5, 'plus'))).toBe(0)
    expect(oplossing(nieuwBord(5, 'plus'))).toEqual([])
  })

  it('elke gemaakte puzzel is oplosbaar met de kortste oplossing, en par is nooit meer dan het aantal gemaakte tikken', () => {
    for (const niveau of ['makkelijk', 'middel', 'moeilijk'] as MiddernachtNiveau[]) {
      for (const ronde of middernachtInstellingen[niveau].rondes) {
        for (let z = 1; z <= 6; z++) {
          const p = maakPuzzel(ronde, zaad(z * 31 + ronde.n))
          expect(opgelost(p.bord)).toBe(false)
          const o = oplossing(p.bord)
          expect(o).not.toBeNull()
          let b = p.bord
          for (const v of o!) b = tik(b, v)
          expect(opgelost(b)).toBe(true)
          expect(o!.length).toBe(p.par)
          expect(p.par).toBeLessThanOrEqual(ronde.tikken)
          expect(p.par).toBeGreaterThanOrEqual(ronde.minPar)
        }
      }
    }
  })

  it('de Tip hoort bij de kortste oplossing en verkleint par', () => {
    const p = maakPuzzel(middernachtInstellingen.middel.rondes[0], zaad(5))
    const v = tipVakje(p.bord, zaad(2))!
    expect(oplossing(p.bord)!).toContain(v)
    expect(par(tik(p.bord, v))).toBe(p.par - 1)
    expect(tipVakje(nieuwBord(4, 'plus'))).toBeNull()
  })

  it('pluimen: 3 in het kortste aantal, 2 tot twee extra, 1 tot vijf extra, daarna 0', () => {
    expect([pluimen(8, 8), pluimen(9, 8), pluimen(10, 8), pluimen(11, 8), pluimen(13, 8), pluimen(14, 8)]).toEqual([3, 2, 2, 1, 1, 0])
  })

  it('een heel spel: tikken tellen mee, herstart zet de puzzel terug, een oplossing geeft pluimen en de volgende ronde', () => {
    let s: MiddernachtSpel = nieuwSpel('moeilijk', zaad(9))
    const rondes = middernachtInstellingen.moeilijk.rondes
    for (let r = 0; r < rondes.length; r++) {
      expect(s.ronde).toBe(r)
      expect(s.bord.n).toBe(rondes[r].n)
      s = tikSpel(s, 0)
      expect(s.tikken).toBe(1)
      s = herstart(s)
      expect(s.tikken).toBe(0)
      expect(s.bord).toEqual(s.start)
      for (const v of oplossing(s.bord)!) s = tikSpel(s, v)
      expect(s.opgelost).toBe(true)
      expect(s.pluimen[r]).toBe(3)
      s = volgendeRonde(s, zaad(r + 40))
    }
    expect(s.klaar).toBe(true)
    expect(s.pluimen).toEqual([3, 3, 3])
  })

  it('moeilijk is merkbaar zwaarder dan middel en makkelijk', () => {
    const i = middernachtInstellingen
    const gem = (n: MiddernachtNiveau, f: (r: (typeof i)['makkelijk']['rondes'][number]) => number) => i[n].rondes.reduce((a, r) => a + f(r), 0) / i[n].rondes.length
    expect(gem('moeilijk', (r) => r.n)).toBeGreaterThan(gem('middel', (r) => r.n))
    expect(gem('middel', (r) => r.n)).toBeGreaterThan(gem('makkelijk', (r) => r.n))
    expect(gem('moeilijk', (r) => r.minPar)).toBeGreaterThan(gem('middel', (r) => r.minPar))
    expect(i.moeilijk.rondes.length).toBeGreaterThan(i.middel.rondes.length)
    expect(i.moeilijk.rondes.some((r) => r.regel === 'kruis')).toBe(true)
    expect(i.moeilijk.rondes.some((r) => r.kapot > 0)).toBe(true)
    expect(i.moeilijk.tips).toBe(0)
    expect(i.moeilijk.hulp).toBe(false)
    expect(i.moeilijk.pluimen).toBe(true)
    expect(i.middel.tips).toBeGreaterThan(0)
    expect(i.makkelijk.hulp).toBe(true)
    // Makkelijk is in twee tikken op te lossen.
    expect(par(maakPuzzel(i.makkelijk.rondes[0], zaad(3)).bord)).toBeLessThanOrEqual(2)
  })
})

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { GezondheidProfiel, Maaltijd } from './bron/types.ts'
import { dieetAdvies, menuTips, tempoAntwoord, weekOpmerkingen } from './dieet.ts'

const profiel = (p: Partial<GezondheidProfiel> = {}): GezondheidProfiel =>
  ({ geboortedatum: '1987-01-01', lengte_cm: 170, doelgewicht_kg: 68, geslacht: 'vrouw', activiteit: 'gewoon', ...p })
const weeg = (kg: number, dag = '2027-01-02') => [{ id: dag, dag, gewicht_kg: kg }]
const avond = (dag: string, gerecht: string): Maaltijd => ({ dag, moment: 'avond', gerecht, prentje: null })

describe('dieetassistent', () => {
  beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2027-01-02T12:00')) })
  afterEach(() => { vi.useRealTimers() })

  it('rekent met Mifflin-St Jeor en hoogstens 500 kcal minder', () => {
    // 10 x 80 + 6,25 x 170 - 5 x 40 - 161 = 1501,5; x 1,6 = 2402
    const a = dieetAdvies(profiel(), weeg(80))
    expect(a).toMatchObject({ soort: 'advies', richting: 'afvallen', rust: 1500, verbruik: 2400, streef: 1950 })
    if (a.soort === 'advies') {
      expect(a.kgPerWeek).toBeLessThanOrEqual(0.5)
      expect(a.weken).toBe(Math.ceil(12 / a.kgPerWeek))
    }
  })

  it('gaat nooit onder het verbruik in rust of de ondergrens', () => {
    for (const geslacht of ['vrouw', 'man'] as const) for (const kg of [60, 75, 95, 130]) for (const lengte_cm of [150, 165, 185]) {
      const p = profiel({ geslacht, lengte_cm, activiteit: 'weinig', doelgewicht_kg: kg - 2, geboortedatum: '1957-01-01' })
      const a = dieetAdvies(p, weeg(kg))
      if (a.soort !== 'advies') continue
      expect(a.streef).toBeGreaterThanOrEqual(geslacht === 'man' ? 1500 : 1200)
      expect(a.streef).toBeGreaterThanOrEqual(a.rust - 25)
    }
  })

  it('geeft geen vermageradvies bij ondergewicht, een te laag doel of onder 18', () => {
    expect(dieetAdvies(profiel({ doelgewicht_kg: 48 }), weeg(50))).toEqual({ soort: 'geen', reden: 'ondergewicht' })
    expect(dieetAdvies(profiel({ doelgewicht_kg: 50 }), weeg(65))).toEqual({ soort: 'geen', reden: 'doel_te_laag' })
    expect(dieetAdvies(profiel({ geboortedatum: '2012-01-01' }), weeg(65))).toEqual({ soort: 'geen', reden: 'minderjarig' })
    expect(dieetAdvies(profiel({ doelgewicht_kg: 58 }), weeg(50))).toMatchObject({ richting: 'aankomen' })
  })

  it('zegt wat er nog ontbreekt, en houdt je gewicht zonder doel gelijk', () => {
    expect(dieetAdvies(null, [])).toEqual({ soort: 'onvolledig', ontbreekt: ['geboortedatum', 'lengte', 'geslacht', 'activiteit', 'weging'] })
    expect(dieetAdvies(profiel({ geslacht: null }), weeg(70))).toEqual({ soort: 'onvolledig', ontbreekt: ['geslacht'] })
    expect(dieetAdvies(profiel({ doelgewicht_kg: null }), weeg(70))).toMatchObject({ richting: 'behouden', weken: null, kgPerWeek: 0 })
  })

  it('beoordeelt het tempo van de laatste maand', () => {
    const na = (kg: number) => [...weeg(80, '2026-12-01'), ...weeg(kg)]
    const tekst = (kg: number) => tempoAntwoord(dieetAdvies(profiel(), na(kg)), na(kg), '2027-01-02').join(' ')
    expect(tekst(78)).toContain('goed tempo')
    expect(tekst(80)).toContain('traag')
    expect(tekst(74)).toContain('huisarts')
    expect(tempoAntwoord(dieetAdvies(profiel(), weeg(80)), weeg(80), '2027-01-02')[0]).toContain('weet ik nog niet')
  })

  it('geeft een tip per avond en kijkt naar de hele week', () => {
    const tips = menuTips([avond('2027-01-04', 'Pizza'), avond('2027-01-02', 'Frietjes met stoofvlees'), avond('2027-01-03', 'Hamburger'),
      avond('2027-01-05', 'Tomatensoep'), { ...avond('2027-01-02', 'Boterhammen'), moment: 'middag' }])
    expect(tips.map((t) => t.prentje)).toEqual(['frietjes', 'hamburger', 'pizza', 'soep'])
    expect(weekOpmerkingen(tips)).toHaveLength(2)
    expect(weekOpmerkingen(tips.slice(0, 3))).toEqual([])
  })
})

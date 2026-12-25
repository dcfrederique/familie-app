import { describe, expect, it } from 'vitest'
import { blokBladen, blokUiterlijk } from '../../data/blokfiguur.ts'
import { basisFiguurtje, categorieen, haarKleuren, huidKleuren, kledingKleuren } from '../../data/figuurtje.ts'
import { isHuid, isRood, maskerVan, rgb, vastAan, verf, type Punten, type Rgb } from './kleuren.ts'

const basis = basisFiguurtje('blauw')

describe('Het geschilderde figuurtje volgt de keuze van het kind', () => {
  it('neemt kleuren, haar, hoed en shirt over', () => {
    const u = blokUiterlijk({ ...basis, huid: 'bruin', haar: 'krullen', haarKleur: 'zwart', shirt: 'dino', shirtKleur: 'groen', broek: 'short', extra: 'cape' })
    expect(u).toMatchObject({ huid: huidKleuren.bruin, haarKleur: haarKleuren.zwart, shirtKleur: kledingKleuren.groen, blootsvoets: false, ontbreekt: [] })
    expect(blokUiterlijk({ ...basis, hoofd: 'kroon' }).hoofd).not.toEqual(blokUiterlijk(basis).hoofd)
  })
  it('elk stuk uit de kleerkast geeft een figuurtje, ook als het nog niet geschilderd is', () => {
    for (const c of categorieen) for (const s of c.stukken) {
      const u = blokUiterlijk({ ...basis, [c.id]: s.id })
      expect(u.hoofd.stuk).toHaveLength(8)
      expect(u.shirt.stuk).toHaveLength(8)
    }
    // wat vanaf het begin gratis is, moet geschilderd zijn: elk kind kan het meteen dragen
    for (const c of categorieen) for (const s of c.stukken) if (!s.prijs) expect(blokUiterlijk({ ...basis, [c.id]: s.id }).ontbreekt).toEqual([])
    // zonder tekening van de hoed zie je het eigen haar
    const u = blokUiterlijk({ ...basis, haar: 'lang', hoofd: 'bestaat-niet' })
    expect(u.hoofd).toEqual(blokUiterlijk({ ...basis, haar: 'lang' }).hoofd)
    expect(u.ontbreekt).toEqual(['hoofd:bestaat-niet'])
  })
})

describe('Bladen laden', () => {
  it('laadt alleen wat het kind nodig heeft', () => {
    expect(blokBladen(basis)).not.toContain('truien2')
    expect(blokBladen({ ...basis, shirt: 'streep', hoofd: 'muts', extra: 'toverstaf' })).toEqual(expect.arrayContaining(['truien2', 'hoofden2', 'handen']))
  })
})

describe('Omkleuren', () => {
  const vlak = (...kleuren: Rgb[]): Punten => ({ width: kleuren.length, height: 1, data: new Uint8ClampedArray(kleuren.flatMap((k) => [...k, 255])) })
  const geel: Rgb = [250, 185, 50], lijn: Rgb = [45, 20, 30]
  it('kleurt de huid en laat de donkere lijn staan', () => {
    const p = vlak(geel, geel, lijn)
    verf(p, maskerVan(p, () => true), rgb('#3366CC'))
    expect(p.data[2]).toBeGreaterThan(p.data[0])
    expect(Array.from(p.data.slice(8, 11))).toEqual(lijn)
  })
  it('laat goud dat niet aan het gezicht vastzit goud', () => {
    const p = vlak(geel, geel, lijn, geel), m = maskerVan(p, isHuid)
    expect([...m]).toEqual([1, 1, 0, 1])
    expect([...vastAan(m, 4, [[0, 0]])]).toEqual([1, 1, 0, 0])
    expect(isRood(210, 40, 45)).toBe(true)
  })
})

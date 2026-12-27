import { describe, expect, it } from 'vitest'
import { deunen, filmStickers, type Deun } from '../../data/filmstudio.ts'
import { figuurtjeVan } from '../../data/figuurtje.ts'
import { kamerStukken } from '../../data/kamers.ts'
import { kleineStukken } from '../../data/kleineStukken.ts'
import { filmLengte, knip, lengte, nieuweFilm, nieuweSticker, nieuwStukje, rek, schuif, verplaats, wiebel } from './film.ts'
import { deunLengte, hoogte } from './muziek.ts'
import { geheugenOpslag } from './opslag.ts'

describe('de film', () => {
  it('knipt aan beide kanten en laat altijd iets over', () => {
    const s = nieuwStukje(10, '')
    expect(knip(s, 'van', 3)).toMatchObject({ van: 3, tot: 10, duur: 10 })
    expect(knip(s, 'van', -2).van).toBe(0); expect(knip(s, 'van', 99).van).toBe(9)
    expect(knip(s, 'tot', 99).tot).toBe(10); expect(knip(knip(s, 'van', 4), 'tot', 0)).toMatchObject({ van: 4, tot: 5 })
    const kort = nieuwStukje(.6, '')
    expect(knip(kort, 'van', .5)).toMatchObject({ van: 0, tot: .6 })
  })
  it('telt alleen wat overblijft na het knippen', () => {
    const f = { ...nieuweFilm(), stukjes: [knip(nieuwStukje(10, ''), 'van', 4), nieuwStukje(3, '')] }
    expect(lengte(f.stukjes[0])).toBe(6); expect(filmLengte(f)).toBe(9)
  })
  it('verplaatst een stukje zonder de lijst zelf te veranderen', () => {
    const l = ['a', 'b', 'c']
    expect(verplaats(l, 0, 2)).toEqual(['b', 'c', 'a']); expect(verplaats(l, 2, 0)).toEqual(['c', 'a', 'b']); expect(l).toEqual(['a', 'b', 'c'])
  })
  it('houdt stickers in beeld en leesbaar groot', () => {
    let s = nieuwStukje(5, '')
    for (let i = 0; i < 12; i++) s = { ...s, stickers: [...s.stickers, nieuweSticker(s, i % 2 ? 'pop:x' : 'hart')] }
    expect(new Set(s.stickers.map((x) => x.id)).size).toBe(12)
    for (const x of s.stickers) { expect(x.x).toBeGreaterThan(.2); expect(x.x).toBeLessThan(.8) }
    expect(schuif(s.stickers[0], -1, 4)).toMatchObject({ x: 0, y: 1 }); expect(rek(s.stickers[0], 9, 1)).toMatchObject({ m: 1.3, r: 1 }); expect(rek(s.stickers[0], 0, 0).m).toBe(.12)
    expect(Math.abs(wiebel(s.stickers[0], 1.2))).toBeLessThanOrEqual(.07)
  })
})

describe('stickers en muziek', () => {
  it('heeft een tekening voor elke sticker en elk muziekje', () => {
    for (const n of [...filmStickers.map((s) => s.stuk), ...Object.values(deunen).map((d) => d.stuk)]) expect(n === 'ster' || n in kleineStukken || n in kamerStukken, n).toBe(true)
    expect(figuurtjeVan({ figuurtje: null } as never)).toBeDefined()
  })
  it('heeft muziekjes die netjes in een lus passen', () => {
    for (const d of Object.values(deunen) as Deun[]) {
      expect(d.bas).toHaveLength(d.melodie.length); expect(d.slag).toHaveLength(d.melodie.length); expect(d.slag).toMatch(/^[bt.]+$/)
      expect(deunLengte(d)).toBeGreaterThan(5)
      for (const n of d.melodie) if (n !== null) { expect(hoogte(d, n + 7)).toBeGreaterThan(200); expect(hoogte(d, n + 7)).toBeLessThan(2000) }
    }
    expect(hoogte(deunen.vrolijk, 7)).toBeCloseTo(261.63 * 2)
  })
})

describe('bewaren', () => {
  it('geeft films met hun beelden terug, de nieuwste eerst, en ruimt op', async () => {
    const o = geheugenOpslag(), a = nieuweFilm(), b = { ...nieuweFilm(), gewijzigd: a.gewijzigd + 5 }, s = nieuwStukje(2, ''), blob = new Blob(['x'])
    a.stukjes = [s]
    await o.bewaar(a, { id: s.id, blob }); await o.bewaar(b)
    expect((await o.films()).map((f) => f.id)).toEqual([b.id, a.id]); expect((await o.beelden(a)).get(s.id)).toBe(blob)
    await o.ruimOp({ ...a, stukjes: [] }); expect((await o.beelden(a)).size).toBe(0)
    await o.weg(a.id); expect(await o.films()).toHaveLength(1)
  })
})

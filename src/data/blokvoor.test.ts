import { describe, expect, it } from 'vitest'
import { blokUiterlijk } from './blokfiguur.ts'
import { isGeschilderd, voorBladen, voorStukken, voorUiterlijk } from './blokvoor.ts'
import { kledingmaten } from './kledingmaten.ts'
import { basisFiguurtje, categorieen } from './figuurtje.ts'

const BLAAD = [2048, 1536], basis = basisFiguurtje(null)

describe('het geschilderde figuurtje van voren', () => {
  it('gebruikt alleen stukken die in de kleerkast bestaan', () => {
    for (const [cat, stukken] of Object.entries(voorStukken)) {
      const ids = categorieen.find((c) => c.id === cat)!.stukken.map((s) => s.id)
      for (const id of Object.keys(stukken)) expect(ids, `${cat}:${id}`).toContain(id)
    }
  })
  it('is geschilderd van voren als het ook schuin (Springland) geschilderd is', () => {
    for (const c of categorieen) for (const s of c.stukken) {
      const mist = blokUiterlijk({ ...basis, soort: 'kind', [c.id]: s.id }).ontbreekt
      if (!mist.includes(`${c.id}:${s.id}`)) expect(isGeschilderd(c.id, s.id), `${c.id}:${s.id}`).toBe(true)
    }
  })
  it('legt een losse hoed en opdruk op het eigen haar en een effen shirt', () => {
    const u = voorUiterlijk({ ...basis, haar: 'staartjes', hoofd: 'mijter', shirt: 'paddenstoel', extra: 'lampion' })
    expect(u.hoofd).toBe(voorStukken.haar.staartjes)
    expect(u.shirt).toBe(voorStukken.shirt.tshirt)
    expect([u.hoed?.blad, u.opdruk?.blad, u.ding?.[0]]).toEqual(['kleed-hoofd-mijter', 'kleed-shirt-paddenstoel', 'kleed-extra-lampion'])
    expect(voorUiterlijk({ ...basis, hoofd: 'bestaat-niet' }).hoed).toBeUndefined()
  })
  it('heeft elk stuk van de kleerkast geschilderd, met een tekening erbij', () => {
    for (const c of categorieen) for (const s of c.stukken) expect(isGeschilderd(c.id, s.id), `${c.id}:${s.id}`).toBe(true)
    const tekeningen = Object.keys(import.meta.glob('../assets/kleren/*.webp')).map((p) => p.replace(/^.*\/|\.webp$/g, '')).sort()
    expect(Object.keys(kledingmaten).sort()).toEqual(tekeningen)
  })
  it('geeft een andere soort een eigen kop en kleuren, met de eigen spullen van het kind', () => {
    const u = voorUiterlijk({ ...basis, soort: 'kat', hoofd: 'pet', extra: 'cape' })
    expect(u.hoed?.blad).toBe('kleed-kop-kat')
    expect(u.cape?.[0]).toBe('delen2voor')
    expect(voorUiterlijk({ ...basis, soort: 'kat' }).cape?.[0]).toBe('kleed-rug-kat')
    const zij = blokUiterlijk({ ...basis, soort: 'kat' })
    expect([zij.ontbreekt, zij.cape?.[0]]).toEqual([[], 'kleed-rugzij-kat'])
  })
  it('blijft met elke uitsnede binnen het blad', () => {
    for (const c of categorieen) for (const s of c.stukken) {
      const u = voorUiterlijk({ ...basis, [c.id]: s.id })
      for (const [, x, y, b, h] of [u.hoofd.stuk, u.shirt.stuk, u.broek.benen, u.schoen, u.gezicht, ...[u.bril, u.cape, u.ding, u.broek.slab].filter((q) => !!q)]) {
        expect(x >= 0 && y >= 0 && x + b <= BLAAD[0] && y + h <= BLAAD[1], `${c.id}:${s.id}`).toBe(true)
      }
      expect(voorBladen({ ...basis, [c.id]: s.id })).toContain('blokvoor')
    }
  })
})

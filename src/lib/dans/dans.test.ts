import { describe, expect, it } from 'vitest'
import { allePasjes, niveaus, pasjes, RUST } from './pasjes.ts'
import { maakDans, maakReeks } from './reeks.ts'

const vast = () => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647 }

describe('dansvloer', () => {
  it('doet nooit twee keer hetzelfde pasje na elkaar en gebruikt alleen pasjes van het niveau', () => {
    for (const n of Object.values(niveaus)) {
      const r = maakReeks(n.pasjes, 200, vast())
      expect(r.every((p, i) => n.pasjes.includes(p) && p !== r[i - 1])).toBe(true)
      expect(new Set(r).size).toBe(n.pasjes.length)
    }
  })
  it('wordt elke ronde één pasje langer tot het dansje klaar is', () => {
    const n = niveaus.klein, d = maakDans(n, 0, vast()), uit: string[] = []
    for (let ronde = n.begin; ronde <= n.doel; ronde++) {
      expect(d.lengte).toBe(ronde)
      for (let i = 0; i < ronde; i++) uit.push(d.tik(d.reeks[i]))
    }
    expect(uit.filter((u) => u === 'ronde')).toHaveLength(n.doel - n.begin)
    expect(uit.at(-1)).toBe('klaar')
  })
  it('begint na een misser dezelfde ronde opnieuw en neemt niets af', () => {
    const d = maakDans(niveaus.midden, 0, vast()), mis = niveaus.midden.pasjes.find((p) => p !== d.reeks[1])!
    expect(d.tik(d.reeks[0])).toBe('goed')
    expect(d.tik(mis)).toBe('fout')
    expect([d.plek, d.lengte, d.fouten]).toEqual([0, 2, 1])
    d.tik(d.reeks[0]); expect(d.tik(d.reeks[1])).toBe('ronde')
    expect(d.fouten).toBe(0)
  })
  it('maakt elk volgend dansje langer, tot een grens', () => {
    const n = niveaus.klein
    expect(maakDans(n, 1).reeks).toHaveLength(n.doel + 1)
    expect(maakDans(n, 50).reeks).toHaveLength(n.langst)
  })
  it('elk pasje begint en eindigt bijna in rust, zodat pasjes op elkaar aansluiten', () => {
    for (const id of allePasjes) for (const p of [0, 1]) {
      const h = { ...RUST, ...pasjes[id].beweeg(p) }
      expect(Math.abs(h.op) + Math.abs(h.heup), id).toBeLessThan(.01)
      expect(h.tol % 1, id).toBeCloseTo(0)
      expect(Math.abs(h.lx - RUST.lx) + Math.abs(h.rx - RUST.rx), id).toBeLessThan(.01)
    }
  })
})

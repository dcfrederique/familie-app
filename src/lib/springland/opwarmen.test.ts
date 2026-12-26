import { afterEach, describe, expect, it, vi } from 'vitest'
import { maakTraagmeter, opwarmen, stappen } from './opwarmen.ts'

afterEach(() => vi.unstubAllGlobals())
/** Speelt beelden af die elk `duur()` milliseconden kosten. */
function tablet(duur: () => number) {
  let nu = 0
  vi.stubGlobal('performance', { now: () => nu })
  vi.stubGlobal('requestAnimationFrame', (f: (t: number) => void) => { queueMicrotask(() => { nu += duur(); f(nu) }); return 1 })
  return () => nu
}

describe('Opwarmen', () => {
  it('laat een vlotte tablet op volle scherpte', async () => {
    tablet(() => 16.7)
    const minder = vi.fn(() => true)
    await opwarmen(() => {}, minder, () => false)
    expect(minder).not.toHaveBeenCalled()
  })
  it('verlaagt de scherpte van een trage tablet voor het spel begint', async () => {
    let stap = 0
    const klok = tablet(() => [50, 33, 25, 16.7][Math.min(stap, 3)])
    await opwarmen(() => {}, () => { if (stap >= 3) return false; stap++; return true }, () => false)
    expect(stap).toBeGreaterThanOrEqual(2)
    expect(klok()).toBeLessThan(1600)
  })
  it('blijft niet hangen als het nooit vlot wordt', async () => {
    const klok = tablet(() => 120)
    await opwarmen(() => {}, () => true, () => false)
    expect(klok()).toBeLessThan(1700)
  })
  it('kiest meer stappen naarmate het trager gaat, en een losse hapering telt niet', () => {
    expect([16, 30, 50, 100].map(stappen)).toEqual([0, 1, 2, 3])
    const meter = maakTraagmeter()
    expect(meter(.05)).toBe(false)
    expect(Array.from({ length: 30 }, () => meter(.05)).some(Boolean)).toBe(true)
  })
})

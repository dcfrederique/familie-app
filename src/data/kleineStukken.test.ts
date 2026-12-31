import { describe, expect, it } from 'vitest'
import { redenStukken, spelStukken, wensStukken, zelfStukken } from './kleineStukken.ts'
import dingen from '../../scripts/schilder/dingen.js?raw'
import { spelMenu } from './spelletjes.ts'
import { wensPrenten } from './verlanglijst.ts'

describe('geschilderde stukken', () => {
  it('heeft dezelfde volgorde als het blad (scripts/schilder/dingen.js)', () => {
    const opBlad = [...dingen.slice(dingen.indexOf('const DING')).matchAll(/^ {2}(\w+)(?:\(v\)|:)/gm)].map((m) => m[1])
    expect(zelfStukken).toEqual(opBlad)
  })
  it('geeft elk spelletje en elke wens een geschilderd voorwerp', () => {
    expect(spelMenu.filter((s) => !spelStukken[s.sleutel]).map((s) => s.sleutel)).toEqual([])
    expect(wensPrenten.filter((w) => !wensStukken[w.sleutel]).map((w) => w.sleutel)).toEqual([])
    expect(Object.keys(redenStukken)).toHaveLength(8)
  })
})

import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { categorieen, figuurtjeVan } from './figuurtje.ts'
import { isNieuwjaar, metCadeaus, nieuwjaarDagen, nieuwjaarPakje, nieuwjaarStukken } from './nieuwjaar.ts'

describe('nieuwjaarscadeau', () => {
  it('is er alleen van 1 tot en met 6 januari 2027', () => {
    expect(['2026-12-31', '2027-01-01', '2027-01-06', '2027-01-07', '2028-01-01'].map(isNieuwjaar)).toEqual([false, true, true, false, false])
  })

  it('geeft stukken die bestaan, ook voor wie niet leest, en altijd minstens de glinsterjas', () => {
    for (const s of nieuwjaarStukken) {
      const [soort, sleutel] = s.split(':'), c = categorieen.find((x) => x.id === soort)
      expect(c?.prenten, s).toBe(true)
      expect(c?.stukken.find((x) => x.id === sleutel)?.prenten, s).toBe(true)
    }
    expect(nieuwjaarPakje()).toContain('shirt:glinsterjas')
  })

  it('trekt alleen de cadeaus aan', () => {
    const standaardFiguurtje = figuurtjeVan({ figuurtje: null, thema: null })
    expect(metCadeaus(standaardFiguurtje, ['shirt:glinsterjas'])).toEqual({ ...standaardFiguurtje, shirt: 'glinsterjas' })
  })

  it('heeft dezelfde dagen en stukken als de server', () => {
    const sql = readFileSync('supabase/migrations/20270101000100_nieuwjaarscadeau.sql', 'utf8')
    expect(sql).toContain(`'${nieuwjaarDagen.van}' and date '${nieuwjaarDagen.tot}'`)
    for (const s of nieuwjaarStukken) expect(sql).toContain(`'${s}'`)
  })
})

import { describe, expect, it } from 'vitest'
import { oefenNiveaus, oefenSoorten, vraagstukken, type OefenNiveau, type OefenSoort } from '../../data/oefening.ts'
import { dagToeval, maakPlan, nieuweTrappen, sleutelVanSom, trapVan, vragenVan, type Terugkomer } from './plan.ts'
import { klokTekst, leesbaar, nieuweSleutel, rekenTip, vraagUit } from './vragen.ts'

const rnd = dagToeval('test')

describe('vragen', () => {
  it('elke soort op elke trap geeft een geldige vraag die uit haar sleutel terugkomt', () => {
    for (const [soort, { trappen }] of Object.entries(oefenSoorten)) for (let trap = 1; trap <= trappen; trap++) for (let i = 0; i < 150; i++) {
      const sleutel = nieuweSleutel(soort as OefenSoort, trap, rnd), v = vraagUit(sleutel, rnd)
      expect(v, sleutel).not.toBeNull()
      expect(v!.tip, sleutel).not.toMatch(/NaN|undefined/)
      expect(sleutel.length).toBeLessThanOrEqual(60)
      if (v!.keuzes) {
        expect(v!.keuzes, sleutel).toContain(v!.antwoord)
        expect(new Set(v!.keuzes).size, sleutel).toBe(soort === 'meer' ? 2 : 3)
      } else expect(v!.antwoord, sleutel).toMatch(/^\d{1,4}$/)
      expect(vraagUit(sleutel)!.antwoord).toBe(v!.antwoord)
      expect(leesbaar(sleutel)).not.toContain('undefined')
    }
  })
  it('rekent juist', () => {
    const goed = (s: string) => vraagUit(s)?.antwoord
    expect([goed('tafels:7 × 8'), goed('tafels:56 ÷ 7'), goed('tafels:7 × ? = 56'), goed('tot1000:468 + 275'), goed('rest:17 ÷ 5'), goed('tot10:2 + 3 + 4')]).toEqual(['56', '8', '8', '743', '2', '9'])
    expect([goed('geld:terug,635,1000'), goed('geld:tel,200,100,50'), goed('maten:3,50,m,cm'), goed('breuken:3,4,20'), goed('breuken:3,4,0'), goed('splitsen:8,5')]).toEqual(['€ 3,65', '€ 3,50', '350', '15', '3/4', '3'])
    expect(goed('vraagstuk:markt,4,3,20')).toBe('8')
  })
  it('een vreemde sleutel geeft geen vraag', () => {
    for (const s of ['', 'x', 'tafels:', 'tafels:7 × x', 'klok:13,70', 'vraagstuk:toString,1,2', 'rest:10 ÷ 5', 'tot20:3 − 9', 'tafels:7 ÷ 0']) expect(vraagUit(s), s).toBeNull()
  })
  it('zegt de klok zoals in Vlaanderen', () => {
    expect([klokTekst(3, 0), klokTekst(3, 15), klokTekst(3, 25), klokTekst(3, 30), klokTekst(3, 35), klokTekst(3, 40), klokTekst(12, 45)])
      .toEqual(['3 uur', 'kwart over 3', '5 voor half 4', 'half 4', '5 over half 4', '20 voor 4', 'kwart voor 1'])
  })
  it('geeft tips met de tussenstap', () => {
    expect(rekenTip([8, '+', 5])).toBe('Eerst naar 10: 8 + 2. Dan nog + 3.')
    expect(rekenTip([13, '−', 5])).toBe('Eerst naar 10: 13 − 3. Dan nog − 2.')
    expect(rekenTip([7, '×', 8])).toBe('5 × 8 = 40 en 2 × 8 = 16. Samen?')
    expect(rekenTip([468, '+', 275])).toBe('468 + 200 = 668, 668 + 70 = 738, en dan nog + 5.')
  })
  it('een tip verklapt het antwoord van een som niet', () => {
    for (const soort of ['tafels', 'groot', 'tot1000', 'tot100', 'tot20'] as OefenSoort[]) for (let i = 0; i < 200; i++) {
      const v = vraagUit(nieuweSleutel(soort, 1 + i % oefenSoorten[soort].trappen, rnd))!
      expect(v.tip.split(/[^\d=]+/).join(' '), `${v.tekst} | ${v.tip}`).not.toMatch(new RegExp(`= ${v.antwoord}$`))
    }
  })
  it('elke trap heeft vraagstukken', () => { for (const t of [1, 2, 3]) expect(Object.values(vraagstukken).some((v) => v.trap === t)).toBe(true) })
})

describe('plan', () => {
  const leeg = { uit: [], trappen: {}, fouten: [], dag: '2027-01-04' }
  it('geeft elk leerjaar het juiste aantal verschillende vragen, en dezelfde dag dezelfde', () => {
    for (const niveau of Object.keys(oefenNiveaus) as OefenNiveau[]) {
      const a = maakPlan({ ...leeg, niveau }, dagToeval('k|d')), b = maakPlan({ ...leeg, niveau }, dagToeval('k|d'))
      expect(a).toEqual(b)
      expect(new Set(a.map((v) => v.sleutel)).size).toBe(oefenNiveaus[niveau].vragen)
      expect(vragenVan(a, rnd)).toHaveLength(a.length)
      expect(maakPlan({ ...leeg, niveau }, dagToeval('k|e'))).not.toEqual(a)
    }
  })
  it('laat terugkomen wat fout ging, maar pas op zijn dag en hoogstens de helft', () => {
    const fout = (sleutel: string, terug_op: string): Terugkomer => ({ sleutel, doos: 0, terug_op })
    const p = maakPlan({ ...leeg, niveau: 'derde', fouten: [fout('tafels:7 × 8', '2027-01-04'), fout('tafels:6 × 9', '2027-01-05'), fout('weg:1', '2027-01-01')] }, rnd)
    expect(p.filter((v) => v.herhaling).map((v) => v.sleutel)).toEqual(['tafels:7 × 8'])
    const veel = Array.from({ length: 9 }, (_, i) => fout(`tafels:7 × ${i + 2}`, '2027-01-01'))
    expect(maakPlan({ ...leeg, niveau: 'derde', fouten: veel }, rnd).filter((v) => v.herhaling)).toHaveLength(5)
  })
  it('slaat over wat een ouder uitzette', () => {
    const p = maakPlan({ ...leeg, niveau: 'derde', uit: ['klok', 'geld'], fouten: [{ sleutel: 'klok:3,15', doos: 0, terug_op: '2027-01-01' }] }, rnd)
    expect(p.some((v) => /^(klok|geld)/.test(v.sleutel))).toBe(false)
  })
  it('klimt na drie keer goed, zakt na drie fouten en blijft binnen het leerjaar', () => {
    const a = (trap: number, goed: boolean) => ({ sleutel: 'tafels:7 × 8', trap, goed })
    expect(trapVan({}, 'tafels', 'derde')).toBe(2)
    expect(nieuweTrappen({}, [a(2, true), a(2, true), a(2, true)], 'derde').tafels).toEqual({ trap: 3, reeks: [] })
    expect(nieuweTrappen({}, [a(2, false), a(2, false), a(2, false)], 'derde').tafels).toEqual({ trap: 1, reeks: [] })
    expect(nieuweTrappen({ tafels: { trap: 3, reeks: [true, true] } }, [a(3, true)], 'derde').tafels!.trap).toBe(3)
    expect(nieuweTrappen({}, [a(0, true)], 'derde')).toEqual({})
  })
  it('neemt sommen uit Rekenen over', () => {
    expect(sleutelVanSom({ vraag: '42 ÷ 6', antwoord: 7 }, 'tafels')).toBe('tafels:42 ÷ 6')
    expect(sleutelVanSom({ vraag: 'Hoeveel ballen?', antwoord: 7, ballen: 7 }, 'tellen')).toBe('tellen:7')
  })
})

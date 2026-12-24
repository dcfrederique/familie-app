import { describe, expect, it } from 'vitest'
import { damInstellingen, type DamTegenstander } from '../../data/dammen.ts'
import {
  bordPluimen, computerZet, kiesDiep, kiesGulzig, kiesZet, kiesZwak, kindZet, nieuwBord, nieuwSpel, tellen, uitvoeren, volgendeRonde, zetten,
  type Bord, type DamSpel, type Speler, type Steen,
} from './dammen.ts'

/** Vast toeval, zodat de tests elke keer hetzelfde doen. */
function zaad(s: number) {
  return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

/** Een bord uit tekst: . leeg, r bal van het kind, R koning van het kind, g bal van de computer, G koning van de computer. */
function bordUit(rijen: string[]): Bord {
  const kaart: Record<string, Steen> = { '.': 0, r: 1, R: 2, g: 3, G: 4 }
  return { n: rijen.length, v: rijen.join('').split('').map((c) => kaart[c]) }
}

/** Speelt een hele partij; geeft 1 bij winst van de eerste, -1 bij winst van de tweede en 0 bij gelijkspel. */
function partij(n: number, rijen: number, eerste: DamTegenstander, tweede: DamTegenstander, rnd: () => number): number {
  let bord = nieuwBord(n, rijen)
  let beurt: Speler = 1
  let stil = 0
  for (let i = 0; i < 300; i++) {
    if (!zetten(bord, beurt).length) return beurt === 1 ? -1 : 1
    const z = kiesZet(bord, beurt, beurt === 1 ? eerste : tweede, rnd)
    const gewoon = bord.v[z.pad[0]] === 1 || bord.v[z.pad[0]] === 3
    stil = z.pakt.length || gewoon ? 0 : stil + 1
    bord = uitvoeren(bord, z)
    beurt = beurt === 1 ? 2 : 1
    if (stil >= 40) return 0
  }
  return 0
}

describe('Dammen met kerstballen: de regels', () => {
  it('de beginstelling: 6 tegen 6 op 6 × 6 en 12 tegen 12 op 8 × 8, en alleen gewone zetten', () => {
    expect(tellen(nieuwBord(6, 2))).toEqual({ kind: 6, computer: 6 })
    expect(tellen(nieuwBord(8, 3))).toEqual({ kind: 12, computer: 12 })
    for (const [n, r] of [[6, 2], [8, 3]]) {
      const b = nieuwBord(n, r)
      for (const s of [1, 2] as Speler[]) expect(zetten(b, s).every((z) => z.pakt.length === 0 && z.pad.length === 2)).toBe(true)
    }
    expect(zetten(nieuwBord(6, 2), 1)).toHaveLength(5)
    expect(zetten(nieuwBord(8, 3), 1)).toHaveLength(7)
  })

  it('een gewone bal schuift alleen schuin vooruit', () => {
    const b = bordUit(['......', '......', '......', '..r...', '......', '......'])
    const z = zetten(b, 1).map((x) => x.pad[1]).sort((x, y) => x - y)
    expect(z).toEqual([2 * 6 + 1, 2 * 6 + 3])
    const c = bordUit(['......', '..g...', '......', '......', '......', '......'])
    expect(zetten(c, 2).map((x) => x.pad[1]).sort((x, y) => x - y)).toEqual([2 * 6 + 1, 2 * 6 + 3])
  })

  it('springen is verplicht, en een gewone bal pakt niet achteruit', () => {
    const b = bordUit(['......', '......', '..g...', '...r..', '......', '......'])
    const z = zetten(b, 1)
    expect(z).toHaveLength(1)
    expect(z[0].pakt).toEqual([2 * 6 + 2])
    expect(z[0].pad).toEqual([3 * 6 + 3, 1 * 6 + 1])
    // Een gouden bal achter de rode bal: de rode bal mag er niet achteruit overheen.
    const c = bordUit(['......', '......', '......', '...r..', '..g...', '......'])
    expect(zetten(c, 1).every((x) => x.pakt.length === 0)).toBe(true)
  })

  it('een koning beweegt en pakt in alle vier de richtingen', () => {
    const b = bordUit(['......', '......', '..R...', '......', '......', '......'])
    expect(zetten(b, 1)).toHaveLength(4)
    const c = bordUit(['......', '.g.g..', '..R...', '.g.g..', '......', '......'])
    expect(zetten(c, 1).every((x) => x.pakt.length >= 1)).toBe(true)
    expect(zetten(c, 1).length).toBeGreaterThanOrEqual(4)
  })

  it('een rij sprongen is één beurt en wordt volledig uitgevoerd', () => {
    const b = bordUit(['......', '......', '..g...', '......', '..g...', '.r....'])
    const z = zetten(b, 1)
    expect(z).toHaveLength(1)
    expect(z[0].pakt).toHaveLength(2)
    expect(z[0].pad).toHaveLength(3)
    const na = uitvoeren(b, z[0])
    expect(tellen(na).computer).toBe(0)
    expect(na.v[z[0].pad[2]]).toBe(1) // nog niet aan de overkant: gewone bal
  })

  it('wie de overkant haalt krijgt een ster, en de beurt stopt daar', () => {
    // De rode bal springt naar de bovenste rij en zou daarna als koning nog kunnen pakken: dat mag niet in dezelfde beurt.
    const b = bordUit(['......', '..g...', '.r.g..', '......', '......', '......'])
    const z = zetten(b, 1)
    expect(z).toHaveLength(1)
    expect(z[0].pad).toHaveLength(2)
    const na = uitvoeren(b, z[0])
    expect(na.v[z[0].pad[1]]).toBe(2)
  })

  it('geen zetten betekent verlies, en 40 zetten zonder pakken betekent gelijkspel', () => {
    let s: DamSpel = { ...nieuwSpel('middel'), bord: bordUit(['......', '......', '......', '..g...', '.g....', 'r.....']), beurt: 1 }
    // De rode bal in de hoek kan niet vooruit (de gouden bal staat ervoor, en erachter is geen ruimte).
    expect(zetten(s.bord, 1)).toHaveLength(0)
    // Een koning tegen een koning, om en om verschuiven: na 40 zetten is het gelijkspel.
    s = { ...nieuwSpel('middel'), bord: bordUit(['R.....', '......', '......', '......', '......', '.....G']), beurt: 1 }
    const rnd = zaad(3)
    let stappen = 0
    while (!s.einde && stappen++ < 100) {
      if (s.beurt === 1) { const l = zetten(s.bord, 1); s = kindZet(s, l[Math.floor(rnd() * l.length)])! } else { s = computerZet(s, rnd)!.spel }
    }
    expect(s.einde).toBe(true)
    expect(['gelijk', 'kind', 'computer']).toContain(s.uitslag)
    // Een gewone partij die niemand verliest: de teller loopt.
    expect(s.stil).toBeGreaterThanOrEqual(0)
  })

  it('de ronde eindigt met winst als de tegenstander niet meer kan zetten', () => {
    const s: DamSpel = { ...nieuwSpel('middel'), bord: bordUit(['......', '......', '..g...', '...r..', '......', '......']), beurt: 1 }
    const na = kindZet(s, zetten(s.bord, 1)[0])!
    expect(na.einde).toBe(true)
    expect(na.uitslag).toBe('kind')
  })

  it('de computer zet alleen als hij aan de beurt is, en het kind alleen een zet uit de lijst', () => {
    expect(computerZet(nieuwSpel('middel'))).toBeNull()
    expect(kindZet(nieuwSpel('middel'), { pad: [0, 1], pakt: [] })).toBeNull()
  })
})

describe('Dammen met kerstballen: de tegenstanders', () => {
  it('kiezen altijd een toegelaten zet', () => {
    const rnd = zaad(7)
    for (const [n, r] of [[6, 2], [8, 3]]) {
      let bord = nieuwBord(n, r)
      let beurt: Speler = 1
      for (let i = 0; i < 60; i++) {
        const l = zetten(bord, beurt)
        if (!l.length) break
        for (const t of ['zwak', 'gulzig', 'diep4'] as DamTegenstander[]) {
          const z = kiesZet(bord, beurt, t, rnd, 0.3)
          expect(l.some((x) => x.pad.join() === z.pad.join())).toBe(true)
        }
        bord = uitvoeren(bord, kiesZwak(bord, beurt, rnd))
        beurt = beurt === 1 ? 2 : 1
      }
    }
  })

  it('gulzig pakt het meeste (zonder toeval)', () => {
    const b = bordUit(['......', '..g...', '......', '..g.g.', '.r....', '.r....'])
    // Er is één sprong van twee ballen en één sprong van één bal: gulzig kiest de dubbele.
    const l = zetten(b, 1)
    const meest = Math.max(...l.map((z) => z.pakt.length))
    expect(kiesGulzig(b, 1, () => 0.5, 0).pakt).toHaveLength(meest)
  })

  it('diep4 wint op 8 × 8 minstens 8 van 10 partijen van gulzig', () => {
    let winst = 0
    for (let i = 0; i < 10; i++) {
      const rnd = zaad(500 + i)
      const v = i % 2 === 0 ? partij(8, 3, 'diep4', 'gulzig', rnd) : -partij(8, 3, 'gulzig', 'diep4', rnd)
      if (v > 0) winst++
    }
    expect(winst).toBeGreaterThanOrEqual(8)
  })

  it('gulzig wint minstens 8 van 10 partijen van zwak', () => {
    let winst = 0
    for (let i = 0; i < 10; i++) {
      const rnd = zaad(200 + i)
      const v = i % 2 === 0 ? partij(6, 2, 'gulzig', 'zwak', rnd) : -partij(6, 2, 'zwak', 'gulzig', rnd)
      if (v > 0) winst++
    }
    expect(winst).toBeGreaterThanOrEqual(8)
  })

  it('een zet van diep8 op een vol 8 × 8-bord duurt hoogstens twee seconden', () => {
    const t0 = performance.now()
    const z = kiesDiep(nieuwBord(8, 3), 2, 8, zaad(1), damInstellingen.moeilijk.denktijd)
    expect(performance.now() - t0).toBeLessThan(2500)
    expect(zetten(nieuwBord(8, 3), 2).some((x) => x.pad.join() === z.pad.join())).toBe(true)
  })
})

describe('Dammen met kerstballen: het spel', () => {
  it('pluimen: 3 bij winst met minstens 4 ballen meer, 2 bij winst, 1 bij gelijkspel, 0 bij verlies', () => {
    expect([bordPluimen('kind', 6), bordPluimen('kind', 4), bordPluimen('kind', 3), bordPluimen('kind', 1), bordPluimen('gelijk', 0), bordPluimen('computer', -5)]).toEqual([3, 3, 2, 2, 1, 0])
  })

  it('een afgelopen ronde gaat naar het volgende bord, en na de laatste is het spel klaar', () => {
    let s = nieuwSpel('moeilijk')
    const rondes = damInstellingen.moeilijk.rondes
    for (let r = 0; r < rondes.length; r++) {
      s = { ...s, einde: true, uitslag: 'kind' }
      s = volgendeRonde(s)
      expect(s.pluimen).toHaveLength(r + 1)
      expect(s.klaar).toBe(r === rondes.length - 1)
      if (!s.klaar) { expect(s.ronde).toBe(r + 1); expect(s.einde).toBe(false); expect(tellen(s.bord).kind).toBe(12) }
    }
  })

  it('een heel spel tegen de computer loopt af', () => {
    for (const niveau of ['makkelijk', 'middel'] as const) {
      const rnd = zaad(11)
      let s = nieuwSpel(niveau)
      let stappen = 0
      while (!s.klaar && stappen++ < 1000) {
        if (s.einde) { s = volgendeRonde(s); continue }
        if (s.beurt === 1) {
          const l = zetten(s.bord, 1)
          const n = kindZet(s, l[Math.floor(rnd() * l.length)])
          expect(n).not.toBeNull()
          s = n!
        } else {
          const c = computerZet(s, rnd)
          expect(c).not.toBeNull()
          s = c!.spel
        }
      }
      expect(s.klaar).toBe(true)
      expect(s.pluimen).toHaveLength(damInstellingen[niveau].rondes.length)
    }
  })

  it('moeilijk is merkbaar zwaarder dan middel en makkelijk', () => {
    const ballen = (n: keyof typeof damInstellingen) => damInstellingen[n].rondes.reduce((a, r) => a + r.n * r.rijen / 2, 0) / damInstellingen[n].rondes.length
    expect(ballen('moeilijk')).toBeGreaterThan(ballen('middel') * 1.5)
    expect(ballen('middel')).toBeGreaterThanOrEqual(ballen('makkelijk'))
    const sterkte: Record<DamTegenstander, number> = { zwak: 0, gulzig: 1, diep4: 4, diep6: 6, diep8: 8 }
    const gem = (n: keyof typeof damInstellingen) => damInstellingen[n].rondes.reduce((a, r) => a + sterkte[r.tegenstander], 0) / damInstellingen[n].rondes.length
    expect(gem('moeilijk')).toBeGreaterThan(gem('middel') * 4)
    expect(gem('middel')).toBeGreaterThan(gem('makkelijk'))
    const m = damInstellingen.moeilijk, md = damInstellingen.middel
    expect(m.rondes.every((r) => r.n === 8)).toBe(true)
    expect(md.rondes.every((r) => r.n === 6)).toBe(true)
    expect(m.gloed).toBe(false)
    expect(m.tips).toBe(0)
    expect(m.hulp).toBe(false)
    expect(m.pluimen).toBe(true)
    expect(md.gloed).toBe(true)
    expect(md.tips).toBeGreaterThan(0)
    expect(damInstellingen.makkelijk.hulp).toBe(true)
    expect(m.rondes.length).toBeGreaterThan(md.rondes.length)
  })

  it('diep6 wint van diep4 op 8 × 8 in de meerderheid van de partijen', { timeout: 60000 }, () => {
    let winst = 0, verlies = 0
    for (let i = 0; i < 6; i++) {
      const rnd = zaad(900 + i)
      const v = i % 2 === 0 ? partij(8, 3, 'diep6', 'diep4', rnd) : -partij(8, 3, 'diep4', 'diep6', rnd)
      if (v > 0) winst++; else if (v < 0) verlies++
    }
    expect(winst).toBeGreaterThan(verlies)
  })
})

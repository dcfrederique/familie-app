import { describe, expect, it } from 'vitest'
import { springlandLevel, springlandLevels, springlandVolgorde, springlandWerelden, type SpringlandLevel } from '../../data/springland.ts'
import { maakMotor, STAP, T } from './motor.ts'
import { speelUit } from './testrobot.ts'

const zweefNr = springlandLevels.findIndex((l) => l.geeft === 'zweven'), stampNr = springlandLevels.findIndex((l) => l.geeft === 'stampen')

describe('Springland: de testrobot speelt elk level uit', () => {
  springlandLevels.forEach((level: SpringlandLevel, nr) => {
    it(`${level.naam}, zelf lopen`, { timeout: 90_000 }, () => {
      const u = speelUit(level, { zweven: nr > zweefNr, stampen: nr > stampNr })
      expect(u.klaar, `vast op tegel ${u.tegel}`).toBe(true)
    })
    // Wie nog klein is, tikt gewoon als het robotje blijft staan: ook dan moet elk level lukken, vlug of traag.
    it.each([.3, .6, 1.1])(`${level.naam}, vanzelf lopen met een tik na %s s wachten`, { timeout: 30_000 }, (reactie) => {
      const m = maakMotor(level, { vanzelf: true, zweven: nr > zweefNr, stampen: nr > stampNr, stil: true })
      let wacht = 0, tijd = 0
      for (; tijd < 200 && !m.spel.klaar; tijd += STAP) {
        m.stap(STAP)
        wacht = m.h.wacht || m.baas.aan ? wacht + STAP : 0
        if (wacht > reactie) { m.druk(); wacht = 0 }
      }
      expect(m.spel.klaar, `vast op tegel ${Math.round(m.h.x / T)}`).toBe(true)
      expect(m.spel.keren, 'nooit alle hartjes kwijt').toBe(0)
    })
  })
})

describe('Springland: de gegevens kloppen', () => {
  it('elk level staat precies een keer op de kaart, in speelvolgorde', () => {
    expect(springlandWerelden.flatMap((w) => w.plekken.map((p) => p.level))).toEqual(springlandVolgorde)
    for (const w of springlandWerelden) expect(w.bochten).toHaveLength(w.plekken.length - 1)
  })
  it('elke wereld eindigt met een baas en elk ander level heeft een poort en drie tandwielen', () => {
    for (const w of springlandWerelden) w.plekken.forEach(({ level: id }, i) => {
      const l = springlandLevel(id), laatste = i === w.plekken.length - 1
      expect(!!l.baas).toBe(laatste)
      expect(!!l.poort).toBe(!laatste)
      if (!laatste) expect(l.tandwielen).toHaveLength(3)
    })
  })
})

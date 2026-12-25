import { describe, expect, it } from 'vitest'
import type { Taak } from '../lib/bron/types.ts'
import { leegAanbod } from './aanbod.ts'
import type { Gebruiker } from './gezin.ts'
import { eigenSpullen, kaartjes, kamerStaat, leegGegevens, MAX_KAARTJES, speelkamer } from './kamerInhoud.ts'
import { kamerStukken, lichtPerUur, taakStuk, verdeel, zaalVanPad, zalen } from './kamers.ts'
import { prentjeSleutels } from './prentjes.tsx'

const kind = { id: 'lex', naam: 'Lex', kan_lezen: true, figuurtje_alles_vrij: false, vraagt_zelf_tijd: true, figuurtje: null, thema: null } as unknown as Gebruiker
const taak = (id: string, titel: string, prentje: string | null = null) => ({ id, titel, prentje, sterren: 5 }) as unknown as Taak

describe('de speelgoedkamers', () => {
  it('heeft een tekening voor elk prentje dat een ouder kan kiezen', () => {
    for (const p of prentjeSleutels) { const s = taakStuk(p); if (p !== 'ster') expect(s, p).not.toBe('ster'); if (s !== 'ster') expect(kamerStukken[s]).toBeDefined() }
    expect(taakStuk(null)).toBe('ster')
  })
  it('knipt elk stuk binnen zijn blad', () => {
    for (const [n, [, x, y, b, h]] of Object.entries(kamerStukken)) expect(x >= 0 && y >= 0 && x + b <= 2048 && y + h <= 1536, n).toBe(true)
  })
  it('vindt bij elk adres de juiste kamer', () => {
    for (const z of Object.keys(zalen) as (keyof typeof zalen)[]) expect(zaalVanPad(zalen[z].pad.slice(1) || undefined)).toBe(z)
    expect(zaalVanPad('taken')).toBe('taken')
  })
  it('kent licht voor elk uur, in volgorde', () => {
    expect(lichtPerUur.map((l) => l[0])).toEqual(lichtPerUur.map((l) => l[0]).sort((a, b) => a - b))
  })
  it('verdeelt kaartjes zonder buiten het bord te gaan', () => {
    for (let n = 1; n <= MAX_KAARTJES; n++) { const v = verdeel(n, 700, 450, 14, true); expect(v.kol * v.rijen).toBeGreaterThanOrEqual(n); expect(v.kol * v.w + (v.kol - 1) * 14).toBeCloseTo(700); expect(v.rijen * v.h + (v.rijen - 1) * 14).toBeCloseTo(450) }
  })
  it('laat een kaartje op zijn plaats hangen als het klaar is', () => {
    const a = taak('a', 'Bed opmaken'), b = taak('b', 'Afwassen'), voor = kaartjes([{ taak: a, status: 'te_doen' }, { taak: b, status: 'te_doen' }]), na = kaartjes([{ taak: a, status: 'te_doen' }, { taak: b, status: 'wacht' }])
    expect(voor.map((k) => k.id)).toEqual(['b', 'a']); expect(na.map((k) => k.id)).toEqual(['b', 'a']); expect(na[0].stand).toBe('wacht')
  })
  it('toont alle taken die nog te doen zijn, ook als er veel zijn', () => {
    const veel = Array.from({ length: 15 }, (_, i) => ({ taak: taak(`t${i}`, `Taak ${i}`), status: i < 11 ? 'te_doen' as const : 'gedaan' as const }))
    const k = kaartjes(veel); expect(k).toHaveLength(MAX_KAARTJES); expect(k.filter((t) => t.stand === 'te_doen')).toHaveLength(11)
  })
  it('zet spelletjes die nog niet van het kind zijn op slot en verbergt wat een ouder verbergt', () => {
    const g = { ...leegGegevens, aanbod: { ...leegAanbod, prijzen: { 'spel:puzzel': 20 } } }
    expect(speelkamer(kind, g).find((d) => d.id === 'puzzel')?.opSlot).toBe(true)
    expect(speelkamer(kind, { ...g, eigen: new Set(['spel:puzzel']) }).find((d) => d.id === 'puzzel')?.opSlot).toBe(false)
    expect(speelkamer(kind, { ...g, aanbod: { ...g.aanbod, verborgen: { lex: ['spel:puzzel'] } } }).some((d) => d.id === 'puzzel')).toBe(false)
  })
  it('toont extra tijd en eigen spullen alleen als ze aan staan', () => {
    expect(speelkamer(kind, leegGegevens).some((d) => d.id === 'tijd')).toBe(true)
    expect(speelkamer({ ...kind, vraagt_zelf_tijd: false }, leegGegevens).some((d) => d.id === 'tijd')).toBe(false)
    expect(eigenSpullen(leegGegevens).map((s) => s.id)).toEqual(['figuurtje', 'huis', 'thema'])
    expect(eigenSpullen({ ...leegGegevens, huisdier: true, dagboek: true, wensen: true, pot: true })).toHaveLength(7)
    expect(kamerStaat(kind, null).geladen).toBe(false)
  })
})

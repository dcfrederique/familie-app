import type { PointerEvent as Tik } from 'react'

/** Volgt één vinger tot hij loslaat, ook buiten het element. `gestopt` als de tablet het slepen afbrak. */
export function volg(e: Tik, beweeg: (e: PointerEvent) => void, los: (e: PointerEvent, gestopt: boolean) => void) {
  e.preventDefault()
  const id = e.pointerId, stop = new AbortController(), signal = stop.signal
  try { (e.currentTarget as Element).setPointerCapture(id) } catch { /* vinger al weg */ }
  addEventListener('pointermove', (m) => { if (m.pointerId === id) beweeg(m) }, { signal })
  for (const soort of ['pointerup', 'pointercancel'] as const) addEventListener(soort, (m) => { if (m.pointerId === id) { stop.abort(); los(m, soort === 'pointercancel') } }, { signal })
}
/** Hangt de vinger boven dit element? Met wat speling, want een kindervinger mikt ruw. */
export function boven(e: PointerEvent, doel: Element | null) {
  const r = doel?.getBoundingClientRect()
  return !!r && e.clientX > r.left - 16 && e.clientX < r.right + 16 && e.clientY > r.top - 16 && e.clientY < r.bottom + 16
}

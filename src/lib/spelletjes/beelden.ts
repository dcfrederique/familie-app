// Laadt geschilderde beelden (src/assets/spelen) voor de spelletjes op een canvas. Zolang een beeld er nog niet is, tekent het
// spelletje gewoon niets op die plek; `klaar` komt telkens er een bij is.
export type Beeld = HTMLImageElement
export function laadBeelden<K extends string>(adressen: Record<K, string>, klaar: () => void): Record<K, Beeld> {
  const uit = {} as Record<K, Beeld>
  for (const k of Object.keys(adressen) as K[]) {
    const b = new Image()
    b.onload = klaar
    b.src = adressen[k]
    uit[k] = b
  }
  return uit
}
const af = (b: Beeld) => b.complete && b.naturalWidth > 0
/** Tekent een beeld met zijn midden op (x, y); de hoogte volgt uit de breedte. */
export function zet(c: CanvasRenderingContext2D, b: Beeld, x: number, y: number, breed: number) {
  if (!af(b)) return
  const h = breed * b.naturalHeight / b.naturalWidth
  c.drawImage(b, x - breed / 2, y - h / 2, breed, h)
}
/** Vult een vlak met een kleur en legt er de geschilderde stof over; `maat` is de grootte van één tegel vilt. */
export function vulStof(c: CanvasRenderingContext2D, stof: Beeld, kleur: string, x: number, y: number, b: number, h: number, maat: number) {
  c.save()
  c.beginPath(); c.rect(x, y, b, h); c.clip()
  c.fillStyle = kleur; c.fillRect(x, y, b, h)
  if (af(stof)) {
    c.globalCompositeOperation = 'multiply'
    for (let i = Math.floor(x / maat) * maat; i < x + b; i += maat) for (let j = Math.floor(y / maat) * maat; j < y + h; j += maat) c.drawImage(stof, i, j, maat, maat)
  }
  c.restore()
}
/** Een geborduurde lijn van (x1, y1) naar (x2, y2). */
export function steek(c: CanvasRenderingContext2D, punten: [number, number][], dik: number, streep: [number, number], kleur = '#FFF0CF') {
  const pad = () => { c.beginPath(); punten.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.stroke() }
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round'; c.setLineDash(streep)
  c.strokeStyle = 'rgba(50, 14, 20, .5)'; c.lineWidth = dik + 1.5; c.translate(0, 1.2); pad(); c.translate(0, -1.2)
  c.strokeStyle = kleur; c.lineWidth = dik; pad(); c.restore()
}

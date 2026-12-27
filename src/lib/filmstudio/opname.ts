// Opnemen: de camera voor een stukje, en het doek plus het geluid voor het videobestand. Beide met MediaRecorder.
const soorten = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm']

export interface Opname { stop(): void; klaar: Promise<Blob> }

/** Neemt een stroom op in de eerste soort die dit toestel echt aankan. */
export function neemOp(stroom: MediaStream, bits: number): Opname {
  let laatste: unknown
  for (const mimeType of soorten.filter((s) => MediaRecorder.isTypeSupported(s))) {
    try {
      const r = new MediaRecorder(stroom, { mimeType, videoBitsPerSecond: bits, audioBitsPerSecond: 96_000 }), delen: Blob[] = []
      const klaar = new Promise<Blob>((goed, fout) => {
        r.ondataavailable = (e) => { if (e.data.size) delen.push(e.data) }
        r.onerror = () => fout(new Error('Opnemen lukt niet op dit toestel'))
        r.onstop = () => { const b = new Blob(delen, { type: r.mimeType || mimeType }); if (b.size) goed(b); else fout(new Error('De opname is leeg')) }
      })
      r.start(500)
      return { klaar, stop: () => { if (r.state !== 'inactive') r.stop() } }
    } catch (e) { laatste = e }
  }
  throw laatste instanceof Error ? laatste : new Error('Dit toestel kan geen video opnemen')
}

export async function openCamera(kant: 'environment' | 'user'): Promise<MediaStream> {
  const video = { facingMode: kant, width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30, max: 30 } }
  try { return await navigator.mediaDevices.getUserMedia({ video, audio: true }) } catch (e) {
    // Zonder microfoon kan er nog altijd gefilmd worden.
    if (e instanceof DOMException && e.name === 'NotFoundError') return navigator.mediaDevices.getUserMedia({ video })
    throw e
  }
}

/** De echte lengte van een filmpje. Opnames van MediaRecorder kennen hun eigen lengte soms niet; naar het einde springen lost dat op. */
export async function meet(v: HTMLVideoElement): Promise<number> {
  if (Number.isFinite(v.duration)) return v.duration
  await new Promise<void>((goed) => { const t = setTimeout(goed, 3000); v.ondurationchange = () => { if (Number.isFinite(v.duration)) { clearTimeout(t); goed() } }; v.currentTime = 1e7 })
  v.ondurationchange = null
  const d = v.duration
  v.currentTime = 0
  return Number.isFinite(d) ? d : 0
}

export async function opnieuwGeopend(blob: Blob): Promise<HTMLVideoElement> {
  const v = document.createElement('video')
  v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = URL.createObjectURL(blob)
  await new Promise<void>((goed, fout) => { v.onloadeddata = () => goed(); v.onerror = () => fout(new Error('Dit filmpje kan de tablet niet tonen')) })
  return v
}

/** Zet een video op een tijdstip en wacht tot dat beeld er staat. */
export function spoel(v: HTMLVideoElement, t: number): Promise<void> {
  return new Promise((goed) => { const k = setTimeout(goed, 2000); v.onseeked = () => { clearTimeout(k); v.onseeked = null; goed() }; v.currentTime = t })
}

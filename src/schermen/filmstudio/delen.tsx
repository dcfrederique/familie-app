import { useEffect, useRef } from 'react'
import type { Stukje } from '../../lib/filmstudio/film.ts'
import { tekenBeeld, type Prenten } from '../../lib/filmstudio/prenten.ts'

export const PADEN = {
  speel: 'M8 5l11 7-11 7z', stop: 'M7 7h10v10H7z', vink: 'M5 12.5l4.5 4.5L19 7', plus: 'M12 5v14M5 12h14', terug: 'M15 5l-7 7 7 7', kruis: 'M6 6l12 12M18 6L6 18',
  bak: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10.5 11v5.5M13.5 11v5.5', ongedaan: 'M9 4L4 9l5 5M4 9h10a5 5 0 0 1 0 10h-2',
  schaar: 'M8.5 8.5L20 18M8.5 15.5L20 6M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6z', noot: 'M9 18V6l10-2v12M9 18a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zM19 16a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',
  ster: 'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z', draai: 'M4 9a8.5 8.5 0 0 1 15-2M20 15a8.5 8.5 0 0 1-15 2M19 3v4h-4M5 21v-4h4', luid: 'M4 10h4l5-4v12l-5-4H4zM16 9a4 4 0 0 1 0 6',
  stil: 'M4 10h4l5-4v12l-5-4H4zM16 9l5 6M21 9l-5 6', rek: 'M14 4h6v6M20 4L4 20M10 20H4v-6', bewaar: 'M12 4v11M7 10.5l5 5 5-5M5 20h14',
}
export const Pad = ({ d, g = 30, vol = false }: { d: string; g?: number; vol?: boolean }) => <svg className="ic" viewBox="0 0 24 24" width={g} height={g} fill={vol ? 'currentColor' : undefined} style={vol ? { fill: 'currentColor' } : undefined} aria-hidden="true"><path d={d} /></svg>

/** Het prentje van een stukje, met zijn stickers erop. */
export function FilmBeeld({ stukje, prenten }: { stukje: Stukje | undefined; prenten: Prenten }) {
  const doek = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (!stukje) return
    let weg = false
    const im = new Image(); im.src = stukje.prent
    im.decode().then(() => { const c = doek.current; if (!weg && c) tekenBeeld(c.getContext('2d')!, c.width, c.height, im, im.width, im.height, prenten, stukje.stickers, null) }, () => {})
    return () => { weg = true }
  }, [stukje, prenten])
  return <canvas ref={doek} className="fs-prent" width={400} height={225} aria-hidden="true" />
}

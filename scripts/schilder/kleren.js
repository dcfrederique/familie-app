// Hoeden, opdrukken en spullen voor het figuurtje: de vroegere lijntekening (src/lib/figuurtje/tekenen.ts) overgeschilderd met verf.js.
// Zo herkennen de kinderen hun eigen stuk. Wat zo niet mooi genoeg wordt, staat hieronder met de hand getekend (EIGEN).
// Maten zijn die van de lijntekening: 200 breed, hoofd rond (100, 80), hand op (160, 192).
/* eslint-disable */
const VENSTER = { hoofd: [20, -36, 160, 160], shirt: [48, 108, 104, 100], extra: [112, 64, 136, 196] }
/** Svg-tekst uit elkaar halen: elke vorm met zijn eigen plaats, kleur en lijn, van achter naar voor. */
function vormenUit(svg) {
  const doc = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); doc.innerHTML = svg; document.body.append(doc)
  const uit = [], n = (e, a, d = 0) => parseFloat(e.getAttribute(a) ?? d)
  const loop = (e, erf, m) => {
    const mijn = { ...erf }; for (const a of ['fill', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-linecap']) if (e.hasAttribute(a)) mijn[a] = e.getAttribute(a)
    const st = /fill:([^;]+)/.exec(e.getAttribute('style') ?? ''); if (st) mijn.fill = st[1]
    mijn.opacity = (erf.opacity ?? 1) * n(e, 'opacity', 1)
    const t = e.transform?.baseVal.consolidate()?.matrix, mm = t ? m.multiply(new DOMMatrix([t.a, t.b, t.c, t.d, t.e, t.f])) : m
    if (['g', 'svg'].includes(e.tagName)) return [...e.children].forEach((k) => loop(k, mijn, mm))
    let d = null
    if (e.tagName === 'path') d = e.getAttribute('d')
    if (e.tagName === 'circle') d = cirkel(n(e, 'cx'), n(e, 'cy'), n(e, 'r'))
    if (e.tagName === 'ellipse') d = cirkel(n(e, 'cx'), n(e, 'cy'), n(e, 'rx'), n(e, 'ry'))
    if (e.tagName === 'rect') d = blok(n(e, 'x'), n(e, 'y'), n(e, 'width'), n(e, 'height'), Math.max(0.6, Math.min(n(e, 'rx', 1), n(e, 'width') / 2, n(e, 'height') / 2)))
    uit.push({ d, tekst: e.tagName === 'text' ? [e.textContent, n(e, 'x'), n(e, 'y'), n(e, 'font-size', 14)] : null, m: mm, vul: mijn.stroke && mijn.stroke !== 'none' && (!mijn.fill || (e.tagName === 'path' && !/z/i.test(d) && e.parentNode.getAttribute('fill') === mijn.fill && !e.hasAttribute('fill'))) ? 'none' : mijn.fill ?? '#000000', lijn: mijn.stroke ?? 'none', dik: parseFloat(mijn['stroke-width'] ?? 1), streep: mijn['stroke-dasharray'], alfa: mijn.opacity, klein: e.tagName, mat: e.getAttribute('mat'), vak: e.tagName === 'rect' && ['x', 'y', 'width', 'height'].map((a) => e.getAttribute(a)).join() })
  }
  ;[...doc.children].forEach((k) => loop(k, {}, new DOMMatrix())); doc.remove(); return uit
}
const kleurVan = (k) => { if (k?.includes('--huis-glas')) k = '#BFE3FA'; else if (k?.includes('--kid')) k = '#3D7DD8'; if (!k || k === 'none' || k.startsWith('url') || k.startsWith('var')) return null; const c = document.createElement('canvas').getContext('2d'); c.fillStyle = k; return c.fillStyle }
const isGoud = (k) => { const [r, g, b] = hex(k); return r > 190 && g > 140 && b < 110 && r - b > 110 }
/** Zuiver wit en zwart bestaan niet in verf. */
const inVerf = (k) => { const [r, g, b] = hex(k), hoog = Math.max(r, g, b), laag = Math.min(r, g, b); return laag > 225 ? meng(k, '#FFF3DC', 0.6) : hoog < 50 ? meng(k, '#4A3B4A', 0.5) : k }
function schilderSvg(v, svg, { mat = 'vilt', lijn = 2, keuze = (s) => s } = {}) {
  for (const s0 of vormenUit(svg)) {
    const s = keuze(s0); if (!s) continue
    const vul = s.vul !== 'none' && kleurVan(s.vul), rand = kleurVan(s.lijn), c = v.c
    if (s.tekst) {
      const [t, x, y, g] = s.tekst; c.save(); if (v.weg) c.translate(-v.weg[0], -v.weg[1]); c.transform(s.m.a, s.m.b, s.m.c, s.m.d, s.m.e, s.m.f); c.font = `800 ${g}px "Baloo 2","Baloo","Nunito",sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'
      c.strokeStyle = LIJN; c.lineWidth = g * 0.2; c.strokeText(t, x, y); c.fillStyle = inVerf(vul || '#FFFFFF'); c.fillText(t, x, y); c.restore(); continue
    }
    const { p, x0, x1, y0, y1 } = v.pad(s.d, s.m), g = Math.min(x1 - x0, y1 - y0), schaal = Math.hypot(s.m.a, s.m.b)
    if (vul && g > 0.5) {
      // een schaduw op de grond legt de app er zelf onder; een gloed wordt een zacht licht
      if (s.alfa < 0.25 && y1 - y0 < (x1 - x0) * 0.6) continue
      if (s.alfa < 0.5 && s.klein === 'circle') { const [r, e, b] = hex(vul), mx = (x0 + x1) / 2, my = (y0 + y1) / 2, gl = c.createRadialGradient(mx, my, 0, mx, my, g * 0.62); gl.addColorStop(0, `rgba(${r},${e},${b},.75)`); gl.addColorStop(1, `rgba(${r},${e},${b},0)`); c.fillStyle = gl; c.fillRect(mx - g, my - g, g * 2, g * 2); continue }
      if (s.alfa < 0.7) { c.save(); c.globalAlpha = s.alfa; c.fillStyle = inVerf(vul); c.fill(p); c.restore() }
      else v.vorm(s.d, { kleur: inVerf(vul), mat: s.mat ?? (isGoud(vul) || (s.klein === 'circle' && g < 26) ? 'glad' : mat), draai: s.m, lijn: Math.min(lijn, g * 0.13), schaduw: g > 12 ? 0.8 : 0.4, diep: g > 12 ? 0.9 : 0.6 })
      if (!rand || !s.streep) continue
    }
    if (rand) {
      const dik = s.dik * schaal
      if (s.streep) { v.steek(s.d, { kleur: inVerf(rand), dik: Math.max(1.3, dik * 0.8), steek: [Math.max(3.4, dik), Math.max(2.8, dik * 0.9)], draai: s.m }); continue }
      if (dik < 2.2 || s.alfa < 0.7) { c.save(); c.globalAlpha = s.alfa; c.strokeStyle = inVerf(rand); c.lineWidth = Math.max(1.2, dik); c.stroke(p); c.restore(); continue }
      // een dikke lijn wordt een koord: donker randje, kleur, licht langs de bovenkant
      c.save(); c.strokeStyle = LIJN; c.lineWidth = dik + Math.min(lijn * 2, dik * 0.9); c.stroke(p); c.strokeStyle = inVerf(rand); c.lineWidth = dik; c.stroke(p)
      c.globalAlpha = 0.4; c.translate(-dik * 0.1, -dik * 0.16); c.strokeStyle = helder(rand, 0.6); c.lineWidth = dik * 0.32; c.stroke(p); c.restore()
    }
  }
}
const PLUCHE = ['veulenmuts', 'bevermuts', 'eekhoornoortjes', 'paardenoortjes', 'knuffel'], GLAD = ['regenhoed', 'nieuwjaarshoed']
/** Opnieuw getekend: de lijntekening van vroeger was te mager om te schilderen. */
const BETER = {
  'hoofd-strik': `<path d="M100 42L88 66L98 62L103 70L104 44ZM100 42L112 66L102 62L97 70L96 44Z" fill="#B92C36"/><path d="M100 40C84 20 64 20 64 34C62 52 82 54 100 42Z" fill="#E0424A"/><path d="M100 40C116 20 136 20 136 34C138 52 118 54 100 42Z" fill="#E0424A"/><path d="M92 40Q80 34 72 36M108 40Q120 34 128 36" stroke="#A3222E" stroke-width="2" fill="none"/><rect x="92" y="32" width="16" height="17" rx="6" fill="#F0626A"/>`,
  'hoofd-mijter': `<path d="M100 -14C78 4 62 26 60 54H140C138 26 122 4 100 -14Z" fill="#C8323A"/><path d="M95 -8H105V54H95Z" fill="#F0BE3C"/><path d="M78 20H122V29H78Z" fill="#F0BE3C"/><rect x="56" y="48" width="88" height="15" rx="6" fill="#F0BE3C"/><path d="M62 56H138" stroke="#FFF3DC" stroke-width="2" stroke-dasharray="4 3" fill="none"/><circle cx="100" cy="24.5" r="5" fill="#3D7DD8"/>`,
  'hoofd-papiermijter': `<path d="M100 -12L62 22L58 56H142L138 22Z" fill="#F4EBD8"/><path d="M100 2V46M82 22H118" stroke="#E0424A" stroke-width="8" stroke-linecap="round" fill="none"/><path d="M100 -12V6M70 26L62 52M130 26L138 52" stroke="#C9B48E" stroke-width="1.6" fill="none"/><rect x="55" y="49" width="90" height="13" rx="4" fill="#F2C530"/><path d="M60 55.500H140" stroke="#C48A12" stroke-width="1.8" stroke-dasharray="4 3" fill="none"/>`,
  'hoofd-zuurstokmuts': `<path d="M60 52C62 24 80 10 100 10C120 10 138 24 140 52Z" fill="#F7F0E6"/><path d="M72 24L82 17L96 52H80ZM98 10L110 11L124 52H108ZM124 19L134 31L139 52H134Z" fill="#E0424A"/><rect x="55" y="46" width="90" height="16" rx="7" fill="#F7F0E6"/><path d="M62 54H138" stroke="#E0424A" stroke-width="2.4" stroke-dasharray="5 4" fill="none"/><circle cx="100" cy="6" r="10" fill="#E0424A"/>`,
  'hoofd-regenhoed': `<path d="M64 46C64 18 80 8 100 8C120 8 136 18 136 46Z" fill="#F2C530"/><path d="M100 8V44M80 14Q74 28 74 44M120 14Q126 28 126 44" stroke="#C48A12" stroke-width="1.8" fill="none"/><path d="M44 62C48 46 62 42 100 42C138 42 152 46 156 62C140 56 120 54 100 54C80 54 60 56 44 62Z" fill="#F2C530"/><path d="M52 57Q72 48 100 48T148 57" stroke="#FFF3DC" stroke-width="1.6" stroke-dasharray="4 3" fill="none"/>`,
  'hoofd-sjaalmuts': `<path d="M58 52C60 20 78 10 100 10C122 10 140 20 142 52Z" fill="#F2C530"/><path d="M78 16Q72 32 72 50M100 11V50M122 16Q128 32 128 50" stroke="#C48A12" stroke-width="2" fill="none"/><rect x="54" y="46" width="92" height="16" rx="7" fill="#E0424A"/><path d="M62 54H138" stroke="#FFF3DC" stroke-width="2" stroke-dasharray="4 3" fill="none"/><circle cx="100" cy="6" r="9" fill="#E0424A"/>`,
  'hoofd-pinguinmuts': `<path d="M58 54C58 18 78 6 100 6C122 6 142 18 142 54Z" fill="#33404F"/><path d="M74 54C72 32 84 26 100 36C116 26 128 32 126 54Z" fill="#F7F0E6"/><circle cx="88" cy="40" r="4" fill="#1C2433"/><circle cx="112" cy="40" r="4" fill="#1C2433"/><path d="M93 44H107L100 53Z" fill="#F2994A"/><rect x="54" y="50" width="92" height="12" rx="6" fill="#E0424A"/>`,
  'hoofd-vogelnestje': `<path d="M62 26Q100 14 138 26C138 46 122 54 100 54C78 54 62 46 62 26Z" fill="#9A6A3A"/><path d="M68 34Q100 46 132 32M74 44Q100 52 126 42" stroke="#6E4A28" stroke-width="2.4" fill="none"/><path d="M60 30L72 40M140 30L128 42M84 50L78 56M118 50L124 56" stroke="#B98A50" stroke-width="3" stroke-linecap="round" fill="none"/><ellipse cx="82" cy="22" rx="9" ry="11" fill="#8CC4E8"/><ellipse cx="98" cy="20" rx="9" ry="11" fill="#A6D4EE"/><ellipse cx="118" cy="14" rx="13" ry="14" fill="#E0424A"/><circle cx="121" cy="-2" r="10" fill="#E0424A"/><circle cx="124" cy="-4" r="2.400" fill="#1C2433"/><path d="M130 -4L140 0L130 4Z" fill="#F2B33D"/><path d="M62 28Q100 40 138 28L136 36Q100 48 64 36Z" fill="#B98A50"/>`,
  'hoofd-dominopet': `<path d="M108 48H152Q160 52 152 60H108Z" fill="#2F6FB0"/><path d="M60 58C60 22 78 10 100 10C122 10 138 22 138 58Z" fill="#3D7DD8"/><rect x="72" y="26" width="52" height="25" rx="5" fill="#F7F0E6"/><path d="M98 28V49" stroke="#9A8A78" stroke-width="2" fill="none"/><circle cx="85" cy="38.500" r="3.5" fill="#33404F"/><circle cx="106" cy="33" r="3.2" fill="#33404F"/><circle cx="116" cy="44" r="3.2" fill="#33404F"/>`,
  'hoofd-verfvlekpet': `<path d="M108 48H152Q160 52 152 60H108Z" fill="#D9DEE5"/><path d="M60 58C60 22 78 10 100 10C122 10 138 22 138 58Z" fill="#F7F0E6"/><circle cx="80" cy="34" r="8" fill="#E0424A"/><circle cx="104" cy="24" r="6.5" fill="#F2C530"/><circle cx="122" cy="42" r="7.5" fill="#3D7DD8"/><circle cx="98" cy="45" r="5" fill="#43A047"/>`,
  'shirt-kabeltrui': `<g fill="none" stroke="#FFF3DC" stroke-width="7" stroke-linecap="round"><path d="M70 126C84 136 84 146 70 156S56 176 70 186S84 200 74 206"/><path d="M130 126C116 136 116 146 130 156S144 176 130 186S116 200 126 206"/><path d="M90 126C112 138 112 150 92 160S90 184 110 192"/><path d="M110 126C88 138 88 150 108 160S110 184 90 192"/></g>`,
  'shirt-schilderschort': `<path d="M78 130H122L128 206H72Z" fill="#F4EBD8"/><path d="M80 130Q100 144 120 130" fill="none" stroke="#3D7DD8" stroke-width="5" stroke-linecap="round"/><rect x="82" y="166" width="36" height="24" rx="5" fill="#E2D2B0"/><circle cx="84" cy="152" r="6" fill="#E0424A"/><circle cx="114" cy="150" r="5" fill="#3D7DD8"/><circle cx="102" cy="158" r="4" fill="#F2C530"/><path d="M92 176V154M104 178V158" stroke="#B5793F" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M88 156L92 146L96 156Z" fill="#43A047"/>`,
  'shirt-breitrui': `<path d="M58 128L66 138L74 128L82 138L90 128L98 138L106 128L114 138L122 128L130 138L138 128" fill="none" stroke="#FFF3DC" stroke-width="4" stroke-linejoin="round"/><path d="M76.0 151.0L79.1 157.7L86.5 158.6L81.0 163.6L82.5 170.9L76.0 167.3L69.5 170.9L71.0 163.6L65.5 158.6L72.9 157.7Z" fill="#F2C530"/><path d="M100.0 151.0L103.1 157.7L110.5 158.6L105.0 163.6L106.5 170.9L100.0 167.3L93.5 170.9L95.0 163.6L89.5 158.6L96.9 157.7Z" fill="#F2C530"/><path d="M124.0 151.0L127.1 157.7L134.5 158.6L129.0 163.6L130.5 170.9L124.0 167.3L117.5 170.9L119.0 163.6L113.5 158.6L120.9 157.7Z" fill="#F2C530"/><path d="M54 192L63 183L72 192L81 183L90 192L99 183L108 192L117 183L126 192L135 183L144 192" fill="none" stroke="#FFF3DC" stroke-width="4" stroke-linejoin="round"/>`,
  'shirt-tuinbroekshirt': `<g fill="none"><path d="M50 142H150M50 166H150M50 190H150" stroke="#8E2A20" stroke-width="8" opacity=".69"/><path d="M74 120V210M100 120V210M126 120V210" stroke="#8E2A20" stroke-width="8" opacity=".69"/><path d="M50 154H150M50 178H150M87 120V210M113 120V210" stroke="#FFF3DC" stroke-width="2.100" opacity=".9"/></g>`,
  'shirt-eekhoorn': `<path d="M112 186C138 190 148 164 138 146C132 134 116 136 118 148C126 148 126 160 112 168Z" fill="#C9743A"/><ellipse cx="98" cy="174" rx="17" ry="18" fill="#C9743A"/><ellipse cx="96" cy="178" rx="10" ry="12" fill="#F5E6C8"/><path d="M80 138L80 122L92 130ZM108 138L110 122L98 130Z" fill="#B8622C"/><ellipse cx="95" cy="144" rx="18" ry="15" fill="#D1803F"/><ellipse cx="95" cy="150" rx="9" ry="7" fill="#F5E6C8"/><circle cx="87" cy="141" r="3" fill="#1C2433"/><circle cx="103" cy="141" r="3" fill="#1C2433"/><ellipse cx="95" cy="147" rx="3" ry="2.200" fill="#7A3A1E"/><ellipse cx="96" cy="170" rx="6" ry="7" fill="#8A5A33"/><path d="M89 168Q96 158 103 168Z" fill="#5E3B1E"/>`,
  'shirt-vleermuis': `<path d="M100 146C92 130 72 128 58 140C68 142 70 150 68 158C78 152 84 158 86 166C92 160 96 164 100 172C104 164 108 160 114 166C116 158 122 152 132 158C130 150 132 142 142 140C128 128 108 130 100 146Z" fill="#7A4FB0"/><path d="M88 140L88 126L98 136ZM112 140L112 126L102 136Z" fill="#7A4FB0"/><ellipse cx="100" cy="150" rx="15" ry="15" fill="#8E62C4"/><circle cx="94" cy="147" r="4" fill="#FFF3DC"/><circle cx="106" cy="147" r="4" fill="#FFF3DC"/><circle cx="95" cy="148" r="2" fill="#1C2433"/><circle cx="105" cy="148" r="2" fill="#1C2433"/><path d="M94 156Q100 161 106 156" stroke="#3B1811" stroke-width="2" fill="none"/>`,
  'shirt-sjaaltje': `<path d="M118 158L112 206L126 208L132 166ZM128 158L136 204L150 200L138 158Z" fill="#E5A92A"/><path d="M52 112L74 112L142 158L130 176L50 132Z" fill="#F2C530"/><path d="M58 122L134 167" stroke="#E0424A" stroke-width="3" stroke-dasharray="7 5" fill="none"/><circle cx="130" cy="164" r="11" fill="#F7D65A"/>`,
  'extra-sneeuwbal': `<circle cx="50" cy="50" r="34" fill="#F4F8FC"/><path d="M28 40Q36 26 52 24" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" fill="none" opacity=".6"/><path d="M40 72Q58 78 72 62M62 40Q70 44 70 52" stroke="#A9C4DC" stroke-width="3" stroke-linecap="round" fill="none" opacity=".6"/><circle cx="44" cy="54" r="3" fill="#C4D9EA"/><circle cx="58" cy="44" r="2.500" fill="#C4D9EA"/>`,
  'extra-pakjestas': `<path d="M16 48C16 8 84 8 84 48" stroke="#6E4A28" stroke-width="7" fill="none"/><rect x="24" y="26" width="26" height="30" rx="4" fill="#E0424A"/><path d="M37 26V56M24 40H50" stroke="#FFF3DC" stroke-width="4" fill="none"/><rect x="52" y="32" width="24" height="26" rx="4" fill="#3D7DD8"/><path d="M64 32V58" stroke="#F2C530" stroke-width="4" fill="none"/><rect x="10" y="44" width="80" height="48" rx="9" fill="#B5793F"/><path d="M10 52Q10 44 18 44H82Q90 44 90 52C80 72 20 72 10 52Z" fill="#8A5A33"/><circle cx="50" cy="66" r="5" fill="#F2C530"/>`,
  'extra-wortelmandje': `<path d="M36 46L30 22L42 20L48 46Z" fill="#F2994A"/><path d="M52 46L54 16L66 18L64 46Z" fill="#E8772E"/><path d="M34 22L28 6M36 20L38 4M58 16L54 0M61 16L68 2" stroke="#43A047" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M14 48C14 2 86 2 86 48" stroke="#8A5A33" stroke-width="6" fill="none"/><path d="M12 48H88L80 88Q50 96 20 88Z" fill="#C98E4E"/><path d="M16 62H84M19 76H81" stroke="#8A5A33" stroke-width="2.4" fill="none"/><path d="M34 52L36 88M50 52V90M66 52L64 88" stroke="#8A5A33" stroke-width="2" fill="none"/><rect x="8" y="42" width="84" height="12" rx="6" fill="#B5793F"/>`,
  'extra-stokpaardje': `<path d="M44 44L30 130" stroke="#B5793F" stroke-width="8" stroke-linecap="round" fill="none"/><path d="M30 46C28 20 44 4 62 8L60 22L50 52Z" fill="#8A4A2A"/><path d="M38 52C32 24 46 8 62 12C72 14 92 30 94 40C96 50 84 54 74 46C66 44 62 46 60 58C54 66 42 62 38 52Z" fill="#E9C48C"/><path d="M52 14L50 -2L64 12Z" fill="#E9C48C"/><circle cx="66" cy="26" r="4" fill="#1C2433"/><circle cx="87" cy="42" r="2.500" fill="#8A5A33"/><path d="M58 50L80 28" stroke="#E0424A" stroke-width="5" stroke-linecap="round" fill="none"/>`,
  'extra-toeter': `<path d="M8 50L70 22V78Z" fill="#F2C530"/><path d="M30 40L30 60L46 67V33Z" fill="#E0424A"/><ellipse cx="72" cy="50" rx="11" ry="30" fill="#3D7DD8"/><ellipse cx="73" cy="50" rx="6" ry="20" fill="#24406E"/><path d="M8 50H-6" stroke="#E0424A" stroke-width="9" stroke-linecap="round" fill="none"/>`
}
/** De andere soorten figuurtjes: een kop om het hoofd (met plaats voor het geschilderde gezicht), iets op de buik en iets op de rug. */
const SOORT = {
  'kop-robot': `<path d="M100 14V-2" stroke="#8A6A6A" stroke-width="6" stroke-linecap="round" fill="none"/><circle mat="glad" cx="100" cy="-10" r="12" fill="#F2C230"/><path d="M82 16Q100 -4 118 16Z" fill="#4E9E8C"/><circle mat="hout" cx="46" cy="70" r="17" fill="#4E9E8C"/><circle mat="hout" cx="154" cy="70" r="17" fill="#4E9E8C"/><path mat="hout" d="M70 12H130Q150 12 151 34V88Q150 109 130 109H70Q50 109 49 88V34Q50 12 70 12Z" fill="#E8641E"/><path mat="hout" d="M76 34H124Q138 34 138 50V84Q138 100 124 100H76Q62 100 62 84V50Q62 34 76 34Z" fill="#F3DDB8"/>`,
  'kop-kat': `<path mat="pluche" d="M52 50L46 -8L88 20Z" fill="#E59A42"/><path mat="pluche" d="M148 50L154 -8L112 20Z" fill="#E59A42"/><path d="M58 30L55 6L76 20ZM142 30L145 6L124 20Z" fill="#F0A0B4"/><path mat="pluche" d="M100 10C138 10 154 34 154 62C154 94 134 110 100 110C66 110 46 94 46 62C46 34 62 10 100 10Z" fill="#E59A42"/><path d="M100 14V32M84 17L87 31M116 17L113 31" stroke="#B8702A" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M50 62H62M51 76L62 73M150 62H138M149 76L138 73" stroke="#B8702A" stroke-width="5" stroke-linecap="round" fill="none"/><path mat="pluche" d="M100 64C132 64 142 78 138 92C132 108 116 109 100 109C84 109 68 108 62 92C58 78 68 64 100 64Z" fill="#F9E2BE"/><path d="M96 79H104L100 84Z" fill="#E8788E"/><path d="M70 90L44 86M70 97L46 100M130 90L156 86M130 97L154 100" stroke="#6E4A28" stroke-width="2" fill="none"/>`,
  'kop-draak': `<path d="M68 26L74 -4L90 14L100 -14L110 14L126 -4L132 26Z" fill="#F2B33D"/><path mat="pluche" d="M52 40L30 28L50 62ZM148 40L170 28L150 62Z" fill="#7CCB91"/><path mat="pluche" d="M100 12C136 12 152 32 152 60C152 94 136 110 100 110C64 110 48 94 48 60C48 32 64 12 100 12Z" fill="#45A862"/><path mat="pluche" d="M100 62C132 62 142 78 138 92C132 108 116 109 100 109C84 109 68 108 62 92C58 78 68 62 100 62Z" fill="#A5DBA6"/><circle cx="76" cy="27" r="4" fill="#2F8A4C"/><circle cx="124" cy="27" r="4" fill="#2F8A4C"/><circle cx="100" cy="23" r="4.500" fill="#2F8A4C"/>`,
  'kop-ridder': `<path d="M100 8C92 -14 112 -30 138 -24C130 -18 130 -12 136 -6C124 -8 114 -2 108 10Z" fill="#C8323A"/><path mat="glad" d="M100 6C138 6 152 30 152 60V92Q152 110 134 110H66Q48 110 48 92V60C48 30 62 6 100 6ZM74 44Q62 44 62 56V90Q62 101 74 101H126Q138 101 138 90V56Q138 44 126 44Z" fill="#AEB9C8"/><path mat="glad" d="M52 46Q100 20 148 46L146 30Q100 2 54 30Z" fill="#C7D0DC"/><path mat="glad" d="M95 6H105V34H95Z" fill="#F0BE3C"/><circle mat="glad" cx="55" cy="58" r="6" fill="#F0BE3C"/><circle mat="glad" cx="145" cy="58" r="6" fill="#F0BE3C"/><path d="M70 105H130" stroke="#5E6A7C" stroke-width="2" stroke-dasharray="3 4" fill="none"/>`,
  'kop-astronaut': `<rect mat="glad" x="34" y="48" width="18" height="34" rx="7" fill="#3D7DD8"/><rect mat="glad" x="148" y="48" width="18" height="34" rx="7" fill="#3D7DD8"/><path d="M148 50V8" stroke="#8E98A8" stroke-width="4" stroke-linecap="round" fill="none"/><circle mat="glad" cx="148" cy="4" r="7" fill="#E0424A"/><path mat="glad" d="M100 2C140 2 156 28 156 62C156 98 138 114 100 114C62 114 44 98 44 62C44 28 60 2 100 2ZM76 32Q58 32 58 50V86Q58 102 76 102H124Q142 102 142 86V50Q142 32 124 32Z" fill="#F4F0E6"/><path d="M70 40Q78 35 90 36" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity=".6" fill="none"/><path d="M84 15H116" stroke="#3D7DD8" stroke-width="7" stroke-linecap="round" fill="none"/>`,
  'buik-robot': `<circle mat="glad" cx="110" cy="144" r="9" fill="#F2C230"/><rect mat="hout" x="72" y="160" width="56" height="28" rx="6" fill="#4E9E8C"/><circle mat="glad" cx="84" cy="174" r="6" fill="#E0424A"/><circle mat="glad" cx="100" cy="174" r="6" fill="#F2C230"/><circle mat="glad" cx="116" cy="174" r="6" fill="#8FD0E8"/>`,
  'buik-kat': `<path mat="pluche" d="M100 132C124 132 130 156 130 176C130 200 118 208 100 208C82 208 70 200 70 176C70 156 76 132 100 132Z" fill="#F9E2BE"/><path d="M78 122H122" stroke="#E0424A" stroke-width="9" stroke-linecap="round" fill="none"/><circle mat="glad" cx="100" cy="131" r="8" fill="#F2C230"/>`,
  'buik-draak': `<path d="M100 122C126 122 132 150 132 176C132 200 120 210 100 210C80 210 68 200 68 176C68 150 74 122 100 122Z" fill="#F5E39A"/><path d="M76 142Q100 150 124 142M71 160Q100 168 129 160M70 178Q100 186 130 178M74 196Q100 204 126 196" stroke="#C9A94E" stroke-width="3" fill="none"/>`,
  'buik-ridder': `<path d="M72 120H128V178L100 206L72 178Z" fill="#3D7DD8"/><path d="M76 126H124" stroke="#FFF3DC" stroke-width="2" stroke-dasharray="4 3" fill="none"/><path d="M84 184V158L92 166L100 152L108 166L116 158V184Z" fill="#F0BE3C" transform="translate(0 -14)"/>`,
  'buik-astronaut': `<rect mat="glad" x="72" y="140" width="56" height="40" rx="7" fill="#3D7DD8"/><circle mat="glad" cx="86" cy="153" r="6" fill="#F2C230"/><circle mat="glad" cx="104" cy="153" r="6" fill="#E0424A"/><path d="M82 169H118" stroke="#F4F0E6" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M50 193H150" stroke="#3D7DD8" stroke-width="9" fill="none"/>`,
  'rug-kat': `<path mat="pluche" d="M40 70C80 92 112 76 100 40C96 24 78 26 82 42C90 60 70 66 42 54Z" fill="#E59A42"/>`,
  'rug-draak': `<path d="M44 30C24 6 6 4 -6 8C4 18 -2 30 -4 44C6 38 14 44 18 54C26 46 36 46 44 52Z" fill="#7CCB91"/><path d="M56 30C76 6 94 4 106 8C96 18 102 30 104 44C94 38 86 44 82 54C74 46 64 46 56 52Z" fill="#7CCB91"/><path d="M42 32L0 12M42 42L2 38M58 32L100 12M58 42L98 38" stroke="#45A862" stroke-width="3" fill="none"/><path mat="pluche" d="M50 84C84 104 106 92 104 68L116 66L100 46L88 66L94 70C92 84 76 84 52 70Z" fill="#45A862"/>`,
  'rug-ridder': `<path d="M20 6Q50 -4 80 6Q96 52 102 98Q50 110 -2 98Q4 52 20 6Z" fill="#3D7DD8"/><path d="M30 20Q22 60 20 96M70 20Q78 60 80 96M50 16V98" stroke="#2A5CA8" stroke-width="2.500" fill="none"/><path d="M0 90Q50 102 100 90" stroke="#F0BE3C" stroke-width="5" fill="none"/>`,
  'rug-astronaut': `<rect mat="glad" x="0" y="0" width="100" height="78" rx="14" fill="#D5D9DE"/><rect mat="glad" x="10" y="12" width="20" height="50" rx="9" fill="#E8641E"/><rect mat="glad" x="70" y="12" width="20" height="50" rx="9" fill="#E8641E"/>`
}
/** Van opzij wijst de staart naar achteren. */
for (const s of ['kat', 'draak']) SOORT[`rugzij-${s}`] = `<g transform="scale(-1 1)">${SOORT[`rug-${s}`]}</g>`
/** Idem voor Mijn huis. */
const BETER_HUIS = {
  'extra-windwijzer': '<g transform="scale(.64)"><path d="M0 4V-52" stroke="#5A6475" stroke-width="5" stroke-linecap="round"/><path d="M-26 -24H26" stroke="#5A6475" stroke-width="4" stroke-linecap="round"/><path d="M26 -33L40 -24L26 -15Z" fill="#F2C530"/><path d="M-34 -32H-22L-26 -24L-22 -16H-34Z" fill="#F2C530"/><path d="M-20 -70C-34 -66 -34 -84 -24 -86C-22 -78 -14 -74 -8 -74L2 -76C0 -92 18 -94 20 -80C20 -62 10 -48 -2 -48C-12 -48 -18 -56 -20 -70Z" fill="#E0424A"/><path d="M4 -88C2 -98 8 -98 9 -92C12 -100 18 -96 16 -88Z" fill="#B92C36"/><path d="M19 -82L30 -78L19 -74Z" fill="#F2B33D"/><circle cx="12" cy="-80" r="2.4" fill="#1C2433"/><path d="M-12 -62Q-4 -52 4 -62" stroke="#B92C36" stroke-width="3" fill="none"/></g>',
  'tuin-hobbelpaard': '<path d="M-62 -10Q0 18 62 -10" stroke="#C8323A" stroke-width="10" stroke-linecap="round" fill="none"/><path d="M-30 -42L-38 -4M26 -42L34 -4" stroke="#B5793F" stroke-width="11" stroke-linecap="round" fill="none"/><path d="M-44 -66C-64 -68 -68 -44 -60 -30C-54 -38 -48 -44 -42 -50Z" fill="#8A4A2A"/><path d="M-46 -60C-46 -76 -26 -76 -8 -72C6 -70 14 -80 18 -98C22 -118 42 -122 52 -108L70 -88C76 -78 64 -70 54 -76L44 -80C44 -56 40 -36 18 -34H-26C-40 -34 -46 -44 -46 -60Z" fill="#E9C48C"/><path d="M24 -116C10 -106 8 -88 10 -74C20 -80 28 -96 36 -116Z" fill="#8A4A2A"/><path d="M34 -114L36 -130L46 -114Z" fill="#E9C48C"/><circle cx="48" cy="-98" r="3.5" fill="#1C2433"/><path d="M-22 -74H8L10 -50Q-6 -42 -24 -50Z" fill="#3D7DD8"/><path d="M-20 -54Q-6 -48 8 -54" stroke="#F2C530" stroke-width="3" fill="none"/><path d="M44 -82L62 -96" stroke="#C8323A" stroke-width="5" stroke-linecap="round" fill="none"/>',
}
const KNUFFEL = '<g><path d="M6 30L-6 22L8 38Z" fill="#2E9A45"/><ellipse cx="22" cy="32" rx="18" ry="13" fill="#3DAA60"/><circle cx="36" cy="14" r="10" fill="#3DAA60"/><circle cx="39" cy="12" r="2.5" fill="#1C2433"/><rect x="12" y="40" width="7" height="10" rx="3" fill="#2E9A45"/><rect x="26" y="40" width="7" height="10" rx="3" fill="#2E9A45"/><path d="M14 20L18 14L22 20L26 14L30 20" fill="#2A7F45"/></g>'
/** Met de hand getekend, als 'soort-naam': (v) => ... op een vlak van 132 x 132. */
const EIGEN = {
  // een halve mantel met gescheurde rand en gouden boord, op de rug
  'extra-mantelhelft': (v) => {
    v.weg = [-5, -5]
    v.vorm('M28 4Q60 -6 92 4Q112 50 118 96L106 88L96 102L84 90L72 104L60 91L48 104L36 90L24 102L14 89L2 96Q8 50 28 4Z', { kleur: '#C8323A', lijn: 1.9 })
    v.streep('M44 14Q38 52 36 82M76 14Q82 52 84 82M60 12V84', donker('#C8323A', 0.25), 2, 0.5)
    v.vorm('M26 3Q60 -8 94 3L96 13Q60 3 24 13Z', { kleur: '#F0BE3C', mat: 'glad', lijn: 1.7 }); v.steek('M30 9Q60 0 90 9', { kleur: '#FFF3DC', dik: 1.2, steek: [3.4, 2.8] })
  },
}
const NORM = 100
function tekenKleed(soort, id, svg, stof, fijn) {
  const naam = `${soort}-${id}`, mat = PLUCHE.includes(id) ? 'pluche' : GLAD.includes(id) ? 'glad' : 'vilt'
  if (EIGEN[naam]) { const v = new Verf(132, 132, fijn, stof); EIGEN[naam](v); return v }
  if (soort !== 'extra' && !soort.startsWith('rug')) {
    const [x0, y0, w, h] = VENSTER[{ kop: 'hoofd', buik: 'shirt' }[soort] ?? soort], v = new Verf(w, h, fijn, stof); v.weg = [x0, y0]
    if (soort === 'hoofd' || soort === 'kop') { schilderSvg(v, svg, { mat, lijn: 1.6 }); return v }
    // een opdruk iets groter dan vroeger; het gekleurde vak erachter laten we weg, want het hele shirt krijgt de kleur van het kind
    schilderSvg(v, svg, { lijn: 1.5, keuze: (s) => (s.vak === '70,138,60,50' || /^M(80|78) 128.* 206/.test(s.d ?? '') && !/schort/.test(id) ? null : { ...s, m: new DOMMatrix().translate(100, 160).scale(1.18).translate(-100, -160).multiply(s.m) }) })
    return v
  }
  // wat het kind vasthoudt: allemaal even groot geschilderd, zodat de omlijning overal even dik is; een gloed eromheen valt weg
  const meet = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); meet.innerHTML = `<g>${svg}</g>`; for (const e of meet.querySelectorAll('*')) if (parseFloat(e.getAttribute('opacity') ?? 1) < 0.4) e.remove()
  document.body.append(meet); const r = meet.firstChild.getBBox(), binnen = meet.firstChild.innerHTML; meet.remove()
  const k = NORM / Math.max(r.width, r.height), v = new Verf(132, 132, fijn, stof), m = new DOMMatrix().translate(66, 64).scale(k).translate(-r.x - r.width / 2, -r.y - r.height / 2)
  schilderSvg(v, binnen, { mat, lijn: 2, keuze: (s) => ({ ...s, m: m.multiply(s.m) }) }); return v
}
/** Snijdt de lege rand weg. Geeft het vak op het doek en de maat op de tekening. */
function bijsnijden(v) {
  const { width: w, height: h } = v.doek, d = v.c.getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = 0, y1 = 0
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
  const [ox, oy] = v.weg ?? [0, 0], s = v.s, r = (q) => Math.round(q * 10) / 10
  return { bron: [x0, y0, x1 - x0 + 1, y1 - y0 + 1], maat: [x0 / s + ox, y0 / s + oy, (x1 - x0 + 1) / s, (y1 - y0 + 1) / s].map(r) }
}

/** Stukken van Mijn huis: tuin (voeten op y 0) en versiering, met hun eigen maat uit src/lib/huis/tekenen.ts. */
const PLUIZIG = ['rendier', 'egel', 'hobbelpaard'], HOUTEN = ['hondenhok', 'konijnenhok', 'ladder']
function tekenHuisstuk(naam, svg, stof, fijn) {
  const vak = naam === 'extra-heklat' ? [0, -44, 20, 48] : (() => {
    const m = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); m.innerHTML = `<g>${svg}</g>`; document.body.append(m); const r = m.firstChild.getBBox(); m.remove(); return [Math.floor(r.x) - 12, Math.floor(r.y) - 12, Math.ceil(r.width) + 24, Math.ceil(r.height) + 28]
  })(), v = new Verf(vak[2], vak[3], fijn, stof), id = naam.split('-')[1], groot = naam.startsWith('tuin')
  v.weg = [vak[0], vak[1]]; schilderSvg(v, svg, { mat: PLUIZIG.includes(id) ? 'pluche' : HOUTEN.includes(id) ? 'hout' : 'vilt', lijn: groot ? 2.2 : 1.5 }); return v
}

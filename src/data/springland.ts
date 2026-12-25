// Springland: werelden en levels, alleen gegevens (docs/springland.md). De spelmotor staat in src/lib/springland/.
// Alle maten in tegels; rijen tellen van boven naar beneden, x van links naar rechts.
// Enkele sprong: 3,7 tegels hoog en 5 ver. Dubbele: 6,5 hoog en 9 ver. Met de zweefsjaal: tot 14 ver.
// Na een wijziging: `npx vitest run src/lib/springland`, daar speelt een testrobot elk level uit, op beide manieren.

export type SpringlandLevelId = 'weide' | 'lappenbos' | 'wolken' | 'werkplaats' | 'krokoniet'
export type SpringlandWereldId = 'knutselland'
export type Omgeving = 'bos' | 'wolken' | 'werkplaats'

export interface SpringlandLevel {
  id: SpringlandLevelId
  wereld: SpringlandWereldId
  naam: string
  omgeving: Omgeving
  breed: number
  rijen: number
  /** Rij van de hoofdvloer (voor de achtergrond). */
  vloer: number
  start: [x: number, rij: number]
  /** [van, tot en met, bovenste rij] */
  grond: [van: number, tot: number, rij: number][]
  /** Zwevende eilandjes waar je van onderen door kan: [x, rij, breedte] */
  planken: [x: number, rij: number, breed: number][]
  kratten: [x: number, rij: number][]
  veren: [x: number, rij: number][]
  /** heen = gaat heen en weer aan touwen; val = de draad knapt als je erop staat. */
  platen: { soort: 'heen' | 'val'; x: number; y: number; n: number; dx?: number; dy?: number; per?: number; fase?: number }[]
  /** [linkergrens, rechtergrens, rij, springt hij?] */
  wolbollen: [van: number, tot: number, rij: number, springt?: number][]
  /** [x, rij, uitwijking x, uitwijking y, seconden] */
  hommels: [x: number, rij: number, ux: number, uy: number, per: number][]
  /** [linkerkant, breedte, rij] */
  doornen: [x: number, breed: number, rij: number][]
  /** Hier kom je terug als je hartjes op zijn. */
  vlaggen: [x: number, rij: number][]
  tandwielen: [x: number, rij: number][]
  /** Opwaartse wind voor de zweefsjaal: [linkerkant, breedte, bovenste rij, onderste rij] */
  wind?: [x: number, breed: number, boven: number, onder: number][]
  /** De reusachtige wolbol: waar hij opduikt, hoeveel tegels achter het robotje, en waar hij in de put valt. */
  jacht?: { start: number; terug: number; put: number }
  /** De eindbaas: de arena van x tot x, en op welke rij de vloer ligt. */
  baas?: { van: number; tot: number; rij: number }
  /** Het eindpunt; een baaslevel heeft er geen. */
  poort?: [x: number, rij: number]
  /** Deel van het level (0 tot 1) waarin het avond wordt. */
  avond?: [van: number, tot: number]
  /** De kracht die je krijgt door dit level uit te spelen; ze werkt daarna in elk level. */
  geeft?: 'zweven'
  sterren: [x: number, rij: number][]
}

export interface SpringlandWereld {
  id: SpringlandWereldId
  naam: string
  /** Plekjes op de getekende kaart (src/assets/springland/kaart.webp), in delen van de breedte en de hoogte, in speelvolgorde. */
  plekken: { level: SpringlandLevelId; x: number; y: number }[]
  /** De bochten van het pad tussen elk plekje en het volgende. */
  bochten: [x: number, y: number][][]
}

type Plek = [x: number, rij: number]
const boog = (x: number, y: number, n: number, hoog = 1.4): Plek[] => Array.from({ length: n }, (_, i) => [x + i, y - Math.sin(i / (n - 1) * Math.PI) * hoog])
const lijn = (x: number, y: number, n: number, stap = 1): Plek[] => Array.from({ length: n }, (_, i) => [x + i * stap, y])
const af = (x: number, y: number, n: number, dy: number): Plek[] => Array.from({ length: n }, (_, i) => [x + i, y + i * dy])

/** Hoe het robotje loopt. Vanzelf is voor wie nog klein is: het robotje loopt en stopt zelf, een tik is springen. */
export type SpringlandBesturing = 'zelf' | 'vanzelf'
export const springlandBesturing: Record<SpringlandBesturing, { label: string }> = { zelf: { label: 'Zelf lopen' }, vanzelf: { label: 'Vanzelf lopen' } }

/** Alle levels in speelvolgorde: een level gaat open als het vorige uitgespeeld is. */
export const springlandLevels: SpringlandLevel[] = [
  {
    id: 'weide', wereld: 'knutselland', naam: 'De vilten weide', omgeving: 'bos', breed: 262, rijen: 14, vloer: 12, start: [4, 12],
    grond: [
      [0, 18, 12], [19, 24, 11], [25, 33, 10], [37, 48, 12], [53, 60, 11], [61, 70, 12], [75, 88, 12], [100, 108, 11], [113, 124, 12],
      [125, 130, 8], [131, 140, 12], [148, 158, 10], [164, 176, 12], [177, 184, 9], [190, 204, 12], [209, 216, 11], [222, 261, 12]
    ],
    planken: [[39, 8, 4], [71, 6, 5], [187, 3, 4], [203, 7, 3], [218, 6, 3]],
    kratten: [[47, 11], [174, 11], [175, 11], [175, 10], [234, 11]],
    veren: [[68.5, 12], [183.5, 9]],
    platen: [{ soort: 'heen', x: 90, y: 11, n: 3, dx: 5, dy: 0, per: 5 }, { soort: 'val', x: 142, y: 11, n: 2 }, { soort: 'val', x: 145, y: 10, n: 2 }],
    wolbollen: [[13, 18, 12], [41, 45, 12], [79, 83, 12], [84, 88, 12], [134, 139, 12], [150, 156, 10], [167, 172, 12], [226, 231, 12], [237, 242, 12]],
    hommels: [[104.5, 7.4, 0, 1, 2.8], [200.5, 8.4, .4, .8, 2.8]],
    doornen: [[56, 2, 11], [116, 2, 12], [120.4, 2, 12], [196, 2, 12]],
    vlaggen: [[63, 12], [127, 8], [192, 12]],
    tandwielen: [[77.5, 4.4], [190, 1.6], [219.5, 4.6]],
    poort: [254, 12],
    sterren: [
      ...lijn(7, 10.8, 4), ...boog(15, 9, 4, 1), ...boog(20, 9, 4, .8), ...boog(33.6, 7.8, 4, 1.2), ...lijn(39.5, 6.8, 4), ...lijn(41, 10.8, 3), ...boog(49, 9, 4, 1.4), ...boog(55.4, 9, 4, .8),
      [68.5, 9], [68.5, 7.6], ...lijn(72, 4.8, 4), ...lijn(80, 10.8, 5), ...lijn(91, 9.2, 7), ...boog(109, 8.6, 4, 1.4), ...boog(115.6, 9.8, 4, .8), ...boog(120, 9.8, 4, .8),
      ...lijn(126, 6.8, 4), ...lijn(134, 10.8, 4), [143, 9.4], [146, 8.4], ...lijn(151, 8.8, 4), ...boog(159, 7.8, 5, 1.6), ...lijn(167, 10.8, 5), ...lijn(178, 7.6, 4),
      [183.5, 6.4], [183.5, 5], ...lijn(187.6, 1.9, 2), ...boog(195.4, 9.8, 4, .8), ...boog(205, 9.6, 4, 1.4), ...af(207, 4.6, 9, .12), ...boog(217, 9.4, 5, 1.6), ...lijn(226, 10.8, 5), ...lijn(238, 10.8, 4), ...lijn(247, 10.8, 4)
    ]
  },
  {
    id: 'lappenbos', wereld: 'knutselland', naam: 'Het lappenbos', omgeving: 'bos', breed: 372, rijen: 14, vloer: 12, start: [4, 12], avond: [.4, .65], geeft: 'zweven',
    // [van, tot en met, bovenste rij]
    grond: [
      // 1. Inlopen: trapje, eerste wolbol, eerste kuilen
      [0, 16, 12], [17, 22, 11], [23, 30, 10], [35, 47, 12],
      // 2. Kuilen met een hommel, planken die naar beneden vallen
      [48, 53, 12], [59, 62, 11], [74, 81, 12], [92, 101, 10], [107, 116, 12],
      // 3. Hommelkloof en de hoge muur
      [133, 139, 10], [140, 143, 6], [144, 151, 7], [152, 159, 12], [160, 168, 5],
      // 4. Hoog in de touwen
      [198, 208, 7], [209, 214, 9], [221, 238, 12],
      // 5. De grote wolbol komt eraan
      [239, 256, 12], [259, 270, 11], [271, 279, 10], [283, 295, 12], [296, 305, 11], [309, 319, 12], [320, 328, 11],
      // 6. Uitbollen naar de poort
      [335, 371, 12]
    ],
    planken: [[38, 8, 4], [99, 5, 4], [115, 7, 2], [178, 6, 2], [226, 6, 3], [345, 9, 3]],
    kratten: [[45, 11], [46, 11], [46, 10], [79, 11], [290, 11], [315, 11], [315, 10], [350, 11]],
    veren: [[97.5, 10], [157.5, 12]],

    // heen = gaat heen en weer aan touwen; val = de draad knapt als je erop staat
    platen: [
      { soort: 'heen', x: 64, y: 11, n: 3, dx: 6, dy: 0, per: 5 },
      { soort: 'val', x: 83, y: 11, n: 2 }, { soort: 'val', x: 86, y: 10, n: 2 }, { soort: 'val', x: 89, y: 9, n: 2 },
      { soort: 'heen', x: 125, y: 7, n: 3, dx: 0, dy: 4, per: 4.4 },
      { soort: 'val', x: 170, y: 5, n: 2 }, { soort: 'val', x: 174, y: 6, n: 2 },
      { soort: 'heen', x: 181, y: 6, n: 3, dx: 6, dy: 0, per: 5.2 },
      { soort: 'heen', x: 192, y: 4, n: 3, dx: 0, dy: 5, per: 4.6, fase: .3 },
      { soort: 'val', x: 216, y: 9, n: 2 }, { soort: 'val', x: 218.5, y: 10, n: 2 }
    ],

    // [linkergrens, rechtergrens, rij, springt hij?]
    wolbollen: [
      [11, 16, 12], [25, 30, 10], [41, 44, 12], [93, 95.5, 10], [108, 113, 12, 1],
      [145, 148, 7], [201, 204, 7, 1], [210, 214, 9], [228, 234, 12, 1], [341, 346, 12], [352, 358, 12, 1]
    ],
    // [x, rij, uitwijking x, uitwijking y, seconden]
    hommels: [
      [56, 8.6, 0, 1.2, 2.6], [119.4, 9, .6, .5, 2.4], [122.4, 8.4, .5, .7, 2.8], [130.6, 7.4, 0, 1.2, 2.6],
      [176.4, 3.6, 0, 1, 2.6], [189.6, 5, .4, 1, 2.4], [212, 6.2, 1.2, .3, 2.6]
    ],
    // [linkerkant, breedte, rij]
    doornen: [
      [19, 2, 11], [76, 2, 12], [98.6, 2, 10], [135.5, 2, 10], [149, 2.6, 7], [153, 2, 12], [198.8, 1.8, 7], [206, 2, 7],
      [224, 2, 12], [248, 2, 12], [264, 2, 11], [275, 2, 10], [301, 2, 11], [324, 2, 11], [348, 2, 12]
    ],
    vlaggen: [[50, 12], [109, 12], [162.5, 5], [236.5, 12]],
    tandwielen: [[102, 3.6], [122.4, 4.4], [227.5, 4.6]],
    jacht: { start: 243, terug: 5.5, put: 329.5 },
    poort: [366, 12],

    sterren: [
      ...lijn(7, 10.8, 3), ...boog(17.5, 8.4, 4), ...boog(31, 8.6, 4, 1.6), ...lijn(38.5, 6.8, 4), ...lijn(41.5, 10.8, 3),
      ...boog(53.6, 8.6, 5, 1.8), ...lijn(66, 9, 6), ...boog(75, 9.2, 4, .8), [84, 9.6], [87, 8.6], [90, 7.6], ...lijn(93, 8.8, 3), ...boog(97.5, 6.4, 3, 1), ...lijn(99.6, 3.6, 2),
      ...lijn(110, 10.6, 3), [115.5, 5.8], [116.5, 5.8], ...boog(118, 6.6, 6, 1), [126.5, 5], [126.5, 6], ...boog(134.5, 7.6, 4, .8), [141, 4.8], [142, 4.8], ...boog(148.6, 4.6, 4, .6),
      [157.5, 9.6], [157.5, 8.2], [157.5, 6.8], [157.5, 5.4], ...lijn(164.5, 3.8, 3), [171, 3.6], [175, 4.6], [179, 4.8], ...lijn(183, 4.4, 6), [193.5, 3], [193.5, 4.2],
      ...lijn(201, 5.6, 4), ...boog(205.6, 4.2, 4, .8), [217, 7.6], [219.5, 8.6], ...boog(223.2, 9.4, 4, .8), ...lijn(230, 10.6, 4),
      ...lijn(244, 10.6, 3), ...boog(247.5, 9.2, 4, .8), ...boog(256.4, 8.8, 4, 1), ...boog(263.4, 8.2, 4, .8), ...boog(274.4, 7.2, 4, .8), ...boog(279.6, 8.2, 5, 1.2), ...boog(288.6, 9, 4, .8),
      ...boog(300.4, 8.2, 4, .8), ...boog(305.6, 8.4, 5, 1), ...boog(313.4, 8.2, 4, .6), ...boog(323.4, 8.2, 4, .8), ...boog(328.8, 8, 8, 2.2),
      ...lijn(338, 10.6, 3), ...lijn(345.6, 7.8, 3), ...boog(347.5, 9, 4, .8), ...lijn(354, 10.6, 3), ...lijn(360, 10.6, 4)
    ]
  },
  {
    id: 'wolken', wereld: 'knutselland', naam: 'De wolkenschommels', omgeving: 'wolken', breed: 346, rijen: 14, vloer: 12, start: [4, 12],
    grond: [[0, 12, 12], [24, 33, 12], [154, 166, 12], [238, 250, 11], [278, 292, 12], [322, 345, 12]],
    planken: [
      [42, 5, 5], [50, 7, 3], [58, 8, 5], [74, 6, 6], [92, 9, 4], [104, 4, 6], [128, 9, 6], [137, 9, 6], [168, 5, 3], [177, 6, 3], [187, 4, 7], [221, 8, 5], [259, 3, 4], [315, 6, 3]
    ],
    kratten: [],
    veren: [[164.5, 12]],
    platen: [
      { soort: 'val', x: 65, y: 8, n: 2 }, { soort: 'val', x: 68, y: 7, n: 2 }, { soort: 'val', x: 71, y: 6, n: 2 },
      { soort: 'heen', x: 111, y: 5, n: 3, dx: 6, dy: 0, per: 5 }, { soort: 'heen', x: 122, y: 4, n: 3, dx: 0, dy: 5, per: 4.6 },
      { soort: 'val', x: 196, y: 4, n: 2 }, { soort: 'val', x: 199, y: 5, n: 2 }, { soort: 'val', x: 202, y: 6, n: 2 }, { soort: 'val', x: 205, y: 7, n: 2 },
      { soort: 'heen', x: 209, y: 8, n: 3, dx: 7, dy: 0, per: 5.4 }, { soort: 'heen', x: 295, y: 11, n: 3, dx: 4, dy: 0, per: 4.6 }, { soort: 'val', x: 303, y: 10, n: 2 }, { soort: 'val', x: 306, y: 9, n: 2 }
    ],
    wolbollen: [[26, 30, 12], [75, 80, 6], [138, 143, 9, 1], [158, 162, 12], [240, 246, 11, 1], [283, 291, 12, 1]],
    hommels: [[55, 5.6, 0, .8, 2.6], [86, 7.6, .6, .8, 2.6], [150, 9, .6, .8, 2.6], [213.5, 5, .6, .8, 2.6], [231.5, 8.6, .5, .9, 2.6], [312, 10, 0, 1, 2.4]],
    doornen: [[106.4, 1.6, 4], [222.8, 1.6, 8], [286, 2, 12]],
    vlaggen: [[60, 8], [130, 9], [190.5, 4], [279.5, 12]],
    tandwielen: [[99.5, 1.4], [178.5, 1.6], [254.5, .8]],
    wind: [[35.5, 4, 4, 14], [98, 3.4, 2.4, 14], [172.5, 3.4, 3, 14], [181.5, 3.4, 2.6, 14], [252.8, 3.6, 1.6, 14], [309.4, 3.4, 4.6, 14]],
    poort: [338, 12],
    sterren: [
      ...lijn(6, 10.8, 3), ...boog(13, 8, 10, 1.6), ...lijn(26, 10.8, 4), [37.5, 10], [37.5, 8.4], [37.5, 6.8], [37.5, 5.2], ...lijn(42.5, 3.8, 4), ...lijn(50.6, 5.8, 2), ...lijn(61, 6.8, 2), [66, 6.6], [69, 5.6], [72, 4.6],
      ...lijn(75, 4.8, 5), ...af(81, 4.4, 10, .3), [99.7, 10], [99.7, 8], [99.7, 6], [99.7, 4], ...boog(105.4, 2.4, 4, .6), ...lijn(113, 3.6, 6), [123.5, 5], [123.5, 7], ...lijn(131, 7.8, 3), ...lijn(138.5, 7.6, 4),
      ...af(144, 6.4, 11, .36), [164.5, 9], [164.5, 7.6], [164.5, 6.2], ...lijn(168.6, 3.8, 2), [174.2, 6], [174.2, 4.4], [183.2, 6], [183.2, 4.4], ...lijn(191.5, 2.8, 2), [197, 2.8], [200, 3.8], [203, 4.8], [206, 5.8], ...lijn(211, 6.6, 6),
      ...boog(222, 6, 4, .6), ...af(226, 5.4, 11, .4), ...lijn(241, 9.6, 5), [254.6, 8], [254.6, 6], [254.6, 4], [254.6, 2.4], ...lijn(259.6, 1.8, 3), ...af(263.6, 2.4, 14, .55), ...boog(285, 9.6, 4, .8), ...lijn(296, 9.6, 5),
      [304, 8.6], [307, 7.6], [311, 8], [311, 6.4], ...lijn(315.6, 4.8, 2), ...boog(318, 5.4, 4, .4), ...lijn(326, 10.8, 5)
    ]
  },
  {
    id: 'werkplaats', wereld: 'knutselland', naam: 'De werkplaats bij nacht', omgeving: 'werkplaats', breed: 312, rijen: 14, vloer: 12, start: [4, 12],
    grond: [
      [0, 20, 12], [21, 26, 9], [27, 40, 12], [48, 56, 10], [68, 74, 7], [80, 88, 3], [102, 112, 12], [113, 116, 8], [120, 123, 8], [124, 138, 12], [146, 150, 5],
      [173, 186, 9], [199, 206, 12], [208, 214, 4], [230, 250, 11], [265, 274, 10], [287, 311, 12]
    ],
    planken: [[32, 8, 3], [131, 7, 3], [178, 5, 3], [281, 7, 2]],
    kratten: [[18, 11], [19, 11], [19, 10], [38, 11], [182, 8], [183, 8], [183, 7], [240, 10]],
    veren: [[205.5, 12]],
    platen: [
      { soort: 'heen', x: 41.5, y: 11, n: 3, dx: 3, dy: 0, per: 4 }, { soort: 'val', x: 59, y: 10, n: 2 }, { soort: 'val', x: 62, y: 9, n: 2 }, { soort: 'val', x: 65, y: 8, n: 2 },
      { soort: 'heen', x: 140.5, y: 5, n: 3, dx: 0, dy: 6, per: 4.4 }, { soort: 'heen', x: 152, y: 5, n: 3, dx: 7, dy: 0, per: 5 }, { soort: 'val', x: 166, y: 6, n: 2 }, { soort: 'val', x: 169.5, y: 7, n: 2 },
      { soort: 'val', x: 252, y: 10, n: 2 }, { soort: 'val', x: 255, y: 9, n: 2 }, { soort: 'val', x: 258, y: 8, n: 2 }, { soort: 'val', x: 261, y: 9, n: 2 }, { soort: 'heen', x: 276, y: 9, n: 3, dx: 6, dy: 0, per: 4.4 }
    ],
    wolbollen: [[7, 12, 12, 1], [29, 36, 12, 1], [70, 74, 7, 1], [84, 88, 3], [107, 111, 12, 1], [128, 132, 12], [133, 138, 12, 1], [176, 181, 9, 1], [233, 238, 11, 1], [242, 249, 11, 1], [269, 274, 10, 1], [291, 296, 12, 1]],
    hommels: [[59.8, 6.6, .5, .6, 2.4], [93.5, 6, .5, .8, 2.4], [98, 8.4, .5, .8, 2.6], [163, 3.4, 0, 1, 2.4], [192.5, 8, .6, .8, 2.4], [218.4, 6, .3, .6, 2.4], [222.6, 7, .3, .6, 2.6], [226.6, 8, .3, .6, 2.4], [259, 5, .8, .4, 2.4], [280, 5.4, .5, .6, 2.4]],
    doornen: [[14, 2, 12], [51, 1.6, 10], [54.4, 1.6, 10], [104.4, 2, 12], [121.2, 1.6, 8], [147.4, 1.6, 5], [236, 2, 11], [266.6, 1.6, 10], [298, 2, 12]],
    vlaggen: [[49.4, 10], [82, 3], [125.6, 12], [174.4, 9], [231.4, 11]],
    tandwielen: [[132.5, 5.4], [179.5, 3.6], [282, 5.6]],
    wind: [[76, 3.4, 1.6, 14]],
    poort: [304, 12],
    sterren: [
      ...boog(13.4, 9.6, 4, .8), ...lijn(22, 7.6, 4), ...lijn(30, 10.8, 4), ...lijn(32.5, 6.8, 2), ...lijn(42.6, 9.4, 4), ...boog(50, 7.8, 4, .8), ...lijn(54, 7, 2), [60, 8.6], [63, 7.6], [66, 6.6], ...lijn(70, 5.6, 4), [77.7, 8], [77.7, 6], [77.7, 4], ...lijn(83, 1.8, 4),
      ...af(89, 2.6, 12, .6), ...boog(104, 9.4, 4, .8), ...lijn(113.6, 6.6, 3), ...boog(116.8, 6, 4, .8), ...lijn(127, 10.8, 4), [142, 9], [142, 7], [142, 5], ...boog(146.6, 2.8, 4, .6), ...lijn(155, 3.8, 6), [167, 4.6], [170.5, 5.6], ...lijn(175.5, 7.6, 4),
      ...af(187, 5.4, 11, .4), [205.5, 9], [205.5, 7.4], [205.5, 5.8], ...lijn(209, 2.6, 5), ...af(215.6, 3.4, 13, .4), ...lijn(233, 9.6, 3), ...lijn(243, 9.6, 5), [253, 8.4], [256, 7.4], [259, 6.6], [262, 7.4], ...lijn(270, 8.4, 4), ...lijn(277, 7.6, 3), ...boog(283.6, 7.6, 4, .6), ...lijn(291, 10.6, 4), ...boog(297.4, 9.6, 4, .8)
    ]
  },
  {
    id: 'krokoniet', wereld: 'knutselland', naam: 'Krokoniet', omgeving: 'werkplaats', breed: 40, rijen: 14, vloer: 12, start: [3, 12],
    grond: [[0, 39, 12]], planken: [], kratten: [], veren: [], platen: [], wolbollen: [], hommels: [], doornen: [],
    vlaggen: [[7, 12]], tandwielen: [], baas: { van: 10, tot: 29, rij: 12 },
    sterren: [...lijn(4.5, 10.8, 2)]
  }
]

export const springlandLevel = (id: SpringlandLevelId) => springlandLevels.find((l) => l.id === id)!
export const springlandVolgorde: SpringlandLevelId[] = springlandLevels.map((l) => l.id)
/** De levels die open moeten zijn voor de zweefsjaal: het level dat ze geeft moet uitgespeeld zijn. */
export const zweefLevel: SpringlandLevelId = springlandLevels.find((l) => l.geeft === 'zweven')!.id

export const springlandWerelden: SpringlandWereld[] = [
  {
    id: 'knutselland', naam: 'Knutselland',
    plekken: [
      { level: 'weide', x: .136, y: .775 }, { level: 'lappenbos', x: .315, y: .642 }, { level: 'wolken', x: .478, y: .509 },
      { level: 'werkplaats', x: .694, y: .437 }, { level: 'krokoniet', x: .861, y: .354 }
    ],
    bochten: [
      [[.184, .79], [.216, .755], [.24, .698], [.272, .662]], [[.352, .658], [.38, .627], [.4, .577], [.425, .541]],
      [[.513, .527], [.533, .563], [.569, .577], [.609, .541], [.641, .477]], [[.737, .463], [.769, .442], [.801, .392]]
    ]
  }
]

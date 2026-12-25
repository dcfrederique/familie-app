// De speelgoedkamers: proef van een nieuw startscherm voor de kinderen, met PixiJS (WebGL).
// De taakkamer met het prikbord is thuis; deuren gaan naar leren, spelen en de eigen kamer. Het figuurtje van het kind is de gids.
// Alles wat je ziet is geschilderd (webp-bladen); de code laat het bewegen, belicht het en regelt de camera.
(async () => {
  'use strict'
  const $ = (id) => document.getElementById(id)
  const { Application, Container, Sprite, Texture, Rectangle, Text, Graphics, NineSliceSprite, TilingSprite } = PIXI

  // ---------- gegevens ----------
  /** Uitsnede per stuk: blad, x, y, breed, hoog. */
  const STUK = {
    tafel: ['taken', 37, 33, 606, 484], speelgoed: ['taken', 733, 0, 555, 532], huiswerk: ['taken', 1379, 96, 635, 391], boeken: ['taken', 66, 544, 564, 480],
    tanden: ['taken', 824, 546, 346, 475], plant: ['taken', 1377, 514, 616, 515], fiets: ['taken', 31, 1039, 621, 476], afwas: ['taken', 700, 1051, 626, 456], pyjama: ['taken', 1404, 1038, 569, 475],
    loco: ['trein', 126, 34, 1086, 677], wiel: ['trein', 1398, 248, 446, 464], wagon: ['trein', 50, 869, 1032, 370], stoom: ['trein', 1136, 852, 438, 332], rail: ['trein', 0, 1328, 2048, 179],
    telraam: ['leren', 1, 88, 512, 649], boek: ['leren', 503, 124, 554, 592], bord: ['leren', 1064, 85, 442, 651], podium: ['leren', 1515, 104, 530, 620],
    memory: ['leren', 1, 915, 486, 443], puzzel: ['leren', 504, 845, 505, 590], pot: ['leren', 1019, 835, 469, 600], kraam: ['leren', 1506, 843, 539, 584],
    paneel: ['knoppen', 27, 45, 874, 556], plank: ['knoppen', 922, 26, 1104, 527], groen: ['knoppen', 13, 671, 637, 294], creme: ['knoppen', 658, 671, 634, 295],
    vink: ['knoppen', 1307, 640, 345, 343], luid: ['knoppen', 1671, 636, 354, 351], schijf: ['knoppen', 11, 1039, 427, 441], zandloper: ['knoppen', 463, 1034, 331, 461], brief: ['knoppen', 831, 1086, 450, 352],
    prikbord: ['prikbord', 59, 56, 1022, 595], blaadje: ['prikbord', 1139, 74, 436, 569], punaise: ['prikbord', 1688, 207, 244, 379],
    deurLeren: ['prikbord', 37, 719, 469, 766], deurSpelen: ['prikbord', 527, 717, 468, 769], deurEigen: ['prikbord', 1016, 717, 471, 768], goedgekeurd: ['prikbord', 1528, 824, 472, 471],
  }
  const TAAK = {
    tafel: ['Tafel dekken', 5], speelgoed: ['Speelgoed opruimen', 5], huiswerk: ['Huiswerk maken', 10], boeken: ['15 minuten lezen', 10], tanden: ['Tanden poetsen', 5],
    plant: ['Plantjes water geven', 5], fiets: ['Fiets binnenzetten', 5], afwas: ['Vaatwasser uitruimen', 5], pyjama: ['Pyjama aandoen', 5],
  }
  const KIND = {
    luca: { naam: 'Luca', leest: true, sterren: 50, taken: ['huiswerk', 'tafel', 'boeken', 'afwas', 'fiets', 'tanden'], bord: '7 × 8', aan: { kop: 'kort', trui: 'tshirt' } },
    yuna: { naam: 'Yuna', leest: true, sterren: 35, taken: ['tafel', 'huiswerk', 'plant', 'speelgoed', 'tanden'], bord: '8 + 5', aan: { kop: 'lang', trui: 'ster' } },
    feline: { naam: 'Feline', leest: false, sterren: 20, taken: ['speelgoed', 'tafel', 'plant', 'pyjama'], bord: 'A', aan: { kop: 'knot', trui: 'tshirt' } },
  }
  /** Elke kamer: muur, gespiegeld of niet, het raam [x, y, schaal] en de zonnestraal. */
  const ZAAL = {
    taken: { wand: 'taakkamer', raam: [284, 246, .56], peer: 'klein' },
    leren: { wand: 'kamer', raam: [798, 331, 1], peer: 'groot', dingen: [['telraam', 'Rekenen', 330], ['boek', 'Lezen', 285], ['bord', 'Schrijven', 330]] },
    spelen: { wand: 'kamer', spiegel: true, raam: [802, 331, 1], peer: 'groot', dingen: [['podium', 'Springland', 330], ['memory', 'Memory', 225], ['puzzel', 'Puzzels', 265]] },
    eigen: { wand: 'taakkamer', spiegel: true, raam: [1316, 246, .56], peer: 'klein', dingen: [['kraam', 'Winkel', 260]] },
  }
  /** De peertjes van de slinger per muur, in punten van de kamer (1600 × 900). */
  const PEER = {
    groot: [[167, 88], [324, 108], [413, 110], [545, 102], [632, 85], [726, 55], [877, 55], [967, 86], [1056, 103], [1198, 110], [1295, 108], [1430, 84]],
    klein: [[336, 84], [445, 108], [563, 127], [689, 132], [809, 136], [936, 132], [1057, 122], [1169, 119], [1280, 98], [1377, 80]],
  }
  /** Licht per uur: [uur, kamer, buiten, zonnestraal, sterkte straal, lampen, nacht] */
  const LICHT = [
    [6, 0xb9a0c4, 0xc79bb8, 0xffb27a, .25, .35, .35], [8, 0xffe9cf, 0xffe3c8, 0xffcf8a, .5, 0, 0], [12, 0xffffff, 0xffffff, 0xfff0c4, .36, 0, 0], [16, 0xfff4e0, 0xfff2dc, 0xffe0a0, .4, 0, 0],
    [18.5, 0xf2b98f, 0xff9d6b, 0xff9a4e, .5, .3, 0], [20, 0x8a78ae, 0x6a5aa8, 0x8a7dff, .16, .8, .7], [22, 0x5f5a9a, 0x2f3a86, 0x7f9cff, .2, 1, 1],
  ]
  /**
   * Het figuurtje is een blokjesmannetje: stuk = [blad, x, y, breed, hoog, draaipunt x, draaipunt y, schaal], in punten van 2048 × 1536 (bron/blok*.png).
   * De botten zijn even lang als die van het robotje in Springland (src/lib/springland/tekenen.ts), zodat het daar ook kan lopen.
   */
  const POP = {
    gewoon: ['blok', 670, 121, 312, 268, 823, 262, .87], blij: ['blok', 1088, 118, 332, 314, 1250, 262, .87], slaap: ['blok', 1555, 122, 340, 272, 1727, 262, .87],
    romp: ['blok', 94, 536, 498, 438, 345, 966, .72], heup: ['blok', 1502, 564, 426, 409, 1705, 745, .6],
    bovenarm: ['blok', 729, 536, 209, 417, 833, 600, .54], mouw: ['blok', 1113, 533, 201, 280, 1210, 595, .56], hand: ['blok', 1600, 984, 208, 216, 1698, 811, .56],
    dij: ['blok', 186, 1025, 285, 463, 328, 1100, .55], scheen: ['blok', 813, 1025, 251, 462, 940, 1095, .5], schoen: ['blok', 1357, 1201, 454, 251, 1540, 1185, .58],
    // recht van voren, voor de eigen kamer
    vRomp: ['blokvoor', 109, 1209, 360, 294, 289, 1497, 1], vMouw: ['blokvoor', 706, 1190, 141, 210, 776, 1228, 1.08], vHand: ['blokvoor', 904, 1304, 144, 160, 976, 1164, 1.08],
    vBenen: ['blokvoor', 1129, 1205, 292, 305, 1275, 1215, 1.15], vSchoenen: ['blokvoor', 1580, 1323, 380, 153, 1770, 1470, .95],
  }
  /**
   * De kleerkast. De id's zijn die van src/data/figuurtje.ts, zodat wat een kind al kocht blijft gelden. Elk stuk heeft een uitsnede schuin en een van voren.
   * Een hoofd met haar of hoed is één stuk met de nek als draaipunt; bij een trui hoort de kleur van de mouwen.
   */
  const KLEREN = {
    haar: [
      { id: 'kort', naam: 'Kort', schuin: ['blokhoofden', 73, 22, 402, 457, 282, 471, 1.26], voor: ['blokvoor', 130, 15, 333, 362, 296, 369, 1.68] },
      { id: 'lang', naam: 'Lang', schuin: ['blokhoofden', 559, 35, 426, 442, 793, 469, 1.26], voor: ['blokvoor', 592, 27, 360, 349, 774, 369, 1.68] },
      { id: 'knot', naam: 'Knotjes', schuin: ['blokhoofden', 1069, 34, 419, 443, 1286, 470, 1.26], voor: ['blokvoor', 1095, 20, 357, 357, 1274, 370, 1.68] },
      { id: 'krullen', naam: 'Krullen', schuin: ['blokhoofden', 1570, 19, 413, 459, 1789, 470, 1.26], voor: ['blokvoor', 1593, 14, 355, 363, 1768, 369, 1.68] },
      { id: 'stekels', naam: 'Stekels', schuin: ['hoofden2', 78, 20, 393, 460, 285, 471, 1.27], voor: ['hoofden2voor', 77, 28, 410, 451, 283, 471, 1.45] },
      { id: 'pony', naam: 'Pony', schuin: ['hoofden2', 576, 51, 408, 428, 792, 471, 1.27], voor: ['hoofden2voor', 565, 59, 408, 420, 771, 471, 1.45] },
      { id: 'staartjes', naam: 'Staartjes', schuin: ['hoofden2', 1041, 46, 478, 436, 1286, 471, 1.27], voor: ['hoofden2voor', 1036, 59, 476, 421, 1277, 471, 1.45] },
    ],
    hoed: [
      { id: 'pet', naam: 'Pet', schuin: ['blokhoofden', 65, 518, 421, 460, 282, 970, 1.26], voor: ['blokvoor', 120, 392, 351, 382, 296, 767, 1.68] },
      { id: 'dino', naam: 'Dino', schuin: ['blokhoofden', 560, 496, 437, 483, 800, 970, 1.26], voor: ['blokvoor', 592, 391, 363, 388, 775, 766, 1.68] },
      { id: 'kroon', naam: 'Kroon', schuin: ['blokhoofden', 1060, 506, 421, 473, 1283, 971, 1.26], voor: ['blokvoor', 1092, 391, 370, 383, 1275, 767, 1.68] },
      { id: 'helm', naam: 'Racehelm', schuin: ['blokhoofden', 1579, 539, 405, 440, 1792, 971, 1.26], voor: ['blokvoor', 1578, 407, 379, 367, 1767, 767, 1.68] },
      { id: 'muts', naam: 'Muts', schuin: ['hoofden2', 1587, 2, 390, 478, 1790, 472, 1.27], voor: ['hoofden2voor', 1568, 11, 401, 468, 1768, 472, 1.45] },
      { id: 'konijn', naam: 'Konijnenoren', schuin: ['hoofden2', 112, 476, 366, 505, 285, 972, 1.27], voor: ['hoofden2voor', 105, 483, 351, 498, 283, 973, 1.45] },
      { id: 'heksenhoed', naam: 'Heksenhoed', schuin: ['hoofden2', 544, 476, 469, 505, 798, 973, 1.27], voor: ['hoofden2voor', 529, 482, 465, 499, 769, 973, 1.45] },
      { id: 'kerstmuts', naam: 'Kerstmuts', schuin: ['hoofden2', 1018, 507, 475, 474, 1306, 972, 1.27], voor: ['hoofden2voor', 1012, 507, 468, 474, 1284, 973, 1.45] },
      { id: 'piratenhoed', naam: 'Piratenhoed', schuin: ['hoofden2', 1545, 527, 470, 455, 1793, 973, 1.27], voor: ['hoofden2voor', 1534, 531, 460, 450, 1767, 973, 1.45] },
      { id: 'koptelefoon', naam: 'Koptelefoon', schuin: ['hoofden2', 59, 1018, 481, 467, 301, 1476, 1.27], voor: ['hoofden2voor', 43, 1017, 475, 467, 283, 1476, 1.45] },
      { id: 'bouwhelm', naam: 'Bouwhelm', schuin: ['hoofden2', 586, 1004, 420, 480, 804, 1475, 1.27], voor: ['hoofden2voor', 558, 1002, 422, 482, 772, 1476, 1.45] },
      { id: 'uilenmuts', naam: 'Uilenmuts', schuin: ['hoofden2', 1080, 993, 416, 492, 1295, 1476, 1.27], voor: ['hoofden2voor', 1058, 1001, 431, 483, 1279, 1476, 1.45] },
      { id: 'robothelm', naam: 'Robothelm', schuin: ['hoofden2', 1581, 985, 419, 500, 1796, 1476, 1.27], voor: ['hoofden2voor', 1550, 983, 440, 501, 1768, 1476, 1.45] },
    ],
    gezicht: [
      { id: 'lach', naam: 'Lach', beeld: POP.gewoon },
      { id: 'verbaasd', naam: 'Verbaasd', beeld: ['delen2', 110, 50, 332, 296, 268, 193, .89] }, { id: 'knipoog', naam: 'Knipoog', beeld: ['delen2', 588, 50, 352, 290, 752, 194, .87] },
      { id: 'tong', naam: 'Tong', beeld: ['delen2', 1090, 50, 372, 330, 1267, 194, .81] }, { id: 'stoer', naam: 'Stoer', beeld: ['delen2', 1605, 70, 368, 254, 1780, 191, .84] },
      { id: 'groot', naam: 'Schater', beeld: ['delen2', 92, 428, 372, 306, 264, 554, .8] },
    ],
    trui: [
      { id: 'tshirt', naam: 'T-shirt', schuin: POP.romp, voor: POP.vRomp, mouw: 0x2f6df0 },
      { id: 'dino', naam: 'Dino', schuin: ['blokhoofden', 64, 1052, 416, 447, 272, 1493, 0.86], voor: ['blokvoor', 110, 799, 358, 355, 289, 1148, 1], mouw: 0xf58a24 },
      { id: 'racejas', naam: 'Racejas', schuin: ['blokhoofden', 570, 1053, 416, 445, 778, 1492, 0.86], voor: ['blokvoor', 596, 798, 357, 354, 774, 1146, 1], mouw: 0x3560c8 },
      { id: 'voetbal', naam: 'Voetbal', schuin: ['blokhoofden', 1069, 1058, 412, 440, 1275, 1492, 0.86], voor: ['blokvoor', 1089, 801, 372, 353, 1275, 1148, 1], mouw: 0x3f9a44 },
      { id: 'ster', naam: 'Ster', schuin: ['blokhoofden', 1569, 1052, 420, 448, 1779, 1494, 0.86], voor: ['blokvoor', 1580, 798, 376, 356, 1768, 1148, 1], mouw: 0xd23c34 },
      { id: 'nummer8', naam: 'Nummer 8', schuin: ['truien2', 73, 28, 445, 454, 295, 476, 0.8], voor: ['truien2voor', 67, 49, 417, 418, 275, 461, 0.86], mouw: 0xc92d2d },
      { id: 'regenjas', naam: 'Regenjas', schuin: ['truien2', 567, 28, 441, 455, 787, 477, 0.8], voor: ['truien2voor', 566, 50, 415, 418, 773, 462, 0.86], mouw: 0x1fb4bc },
      { id: 'streep', naam: 'Strepen', schuin: ['truien2', 1058, 28, 433, 455, 1274, 477, 0.8], voor: ['truien2voor', 1066, 50, 418, 417, 1275, 461, 0.86], mouw: 0x2f3f80 },
      { id: 'bliksem', naam: 'Bliksem', schuin: ['truien2', 1540, 28, 440, 455, 1760, 477, 0.8], voor: ['truien2voor', 1562, 49, 422, 419, 1773, 462, 0.86], mouw: 0x5d2468 },
      { id: 'kerstboom', naam: 'Kersttrui', schuin: ['truien2', 73, 510, 450, 463, 298, 967, 0.8], voor: ['truien2voor', 63, 540, 424, 424, 275, 958, 0.86], mouw: 0x567f2e },
      { id: 'sneeuwvlok', naam: 'Sneeuwvlok', schuin: ['truien2', 565, 510, 444, 463, 787, 967, 0.8], voor: ['truien2voor', 560, 540, 427, 425, 773, 959, 0.86], mouw: 0x74a4de },
      { id: 'pompoen', naam: 'Pompoen', schuin: ['truien2', 1052, 510, 445, 463, 1274, 967, 0.8], voor: ['truien2voor', 1057, 541, 426, 423, 1270, 958, 0.86], mouw: 0x333a7c },
      { id: 'robotshirt', naam: 'Robot', schuin: ['truien2', 1539, 510, 451, 463, 1764, 967, 0.8], voor: ['truien2voor', 1557, 541, 431, 423, 1772, 958, 0.86], mouw: 0xa39ea2 },
      { id: 'werkvest', naam: 'Werkvest', schuin: ['truien2', 66, 999, 454, 479, 293, 1472, 0.8], voor: ['truien2voor', 60, 1032, 430, 448, 275, 1474, 0.86], mouw: 0x333a7c },
      { id: 'pyjama', naam: 'Pyjama', schuin: ['truien2', 561, 999, 448, 477, 785, 1470, 0.8], voor: ['truien2voor', 557, 1032, 434, 448, 774, 1474, 0.86], mouw: 0xb588da },
      { id: 'rendiertrui', naam: 'Rendier', schuin: ['truien2', 1043, 999, 458, 478, 1272, 1471, 0.8], voor: ['truien2voor', 1050, 1032, 438, 448, 1269, 1474, 0.86], mouw: 0x8f4a2a },
      { id: 'glinsterjas', naam: 'Glinsterjas', schuin: ['truien2', 1537, 999, 461, 478, 1767, 1471, 0.8], voor: ['truien2voor', 1548, 1032, 447, 448, 1771, 1474, 0.86], mouw: 0xd9629f },
    ],
    broek: [
      { id: 'lang', naam: 'Lange broek', voor: POP.vBenen },
      { id: 'short', naam: 'Korte broek', voor: ['delen2voor', 107, 71, 369, 391, 291, 83, .9], dij: ['delen2', 660, 400, 221, 354, 770, 457, .72], scheen: ['delen2', 1181, 400, 191, 354, 1277, 470, .69] },
      { id: 'rok', naam: 'Rok', voor: ['delen2voor', 559, 73, 451, 389, 784, 85, .9], heup: ['delen2', 557, 804, 422, 303, 768, 905, .84], dij: ['delen2', 1181, 400, 191, 354, 1277, 470, .74], scheen: ['delen2', 1181, 400, 191, 354, 1277, 470, .69] },
      { id: 'salopette', naam: 'Salopette', voor: POP.vBenen, slab: ['delen2', 1095, 789, 372, 338, 1281, 1121, .93], vSlab: ['delen2voor', 1108, 75, 358, 360, 1287, 429, 1] },
    ],
    schoen: [
      { id: 'sport', naam: 'Schoenen', schuin: POP.schoen, voor: POP.vSchoenen },
      { id: 'laarzen', naam: 'Laarzen', schuin: ['delen2', 1605, 421, 375, 321, 1730, 525, .7], voor: ['delen2voor', 60, 601, 452, 320, 285, 915, .85] },
      { id: 'bloot', naam: 'Blote voeten', schuin: ['delen2', 74, 857, 378, 221, 189, 841, .66], voor: ['delen2voor', 572, 643, 428, 246, 786, 883, .85] },
    ],
    bril: [{ id: 'bril', naam: 'Bril', schuin: ['delen2', 1558, 851, 464, 218, 1814, 977, .64], voor: ['delen2voor', 1536, 160, 467, 214, 1758, 280, .665] }],
    cape: [{ id: 'cape', naam: 'Cape', schuin: ['delen2', 51, 1155, 412, 364, 276, 1180, 1.22], voor: ['delen2voor', 1046, 538, 487, 407, 1287, 560, 1.2] }],
    hand: [
      { id: 'toverstaf', naam: 'Toverstaf', voor: ['delen2voor', 1667, 521, 223, 425, 1778, 850, .8], recht: 1 }, { id: 'voetbal', naam: 'Voetbal', voor: ['delen2voor', 106, 1071, 351, 362, 281, 1120, .62], recht: 1 },
      { id: 'knuffel', naam: 'Knuffelbeer', voor: ['delen2voor', 579, 1010, 384, 464, 640, 1290, .6], recht: 1 }, { id: 'verrekijker', naam: 'Verrekijker', voor: ['delen2voor', 1046, 1077, 471, 345, 1281, 1130, .5], recht: 1 },
      { id: 'lantaarn', naam: 'Zaklamp', voor: ['delen2voor', 1635, 1012, 258, 461, 1763, 1310, .62], recht: 1 },
    ],
  }
  /** De tabbladen van de kast: welke soorten samen op een blad liggen. */
  const TABS = [['haar'], ['hoed'], ['gezicht'], ['trui'], ['broek', 'schoen'], ['bril', 'cape', 'hand']]
  /** Wat een kind aanheeft als het nog niets koos; haar en hoed zijn samen `kop`. */
  const GEWOON = { kop: 'kort', gezicht: 'lach', trui: 'tshirt', broek: 'lang', schoen: 'sport', bril: '', cape: '', hand: '' }
  const stukVan = (soort, id) => (soort === 'kop' ? [...KLEREN.haar, ...KLEREN.hoed] : KLEREN[soort]).find((k) => k.id === id)

  // ---------- hulpjes ----------
  const klem = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, kans = (a = 0, b = 1) => a + Math.random() * (b - a)
  const kleurMix = (a, b, t) => (Math.round(mix(a >> 16, b >> 16, t)) << 16) | (Math.round(mix(a >> 8 & 255, b >> 8 & 255, t)) << 8) | Math.round(mix(a & 255, b & 255, t))
  const uit = (t) => 1 - (1 - t) ** 3, inuit = (t) => t < .5 ? 4 * t ** 3 : 1 - ((-2 * t + 2) ** 3) / 2, veer = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, recht = (t) => t
  const RUSTIG = matchMedia('(prefers-reduced-motion: reduce)').matches
  let tweens = []
  /** Laat waarden naar een doel lopen; geeft een belofte terug. */
  const loop = (o, doel, duur, ease = uit, wacht = 0) => new Promise((ok) => {
    tweens = tweens.filter((w) => w.o !== o || !Object.keys(doel).some((k) => k in w.doel) || (w.ok(), false))
    tweens.push({ o, doel, van: null, t: -wacht, duur, ease, ok })
  })
  const pauze = (s) => loop({}, {}, s)
  function tweenStap(dt) {
    const nu = tweens
    for (const w of nu) {
      w.t += dt; if (w.t < 0) continue
      if (!w.van) { w.van = {}; for (const k in w.doel) w.van[k] = w.o[k] }
      const p = klem(w.t / w.duur, 0, 1), e = w.ease(p)
      for (const k in w.doel) w.o[k] = mix(w.van[k], w.doel[k], e)
      if (p >= 1) { w.klaar = true; w.ok() }
    }
    tweens = tweens.filter((w) => !w.klaar)
  }

  // ---------- geluid: kleine klanken, zonder bestanden ----------
  let ac = null, geluid = true
  const wek = () => { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)() } catch { /* zonder geluid */ } } if (ac?.state === 'suspended') ac.resume() }
  function toon(f, wanneer = 0, duur = .18, soort = 'triangle', luid = .12, naar = f) {
    if (!geluid || !ac || ac.state !== 'running') return
    const t = ac.currentTime + wanneer, o = ac.createOscillator(), g = ac.createGain()
    o.type = soort; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(naar, t + duur)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(luid, t + .012); g.gain.exponentialRampToValueAtTime(.0008, t + duur)
    o.connect(g).connect(ac.destination); o.start(t); o.stop(t + duur + .02)
  }
  const klank = {
    tik: () => toon(520, 0, .09, 'sine', .14, 760), hop: () => toon(260, 0, .22, 'sine', .14, 620), plof: () => toon(180, 0, .14, 'sine', .25, 90),
    ster: (i = 0) => { toon(880 * 1.122 ** (i % 8), 0, .25, 'triangle', .09); toon(1320 * 1.122 ** (i % 8), .05, .3, 'sine', .06) },
    fluit: () => { for (const d of [0, .32]) { toon(740, d, .24, 'triangle', .09); toon(932, d, .24, 'triangle', .08) } }, tsjoek: () => toon(120, 0, .08, 'square', .025, 70),
    feest: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => toon(f, i * .12, .3, 'triangle', .1)),
  }
  function zeg(tekst) {
    if (!geluid || !window.speechSynthesis) return
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(tekst); u.lang = 'nl-BE'; u.rate = .95; u.voice = speechSynthesis.getVoices().find((v) => v.lang.startsWith('nl')) || null; speechSynthesis.speak(u) } catch { /* stil */ }
  }

  // ---------- laden ----------
  const app = new Application()
  await app.init({ background: 0x3a1f14, antialias: false, resolution: 1, autoDensity: true, preference: 'webgl', powerPreference: 'high-performance', width: innerWidth, height: innerHeight })
  $('doek').appendChild(app.canvas)
  const bladen = ['taakkamer', 'kamer', 'prikbord', 'blok', 'blokhoofden', 'blokvoor', 'hoofden2', 'hoofden2voor', 'truien2', 'truien2voor', 'delen2', 'delen2voor', 'buiten', 'taken', 'trein', 'leren', 'knoppen', 'maan', 'ster', 'grond', 'krat', 'struik'], T = {}
  let geladen = 0
  const letters = document.fonts.load("800 30px 'Baloo 2'").catch(() => {})
  await Promise.all(bladen.map(async (n) => {
    const b = await createImageBitmap(await (await fetch(`${n}.webp`)).blob(), { premultiplyAlpha: 'premultiply' })
    T[n] = new Texture({ source: new PIXI.ImageSource({ resource: b, alphaMode: 'premultiplied-alpha', autoGenerateMipmaps: true, scaleMode: 'linear' }) })
    $('balk').style.width = `${++geladen / bladen.length * 100}%`
  }))
  await Promise.race([letters, new Promise((ok) => setTimeout(ok, 2500))])
  for (const [n, [b, x, y, w, h]] of Object.entries(STUK)) T[n] = new Texture({ source: T[b].source, frame: new Rectangle(x, y, w, h) })

  /** Zachte lichtvlekken komen uit een klein doekje. */
  const doekje = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return Texture.from(c) }
  T.gloed = doekje(128, 128, (c) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, '#fff'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(.6, 'rgba(255,255,255,.13)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128) })
  T.straal = doekje(256, 256, (c) => {
    // vier banen licht door de ruitjes, breder en vager naar beneden
    c.filter = 'blur(5px)'
    for (const [a, b] of [[.12, .3], [.36, .52]]) { const g = c.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.16, 'rgba(255,255,255,.45)'); g.addColorStop(.6, 'rgba(255,255,255,.2)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(a * 256, 4); c.lineTo(b * 256, 4); c.lineTo((b * 1.25 + .3) * 256, 250); c.lineTo((a * 1.1 + .22) * 256, 250); c.fill() }
  })
  T.rand = doekje(256, 160, (c) => { const g = c.createRadialGradient(128, 74, 50, 128, 80, 165); g.addColorStop(0, 'rgba(30,8,20,0)'); g.addColorStop(.55, 'rgba(30,8,20,.1)'); g.addColorStop(1, 'rgba(30,8,20,.72)'); c.fillStyle = g; c.fillRect(0, 0, 256, 160) })

  // ---------- bouwstenen ----------
  const prent = (n, h, ax = .5, ay = 1) => { const s = new Sprite(T[n]); s.anchor.set(ax, ay); if (h) s.scale.set(h / T[n].height); return s }
  const licht = (kleur, r) => { const s = new Sprite(T.gloed); s.anchor.set(.5); s.tint = kleur; s.width = s.height = r * 2; s.blendMode = 'add'; return s }
  const schaduw = (b, a = .5) => { const s = new Sprite(T.gloed); s.anchor.set(.5); s.tint = 0x1c0a10; s.alpha = a; s.width = b; s.height = b * .22; return s }
  const letter = (t, maat, kleur = 0x4a2414, extra = {}) => { const s = new Text({ text: t, resolution: 2.5, style: { fontFamily: ['Baloo 2', 'sans-serif'], fontWeight: '800', fontSize: maat, fill: kleur, align: 'center', lineHeight: maat * 1.05, ...extra } }); s.anchor.set(.5); return s }
  const opTik = (o, f) => { o.eventMode = 'static'; o.cursor = 'pointer'; o.on('pointertap', (e) => { e.stopPropagation(); wek(); f() }) }


  // ---------- lagen ----------
  const wereld = new Container(), hud = new Container(), bovenop = new Container(), spring = new Container()
  app.stage.addChild(wereld, spring, hud, bovenop)
  const buiten = new Container(), kamer = new Container(), schijn = new Container(), achter = new Container(), vloer = new Container(), lucht = new Container(), teksten = new Container()
  wereld.addChild(buiten, kamer, schijn, achter, vloer, lucht, teksten)
  vloer.sortableChildren = true

  // buiten: het landschap, sterren en de maan, op de plaats van het raam
  const uitzicht = new Container(); uitzicht.pivot.set(798, 331); buiten.addChild(uitzicht)
  const land = new Sprite(T.buiten); land.anchor.set(.5); land.position.set(798, 330); land.height = 560; land.scale.x = land.scale.y; uitzicht.addChild(land)
  const hemel = new Container(); uitzicht.addChild(hemel)
  for (let i = 0; i < 26; i++) { const s = licht(0xfff3c8, kans(3, 8)); s.position.set(kans(610, 990), kans(150, 340)); s.fase = kans(0, 6); hemel.addChild(s) }
  const maan = new Sprite(T.maan); maan.anchor.set(.5); maan.width = maan.height = 78; maan.position.set(885, 232); const maanGloed = licht(0xffe7a8, 120); maanGloed.alpha = .5; maanGloed.position.copyFrom(maan.position); hemel.addChild(maanGloed, maan)
  const wand = new Sprite(T.taakkamer); wand.anchor.set(.5, 0); wand.x = 800; kamer.addChild(wand)
  const peren = PEER.groot.map(() => { const c = new Container(); c.a = 0; c.doel = 0; c.addChild(licht(0xffb347, 95), licht(0xfff0b8, 26)); schijn.addChild(c); return c })
  const warm = licht(0xff9a3c, 640); warm.position.set(800, 560); schijn.addChild(warm)
  const straal = new Sprite(T.straal); straal.blendMode = 'add'; lucht.addChild(straal)
  const stofjes = Array.from({ length: 24 }, () => { const s = licht(0xffe9b0, kans(2.5, 5)); s.position.set(kans(250, 1350), kans(180, 820)); s.v = kans(4, 12); s.fase = kans(0, 6); lucht.addChild(s); return s })

  // ---------- het figuurtje: blokjesmannetje op een skelet ----------
  const BLAD = 5 / 8, uitsneden = new Map()
  /** Stuk van een blad, in punten van het grote blad. */
  const uitsnede = (blad, x, y, w, h) => { const k = blad + x + ',' + y + ',' + h; if (!uitsneden.has(k)) uitsneden.set(k, new Texture({ source: T[blad].source, frame: new Rectangle(x * BLAD, y * BLAD, w * BLAD, h * BLAD) })); return uitsneden.get(k) }
  function maakPop() {
    const W = .07, px = (v) => v * W, DIJ = 175 * W, SCHEEN = 152 * W, ENKEL = 155 * W, HEUP = 470 * W, BOVENARM = 156 * W, VER = 0xb09ab4
    const leg = (s, blad, x, y, w, h, ax, ay, z) => { s.texture = uitsnede(blad, x, y, w, h); s.anchor.set((ax - x) / w, (ay - y) / h); s.scale.set(z * W / BLAD) }
    const deel = (n, ver) => { const p = new Sprite(); leg(p, ...POP[n]); if (ver) p.tint = VER; return p }
    const hang = (x, y, ...k) => { const c = new Container(); c.position.set(px(x), px(y)); c.addChild(...k); return c }
    const c = new Container(), tol = new Container(), fig = new Container(), voor = new Container(), sch = schaduw(74, .55)
    // schuin van opzij: lopen, wijzen, springen
    const been = (ver) => { const s = { schoen: deel('schoen', ver), scheen: deel('scheen', ver), dij: deel('dij', ver) }; return { s, schoen: hang(0, 0, s.schoen), scheen: hang(0, 0, s.scheen), dij: hang(0, 0, s.dij) } }
    const arm = (x, y, ver) => { const m1 = deel('mouw', ver), m2 = deel('bovenarm', ver), ding = new Sprite(), houd = hang(0, 170, ding), onder = hang(0, 156, houd, m1, deel('hand', ver)), a = hang(x, y, onder, m2); Object.assign(a, { onder, ding, houd }); a.mouwen = [m1, m2]; a.ver = ver; return a }
    const gezicht = () => ({ gewoon: deel('gewoon'), blij: deel('blij'), slaap: deel('slaap') })
    const bV = been(true), bA = been(false), armA = arm(104, -240, true), armV = arm(-118, -240, false), hoofd = new Sprite(), romp = new Sprite(), slab = new Sprite(), heup = deel('heup'), bril = new Sprite(), cape = new Sprite(), doek = hang(-34, -318, cape), gez = gezicht()
    const smoel = hang(40, -196, gez.gewoon, gez.blij, gez.slaap, bril), kop = hang(6, -322, hoofd, smoel), lijf1 = hang(0, 0, doek, armA), lijf2 = hang(0, 0, heup), lijf3 = hang(0, 0, kop, romp, slab, armV)
    fig.addChild(lijf1, bV.dij, bV.scheen, bV.schoen, bA.dij, bA.scheen, bA.schoen, lijf2, lijf3)
    // recht van voren: omkleden
    const vArm = (k) => { const m = deel('vMouw'), ding = new Sprite(), houd = hang(0, 252, ding), a = hang(132 * k, -262, houd, m, deel('vHand')); Object.assign(a, { ding, houd, mouwen: [m] }); return a }
    const vL = vArm(-1), vR = vArm(1), vHoofd = new Sprite(), vRomp = new Sprite(), vSlab = new Sprite(), vBril = new Sprite(), vCape = new Sprite(), vBenen = deel('vBenen'), vSchoen = deel('vSchoenen'), vDoek = hang(0, -285, vCape), vGez = gezicht(), vSmoel = hang(0, -178, vGez.gewoon, vGez.blij, vGez.slaap, vBril), vKop = hang(0, -288, vHoofd, vSmoel); vSmoel.scale.set(.86)
    const vLijf = hang(0, -470, vL, vR, vKop, vRomp, vSlab), vRug = hang(0, -470, vDoek); voor.addChild(vRug, hang(0, -470, vBenen), hang(0, 0, vSchoen), vLijf); voor.visible = false
    const MIDDEN = px(-520); tol.addChild(fig, voor); tol.pivot.y = MIDDEN; c.addChild(sch, tol)
    const r = { c, x: 800, y: 790, schaal: 3.3, kijk: 1, loopt: 0, voor: false, lucht: '', sprong: 0, vy: 0, stand: 'rust', tot: 0, hoog: 0, z: 0, P: { vx: 2, vy: 0, ax: -2, ay: 0, vt: 0, at: 0, aF: 0, eF: .3, aB: 0, eB: .3, lean: 0, kop: 0, zak: 0 }, V: { l: .1, r: .1, k: 0, y: 0 }, draai: 1, wind: 0, recht: 0, houdt: false, plof: 0, blij: 0, salto: 0, rek: 0, juichTot: 0 }
    /** Trek kleren aan: de id's uit de kleerkast. */
    r.kleed = (aan) => {
      const a = { ...GEWOON, ...aan }, h = stukVan('kop', a.kop), t = stukVan('trui', a.trui), g = stukVan('gezicht', a.gezicht), b = stukVan('broek', a.broek), s = stukVan('schoen', a.schoen)
      const los = (sprite, uitsn) => { sprite.visible = !!uitsn; if (uitsn) leg(sprite, ...uitsn) }
      leg(hoofd, ...h.schuin); leg(vHoofd, ...h.voor); leg(romp, ...t.schuin); leg(vRomp, ...t.voor); leg(gez.gewoon, ...g.beeld); leg(vGez.gewoon, ...g.beeld)
      leg(heup, ...(b.heup || POP.heup)); leg(vBenen, ...b.voor); leg(vSchoen, ...s.voor); los(slab, b.slab); los(vSlab, b.vSlab)
      for (const q of [bV, bA]) { leg(q.s.dij, ...(b.dij || POP.dij)); leg(q.s.scheen, ...(b.scheen || POP.scheen)); leg(q.s.schoen, ...s.schuin) }
      const br = stukVan('bril', a.bril), ca = stukVan('cape', a.cape), ha = stukVan('hand', a.hand)
      los(bril, br?.schuin); los(vBril, br?.voor); los(cape, ca?.schuin); los(vCape, ca?.voor); los(armV.ding, ha?.voor); los(vR.ding, ha?.voor); armA.ding.visible = vL.ding.visible = false; r.recht = ha?.recht || 0; r.houdt = !!ha
      for (const m of [armA, armV, vL, vR]) for (const q of m.mouwen) q.tint = m.ver ? kleurMix(t.mouw, 0x4a3458, .35) : t.mouw
    }
    const poot = (b, hx, hy, x, y, t) => {
      let dx = x - hx, dy = -(ENKEL + y) - hy, d = Math.hypot(dx, dy); const m = DIJ + SCHEEN - .05
      if (d > m) { dx *= m / d; dy *= m / d; d = m }
      const kn = Math.acos(klem((DIJ * DIJ + d * d - SCHEEN * SCHEEN) / (2 * DIJ * d), -1, 1)), a1 = Math.atan2(-dx, dy) - kn, kx = hx - Math.sin(a1) * DIJ, ky = hy + Math.cos(a1) * DIJ
      b.schoen.position.set(hx + dx, hy + dy); b.schoen.rotation = t; b.scheen.position.set(kx, ky); b.scheen.rotation = Math.atan2(-(hx + dx - kx), hy + dy - ky); b.dij.position.set(hx, hy); b.dij.rotation = a1
    }
    /** Een sprong; in de lucht nog een keer = salto. Geeft 0 (kan niet), 1 of 2 terug. */
    r.spring = () => { if (r.sprong >= 2) return 0; r.sprong++; r.rek = 1; if (r.sprong === 2) { r.salto = .0001 } return r.sprong }
    r.land = () => { r.sprong = 0; r.salto = 0; r.lucht = ''; r.plof = .8; r.rek = 0 }
    /** Springen op de plaats, in de kamers. */
    r.hup = () => { if (r.zelf === undefined && r.hoog > 3 && !r.sprong) return 0; const n = r.spring(); if (n) { r.zelf = true; r.vy = n === 2 ? 150 : 165 } return n }
    r.stap = (dt, t) => {
      if (r.zelf) { r.vy -= 460 * dt; r.hoog += r.vy * dt; r.lucht = r.vy > 0 ? 'op' : 'neer'; if (r.hoog <= 0) { r.hoog = 0; r.zelf = undefined; r.land(); klank.plof(); r.opGrond?.() } }
      const d = { vx: 4, vy: 0, vt: 0, ax: -4, ay: 0, at: 0, aF: .08 + Math.sin(t * 1.3) * .04, eF: .22, aB: -.05 - Math.sin(t * 1.3) * .04, eB: .22, lean: Math.sin(t * .9) * .012, kop: Math.sin(t * 1.25) * .035, zak: .9 + Math.sin(t * 2.2) * .5 }
      const v = { l: .12 + Math.sin(t * 1.6) * .03, r: .12 + Math.sin(t * 1.6 + .5) * .03, k: Math.sin(t * 1.25) * .035, y: Math.sin(t * 2.2) * .5 }
      // met iets in de hand gaat die arm naar buiten, zodat je het ziet
      if (r.houdt) { d.aF = .62 + Math.sin(t * 1.3) * .04; d.eF = .75; v.r = .95 + Math.sin(t * 1.6) * .05 }
      let snel = 12, smoelen = 'gewoon'
      if (r.tot && t > r.tot) { r.stand = 'rust'; r.tot = 0 }
      if (r.salto) { r.salto = Math.min(1, r.salto + dt / .46); Object.assign(d, { vx: 7, vy: 15, vt: .3, ax: -2, ay: 13, at: .3, aF: .9, eF: 1.3, aB: .6, eB: 1.3, lean: .22, kop: .12, zak: 0 }); v.l = v.r = .5; snel = 26; smoelen = 'blij' }
      if (r.lucht && (!r.salto || r.salto >= 1)) {
        // omhoog: gestrekt met een knie op; omlaag: armen wijd en voeten zoeken de grond
        Object.assign(d, r.lucht === 'op' ? { vx: 11, vy: 13, vt: -.1, ax: -10, ay: 1, at: .75, aF: 1.85, eF: .3, aB: -.9, eB: .2, lean: .08, kop: -.08, zak: 0 } : { vx: 9, vy: 3, vt: -.25, ax: -9, ay: 6, at: .1, aF: 1.55, eF: .2, aB: -1.5, eB: .1, lean: -.03, kop: .06, zak: 0 }); v.l = v.r = r.lucht === 'op' ? 2.6 : 1.7; snel = 18; smoelen = 'blij'
      } else if (r.lucht) { /* salto */ } else if (r.loopt) {
        r.z += dt * 10.5; const s = Math.sin(r.z), k = Math.cos(r.z)
        Object.assign(d, { vx: k * 13, vy: Math.max(0, -s) * 9, vt: -s * .3, ax: -k * 13, ay: Math.max(0, s) * 9, at: s * .3, aF: -k * .9, eF: .8, aB: k * .9, eB: .8, lean: .1, kop: Math.sin(r.z * 2) * .03, zak: 1.5 + Math.abs(k) * 1.6 }); snel = 26; smoelen = 'blij'
      } else if (r.stand === 'zwaai') { d.aF = 1.5 + Math.sin(t * 12) * .06; d.eF = .75 + Math.sin(t * 12) * .4; d.kop = -.07; d.lean = -.04; v.r = 2.35 + Math.sin(t * 12) * .3; v.k = -.06; smoelen = 'blij' }
      else if (r.stand === 'wijs') { d.aF = 1.75 + Math.sin(t * 5) * .06; d.eF = .1; d.kop = -.05; d.lean = .05; smoelen = 'blij' }
      else if (r.stand === 'juich') { const q = Math.sin(t * 9); d.aF = 1.45 + q * .15; d.eF = .75 + q * .2; d.aB = -1.75 + q * .15; d.eB = -.5; d.zak = 2 + q * 2; d.kop = -.1; v.l = v.r = 2.5 + q * .2; smoelen = 'blij'; if (!r.zelf) r.hoog = Math.max(0, Math.sin(t * 6.5)) * 11 }
      if (r.stand !== 'juich' && !r.lucht && !r.zelf) r.hoog *= Math.exp(-dt * 12)
      if (t < r.blij) smoelen = 'blij'
      if (smoelen === 'gewoon' && t % 3.7 < .13) smoelen = 'slaap'
      const P = r.P, z = 1 - Math.exp(-dt * snel); for (const k in d) P[k] += (d[k] - P[k]) * z; for (const k in v) r.V[k] += (v[k] - r.V[k]) * z
      fig.visible = !r.voor; voor.visible = r.voor
      for (const g in gez) { gez[g].visible = g === smoelen; vGez[g].visible = g === smoelen }
      if (r.voor) { vL.rotation = r.V.l; vR.rotation = -r.V.r; vKop.rotation = r.V.k; vLijf.y = vRug.y = px(-470) + r.V.y; vDoek.rotation = Math.sin(t * 1.4) * .015; vR.houd.rotation = r.V.r * r.recht } else {
        const hy = -HEUP + P.zak
        poot(bV, px(50), hy, P.ax, P.ay, P.at); poot(bA, px(-34), hy, P.vx, P.vy, P.vt)
        for (const l of [lijf1, lijf2, lijf3]) { l.position.y = hy; l.rotation = P.lean }
        armA.rotation = -P.aB; armA.onder.rotation = -P.eB; armV.rotation = -P.aF; armV.onder.rotation = -P.eF; kop.rotation = P.kop - P.lean * .45; armV.houd.rotation = (P.aF + P.eF) * r.recht
        // de cape waait achteruit bij lopen en bolt op in de lucht
        const wind = r.lucht === 'neer' ? .75 : r.lucht || r.salto ? .3 : r.loopt ? .42 + Math.sin(r.z * 2) * .06 : .04 + Math.sin(t * 1.4) * .02; r.wind += (wind - r.wind) * (1 - Math.exp(-dt * 7)); doek.rotation = r.wind; doek.scale.x = 1 - r.wind * .25
      }
      r.draai += (r.kijk - r.draai) * (1 - Math.exp(-dt * 14)); const kr = r.voor ? 1 : Math.abs(r.draai) < .3 ? .3 * (Math.sign(r.draai) || 1) : r.draai
      // rekken bij het afzetten, platter bij het landen
      r.plof *= Math.exp(-dt * 6); r.rek *= Math.exp(-dt * 7); const q = Math.sin(r.plof * 9) * r.plof * .16, rk = Math.sin(Math.min(1, r.rek) * Math.PI) * .13
      tol.scale.set(kr * (1 - q - rk * .6), 1 + q + rk); tol.rotation = r.salto && r.salto < 1 ? inuit(r.salto) * Math.PI * 2 * (kr < 0 ? -1 : 1) : 0; tol.y = MIDDEN * (1 + q + rk) - r.hoog
      sch.alpha = klem(.55 - r.hoog * .008, .1, 1); sch.width = 74 * (1 - klem(r.hoog / 160, 0, .5))
      c.position.set(r.x, r.y); c.scale.set(r.schaal); c.zIndex = r.y
    }
    r.loopNaar = async (x, duurMax = 1.3) => { const af = Math.abs(x - r.x); if (af < 6) return; r.kijk = Math.sign(x - r.x); r.loopt++; await loop(r, { x }, klem(af / 460, .25, duurMax), (t) => t < .5 ? mix(t, 2 * t * t, .5) : mix(t, 1 - 2 * (1 - t) ** 2, .5)); r.loopt-- }
    r.doe = (stand, s = 1.6) => { r.stand = stand; r.tot = tijd + s }
    return r
  }

  // ---------- toestand ----------
  const L = { k: 1, W: 1440, H: 850, links: 80, rechts: 1520, boven: 30, onder: 880, spoor: 850, ww: 140, t: 1 }
  const cam = { x: 800, y: 455, z: 1 }, zon = { uur: 10 }, VLOER = 722
  let tijd = 0, kind = KIND.luca, taken = [], zaal = 'taken', bezig = false, sterren = 0, wijsX = 0, wijsY = 0, ronde = 0, laatst = 0
  const trein = new Container(); let wagons = [], wielen = [], loco = null
  const tr = { x: 0, wiebel: 0 }; let vorigeTrein = 0
  const spoor = [0, 1].map(() => { const s = new Sprite(T.rail); vloer.addChild(s); return s })
  vloer.addChild(trein)
  const pop = maakPop(); vloer.addChild(pop.c); opTik(pop.c, () => tikPop())
  const stoom = Array.from({ length: 14 }, () => { const s = prent('stoom', 0, .5, .5); s.leven = 9; s.visible = false; vloer.addChild(s); s.zIndex = 2000; return s })
  let stoomNr = 0
  const pufje = (x, y, kracht = 1) => { const s = stoom[stoomNr++ % stoom.length]; Object.assign(s, { leven: 0, vx: kans(-34, -8), vy: kans(-60, -35) * kracht, groot: kans(.1, .16) * kracht, visible: true }); s.position.set(x, y); s.scale.set(0); s.rotation = kans(-.6, .6) }
  const vonken = Array.from({ length: 90 }, () => { const s = new Sprite(T.ster); s.anchor.set(.5); s.leven = 9; s.visible = false; bovenop.addChild(s); return s }); let vonkNr = 0
  /** Sterretjes op het scherm (in beeldpunten). */
  const vonk = (x, y, n, kracht = 1) => { for (let i = 0; i < n; i++) { const s = vonken[vonkNr++ % vonken.length], a = kans(0, 6.28), v = kans(90, 340) * kracht * U; Object.assign(s, { leven: 0, duur: kans(.6, 1.2), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120 * U, vr: kans(-6, 6), groot: kans(.1, .3) * U, visible: true }); s.scale.set(0); s.position.set(x, y) } }
  const maat = (n, m) => { const t = T[n]; return m / Math.max(t.width * .92, t.height) }
  /** Een vlak dat uitrekt zonder dat de randen vervormen. */
  const rek = (n, rand, z) => { const s = new NineSliceSprite({ texture: T[n], leftWidth: rand, rightWidth: rand, topHeight: rand, bottomHeight: rand }); s.scale.set(z); s.zet = (x, y, w, h) => { s.position.set(x, y); s.width = w / s.scale.x; s.height = h / s.scale.y }; return s }

  // ---------- het prikbord ----------
  const bordje = new Container(), bordSch = schaduw(100, .5), bordVlak = rek('prikbord', 96, .62), uithang = new Container(); bordje.addChild(bordSch, bordVlak); achter.addChild(bordje, uithang)
  const plank = prent('plank', 0, .5, 0), groet = letter('', 40, 0xfff3d6, { stroke: { color: 0x17403f, width: 6, join: 'round' } }), sub = letter('', 27, 0xffe08a, { stroke: { color: 0x17403f, width: 5, join: 'round' } }); uithang.addChild(plank, groet, sub)
  const zwaai = { a: .05, v: 0 }
  opTik(uithang, () => { klank.tik(); zwaai.v += 1.6; zeg(`Hoi ${kind.naam}! ${tellen() ? `Nog ${tellen()} ${tellen() === 1 ? 'taak' : 'taken'}.` : 'Alles is klaar!'}`) })
  const tellen = () => taken.filter((t) => t.stand === 'te_doen').length, volgende = () => taken.find((t) => t.stand === 'te_doen')
  function maakTaken() {
    for (const t of taken) t.c.destroy({ children: true })
    taken = kind.taken.map((n, i) => {
      const c = new Container(), gl = licht(0xffe08a, 100), blad = rek('blaadje', 90, .3), s = prent(n, 0, .5, .5), pin = prent('punaise', 0, .5, .9), naam = letter(TAAK[n][0], 20, 0x4a2414), loon = new Container(), merk = new Container()
      c.addChild(gl, blad, s, naam, loon, pin, merk); bordje.addChild(c)
      const t = { n, naam: TAAK[n][0], ster: TAAK[n][1], c, gl, blad, s, pin, tekst: naam, loon, merk, stand: 'te_doen', sprong: 0, fase: kans(0, 6), draai: [-.018, .014, -.01, .02, -.015, .01][i % 6] }
      gl.alpha = 0; opTik(c, () => tikTaak(t)); return t
    })
  }
  function plaatsBord() {
    const b = L.bord, rnd = 40 * L.k; bordVlak.scale.set(.62 * L.k); bordVlak.zet(b.x, b.y, b.w, b.h); bordSch.position.set(b.x + b.w / 2, b.y + b.h); bordSch.width = b.w * 1.15; bordSch.height = 70
    uithang.position.set(b.x + b.w / 2, L.boven - 16); const pz = L.plank / 1104; plank.scale.set(pz); groet.scale.set(L.plank / 330); sub.scale.set(L.plank / 330); groet.y = kind.leest ? L.plank * .295 : L.plank * .345; sub.y = L.plank * .395
    // zoek de verdeling waarbij de kaartjes het grootst zijn
    const n = taken.length, iw = b.w - 2 * rnd - 14 * L.k, ih = b.h - 2 * rnd - 26 * L.k, g = 14 * L.k; let kol = 1, best = 0
    for (let k = 1; k <= n; k++) { const r = Math.ceil(n / k), w = (iw - (k - 1) * g) / k, h = (ih - (r - 1) * g) / r, q = Math.max(Math.min(w / 1.02, h), kind.leest ? Math.min(w / 1.6, h) * 1.12 : 0) - (k * r - n) * 6; if (q > best) { best = q; kol = k } }
    const rij = Math.ceil(n / kol), w = (iw - (kol - 1) * g) / kol, h = (ih - (rij - 1) * g) / rij
    taken.forEach((t, i) => {
      const r = Math.floor(i / kol), inRij = Math.min(kol, n - r * kol), j = i - r * kol; t.w = w; t.h = h; t.ligt = kind.leest && w / h > 1.28
      t.x = b.x + b.w / 2 + (j - (inRij - 1) / 2) * (w + g); t.y = b.y + b.h / 2 + 6 * L.k + (r - (rij - 1) / 2) * (h + g); t.c.position.set(t.x, t.y); t.c.rotation = t.draai
      t.blad.zet(-w / 2, -h / 2, w, h); t.gl.width = w * 1.9; t.gl.height = h * 1.9; t.pin.scale.set(34 * L.k / 379); t.pin.position.set(0, -h / 2 + 18 * L.k)
      const lees = kind.leest, m = L.tekst, ligt = t.ligt; t.tekst.visible = lees; t.tekst.scale.set(1); t.tekst.style.fontSize = m; t.tekst.style.lineHeight = m * .98; t.tekst.style.wordWrap = true; t.tekst.style.wordWrapWidth = w - 20 * L.k
      const th = lees ? m * 2 : 0, lh = m * 1.35, ph = h - th - lh - 32 * L.k; t.basis = maat(t.n, Math.min(ph, w * .8)); t.s.y = t.sy = -h / 2 + 20 * L.k + ph / 2
      t.tekst.y = h / 2 - lh - th / 2 - 11 * L.k; if (lees) t.tekst.scale.set(Math.min(1, (w - 16 * L.k) / t.tekst.width)); t.loon.removeChildren().forEach((c) => c.destroy())
      if (lees) { const l = letter(`+${t.ster}`, m * 1.05, 0xb5530f), z = new Sprite(T.ster); z.anchor.set(.5); z.scale.set(m * 1.25 / T.ster.height); z.x = m * .95; l.x = -m * .6; t.loon.addChild(l, z) } else for (let q = 0; q < t.ster; q++) { const z = new Sprite(T.ster); z.anchor.set(.5); z.scale.set(m * 1.3 / T.ster.height); z.x = (q - (t.ster - 1) / 2) * m * 1.25; t.loon.addChild(z) }
      t.loon.x = t.tekst.x = t.s.x = 0; t.loon.y = h / 2 - lh * .5 - 9 * L.k
      if (ligt) { // breed kaartje: het prentje links, de tekst rechts
        const pw = Math.min(w * .37, h * .86); t.basis = maat(t.n, Math.min(pw, h * .68)); t.s.x = -w / 2 + 12 * L.k + pw / 2; t.s.y = t.sy = 5 * L.k; t.tekst.style.wordWrapWidth = w - pw - 26 * L.k; t.tekst.x = t.loon.x = (pw + 4 * L.k) / 2; t.tekst.y = -m * .55; t.tekst.scale.set(Math.min(1, (w - pw - 28 * L.k) / t.tekst.width)); t.loon.y = t.tekst.y + t.tekst.height / 2 + m * .85 }
      zetMerk(t)
    })
  }
  /** Zandloper: een ouder moet nog kijken. Gouden vinkje: goedgekeurd. */
  function zetMerk(t) {
    t.merk.removeChildren().forEach((c) => c.destroy()); const klaar = t.stand !== 'te_doen', bleek = t.stand === 'wacht' ? 0xd9cdbb : 0xfff0cf; t.blad.tint = klaar ? bleek : 0xffffff; t.s.tint = klaar && t.stand === 'wacht' ? 0xcfc6c0 : 0xffffff; t.pin.visible = !klaar || t.stand === 'wacht'
    if (!klaar) return
    const m = Math.min(t.w, t.h) * (t.stand === 'gedaan' ? .46 : .4), s = prent(t.stand === 'gedaan' ? 'goedgekeurd' : 'zandloper', m, .5, .5); t.merk.position.set(t.ligt ? -t.w / 2 + m * .48 : t.w / 2 - m * .5, -t.h / 2 + m * .52); t.merk.addChild(s); s.rotation = t.stand === 'gedaan' ? .12 : 0
  }
  async function tikTaak(t) {
    if (bezig) return
    klank.tik(); t.sprong = 1; laatst = tijd
    if (t.stand === 'te_doen') return openKaart(t)
    pop.kijk = 1; pop.doe('wijs', 1.4); ballonTekst(t.stand === 'wacht' ? 'Mama of papa kijkt nog' : 'Goed gedaan!', 2.4); if (!kind.leest) zeg(t.stand === 'wacht' ? `${t.naam}. Mama of papa kijkt nog.` : `${t.naam}. Goed gedaan!`)
  }
  /** Klaar: stempel op het kaartje en het voorwerp springt mee op het treintje. Kort, zodat een kind er meteen nog een kan aantikken. */
  async function klaar(t) {
    if (t.stand !== 'te_doen') return
    t.stand = 'wacht'; laatst = tijd; const r = ronde, w = wagons[taken.indexOf(t)]; hudTekst(); peertjes(); pop.kijk = 1; pop.doe('juich', 1); klank.hop(); zetMerk(t); t.sprong = 1; t.merk.scale.set(2.4); loop(t.merk.scale, { x: 1, y: 1 }, .4, veer)
    if (!tellen()) bezig = true
    const s = prent(t.n, 0, .5, .5), s0 = t.basis, s1 = maat(t.n, L.ww * .66), van = { x: t.x + t.s.x, y: t.y + t.sy }, naar = { x: trein.x + w.x, y: trein.y + w.vloerY - L.ww * .2 }, b = { p: 0 }; teksten.addChild(s)
    s.stap = () => { const p = b.p; s.position.set(mix(van.x, naar.x, p), mix(van.y, naar.y, p) - Math.sin(p * Math.PI) * 60 * L.k); s.scale.set(mix(s0, s1, p)); s.rotation = Math.sin(p * Math.PI) * .3 }; s.stap(); vliegers.add(s)
    await loop(b, { p: 1 }, .55, (p) => p * p * .6 + p * .4); vliegers.delete(s); s.destroy(); if (r !== ronde) return
    laad(t, w); klank.plof(); loop(w, { y: 6 }, .07).then(() => loop(w, { y: 0 }, .35, veer)); const q = scherm(naar.x, naar.y); vonk(q.x, q.y, 9, .7); klank.ster(taken.length - tellen())
    if (tellen()) { ballonTekst(kind.leest ? (tellen() === 1 ? 'Nog eentje!' : 'Goed bezig!') : '', 1.6); if (!kind.leest) zeg('Goed zo!') } else vertrek(r)
  }
  function laad(t, w) { w.lading.removeChildren().forEach((c) => c.destroy()); const s = prent(t.n, 0); s.scale.set(maat(t.n, L.ww * .66)); w.lading.addChild(s) }
  function peertjes() { const deel = taken.length ? 1 - tellen() / taken.length : 0, n = Math.round(deel * PEER[ZAAL[zaal].peer].length); peren.forEach((p, i) => { p.doel = i < n ? 1 : 0 }) }
  /** Alles klaar: het treintje rijdt naar mama en papa en komt terug met de sterren. */
  async function vertrek(r) {
    if (weg === r) return; weg = r
    klank.fluit(); klank.feest(); hudTekst('Alles klaar!'); vonk(app.screen.width / 2, app.screen.height * .35, 40, 1.5); pop.doe('juich', 3.4); for (let i = 0; i < 5; i++) setTimeout(() => pufVanTrein(1.4), i * 150)
    ballonTekst(kind.leest ? 'De trein rijdt naar mama en papa' : '', 4)
    await pauze(.8); await loop(tr, { x: L.W + 200 }, 2, (t) => t ** 2.2); if (r !== ronde) return
    await pauze(.8); if (r !== ronde) return
    for (const w of wagons) w.lading.removeChildren().forEach((c) => c.destroy())
    tr.x = -L.W - 200; vorigeTrein = tr.x; klank.fluit(); await loop(tr, { x: 0 }, 1.8, uit); if (r !== ronde) return
    pop.doe('juich', 3); await keurGoed(); if (r === ronde) bezig = false
  }
  async function keurGoed() {
    const nieuw = taken.filter((t) => t.stand === 'wacht' && !t.keurt), beloftes = []; let i = 0
    nieuw.forEach((t, v) => { t.keurt = true; loop({}, {}, v * .16).then(() => { if (t.c.destroyed) return; t.stand = 'gedaan'; zetMerk(t); t.sprong = 1; t.merk.scale.set(2.2); loop(t.merk.scale, { x: 1, y: 1 }, .35, veer); klank.plof() })
      const q = zaal === 'taken' ? scherm(t.x, t.y) : { x: app.screen.width / 2, y: app.screen.height }, doel = potPlek()
      for (let j = 0; j < 5; j++) { const s = new Sprite(T.ster), n = i++; s.anchor.set(.5); s.scale.set(.36 * U); s.alpha = 0; bovenop.addChild(s)
        const b = { p: 0 }, r = ronde, erbij = t.ster / 5; s.stap = () => { const p = b.p; s.alpha = p > 0 ? 1 : 0; s.position.set(mix(q.x, doel.x, p) + Math.sin(p * 3.14) * (j - 2) * 26 * U, mix(q.y, doel.y, p) - Math.sin(p * 3.14) * 90 * U); s.rotation = p * 5 }
        vliegers.add(s); beloftes.push(loop(b, { p: 1 }, .8, inuit, .2 + v * .16 + j * .05).then(() => { vliegers.delete(s); s.destroy(); if (r !== ronde) return; sterren += erbij; potTekst(); klank.ster(n); potje.sprong = 1 })) } })
    await Promise.all(beloftes)
  }
  const vliegers = new Set(); let weg = 0

  // ---------- het treintje: de beloning onderaan ----------
  function maakTrein() {
    trein.removeChildren().forEach((c) => c.destroy({ children: true })); wagons = []; wielen = []
    const k = L.k * .7, n = taken.length, hl = 146 * k, bl = hl * 1086 / 677, x1 = L.links + 285 * L.k, vrij = L.rechts - x1 - bl
    L.ww = Math.min(190 * k, vrij / n); const totaal = bl + n * L.ww - 8, x0 = x1 + (L.rechts - x1 - totaal) / 2
    const wiel = (o, x, d) => { const w = prent('wiel', d, .5, .5); w.position.set(x, -d / 2); w.d = d; o.addChild(w); wielen.push(w) }
    const sch = schaduw(totaal * 1.06, .55); sch.height = 30 * k; sch.position.set(x0 + totaal / 2, 4); trein.addChild(sch)
    taken.forEach((t, i) => {
      const c = new Container(), lading = new Container(), s = prent('wagon', 0), d = 44 * k; s.scale.set((L.ww + 8 * k) / 1032); s.y = -d * .52
      c.position.set(x0 + (i + .5) * L.ww, 0); c.basis = c.x; c.vloerY = -d * .52 - L.ww * .25; lading.y = c.vloerY; c.lading = lading
      c.addChild(lading, s); wiel(c, -L.ww * .28, d); wiel(c, L.ww * .28, d); trein.addChild(c); wagons.push(c); if (t.stand === 'wacht') laad(t, c)
    })
    loco = new Container(); const s = prent('loco', hl), d = 62 * k; s.y = -d * .5; loco.addChild(s); wiel(loco, -bl * .31, d); wiel(loco, bl * .02, d * .82); wiel(loco, bl * .3, d * .82); loco.position.set(x0 + n * L.ww + bl / 2 - 6, 0); loco.basis = loco.x; loco.pijp = [bl * .27, -d * .5 - hl]; trein.addChild(loco)
    opTik(trein, () => { klank.fluit(); for (let i = 0; i < 4; i++) setTimeout(() => pufVanTrein(1.3), i * 120); loop(tr, { wiebel: 1 }, .12).then(() => loop(tr, { wiebel: 0 }, .6)) })
  }
  const pufVanTrein = (kr = 1) => { if (zaal === 'taken') pufje(trein.x + loco.x + loco.pijp[0], trein.y + loco.pijp[1], kr * L.k) }

  // ---------- deuren en kamers ----------
  const deuren = {}, dingen = {}
  for (const [z, n, naam] of [['eigen', 'deurEigen', ''], ['leren', 'deurLeren', 'Leren'], ['spelen', 'deurSpelen', 'Spelen']]) {
    const c = new Container(), s = prent(n, 330), sch = schaduw(250, .6), b = new Container(); c.addChild(sch, s); c.s = s; c.sprong = 0
    if (naam) { const l = letter(naam, 38), k = prent('creme', 74, .5, .5); k.width = l.width + 70; b.addChild(k, l); b.y = -34; c.addChild(b) } c.b = b; achter.addChild(c); deuren[z] = c; opTik(c, () => gaNaar(z))
  }
  function maakDing(n, z, naam) {
    const c = new Container(), s = prent(n, 200), sch = schaduw(T[n].width / T[n].height * 200 * 1.15, .6); sch.y = -4
    const b = new Container(), k = prent('creme', 58, .5, .5), t = letter(naam, 29); k.width = Math.max(150, t.width + 56); b.addChild(k, t); b.y = 26
    c.addChild(sch, s, b); Object.assign(c, { s, bord: b, zaal: z, naam, n, fase: kans(0, 6), sprong: 0 }); vloer.addChild(c); dingen[n] = c; opTik(c, () => tikDing(c))
  }
  for (const z in ZAAL) for (const [n, naam] of ZAAL[z].dingen || []) maakDing(n, z, naam)
  const krijt = letter('7 × 8', 74, 0xf3f0e2, { fontWeight: '700' }); krijt.position.set(8, -430); krijt.rotation = -.05; dingen.bord.s.addChild(krijt)

  /** De kleerkast in de eigen kamer: bovenaan de tabbladen met een prentje, daaronder alle stukken van dat tabblad in één oogopslag. */
  const kast = new Container(), kastVlak = rek('prikbord', 96, .62), kastje = [], tabjes = []; kast.addChild(kastVlak); achter.addChild(kast); let tab = 0
  /** Het prentje van een stuk: de uitsnede van voren, een gezicht op een kaal hoofd, een salopette met slab. */
  function icoon(soort, k) {
    const c = new Container(), leg = (f, x = 0, y = 0) => { const s = new Sprite(uitsnede(...f.slice(0, 5))); s.anchor.set((f[5] - f[1]) / f[3], (f[6] - f[2]) / f[4]); s.scale.set(f[7]); s.position.set(x, y); c.addChild(s); return s }
    if (soort === 'gezicht') { leg(['blok', 106, 44, 436, 462, 334, 492, .92]); leg(k.beeld, 25, -122) } else { leg(k.voor); if (k.vSlab) leg(k.vSlab) }
    const b = c.getLocalBounds(); c.pivot.set(b.x + b.width / 2, b.y + b.height / 2); c.bw = b.width; c.bh = b.height; return c
  }
  const vakje = (soort, k, ouder) => { const c = new Container(), blad = rek('blaadje', 90, .3), s = icoon(soort, k), aan = prent('vink', 40, .5, .5); c.addChild(blad, s, aan); ouder.addChild(c); return { c, blad, s, aan, soort, id: k.id, sprong: 0 } }
  TABS.forEach((soorten, i) => { const q = vakje(soorten[0], KLEREN[soorten[0]][i === 1 ? 2 : i === 2 ? 5 : i === 3 ? 1 : 0], kast); q.aan.visible = false; tabjes.push(q); opTik(q.c, () => { if (bezig || tab === i) return; tab = i; klank.tik(); q.sprong = 1; plaatsKast() }) })
  TABS.forEach((soorten, i) => { for (const soort of soorten) for (const k of KLEREN[soort]) {
    const q = vakje(soort, k, kast), plek = i < 2 ? 'kop' : soort; q.tab = i; q.plek = plek; kastje.push(q)
    // extraatjes kunnen ook weer uit
    opTik(q.c, () => { if (bezig) return; const weg = i === 5 && kind.aan[plek] === k.id; kind.aan[plek] = weg ? '' : k.id; pop.kleed(kind.aan); toonAan(); klank.ster(kastje.indexOf(q) % 8); q.sprong = 1; if (soort !== 'gezicht') pop.blij = tijd + 1.4; if (!pop.sprong) tikSprong(); const p = scherm(pop.x, pop.y - 200 * L.k); vonk(p.x, p.y, 10, .9) })
  } })
  const toonAan = () => { for (const q of kastje) { const a = (kind.aan[q.plek] ?? GEWOON[q.plek]) === q.id; q.aan.visible = a; q.blad.tint = a ? 0xffe6a6 : 0xffffff } }
  function plaatsKast() {
    const b = L.kast, rnd = 40 * L.k, g = 10 * L.k, iw = b.w - 2 * rnd; kastVlak.scale.set(.62 * L.k); kastVlak.zet(b.x, b.y, b.w, b.h)
    const zet = (q, x, y, w, h) => { q.c.position.set(x + w / 2, y + h / 2); q.blad.zet(-w / 2, -h / 2, w, h); q.basis = Math.min(w * .8 / q.s.bw, h * .84 / q.s.bh); q.aan.scale.set(36 * L.k / T.vink.height); q.aan.position.set(w / 2 - 14 * L.k, h / 2 - 14 * L.k) }
    const th = Math.max(b.h * .17, 84 * L.k), tw = (iw - 5 * g) / 6
    tabjes.forEach((q, i) => { zet(q, b.x + rnd + i * (tw + g), b.y + rnd - 8 * L.k, tw, th); q.blad.tint = i === tab ? 0xffd25e : 0xd9c3a4; q.s.alpha = i === tab ? 1 : .85 })
    // zoek de verdeling waarbij de vakjes het grootst zijn
    const lijst = kastje.filter((q) => q.tab === tab), n = lijst.length, y0 = b.y + rnd + th + 12 * L.k, ih = b.y + b.h - rnd - y0; let kol = 1, best = 0
    for (let k = 1; k <= n; k++) { const r = Math.ceil(n / k), m = Math.min((iw - (k - 1) * g) / k, (ih - (r - 1) * g) / r) - (k * r - n) * 2; if (m > best) { best = m; kol = k } }
    const rij = Math.ceil(n / kol), w = (iw - (kol - 1) * g) / kol, h = (ih - (rij - 1) * g) / rij
    for (const q of kastje) q.c.visible = q.tab === tab
    lijst.forEach((q, i) => { const r = Math.floor(i / kol), inRij = Math.min(kol, n - r * kol); zet(q, b.x + rnd + (i - r * kol) * (w + g) + (kol - inRij) * (w + g) / 2, y0 + r * (h + g), w, h) })
    toonAan()
  }

  /** Zet de juiste muur, het raam, de spullen en het figuurtje klaar. */
  function richtIn(z) {
    zaal = z; const Z = ZAAL[z], sp = Z.spiegel ? -1 : 1, t = z === 'taken'; wand.texture = T[Z.wand]; wand.height = 900; wand.scale.x = wand.scale.y * sp
    uitzicht.position.set(Z.raam[0], Z.raam[1]); uitzicht.scale.set(Z.raam[2])
    peren.forEach((p, i) => { const q = PEER[Z.peer][i]; p.aan = !!q; if (q) p.position.set(sp > 0 ? q[0] : 1600 - q[0], q[1]) })
    straal.position.set(Z.raam[0] - (Z.peer === 'klein' ? 110 : 240) * sp, Z.raam[1] - (Z.peer === 'klein' ? 40 : 180)); straal.width = 980; straal.height = 720; straal.scale.x = Math.abs(straal.scale.x) * sp
    bordje.visible = uithang.visible = trein.visible = t; for (const s of spoor) s.visible = t; for (const d in deuren) deuren[d].visible = t; kast.visible = z === 'eigen'
    for (const s of stoom) s.visible = false
    for (const n in dingen) dingen[n].visible = dingen[n].zaal === z
    hudRechts.visible = true; terug.visible = !t; terugT.text = String(tellen()); terugK.visible = tellen() > 0; ballon.alpha = 0; peertjes()
    const p = L.pop[z]; Object.assign(pop, { x: p[0], y: p[1], schaal: p[2], kijk: p[3], draai: p[3], voor: z === 'eigen', hoog: 0, zelf: undefined }); pop.land(); pop.plof = 0
  }
  async function gaNaar(z) {
    if (bezig || zaal === z) return
    bezig = true; laatst = tijd; const r = ronde, d = deuren[z]; klank.hop(); if (!kind.leest) zeg({ leren: 'Leren', spelen: 'Spelen', eigen: 'Mijn kamer', taken: 'Mijn taken' }[z])
    if (d?.visible) { d.sprong = 1; const q = { x: d.x, y: d.y - 150, z: 1.7 }; loop(cam, RUSTIG ? {} : q, .5, (t) => t * t); await loop(iris, { a: 1 }, .34, inuit, .14) } else await loop(iris, { a: 1 }, .28)
    if (r !== ronde) return
    richtIn(z); Object.assign(cam, thuisplek(), RUSTIG ? {} : { z: 1.12 }); loop(cam, thuisplek(), .7, uit)
    const doel = L.pop[z], van = doel[3] > 0 ? L.links - 120 : L.rechts + 120; pop.x = van; pop.voor = false; pop.loopNaar(doel[0], .8).then(() => { if (r !== ronde) return; pop.voor = z === 'eigen'; pop.kijk = pop.draai = doel[3]; pop.doe(z === 'taken' ? 'wijs' : 'zwaai', 1.6); if (z === 'eigen') ballonTekst(kind.leest ? 'Wat trek ik aan?' : '', 2.6); if (z === 'leren') ballonTekst(kind.leest ? 'Wat leren we vandaag?' : '', 2.6); if (z === 'spelen') ballonTekst(kind.leest ? 'Welk spel kies je?' : '', 2.6) })
    await loop(iris, { a: 0 }, .3); bezig = false
  }
  function tikPop() { if (bezig) return; klank.tik(); if (zaal === 'taken') gaNaar('eigen'); else tikSprong() }
  /** Tik = springen, nog eens tikken in de lucht = salto. */
  function tikSprong() { const n = pop.hup(); if (!n) return; klank.hop(); if (n === 2) { const p = scherm(pop.x, pop.y - (pop.hoog + 45) * pop.schaal); vonk(p.x, p.y, 16, 1.1); klank.ster(5) } }
  async function tikDing(c) {
    if (bezig) return
    klank.tik(); c.sprong = 1; if (!kind.leest) zeg(c.naam)
    bezig = true; const r = ronde; loop(cam, { x: klem(c.x, 330, 1270), y: c.y - 130, z: 1.7 }, .5, inuit); await loop(iris, { a: 1 }, .42, inuit, .1); if (r !== ronde) return
    if (c.n === 'podium') { await startSprong(); return }
    meld(kind.leest ? `Hier gaat ${c.naam} open` : '', c.n); await pauze(1.4); if (r !== ronde) return; meldBord.visible = false
    Object.assign(cam, thuisplek()); await loop(iris, { a: 0 }, .35); bezig = false
  }

  // ---------- voorproefje: hetzelfde figuurtje loopt en springt in Springland ----------
  const SP = { aan: false, x: 0, y: 0, vy: 0, grond: 0, k: 1, spullen: [] }
  const spLand = new Sprite(T.buiten), spStruik = new Container(), spGrond = new TilingSprite({ texture: T.grond, width: 100, height: 194 }), spSpul = new Container(), spTekst = letter('Tik om te springen', 34, 0xfff3d6, { stroke: { color: 0x3a1f14, width: 6, join: 'round' } }), spVang = new Sprite(Texture.WHITE); spLand.anchor.set(.5, .62); spVang.alpha = 0
  spring.addChild(spLand, spStruik, spGrond, spSpul, spTekst, spVang); spring.visible = false; opTik(spVang, () => { const n = pop.spring(); if (!n) return; SP.vy = n === 2 ? -1080 : -1180; pop.lucht = 'op'; klank.hop(); spTekst.text = 'Tik nog eens in de lucht'; if (n === 2) { spTekst.visible = false; vonk(pop.x, pop.y - 110 * SP.k, 14, 1); klank.ster(5) } wolkje(n === 2 ? 5 : 3) })
  for (let i = 0; i < 5; i++) { const s = prent('struik', 150); spStruik.addChild(s) }
  const wolkjes = Array.from({ length: 14 }, () => { const s = prent('stoom', 0, .5, .5); s.visible = false; spStruik.parent.addChildAt(s, 3); return s }); let wolkNr = 0
  /** Stofwolkjes bij afzetten en landen. */
  const wolkje = (n) => { for (let i = 0; i < n; i++) { const s = wolkjes[wolkNr++ % wolkjes.length]; Object.assign(s, { leven: 0, vx: (i - (n - 1) / 2) * 90 + kans(-20, 20) - 120, vy: kans(-60, -20), visible: true }); s.position.set(pop.x, pop.y - 8 * SP.k); s.scale.set(0) } }
  function zetSprong() {
    const w = app.screen.width, h = app.screen.height, k = SP.k = h / 800; SP.grond = h - 150 * k; const z = Math.max(w * 1.1 / T.buiten.width, h * 1.1 / T.buiten.height); spLand.scale.set(z); spLand.position.set(w / 2, h * .55)
    spGrond.width = w / k; spGrond.scale.set(k); spGrond.position.set(0, SP.grond - 14 * k); spTekst.position.set(w / 2, h * .2); spTekst.scale.set(k); spVang.width = w; spVang.height = h; spVang.y = 0
  }
  async function startSprong() {
    zetSprong(); for (const s of wolkjes) s.visible = false; for (const s of SP.spullen) s.destroy(); SP.spullen = []; Object.assign(SP, { aan: true, x: 0, y: 0, vy: 0 }); spTekst.text = 'Tik om te springen'; spTekst.visible = kind.leest; pop.voor = false; pop.land(); pop.plof = 0
    for (let i = 0; i < 14; i++) { const krat = i % 3 === 1, s = krat ? prent('krat', 104) : prent('ster', 62, .5, .5); s.krat = krat; s.wx = 900 + i * 300; s.wy = krat ? 0 : -(i % 3 === 0 ? 110 : 300); spSpul.addChild(s); SP.spullen.push(s) }
    spring.addChildAt(pop.c, spring.getChildIndex(spTekst)); pop.loopt = 1; pop.kijk = pop.draai = 1; pop.stand = 'rust'; spring.visible = true; wereld.visible = false; terug.visible = true; await loop(iris, { a: 0 }, .35); bezig = false
  }
  async function stopSprong() {
    if (!SP.aan) return; bezig = true; await loop(iris, { a: 1 }, .28); sluitSprong(); richtIn('spelen'); Object.assign(cam, thuisplek()); await loop(iris, { a: 0 }, .3); bezig = false
  }
  function sluitSprong() { if (!SP.aan) return; SP.aan = false; spring.visible = false; wereld.visible = true; vloer.addChild(pop.c); pop.loopt = 0; pop.land(); pop.hoog = 0 }
  function stapSprong(dt) {
    const w = app.screen.width, k = SP.k, px0 = 300; let v = 330
    SP.vy += 2900 * dt; let bodem = 0
    for (const s of SP.spullen) if (s.krat && s.visible) { const dx = s.wx - SP.x; if (Math.abs(dx) < 74) { if (SP.y <= -78 && SP.vy >= 0) bodem = -88; else if (dx > 0 && SP.y > -78) v = 0 } }
    SP.y += SP.vy * dt; if (SP.y >= bodem) { if (SP.vy > 500) { pop.land(); klank.plof(); wolkje(4) } else if (pop.lucht) { pop.land(); pop.plof = 0 } SP.y = bodem; SP.vy = 0 } else pop.lucht = SP.vy < 0 ? 'op' : SP.y < bodem - 6 ? 'neer' : ''
    for (const s of wolkjes) if (s.visible) { s.leven += dt; const q = s.leven / .55; if (q >= 1) { s.visible = false; continue } s.x += (s.vx - v * .6) * dt * k; s.y += s.vy * dt * k; s.scale.set((.09 + q * .12) * k); s.alpha = (1 - q) * .9 }
    if (v === 0 && !pop.lucht && Math.sin(tijd * 3) > .9 && kind.leest) spTekst.visible = true
    SP.x += v * dt; pop.loopt = v ? 1 : 0; pop.x = px0 * k; pop.y = SP.grond + (SP.y + 12) * k; pop.schaal = 2.4 * k; spGrond.tilePosition.x = -SP.x; spLand.x = w / 2 - Math.sin(SP.x * .0004) * w * .04
    spStruik.children.forEach((s, i) => { const b = w / k + 300; s.scale.set(k * 150 / T.struik.height); s.position.set((((i * 420 - SP.x * .55) % b + b) % b - 150) * k, SP.grond + 4 * k) })
    for (const s of SP.spullen) {
      if (s.wx < SP.x - 420) { s.wx += 14 * 300; s.visible = true }
      const g = (s.krat ? 104 / T.krat.height : 62 / T.ster.height) * k; s.scale.set(g); s.position.set((px0 + s.wx - SP.x) * k, SP.grond + (s.wy + (s.krat ? 10 : Math.sin(tijd * 3 + s.wx) * 8)) * k)
      if (!s.krat && s.visible && Math.abs(s.wx - SP.x) < 60 && Math.abs(s.wy - (SP.y - 90)) < 105) { s.visible = false; klank.ster(Math.round(s.wx / 300)); vonk(s.x, s.y, 8, .8) }
    }
  }

  // ---------- rechtsboven en terug ----------
  let U = 1
  const hudRechts = new Container(), potje = new Container(), brief = new Container(), terug = new Container(); hud.addChild(hudRechts, terug)
  const potGlas = prent('pot', 0, .5, .5), potSterren = new Container(), potAantal = new Container(), potKussen = prent('creme', 0, .5, .5), potLetter = letter('50', 32); potAantal.addChild(potKussen, potLetter); potje.addChild(potGlas, potSterren, potAantal); potje.sprong = brief.sprong = 0; brief.addChild(prent('brief', 74, .5, .5))
  for (const [c, m] of [[brief, 160], [potje, 230]]) { const d = licht(0x1c0a10, m / 1.35); d.blendMode = 'normal'; d.alpha = .7; c.addChildAt(d, 0) }
  hudRechts.addChild(brief, potje)
  // terug naar het prikbord, met het aantal taken dat nog wacht
  const terugV = rek('prikbord', 96, .2), terugP = new Graphics().moveTo(8, -17).lineTo(-11, 0).lineTo(8, 17).stroke({ width: 10, color: 0x4a2414, cap: 'round', join: 'round' }), terugK = new Container(), terugT = letter('6', 26, 0xffffff); terugV.zet(-66, -44, 132, 88); terugK.addChild(new Graphics().circle(0, 0, 20).fill(0xc8321f).stroke({ width: 4, color: 0xfff3d6 }), terugT); terugK.position.set(62, -38); terug.addChild(terugV, terugP, terugK)
  opTik(terug, () => { if (bezig) return; klank.tik(); if (SP.aan) stopSprong(); else gaNaar('taken') })
  opTik(potje, () => { klank.ster(3); potje.sprong = 1; zeg(`Je hebt ${Math.round(sterren)} sterren`) })
  opTik(brief, () => { klank.tik(); brief.sprong = 1; if (!kind.leest) zeg('Berichtje sturen') })
  const potPlek = () => ({ x: hudRechts.x + potje.x, y: hudRechts.y + potje.y })
  function hudTekst(vast) { const n = tellen(); groet.text = `Hoi ${kind.naam}!`; sub.text = vast || (n ? `Nog ${n} ${n === 1 ? 'taak' : 'taken'}` : 'Alles klaar!'); sub.visible = kind.leest; for (const t of [groet]) t.scale.set(Math.min(1, 236 / (t.width / t.scale.x)) * L.plank / 330) }
  function potTekst() {
    potLetter.text = String(Math.round(sterren)); const n = klem(Math.round(sterren / 5), 0, 22)
    while (potSterren.children.length < n) { const i = potSterren.children.length, rij = i < 5 ? 0 : i < 11 ? 1 : i < 17 ? 2 : 3, inRij = [5, 6, 6, 5][rij], j = i - [0, 5, 11, 17][rij], s = new Sprite(T.ster); s.anchor.set(.5); s.scale.set(.25); s.position.set((j - (inRij - 1) / 2) * 15 + (rij % 2) * 2, 36 - rij * 15); s.rotation = i * 1.3; potSterren.addChild(s) }
    while (potSterren.children.length > n) potSterren.removeChildAt(potSterren.children.length - 1).destroy()
  }

  // ---------- ballon, kaart en melding ----------
  const ballon = new Container(), ballonK = prent('creme', 0, .5, 1), ballonT = letter('', 27, 0x4a2414, { wordWrap: true, wordWrapWidth: 250 }); ballon.addChild(ballonK, ballonT); ballon.alpha = 0; ballon.eventMode = 'none'; teksten.addChild(ballon); let ballonTot = 0
  function ballonTekst(t, s = 3) { if (!t) return; ballonT.text = t; ballonK.height = ballonT.height + 36; ballonK.width = ballonT.width + 62; ballonT.y = -ballonK.height / 2; ballonTot = tijd + s; const m = L.k * L.t; ballon.scale.set(.3 * m); loop(ballon, { alpha: 1 }, .15); loop(ballon.scale, { x: m, y: m }, .4, veer) }

  const waas = new Sprite(Texture.WHITE); waas.tint = 0x1d0a12; waas.alpha = 0; waas.visible = false; waas.eventMode = 'static'; waas.on('pointertap', () => sluitKaart())
  const kaart = new Container(); kaart.visible = false; bovenop.addChildAt(waas, 0); bovenop.addChildAt(kaart, 1)
  let kaartTaak = null
  function openKaart(t) {
    kaartTaak = t; bezig = true; kaart.removeChildren().forEach((c) => c.destroy({ children: true })); ballon.alpha = 0
    const p = prent('paneel', 460, .5, .5), v = licht(0xffd873, 190), s = prent(t.n, 0, .5, .5); s.scale.set(maat(t.n, 220)); s.position.set(-158, -8); v.position.set(-158, -8); v.alpha = .55; s.fase = 1; kaart.vang = s
    const luid = new Container(); luid.addChild(prent('luid', 92, .5, .5)); luid.position.set(300, -168); opTik(luid, () => { zeg(t.naam); loop(luid.scale, { x: 1.15, y: 1.15 }, .08).then(() => loop(luid.scale, { x: 1, y: 1 }, .3, veer)) })
    kaart.addChild(p, v, s, luid); p.eventMode = 'static'; p.on('pointertap', (e) => e.stopPropagation())
    const knop = (n, tekst, x, y, h, kleur, f) => { const c = new Container(), k = prent(n, h, .5, .5); c.addChild(k); if (tekst) { const l = letter(tekst, h * .42, kleur); l.y = -1; c.addChild(l) } c.position.set(x, y); opTik(c, f); kaart.addChild(c); return c }
    if (kind.leest) {
      const n = letter(t.naam, 42, 0x4a2414, { wordWrap: true, wordWrapWidth: 270 }); n.position.set(110, -92); kaart.addChild(n)
      const st = new Container(), l = letter(`+${t.ster}`, 38, 0xb5530f), z = new Sprite(T.ster); z.anchor.set(.5); z.scale.set(.52); z.x = 52; l.x = -26; st.addChild(l, z); st.position.set(105, -12); kaart.addChild(st)
      knop('groen', 'Klaar!', 118, 62, 92, 0xffffff, () => { sluitKaart(true); bezig = false; klaar(t) }); knop('creme', 'Nog niet', 118, 136, 54, 0x4a2414, () => sluitKaart())
    } else {
      knop('vink', '', 122, -22, 178, 0, () => { sluitKaart(true); bezig = false; klaar(t) }); for (let i = 0; i < t.ster; i++) { const z = new Sprite(T.ster); z.anchor.set(.5); z.scale.set(.4); z.position.set(122 + (i - (t.ster - 1) / 2) * 42, 104); kaart.addChild(z) } zeg(`${t.naam}. Klaar?`)
    }
    kaart.visible = waas.visible = true; const m = Math.min(app.screen.width / 800, app.screen.height / 540, 1.5 * U); kaart.position.set(app.screen.width / 2, app.screen.height / 2); kaart.scale.set(m * .4); kaart.alpha = 0
    loop(waas, { alpha: .55 }, .25); loop(kaart, { alpha: 1 }, .15); loop(kaart.scale, { x: m, y: m }, .5, veer)
  }
  function sluitKaart(gaDoor) { if (!kaartTaak) return; kaartTaak = null; klank.tik(); if (!gaDoor) bezig = false; kaart.vang = null; loop(waas, { alpha: 0 }, .25).then(() => { if (!kaartTaak) kaart.visible = waas.visible = false }); loop(kaart, { alpha: 0 }, .18); loop(kaart.scale, { x: kaart.scale.x * .7, y: kaart.scale.y * .7 }, .2) }
  const irisVlak = new Sprite(Texture.WHITE); irisVlak.tint = 0x2a120c; irisVlak.alpha = 0; const iris = { a: 0 }
  const meldBord = new Container(); meldBord.visible = false; bovenop.addChild(irisVlak, meldBord)
  function meld(tekst, n) { meldBord.removeChildren().forEach((c) => c.destroy({ children: true })); const s = prent(n, 300, .5, .5); s.y = -40; meldBord.addChild(licht(0xffb75a, 300), s); if (tekst) { const l = letter(tekst, 40, 0xfff3d6); l.y = 160; meldBord.addChild(l) } meldBord.position.set(app.screen.width / 2, app.screen.height / 2); const m = Math.min(1.3 * U, app.screen.height / 480); meldBord.scale.set(m * .6); meldBord.visible = true; loop(meldBord.scale, { x: m, y: m }, .5, veer) }
  const rand = new Sprite(T.rand); app.stage.addChildAt(rand, 1)

  // ---------- maten ----------
  let scherpte = 0
  /** Grootte van een punt in de wereld op het scherm. */
  const S = () => app.screen.width / L.W * cam.z
  const scherm = (x, y) => ({ x: app.screen.width / 2 + (x - kijkX) * S(), y: app.screen.height / 2 + (y - kijkY) * S() })
  const thuisplek = () => ({ x: 800, y: L.onder - L.H / 2, z: 1 })
  let kijkX = 800, kijkY = 455
  function meet() {
    const w = innerWidth, h = innerHeight, a = w / h
    $('draai').style.display = a < 1.15 ? 'grid' : 'none'
    // nooit meer dan ongeveer 3 miljoen beeldpunten tekenen: scherp genoeg op 2800 × 2000, en vlot
    const top = Math.min(window.devicePixelRatio || 1, Math.sqrt(3.0e6 / (w * h)), 2.5); scherpte = scherpte ? Math.min(scherpte, top) : top
    app.renderer.resize(w, h, scherpte)
    // op een liggende gsm komt de camera dichter, zodat de kaartjes leesbaar blijven
    L.W = Math.min(1540, 852 * a, Math.max(640 * a, 1180)); if (h > 560) L.W = Math.min(1540, 852 * a); L.H = L.W / a; L.k = klem(L.H / 850, .74, 1); L.onder = 886; L.boven = L.onder - L.H; const k = L.k
    L.links = 800 - L.W / 2 + 12; L.rechts = 800 + L.W / 2 - 12; L.spoor = L.onder - 26 * k; L.t = klem(16 / (27 * k * w / L.W), 1, 1.5)
    U = klem(Math.min(w / 1194, h / 760), .6, 2.2)
    const dw = klem(L.W * .137, 140, 190) * (k < .9 ? .88 : 1), dh = dw * 768 / 470, bx = L.links + 268 * k, r = L.rechts - 2 * dw - 26, bw = Math.min(r - bx - 14, 840), bodem = L.spoor - 118 * k
    L.plank = klem(bw * .46, 250, 330) * (k < .9 ? .82 : 1); const by = L.boven + L.plank * .43
    L.bord = { x: bx + (r - 14 - bx - bw) / 2, y: by, w: bw, h: Math.min(bodem, 735) - by }; L.tekst = Math.max(21 * k, 14.5 * L.W / w)
    const ph = klem(L.H * .37, 230, 315) / 86; L.pop = { taken: [L.links + 176 * k, L.onder - 44 * k, ph, 1], leren: [L.links + 130 * k, L.onder - 60 * k, ph, 1], spelen: [L.rechts - 130 * k, L.onder - 60 * k, ph, -1], eigen: [L.rechts - 345 * k, L.onder - 50 * k, klem(L.H * .56, 330, 470) / 86, -1] }
    for (const [z, x] of [['eigen', L.links + 92 * k], ['leren', L.rechts - dw * 1.5 - 12], ['spelen', L.rechts - dw / 2]]) { const c = deuren[z], hh = z === 'eigen' ? Math.min(330 * k, 330) : dh; c.position.set(x, VLOER); c.scale.set(hh / 330); c.b.visible = kind.leest; c.zz = hh / 330; const m = Math.max(1, 15 / (38 * c.zz * w / L.W)); c.b.scale.set(m) }
    const ey = L.boven + 122 * Math.max(k, .8) * (h > 560 ? .84 : .86); L.kast = { x: L.links + 6, y: ey, w: Math.min(L.W - 520 * k, 860), h: Math.min(735, L.spoor - 40 * k) - ey }
    for (const z in ZAAL) { const ds = ZAAL[z].dingen; if (!ds) continue; ds.forEach(([n, , hoog], i) => {
      const c = dingen[n], van = z === 'leren' ? L.links + 270 * k : L.links + 20, tot = z === 'spelen' ? L.rechts - 270 * k : L.rechts - 20, st = (tot - van) / 3, ruim = klem((L.W - 1190) / 350, 0, 1), hh = z === 'eigen' ? 250 * k : hoog * k * (1 + ruim * .12)
      c.position.set(z === 'eigen' ? L.rechts - 112 * k : van + (i + .5) * st, z === 'eigen' ? L.onder - 92 * k : L.onder - (i === 1 ? 82 : 98) * k); c.scale.set(hh / 200); const m = Math.max(1, 15.5 / (29 * w / L.W)); c.bord.scale.set(m / (hh / 200)); c.bord.y = 34 / (hh / 200) * m; c.bord.visible = kind.leest; c.zIndex = c.y }) }
    const bs = 1130 * k * .8 / 2048; spoor.forEach((s, i) => { s.scale.set(i ? -bs : bs, bs); s.x = i ? 800 + 2048 * bs : 800 - 2048 * bs; s.y = L.spoor - 179 * bs * .24; s.zIndex = L.spoor - 10 }); trein.y = L.spoor; trein.zIndex = L.spoor
    hudRechts.position.set(w, 0); potGlas.scale.set(128 / 600); potSterren.y = 7; potKussen.width = 92; potKussen.height = 44; potAantal.y = 66; potje.position.set(-74 * U, 82 * U); brief.position.set(-182 * U, 58 * U)
    terug.position.set(88 * U, 66 * U); terug.scale.set(U); rand.width = irisVlak.width = waas.width = w; rand.height = irisVlak.height = waas.height = h
  }
  function opnieuwPlaatsen() { meet(); hudTekst(); plaatsBord(); plaatsKast(); maakTrein(); if (SP.aan) { zetSprong(); return } richtIn(zaal); Object.assign(cam, thuisplek()) }
  async function start(k, metIntro = true) {
    const r = ++ronde; for (const w of tweens) w.klaar = true; tweens = []; kind = KIND[k]; iris.a = 0; meldBord.visible = false; kaartTaak = null; kaart.visible = waas.visible = false; waas.alpha = 0; sluitSprong(); pop.loopt = 0; pop.stand = 'rust'; ballon.alpha = 0; zaal = 'taken'; bezig = false; laatst = tijd
    for (const s of vliegers) s.destroy(); vliegers.clear()
    sterren = kind.sterren; krijt.text = kind.bord; maakTaken(); potTekst(); pop.kleed(kind.aan); opnieuwPlaatsen(); hud.alpha = 1; tr.x = 0
    for (const b of document.querySelectorAll('#kinderen button')) b.setAttribute('aria-pressed', b.dataset.k === k)
    if (!metIntro || RUSTIG) return
    // binnenkomen: kort en krachtig, na anderhalve seconde kan een kind al tikken
    Object.assign(cam, { x: 800, y: L.onder - L.H / 2 - 20, z: 1.2 }); loop(cam, thuisplek(), 1.3, uit); tr.x = -L.W; vorigeTrein = tr.x; loop(tr, { x: 0 }, 2.2, uit, .2)
    taken.forEach((t, i) => { t.c.alpha = 0; t.c.y = t.y - 60; loop(t.c, { alpha: 1 }, .12, recht, .35 + i * .09); loop(t.c, { y: t.y }, .3, (p) => p * p, .35 + i * .09).then(() => { if (r === ronde) { t.sprong = .7; klank.tik() } }) })
    const x = pop.x; pop.x = L.links - 130; await pop.loopNaar(x, 1); if (r !== ronde) return
    pop.kijk = 1; pop.doe('zwaai', 1.5); ballonTekst(kind.leest ? `Hoi ${kind.naam}! Waar begin je mee?` : '', 3.6); if (!kind.leest) zeg(`Hoi ${kind.naam}! Waar begin je mee?`); await pauze(1.5); if (r !== ronde || zaal !== 'taken') return
    if (pop.stand === 'rust') pop.doe('wijs', 2)
  }

  // ---------- elk beeld ----------
  const kleur = (i, a, b, f) => kleurMix(a[i], b[i], f)
  const veerpas = (o, dt, snel = 5) => { o.sprong *= Math.exp(-dt * snel); return Math.sin(o.sprong * 9) * o.sprong * .14 }
  function stap(dt) {
    tijd += dt; const t = tijd; tweenStap(dt)
    // licht
    let i = 0; while (i < LICHT.length - 2 && zon.uur > LICHT[i + 1][0]) i++
    const A = LICHT[i], B = LICHT[i + 1], f = klem((zon.uur - A[0]) / (B[0] - A[0]), 0, 1), kl = kleur(1, A, B, f), nacht = mix(A[6], B[6], f), lamp = mix(A[5], B[5], f)
    wand.tint = zaal === 'eigen' ? kleurMix(kl, kleurMix(kl, 0xffd9a8, .6), .6) : kl; vloer.tint = kleurMix(kl, 0xffffff, .5); achter.tint = kleurMix(kl, 0xffffff, .4); land.tint = kleur(2, A, B, f); spLand.tint = land.tint; straal.tint = kleur(3, A, B, f); straal.alpha = mix(A[4], B[4], f) * (.92 + Math.sin(t * .7) * .08) * (zaal === 'taken' ? .7 : 1)
    hemel.visible = nacht > .02; hemel.alpha = nacht; for (const s of hemel.children) if (s.fase) s.alpha = .55 + Math.sin(t * 2 + s.fase) * .4
    let som = 0
    peren.forEach((p, j) => { p.a += (Math.max(p.doel, lamp * .62) - p.a) * (1 - Math.exp(-dt * 5)); p.alpha = p.a * (1 + Math.sin(t * 2.3 + j * 1.7) * .06); p.visible = p.aan && p.a > .01; som += p.a })
    warm.alpha = som / 12 * (.1 + nacht * .32); rand.alpha = .4 + nacht * .4
    for (const s of stofjes) { s.y -= s.v * dt; s.x += Math.sin(t * .5 + s.fase) * 6 * dt; if (s.y < 150) s.y = 840; s.alpha = (.2 + .3 * Math.sin(t * 1.3 + s.fase) ** 2) * (nacht > .5 ? 1.3 : 1) }
    // camera: ademt een beetje en volgt de vinger
    const adem = RUSTIG ? 0 : 1, speelX = Math.max(0, 800 - L.W / 2 / cam.z - 2)
    kijkX = klem(cam.x + (Math.sin(t * .23) * 5 + wijsX * 9) * adem / cam.z, 800 - speelX, 800 + speelX); kijkY = klem(cam.y + (Math.sin(t * .31) * 2 + wijsY * 3) * adem / cam.z, Math.min(cam.y, L.H / cam.z / 2), 900 - L.H / cam.z / 2)
    const s = S(); wereld.scale.set(s); wereld.position.set(app.screen.width / 2 - kijkX * s, app.screen.height / 2 - kijkY * s); buiten.position.set((kijkX - 800) * .4, 0)
    // trein
    trein.x = tr.x; const dv = tr.x - vorigeTrein; vorigeTrein = tr.x; for (const w of wielen) w.rotation += dv / (w.d / 2)
    const v = Math.abs(dv) / Math.max(dt, .001); wagons.forEach((w, j) => { w.x = w.basis + Math.sin(tr.wiebel * 6 + j) * tr.wiebel * 4; w.lading.rotation = Math.sin(t * 14 + j * 2) * klem(v / 900, 0, 1) * .05 })
    loco.scale.y = 1 + Math.sin(t * (v > 20 ? 16 : 4.2)) * (v > 20 ? .012 : .006)
    puf -= dt * (v > 20 ? 1 : .16); if (puf < 0) { puf = v > 20 ? .16 : .5; pufVanTrein(v > 20 ? 1.1 : .7); if (v > 20 && zaal === 'taken') klank.tsjoek() }
    for (const p of stoom) if (p.visible) { p.leven += dt; const q = p.leven / 1.5; if (q >= 1) { p.visible = false; continue } p.x += p.vx * dt; p.y += p.vy * dt; p.vy *= Math.exp(-dt * .8); p.scale.set(p.groot * (.45 + q * 1.1)); p.alpha = Math.min(1, q * 8) * (1 - q) * .8; p.rotation += dt * .3 }
    // het prikbord: na een tijdje stilte wijst het figuurtje naar een taak die nog open is
    const stil = zaal === 'taken' && !bezig && t - laatst > 7, eerst = stil ? volgende() : null
    if (stil && eerst && (t - laatst) % 9 < dt * 1.5) { pop.doe('wijs', 2.2); ballonTekst(kind.leest ? `${eerst.naam}?` : '', 2.4) }
    if (zaal === 'taken') for (const x of taken) { const p = veerpas(x, dt), hup = x === eerst ? Math.max(0, Math.sin(t * 3.2)) ** 2 * .035 : 0; x.c.scale.set(1 - p + hup, 1 + p + hup); x.gl.alpha += ((x === eerst ? .6 : 0) - x.gl.alpha) * (1 - Math.exp(-dt * 4)); x.s.scale.set(x.basis); if (x.stand === 'wacht' && x.merk.children[0]) x.merk.children[0].rotation = (t * .4 + x.fase) % 1 > .9 ? Math.PI * uit(((t * .4 + x.fase) % 1 - .9) / .1) : 0 }
    if (zaal === 'eigen') for (const q of [...tabjes, ...kastje]) { if (!q.c.visible) continue; const p = veerpas(q, dt); q.s.scale.set(q.basis * (1 - p), q.basis * (1 + p)) }
    for (const n in deuren) { const d = deuren[n], p = veerpas(d, dt) + Math.sin(t * 1.4 + d.x) * .003; d.s.scale.set(330 / T.deurLeren.height * (1 - p), 330 / T.deurLeren.height * (1 + p)) }
    for (const n in dingen) { const c = dingen[n], p = veerpas(c, dt) + Math.sin(t * 1.5 + c.fase) * .007, b = 200 / T[c.n].height; c.s.scale.set(b * (1 - p), b * (1 + p)) }
    if (SP.aan) stapSprong(dt)
    pop.stap(dt, t); if (ballon.alpha > .9 && t > ballonTot) loop(ballon, { alpha: 0 }, .25)
    const bb = ballonK.width / 2 * L.k * L.t + 4; ballon.position.set(klem(pop.x, L.links + bb, L.rechts - bb), pop.y - pop.schaal * 96 + Math.sin(t * 2) * 3)
    // bovenaan
    zwaai.v += (-22 * zwaai.a - 1.3 * zwaai.v + Math.sin(t * 1.1) * .08) * dt; zwaai.a += zwaai.v * dt; uithang.rotation = zwaai.a * .6
    potje.sprong *= Math.exp(-dt * 7); potje.scale.set(U * (1 + potje.sprong * .12)); brief.scale.set(U * (1 + veerpas(brief, dt))); brief.rotation = Math.sin(t * 1.7) * .04
    if (kaart.vang) { kaart.vang.rotation = Math.sin(t * 1.6) * .04; kaart.vang.y = -8 + Math.sin(t * 2.3) * 5 }
    irisVlak.alpha = iris.a; for (const x of vliegers) x.stap()
    for (const p of vonken) if (p.visible) { p.leven += dt; const q = p.leven / p.duur; if (q >= 1) { p.visible = false; continue } p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * U * dt; p.rotation += p.vr * dt; p.scale.set(p.groot * (1 - q * q)) }
  }
  let puf = 1, beelden = 0, sinds = performance.now(), traagst = 0, traag = 0
  const handmatig = new URLSearchParams(location.search).has('stil')
  function meetFps(ms) {
    beelden++; traagst = Math.max(traagst, ms); const nu = performance.now(); if (nu - sinds < 1000) return
    const fps = beelden * 1000 / (nu - sinds); if (!$('fps').hidden) $('fps').textContent = `${Math.round(fps)} fps, traagste beeld ${Math.round(traagst)} ms, ${app.canvas.width} × ${app.canvas.height}`
    // blijft het onder 45 beelden per seconde, dan iets minder scherp tekenen
    traag = fps < 45 && document.visibilityState === 'visible' ? traag + 1 : 0; if (traag >= 3 && scherpte > .8) { traag = 0; scherpte = Math.max(.8, scherpte * .82); app.renderer.resize(innerWidth, innerHeight, scherpte) }
    beelden = 0; traagst = 0; sinds = nu
  }
  addEventListener('pointermove', (e) => { doelX = e.clientX / innerWidth * 2 - 1; doelY = e.clientY / innerHeight * 2 - 1 }); let doelX = 0, doelY = 0
  if (handmatig) { app.ticker.stop(); window.proef = { stap: (n, dt = 1 / 30) => { for (let i = 0; i < n; i++) stap(dt) }, render: () => app.render(), start, gaNaar, openKaart: (i) => openKaart(taken[i]), klaar: (i) => { sluitKaart(true); bezig = false; klaar(taken[i]) }, pop, SP, stopSprong, tik: (o) => o.emit('pointertap', { stopPropagation() {} }), kastje, tabjes, spVang, tikPop, zon, taken: () => taken, tikDing: (n) => tikDing(dingen[n]), L, app, cam } }
  else app.ticker.add((k) => { wijsX += (doelX - wijsX) * .04; wijsY += (doelY - wijsY) * .04; stap(Math.min(.05, k.deltaMS / 1000)); meetFps(k.elapsedMS) })

  // ---------- proefknoppen ----------
  $('kinderen').innerHTML = Object.entries(KIND).map(([k, v]) => `<button data-k="${k}" id="kind-${k}">${v.naam}</button>`).join('')
  $('kinderen').onclick = (e) => { const k = e.target.dataset.k; if (k) { wek(); start(k) } }
  $('open').onclick = () => { const p = $('paneel'); p.hidden = !p.hidden; $('open').setAttribute('aria-expanded', !p.hidden) }
  $('doek').addEventListener('pointerdown', () => { wek(); if (!$('paneel').hidden) { $('paneel').hidden = true; $('open').setAttribute('aria-expanded', false) } })
  const zetUur = (u) => { zon.uur = u; $('uurtekst').textContent = `Het is ${Math.floor(u)} uur: ${u < 11 ? 'ochtend' : u < 17 ? 'middag' : u < 19.6 ? 'avond' : 'nacht'}` }
  $('uur').oninput = (e) => zetUur(+e.target.value)
  $('goed').onclick = () => { wek(); keurGoed() }
  $('alles').onclick = async () => { wek(); $('paneel').hidden = true; if (SP.aan) await stopSprong(); if (zaal !== 'taken') await gaNaar('taken'); const r = ronde; while (volgende() && r === ronde) { if (!bezig) klaar(volgende()); await pauze(.45) } }
  $('opnieuw').onclick = () => { wek(); start(Object.keys(KIND).find((k) => KIND[k] === kind)) }
  $('fpsknop').onclick = (e) => { $('fps').hidden = !$('fps').hidden; e.target.setAttribute('aria-pressed', !$('fps').hidden) }
  $('geluid').onclick = (e) => { geluid = !geluid; e.target.setAttribute('aria-pressed', geluid); if (!geluid) window.speechSynthesis?.cancel() }
  $('vol').onclick = () => { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())?.catch?.(() => {}) }
  let wachtMaat = 0; addEventListener('resize', () => { clearTimeout(wachtMaat); wachtMaat = setTimeout(() => { scherpte = 0; opnieuwPlaatsen() }, 120) })
  zetUur(10); start('luca'); $('laden').style.opacity = 0; setTimeout(() => $('laden').remove(), 600)
})().catch((e) => { console.error(e); document.getElementById('laden').firstElementChild.textContent = 'De kamer kan hier niet open: ' + (e?.message || e) })

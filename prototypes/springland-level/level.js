'use strict';
// Springland, level 1 van het knutselbos. Alleen gegevens: alle maten in tegels, rijen tellen van boven naar beneden.
// De hoofdvloer ligt op rij 12. Enkele sprong: 3,7 tegels hoog en 5 ver; dubbele: 6,5 hoog en 9 ver.
{
const boog = (x, y, n, hoog = 1.4) => [...Array(n)].map((_, i) => [x + i, y - Math.sin(i / (n - 1) * Math.PI) * hoog]);
const lijn = (x, y, n, stap = 1) => [...Array(n)].map((_, i) => [x + i * stap, y]);

window.SPRINGLAND_LEVEL = {
  naam: 'Het knutselbos', breed: 372, rijen: 14, vloer: 12, start: [4, 12],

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
};
}

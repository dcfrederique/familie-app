// Beelden voor de tien spelletjes (src/assets/spelen/<naam>.webp): naam: [breed, hoog, schaal, tekening, kwaliteit].
/* eslint-disable */
const SPEL = {
  // Memory: de rug in rood vilt met een ster, de voorkant in crème papier met een stiksel.
  'kaart-rug': [200, 200, 1.3, (v) => {
    v.vorm(blok(9, 7, 182, 182, 30), { kleur: '#C9443A', lijn: 4 }); v.steek(blok(21, 19, 158, 158, 21), { dik: 2.4, steek: [8, 6] })
    v.vorm(ster5(100, 98, 52), { kleur: '#F2B632', lijn: 3 }); v.steek(ster5(100, 98, 40), { dik: 1.8 })
    for (const [x, y] of [[44, 42], [156, 42], [44, 154], [156, 154]]) v.knoop(x, y, 9, '#FFE2A0')
  }],
  'kaart-voor': [200, 200, 1.3, (v) => { v.vorm(blok(9, 7, 182, 182, 30), { kleur: '#FFF1D2', lijn: 4, diep: 0.5 }); v.steek(blok(20, 18, 160, 160, 22), { kleur: '#C9443A', dik: 2.2, steek: [8, 6] }) }],
}

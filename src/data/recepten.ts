// Ingrediënten en recepten voor Koken. De geschilderde beelden heten eten-<sleutel> en gerecht-<sleutel> (src/assets/spelen,
// getekend in scripts/schilder/spelen.js). Content als data.

export const ingredienten: Record<string, { naam: string }> = {
  ei: { naam: 'Ei' },
  melk: { naam: 'Melk' },
  bloem: { naam: 'Bloem' },
  boter: { naam: 'Boter' },
  suiker: { naam: 'Suiker' },
  tomaat: { naam: 'Tomaat' },
  kaas: { naam: 'Kaas' },
  deeg: { naam: 'Deeg' },
  champignon: { naam: 'Champignon' },
  paprika: { naam: 'Paprika' },
  banaan: { naam: 'Banaan' },
  aardbei: { naam: 'Aardbei' },
  appel: { naam: 'Appel' },
  druiven: { naam: 'Druiven' },
  kers: { naam: 'Kersen' },
  wortel: { naam: 'Wortel' },
  ui: { naam: 'Ui' },
  aardappel: { naam: 'Aardappel' },
  prei: { naam: 'Prei' },
  chocolade: { naam: 'Chocolade' },
}

export type ReceptSleutel = 'pannenkoeken' | 'pizza' | 'fruitsla' | 'soep' | 'taart'

/** Volgorde van de ingrediënten = volgorde op het kaartje; het niveau Klein neemt de eerste drie. */
export const recepten: Record<ReceptSleutel, { naam: string; zeg: string; ingredienten: string[] }> = {
  pannenkoeken: {
    naam: 'Pannenkoeken', zeg: 'Mmm, lekkere pannenkoeken!', ingredienten: ['bloem', 'ei', 'melk', 'boter', 'suiker'],
  },
  pizza: {
    naam: 'Pizza', zeg: 'Mmm, een warme pizza!', ingredienten: ['deeg', 'tomaat', 'kaas', 'champignon', 'paprika'],
  },
  fruitsla: {
    naam: 'Fruitsla', zeg: 'Mmm, frisse fruitsla!', ingredienten: ['banaan', 'aardbei', 'appel', 'druiven', 'kers'],
  },
  soep: {
    naam: 'Soep', zeg: 'Mmm, warme soep!', ingredienten: ['wortel', 'ui', 'aardappel', 'tomaat', 'prei'],
  },
  taart: {
    naam: 'Taart', zeg: 'Mmm, een feestelijke taart!', ingredienten: ['bloem', 'ei', 'suiker', 'boter', 'chocolade'],
  },
}

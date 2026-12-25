// Middernachtlampjes (Lights Out met lichtjes): een tik wisselt een lampje en zijn buren, alle lampjes moeten branden.
// De instellingen per niveau staan hier.
export type MiddernachtNiveau = 'makkelijk' | 'middel' | 'moeilijk'

/** `plus`: het lampje en links, rechts, boven en onder. `kruis`: het lampje en de vier schuine buren. */
export type MiddernachtRegel = 'plus' | 'kruis'

export interface MiddernachtRonde {
  /** Zijde van het vierkante bord. */
  n: number
  regel: MiddernachtRegel
  /** Aantal kapotte lampjes (grijs: wisselen nooit en hoeven niet te branden). */
  kapot: number
  /** Zoveel verschillende tikken vanuit het volle bord maken de puzzel. */
  tikken: number
  /** De kortste oplossing is minstens zoveel tikken (anders wordt de puzzel opnieuw gemaakt). */
  minPar: number
}

export interface MiddernachtInstelling {
  rondes: MiddernachtRonde[]
  /** Na tien seconden zonder tik wiebelt een lampje uit de kortste oplossing (makkelijk). */
  hulp: boolean
  /** Aantal Tip-knoppen per spel. */
  tips: number
  /** Pluimen per puzzel volgens het aantal tikken (alleen moeilijk). */
  pluimen: boolean
}

export const middernachtInstellingen: Record<MiddernachtNiveau, MiddernachtInstelling> = {
  makkelijk: { rondes: [{ n: 3, regel: 'plus', kapot: 0, tikken: 2, minPar: 2 }], hulp: true, tips: 0, pluimen: false },
  middel: {
    rondes: [{ n: 4, regel: 'plus', kapot: 0, tikken: 5, minPar: 4 }, { n: 4, regel: 'plus', kapot: 0, tikken: 6, minPar: 4 }],
    hulp: false, tips: 3, pluimen: false,
  },
  moeilijk: {
    rondes: [
      { n: 5, regel: 'plus', kapot: 0, tikken: 9, minPar: 6 },
      { n: 6, regel: 'kruis', kapot: 0, tikken: 12, minPar: 8 },
      { n: 6, regel: 'plus', kapot: 4, tikken: 12, minPar: 8 },
    ],
    hulp: false, tips: 0, pluimen: true,
  },
}

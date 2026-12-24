// Dammen met kerstballen (Engels dammen): rode ballen (het kind) tegen gouden ballen (de computer). De instellingen per niveau staan hier.
export type DamNiveau = 'makkelijk' | 'middel' | 'moeilijk'

/** Wie de computer is: `zwak` kiest een toegelaten zet op goed geluk, `gulzig` pakt zoveel mogelijk, `diepN` rekent N zetten vooruit. */
export type DamTegenstander = 'zwak' | 'gulzig' | 'diep4' | 'diep6' | 'diep8'

export interface DamRonde {
  /** Zijde van het vierkante bord (6 of 8). */
  n: number
  /** Aantal rijen ballen per kant op het begin. */
  rijen: number
  tegenstander: DamTegenstander
}

export interface DamInstelling {
  rondes: DamRonde[]
  /** Gloeien de ballen die mogen en de vakjes waar je heen mag? (Moeilijk: niets gloeit.) */
  gloed: boolean
  /** Moeilijk: een bal die moet springen krijgt alleen een klein sterretje. */
  springMerk: boolean
  /** Na tien seconden zonder tik wiebelt de zet die de meeste ballen pakt (makkelijk). */
  hulp: boolean
  /** Aantal Tip-knoppen per spel. */
  tips: number
  /** Pluimen per ronde volgens de uitslag (alleen moeilijk). */
  pluimen: boolean
  /** Kans (0 tot 1) dat `gulzig` toch een willekeurige zet kiest. */
  toeval: number
  /** Denktijd in milliseconden voor een tegenstander die vooruit rekent (0 = vaste diepte zonder klok). */
  denktijd: number
}

export const damInstellingen: Record<DamNiveau, DamInstelling> = {
  makkelijk: { rondes: [{ n: 6, rijen: 2, tegenstander: 'zwak' }], gloed: true, springMerk: false, hulp: true, tips: 0, pluimen: false, toeval: 0, denktijd: 0 },
  middel: { rondes: [{ n: 6, rijen: 2, tegenstander: 'gulzig' }, { n: 6, rijen: 2, tegenstander: 'gulzig' }], gloed: true, springMerk: false, hulp: false, tips: 3, pluimen: false, toeval: 0.25, denktijd: 0 },
  moeilijk: { rondes: [{ n: 8, rijen: 3, tegenstander: 'diep4' }, { n: 8, rijen: 3, tegenstander: 'diep6' }, { n: 8, rijen: 3, tegenstander: 'diep8' }], gloed: false, springMerk: true, hulp: false, tips: 0, pluimen: true, toeval: 0, denktijd: 1200 },
}

/** Zoveel zetten (van beide spelers samen) zonder pakken of een verschoven gewone bal is gelijkspel. */
export const damGelijkNa = 40

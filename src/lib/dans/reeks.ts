// De spelregels van de Dansvloer: een reeks pasjes die elke ronde één pasje langer wordt. Geen DOM, dus goed te testen.
import type { DansNiveau, PasId } from './pasjes.ts'

export type Uitkomst = 'goed' | 'ronde' | 'klaar' | 'fout'
export interface Dans {
  readonly reeks: PasId[]
  /** Hoeveel pasjes deze ronde meedoen, en welk pasje nu aan de beurt is. */
  readonly lengte: number; readonly plek: number
  /** Missers in deze ronde; niets kost iets, het figuurtje doet het gewoon nog eens voor. */
  readonly fouten: number
  readonly volgende: PasId
  tik(pas: PasId): Uitkomst
}

/** Nooit twee keer hetzelfde pasje na elkaar: dat ziet een kind van vier niet, en het danst minder leuk. */
export function maakReeks(pasjes: PasId[], lengte: number, toeval: () => number = Math.random): PasId[] {
  const uit: PasId[] = []
  while (uit.length < lengte) {
    const kan = pasjes.filter((p) => p !== uit.at(-1))
    uit.push(kan[Math.floor(toeval() * kan.length)])
  }
  return uit
}

/** `nr` = het hoeveelste dansje op rij: elk volgend dansje is een pasje langer. */
export function maakDans(n: DansNiveau, nr = 0, toeval: () => number = Math.random): Dans {
  const reeks = maakReeks(n.pasjes, Math.min(n.langst, n.doel + nr), toeval)
  let lengte = Math.min(n.begin, reeks.length), plek = 0, fouten = 0
  return {
    reeks,
    get lengte() { return lengte }, get plek() { return plek }, get fouten() { return fouten },
    get volgende() { return reeks[plek] },
    tik(pas) {
      if (pas !== reeks[plek]) { plek = 0; fouten++; return 'fout' }
      if (++plek < lengte) return 'goed'
      if (lengte === reeks.length) return 'klaar'
      plek = 0; fouten = 0; lengte++
      return 'ronde'
    },
  }
}

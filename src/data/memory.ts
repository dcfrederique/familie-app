// De kaarten van Memory: geschilderde voorwerpen die ook in de speelgoedkamers staan (kleineStukken.ts). Elk spel trekt er andere uit.
import type { Stuk } from './kleineStukken.ts'

export const memoryKaarten: readonly [naam: string, stuk: Stuk][] = [
  ['Dino', 'zelf-dino'], ['Raket', 'zelf-raket'], ['Bal', 'zelf-bal'], ['Pop', 'zelf-pop'], ['Step', 'zelf-step'], ['Tent', 'zelf-tent'],
  ['Pompoen', 'zelf-pompoen'], ['Muzieknoot', 'zelf-muziek'], ['Basketbal', 'zelf-basket'], ['Camera', 'zelf-camera'],
  ['Hondje', 'hondje'], ['Racewagen', 'auto'], ['Kroon', 'kroon'], ['Cadeau', 'kado'], ['Hart', 'hart'], ['Potloden', 'potloden'],
  ['Trein', 'loco'], ['Fiets', 'fiets'], ['Boeken', 'boeken'], ['Plant', 'plant'], ['Wekker', 'wekker'], ['Spaarvarken', 'varken'],
  ['Verf', 'verf'], ['Schoenen', 'schoenen'], ['Ster', 'ster'], ['Telraam', 'telraam'],
]

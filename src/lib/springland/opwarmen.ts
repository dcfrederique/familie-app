// Alles klaarzetten voor het spel begint, zodat de eerste seconden even vlot lopen als de rest (Springland en Treinrennen).
// Zonder dit begon elk level op volle scherpte, haperde het op een trage tablet en werd het pas na 2 à 3 seconden vlot.
import { klem } from './motor.ts'

/** Hoe scherp deze tablet vlot kan tekenen; onthouden zolang de app openstaat. */
let gekozen = 2
export const startScherpte = () => gekozen
/** Eén stap minder scherp dan nu. */
export function minderDan(dpr: number) { return gekozen = Math.max(1, dpr - .34) }

const STIL = 3, METEN = 5
/** Hoeveel stappen minder scherp als een beeld zoveel milliseconden duurt. */
export const stappen = (ms: number) => (ms <= 24 ? 0 : ms <= 40 ? 1 : ms <= 70 ? 2 : 3)

/** Tekent enkele beelden terwijl het laadscherm nog staat en verlaagt de scherpte tot het vlot gaat. Duurt hoogstens anderhalve seconde. */
export function opwarmen(teken: () => void, minderScherp: () => boolean, gestopt: () => boolean): Promise<void> {
  return new Promise((klaar) => {
    let vorige = 0, n = 0, tijden: number[] = []
    const begin = performance.now()
    const beeld = (nu: number) => {
      if (gestopt() || nu - begin > 1500) return klaar()
      if (n > STIL) tijden.push(nu - vorige)
      vorige = nu; n++
      if (tijden.length >= METEN) {
        const midden = tijden.sort((a, b) => a - b)[Math.floor(METEN / 2)]
        let minder = false
        for (let i = stappen(midden); i > 0; i--) minder = minderScherp() || minder
        if (!minder) return klaar()
        n = 0; tijden = []
      }
      teken()
      requestAnimationFrame(beeld)
    }
    requestAnimationFrame(beeld)
  })
}

/** Tijdens het spel: houdt bij of het te lang hapert; true = een stap minder scherp. */
export function maakTraagmeter() {
  let traag = 0
  return (dt: number) => {
    traag = klem(traag + (dt > .024 ? dt : -dt * .5), 0, 2)
    if (traag <= 1.2) return false
    traag = 0
    return true
  }
}

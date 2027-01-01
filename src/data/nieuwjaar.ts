// Het nieuwjaarscadeau van 2027 (docs/nieuwjaar.md, gevraagd door Frederique op 1 januari 2027): van 1 tot en met 6 januari
// krijgt elk kind één keer een feestscherm met gratis feestkleren. De server controleert de dagen en de stukken
// (public.nieuwjaarscadeau); hier staat dezelfde lijst.
import { isGeschilderd } from './blokvoor.ts'
import type { Figuurtje } from './figuurtje.ts'

export const nieuwjaarDagen = { van: '2027-01-01', tot: '2027-01-06' }
export const isNieuwjaar = (dag: string) => dag >= nieuwjaarDagen.van && dag <= nieuwjaarDagen.tot

/** 'soort:sleutel' van alles wat in het pakje kan zitten. */
export const nieuwjaarStukken = ['shirt:glinsterjas', 'hoofd:nieuwjaarshoed', 'extra:sprankelstokje']

/** Alleen wat het figuurtje echt kan dragen: een stuk dat nog niet geschilderd is, komt later vanzelf in het pakje. */
export const nieuwjaarPakje = () => nieuwjaarStukken.filter((s) => { const [soort, sleutel] = s.split(':'); return isGeschilderd(soort, sleutel) })

/** Het figuurtje met de cadeaus aan. */
export const metCadeaus = (f: Figuurtje, stukken: string[]): Figuurtje => ({ ...f, ...Object.fromEntries(stukken.map((s) => s.split(':'))) })

# De dansvloer

Idee van 25 december 2026 ("Dansvloer wss leuk voor de meisjes", Frederique). **Nog een proef, niet in de app**: eerst kijken wat Yuna en Feline ervan vinden.
Het figuurtje doet danspasjes voor, het kind doet ze na. Elke ronde komt er één pasje bij; op het einde is er een optreden
met volle muziek en confetti, waarbij de andere figuurtjes meedansen.

## Spel

| Wie | Pasjes om uit te kiezen | Eerste ronde | Eerste dansje | Langste |
| --- | --- | --- | --- | --- |
| Feline (`klein`) | 3 | 1 | 4 | 6 |
| Yuna (`midden`) | 4 | 2 | 6 | 9 |
| Luca (`groot`) | 6 | 3 | 8 | 14, en sneller |

- Zonder lezen: elke knop toont het eigen figuurtje in dat pasje, met een eigen kleur, plaats en toon. De reeks klinkt zo als een liedje. Oog = kijken, hand = nu jij.
- **Een misser kost niets**: het figuurtje schrikt even en doet het opnieuw voor. Na twee missers, of na enkele seconden stilte, wipt de juiste knop.
- Nooit twee keer hetzelfde pasje na elkaar. Elk volgend dansje is één pasje langer.
- **Vrij dansen** (muzieknoot): alle zes de pasjes, geen opdracht.

## Bestanden

- `src/lib/dans/pasjes.ts`: de pasjes als getallen en de niveaus. Een pasje toevoegen = een rij hier, plus eventueel streepjes in `knopPrentje`.
- `src/lib/dans/reeks.ts`: spelregels, zonder DOM; tests in `dans.test.ts`.
- `src/lib/dans/danser.ts`: tekent het figuurtje met de stukken uit `springland/blokpop.ts` (elleboog, knie, sprong en draai) en de prentjes op de knoppen.
- `src/lib/dans/muziek.ts`: muziek en klanken met Web Audio, op de spelklok.
- `prototypes/dansvloer/`: het scherm van de proef. `node prototypes/dansvloer/bouw.mjs [map]` maakt er één los html-bestand van.

Alle tekeningen bestonden al (`kamers/kamer`, `dingen`, `taken` en het figuurtje); vloer, spiegelbol, licht en confetti tekent de code.

## Voor het in de app kan

Eigen figuurtje van elk kind (de proef heeft voorbeeldkleren), wat met een robot of diertje dat nog niet geschilderd is, de eigen voorleesstem in plaats
van die van het toestel, prijs en rij in de winkel met vrijgave door de ouders, `SCHERMEN` en een e2e-test, en een nieuwtje.

# Resultaat 24 december 2026 (nieuwtje 0.191)

Thema: Kerstavond, de eerste ster zoeken en geduld hebben.

## Gebouwd
- **Verhaal 88 "De eerste ster van Kerstavond"** (grote-ogen, 6 jaar, 6 bladzijden, 400 woorden), meteen beschikbaar, met bestaande figuren.
- **Kleurplaat "Het kerstmaal"** (`kerstmaal`, 13 vlakken, met voorbeeld), meteen beschikbaar.
- **Spelletje Dammen met kerstballen** (`dammen`, Engels dammen, **30 sterren**, niet vrijgegeven): rode ballen (kind) tegen gouden (computer), verplicht springen, een rij sprongen is één beurt, kroning met een ster stopt de beurt, gelijkspel na 40 zetten zonder pakken of een verschoven gewone bal.
  - Makkelijk: één ronde op 6 × 6 (6 tegen 6) tegen `zwak`, ballen die mogen en doelvakjes gloeien, wiebelhulp na 10 s.
  - Middel: twee rondes op 6 × 6 tegen `gulzig` (25 % toeval), gloed en drie Tips (twee zetten diep).
  - Moeilijk: drie rondes op 8 × 8 met 12 ballen per kant tegen `diep4`, `diep6` en `diep8` (alfa-bèta met iteratief verdiepen en 1,2 s denktijd), niets gloeit (alleen een sterretje bij een bal die moet springen), geen Tip of hulp, pluimen per ronde (hoogstens 9).
  - Logica `src/lib/spelletjes/dammen.ts` + 19 tests, scherm `Dammen.tsx`, css `dam.css`, data `src/data/dammen.ts`.
  - Afwijking van het plan: de beweegruimte telt niet mee in de stelling van de computer (voor snelheid); de stelling weegt ballen, koningen, verder gekomen ballen, een vrije achterrij en het midden. `diep4` wint 9 van 10 partijen van `gulzig` op 8 × 8 (de test eist 8 van 10, in plaats van de 6 × 6 uit het plan, waar veel remises vielen), `gulzig` wint 20 van 20 van `zwak`.
- **Zes stukken** (niet vrijgegeven): geweitje (hoofd 15), rendiertrui (shirt 20), sterrenstok (extra 15), kerststal (tuin 25), kaarsenpad (tuin 20), kerstkrans (huisextra 20). Migratie `20261224000100_dammen.sql`.
- **Springland: nieuwe wereld Het Kerstdorp** (De Speeldoos was vol): `WereldStijl` `kerstdorp` met kaartkleuren (goud pad, rode rand), grond (sneeuw met slingers en lichtjes) en groot versiersel (kerstplein, kersthuisje, kerstkraam). Eerste level **Het kerstplein** (zacht, stijl sneeuw, drie slakken, gaten 2, 2 en 3, trapje, lage plank, springveer met hoog plankje, twee vlaggetjes): het robotje haalt het in Vanzelf lopen en Zelf lopen. `docs/springland.md` bijgewerkt.
- Nieuwtje 0.191, e2e-test voor Dammen met kerstballen. Geen gebouw in De wereld.

## Open
- Het spelletje en de zes stukken staan klaar om vrij te geven in Kinderen → Winkelaanbod.
- Volgende nachten: nog vier gewone levels en de baas van Het Kerstdorp.

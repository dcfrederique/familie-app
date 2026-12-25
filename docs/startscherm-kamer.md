# De speelgoedkamers: concept voor het startscherm van de kinderen

Vraag van Frederique (25 december 2026): het startscherm op het niveau van een topstudio, nu tekeningen gemaakt kunnen
worden. Dit is een **proef**, nog niet in de app. Speelbaar in `prototypes/startscherm/` (serveer de map, open `index.html`).

Eerste ronde: taken als voorwerpen in één kamer. Feedback: een stap vooruit, maar het voelde als een voorwerp zoeken in plaats van
een overzicht van wat er te doen is, en het eigen figuurtje verdween. Tweede ronde (deze) lost dat op, met Luca als voorbeeld.

## Idee

- **De taakkamer is thuis.** Een groot prikbord toont alle taken naast elkaar: prentje, naam, sterren. Tik, Klaar!, en er komt een
  zandloper op het kaartje (mama of papa kijkt nog). Na goedkeuring wordt dat een gouden vinkje en vliegen de sterren in de pot.
- **Het eigen figuurtje is de gids**: het staat naast het bord, zwaait, wijst na 7 seconden stilte een open taak aan en juicht.
  Het robotje blijft de held van Springland.
- **Het treintje is de beloning**: elke klare taak springt op een wagon; is alles klaar, dan rijdt het naar mama en papa.
  (In de proef gaat de goedkeuring vanzelf; in de app blijft de kernregel: sterren pas na goedkeuring.)
- **Drie deuren**: blauw = leerkamer (rekenen, lezen, schrijven), rood = speelkamer (Springland, Memory, Puzzels), groen = eigen
  kamer (kleerkast en winkel). Tikken op het figuurtje gaat ook naar de eigen kamer. In elke kamer staat linksboven een prikbordje
  met het aantal open taken: zo blijven de taken overal zichtbaar, en het is de weg terug.
- Feline ziet geen woorden: grotere kaartjes, sterretjes in plaats van cijfers, vinkje, luidspreker en stem.
- Het licht volgt het uur: ochtend, middag, avond, nacht met maan en lampjes.

## Het figuurtje

- Een geschilderd **blokjesmannetje**, zoals het figuurtje dat de kinderen nu al hebben (Frederique, 25 december 2026: een ronde pop was niet
  herkenbaar en losse hoeden zaten slecht). Eigen ontwerp: geen noppen, geen cilinderhoofd, geen klauwhanden.
- **Hoofd met haar of hoed is één stuk**, zonder gezicht; het gezicht (gewoon, blij, slaap) ligt er als aparte laag op. Zo past elke hoed altijd.
- Twee aanzichten: **schuin** voor lopen, wijzen en Springland (`bron/blok.webp` onderdelen, `bron/blokhoofden.webp` 8 hoofden en 4 truien) en
  **recht van voren** voor het omkleden in de eigen kamer (`bron/blokvoor.webp`, zelfde volgorde, plus lijf, arm, benen en schoenen).
- Uitsnedes, draaipunten en schaal staan in `POP`, hoofden en truien in `KLEREN` (`prototypes/startscherm/kamer.js`). De mouwen zijn wit
  gemaakt (in `blok.webp` en `blokvoor.webp` naast de code, niet in `bron/`) en krijgen in de code de kleur van de trui.
- **Ronde 4 (41 nieuwe stukken, via de batch-API)**: 3 kapsels en 9 hoeden (`hoofden2`, `hoofden2voor`), 12 truien (`truien2`, `truien2voor`), 5 gezichten,
  korte broek, rok, salopette, laarzen, blote voeten, bril, cape en 5 dingen voor in de hand (`delen2`, `delen2voor`). Namen zijn de id's van
  `src/data/figuurtje.ts`, zodat gekochte stukken blijven gelden; nieuwe id's zijn er alleen waar de app het stuk nog niet had. In de bladen naast de
  code is het jeansblauw gelijkgemaakt met de bestaande broek en is de hand los gezet van de mouw.
- De kleerkast heeft zes tabbladen met een prentje: haar, hoeden, gezicht, truien, broeken en schoenen, extraatjes (die kunnen ook weer uit).
- Voor Springland ligt op `delen2` ook een **vuist** die iets vastgrijpt, met mouw: [539, 1227, 459, 224], elleboog op (600, 1340), schaal 0,68, plat getekend
  met de hand rechts (een kwartslag draaien om hem te laten hangen); de mouw is daar nog blauw. Het schatergezicht (`groot`) past bij het zweven.
- De botten zijn even lang als die van het robotje in `src/lib/springland/tekenen.ts` (dij 175, scheen 152, enkel 155, heup 470,
  bovenarm 156 bladpunten × 0,07). Verschil: een heupstuk, de schoen ligt boven de scheen, en het hoofd zit op -322.
- Springen: rekken bij het afzetten, gestrekt omhoog, armen wijd omlaag, platter bij het landen, met stofwolkjes. **Dubbel springen = salto** met
  sterretjes. In de kamers springt het figuurtje als je erop tikt; tik nog eens in de lucht voor de salto.
- Oudere proeven (ronde pop, niet gebruikt): `bron/kind`, `kinddelen`, `kleren`, `schuin`, `schuinkleren`.

## Techniek

- PixiJS 8 (WebGL) als laag in één scherm; React, Supabase en de spelregels blijven zoals ze zijn.
- Geen filters of blur per beeld: licht zijn zachte vlekken met `add`. Hoogstens 3 miljoen beeldpunten; onder 45 fps, 3 seconden lang,
  tekent het vanzelf minder scherp.
- Het prikbord zoekt zelf de verdeling met de grootste kaartjes; brede kaartjes zetten het prentje links. Een liggende gsm zoomt in.
- Bij het bouwen in de app nog te doen: toegankelijke knoppen (HTML) boven het canvas, bladen verkleinen (nu ruim 4 MB), meer dan
  ongeveer 8 taken (tweede blad), een prentje voor elke eigen taak, avondeten, sterrenpot en huisdier een plaats geven, terugval zonder WebGL.

## Tekeningen

Via **Sprites maken**, map `prototypes/startscherm/bron`: `kamer,taken,trein,leren,knoppen` (ronde 1),
`prikbord,taakkamer` en het figuurtje `blok,blokhoofden,blokvoor` (ronde 2),
`hoofden2,truien2,delen2` en daarna `hoofden2voor,truien2voor,delen2voor` (ronde 4). Met `batch: start` gaat het via de batch-API: half de prijs, op 25 december
2026 telkens binnen 10 minuten klaar; duurt het langer dan 20 minuten, haal het dan later op met `batch: haal`. Het landschap, de grond, de krat en de ster komen uit Springland.

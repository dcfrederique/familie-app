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

- Geschilderd **schuin van opzij**, zodat één set onderdelen en kleren dient voor de kamers én voor Springland (vraag van Frederique).
- Bladen: `bron/schuin.webp` (3 hoofden, haar, romp, heup, bovenarm met mouw, onderarm, dij, scheen, schoen) en
  `bron/schuinkleren.webp` (4 pruiken, 4 hoofddeksels, 4 truien), allebei 2048 × 1536.
- Uitsnedes, draaipunten en schaal staan in `POP`, de plek van elk kledingstuk in `KLEREN` (`prototypes/startscherm/kamer.js`).
- De botten zijn even lang als die van het robotje in `src/lib/springland/tekenen.ts` (dij 175, scheen 152, enkel 155, heup 470,
  bovenarm 156 bladpunten × 0,07). Het hoofd zit op -300 in plaats van -374. Verschil met het robotje: een apart heupstuk, een losse mouw die
  in de code de kleur van de trui krijgt, en haar, hoofd en trui als lagen erop. Tikken op Springland toont een voorproefje van lopen en springen.
- `bron/kind.webp`, `kinddelen.webp` en `kleren.webp` zijn dezelfde stukken recht van voren (voorbeeld voor de tekenaar, niet gebruikt).

## Techniek

- PixiJS 8 (WebGL) als laag in één scherm; React, Supabase en de spelregels blijven zoals ze zijn.
- Geen filters of blur per beeld: licht zijn zachte vlekken met `add`. Hoogstens 3 miljoen beeldpunten; onder 45 fps, 3 seconden lang,
  tekent het vanzelf minder scherp.
- Het prikbord zoekt zelf de verdeling met de grootste kaartjes; brede kaartjes zetten het prentje links. Een liggende gsm zoomt in.
- Bij het bouwen in de app nog te doen: toegankelijke knoppen (HTML) boven het canvas, bladen verkleinen (nu ruim 4 MB), meer dan
  ongeveer 8 taken (tweede blad), een prentje voor elke eigen taak, avondeten, sterrenpot en huisdier een plaats geven, terugval zonder WebGL.

## Tekeningen

Via **Sprites maken**, map `prototypes/startscherm/bron`: `kamer,taken,trein,leren,knoppen` (ronde 1),
`kind,prikbord,taakkamer,kinddelen,kleren,schuin,schuinkleren` (ronde 2). Het landschap, de grond, de krat en de ster komen uit Springland.

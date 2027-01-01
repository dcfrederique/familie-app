# De speelgoedkamers: het startscherm van de kinderen

**In de app sinds 25 december 2026 (nieuwtje 0.198).** Alleen tekenen en bewegen is nieuw; taken, sterren, goedkeuren, winkel en spelletjes werken
zoals voordien. De spelletjes zelf worden later herwerkt (Frederique).

## In de app

- `src/schermen/Kamers.tsx` (met `kamers.css`): één scherm voor `/kind/:id` (en `taken`), `leren`, `kiezen` en `ik`, zodat het canvas blijft staan als het
  kind door een deur gaat. Het legt gewone knoppen en links over het canvas (`plekken`): zo werken tikken, toetsenbord en tests zoals overal.
- De kamers bestaan liggend en **rechtop** (sinds 0.210, `L.hoog` in `kamers.ts`): rechtop hangt het bord over de volle breedte met de drie deuren eronder, is de vloer dieper (`vloerY`) en staan de voorwerpen in twee rijen (`zetRijen`).
  Kan het toestel geen WebGL of is het venster bijna vierkant, dan komen de vroegere schermen (`KindStart`, `KindSpelen`, `KindIk`). Laat die dus bestaan.
- Het welkomstpad (`Welkomstpad.tsx`, `welkom.css`) speelt in dezelfde kamer, met gewone html: het gekozen thema staat meteen achter het raam, maten volgen `--maat`.
- `src/lib/kamers/`: `kamers.ts` (tafereel), `bord.ts` (prikbord), `trein.ts`, `pop.ts` (figuurtje), `tekenkist.ts` (laden), `beweging.ts`, `klank.ts`. PixiJS wordt pas
  geladen als een kamer opengaat.
- Gegevens: `src/data/kamers.ts` (uitsnedes, muren, licht per uur, prentje bij elke taak) en `src/data/kamerInhoud.ts` (van app naar kamer).
  Een nieuw spelletje komt vanzelf in de speelkamer. Hoogstens 12 kaartjes: wat nog te doen is, hangt er altijd.
- Het figuurtje van voren: `src/data/blokvoor.ts` en `src/lib/figuurtje/voorpop.ts`; schuin (Springland): `src/data/blokfiguur.ts`. Hoeden, shirts en spullen die niet op
  die bladen staan (49, 49 en 57 stuks, 1 januari 2027) zijn zelf geschilderd en liggen los in `src/assets/kleren/`: `src/data/kleren.ts` zegt hoe ze zitten, `src/lib/figuurtje/kleed.ts` legt
  een hoed op het eigen haar en een opdruk op een effen shirt (één tekening voor van voren en van opzij). De robot, het katje, de ridder, de astronaut en het draakje zijn hetzelfde
  figuurtje met een eigen kop, buik, rug en vaste kleuren (`soortVan`). **Een nieuw stuk**: zie *Zelf schilderen* (`kleren.js`); zonder tekening ligt het niet in de winkel of bij de
  cadeautjes, en wie het al had ziet een penseel in de kleerkast (`isGeschilderd`).
- **De schermen achter de deuren** (0.199): `SpelKader` met `kamer` ('leren', 'spelen' of 'eigen') en `stuk` (het voorwerp op het titelbord) geeft een scherm de geschilderde muur,
  het hangende bord en het prikbord; alles staat in `src/schermen/kamer-schermen.css`. Een nieuw rustig scherm hoeft dus geen eigen stijl: gebruik `--surface`, `--kid` enz.
  en zet een nieuwe kaart in de lijst bij *Papieren kaarten*. Memory en Puzzels hebben de kamer sinds 0.205, Penalty's, Racen, Koken, Touwspringen, Vier op een rij en Doolhof sinds 0.206 (gedeeld veld: `speelveld.css`; op een canvas: `src/lib/spelletjes/beelden.ts`); een spelletje zonder `kamer` houdt zijn themakop. De onderbalk toont zich alleen in een bijna vierkant venster.
- **Thema**: de prent van het gekozen thema (`themaIllustratie`) is het uitzicht door het raam, en het feest na een oefening is dat van het thema.
- **Vlakke tekeningen laten aansluiten** (0.202, zonder nieuwe beelden): `src/data/kleineStukken.ts` zegt welk spelletje, welke wens of welke reden een geschilderd voorwerp krijgt
  (`StukPrent`, ook de losse stukken in `klein.webp` en de zelf geschilderde in `zelf.webp`); zonder schilderij komt het als lijnicoontje op een ronde lap vilt (`Vilt.tsx`).
  Zet **nooit** iets dat beweegt in een groep met een svg-filter (`#omlijnd` rond Mijn huis):
  dan rekent de tablet de verf bij elk beeld opnieuw (daarom staat de rook van de schoorsteen erbuiten).
- **Zelf schilderen, zonder betaalde beelden** (31 december 2026, vraag van Frederique): `scripts/schilder/` tekent met code in de stijl van de kamers.
  `verf.js` is het gereedschap (stof uit de bestaande bladen, haartjes, licht van linksboven, donkere omlijning, steken). Opnieuw maken: `NODE_PATH=$(npm root -g) node scripts/schilder/maak.cjs dieren|dingen|huis|kleren|spelen|tuin`.
  - `dieren.js` → `kamers/dieren.webp`: twaalf huisdieren, twaalf eieren, sjaal, halsband en slurf. Ogen, mond en stemming blijven svg (`huisdierTekening.ts`); een nieuw dier staat ook in `VOLGORDE` daar.
  - `huis.js` → `assets/huis/*.webp`: naadloze tegels van enkel licht en schaduw, die `tekenHuis` met `verf` over de gekozen kleur legt. Het dorp gebruikt de vlakke tekening (daar laden geen beelden in een svg).
  - `dingen.js` → `kamers/zelf.webp`: voorwerpen voor spelletjes, wensen en redenen. Nieuw spelletje: teken het **achteraan** in `DING`, zet de sleutel achteraan in `zelfStukken` (`kleineStukken.ts`) en maak het blad opnieuw; de test bewaakt de volgorde.
  - `kleren.js` → `assets/kleren/<soort>-<id>.webp` en `src/data/kledingmaten.ts`: schildert de lijntekening uit `src/lib/figuurtje/tekenen.ts` over (elke vorm wordt vilt, goud of pluche). Een nieuw
    stuk: teken het daar als svg, draai `maak.cjs kleren hoofd-<id>` en bekijk het op het figuurtje. Is de lijntekening te mager, zet dan een betere svg in `BETER`. Wat afwijkt (haarband, hoe het in de hand ligt) staat in `src/data/kleren.ts`.
  - `maak.cjs tuin` → `assets/tuin/*.webp` en `src/data/huismaten.ts`: schildert de tuinstukken en de versieringen van Mijn huis over uit `src/lib/huis/tekenen.ts` (betere svg in `BETER_HUIS`). Een nieuw stuk: teken het daar als svg en draai `maak.cjs tuin tuin-<id>` of `extra-<naam>`. Het dorp houdt de vlakke tekening.
  - `spelen.js` → `assets/spelen/<naam>.webp`: losse beelden voor de spelletjes, elk met een eigen maat (bv. de kaarten van Memory, de auto's van Racen, de voetballers van Penalty's, het eten van Koken). Eén opnieuw maken: `maak.cjs spelen kaart`.
- Een kind dat niet leest hoort de naam bij elke tik; het heeft grotere kaartjes en geen woorden.

Hieronder staat hoe het concept groeide in de proef.

Vraag van Frederique (25 december 2026): het startscherm op het niveau van een topstudio, nu tekeningen gemaakt kunnen
worden. De proef is speelbaar in `prototypes/startscherm/` (serveer de map, open `index.html`).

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

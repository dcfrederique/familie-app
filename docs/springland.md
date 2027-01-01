# Springland

Een zijwaarts platformspel met het eigen figuurtje van elk kind in een wereld van vilt, wol, knopen en karton. Op 25 december 2026
volledig nieuw gebouwd op vraag van Frederique ("een top 2D side scroller", gevoel van de grote platformspellen, alles
eigen ontwerp). Het oude Springland (60 levels uit tekenkaartjes) is weg. Eerst was een speelgoedrobotje de vaste held; daarna
vroeg Frederique om de kinderen met hun eigen figuurtje te laten spelen (zie "Het figuurtje").

Nu: **twee werelden**, elk met vier levels en een eindbaas: Knutselland en (sinds 1 januari 2027, op vraag van Frederique) de
Dinovallei. De Dinovallei gaat open als Krokoniet verslagen is; op de kaart vaar je met een rond knopje van de ene wereld naar de andere.

## Knutselland

| Level | Waar | Nieuw |
| --- | --- | --- |
| De vilten weide | bos overdag | springen, dubbele sprong, wolbollen, trampolines, schommels |
| Het lappenbos | bos, het wordt avond | hommels, vallende planken, op de vlucht voor de reuzenwolbol; **geeft de zweefsjaal** |
| De wolkenschommels | hoog in de lucht | zweven over grote kloven, opwaartse wind |
| De werkplaats bij nacht | werktafel in het maanlicht | alles door elkaar, het moeilijkste level |
| Krokoniet | werkplaats | de eindbaas |

## De Dinovallei

| Level | Waar | Nieuw |
| --- | --- | --- |
| De varenvallei | vallei met varens en palmen | langnekken als lift, botten die losschieten, bolbuik als trampoline, stekelbollen (niet op springen) |
| Het dinonest | vallei, het wordt avond | hoog klimmen over de nesten; **geeft de dinosloffen** |
| De glinstergrot | grot met kristallen | gebarsten stenen stukstampen, gangen onder de muur door, vallende druipstenen, op de vlucht voor de reuzenammoniet |
| De knuffelvulkaan | lava en vuurplanten | stoom om op te zweven, alles door elkaar, het moeilijkste level |
| Zuigorex | vulkaan | de eindbaas |

## Voor elke wereld

- Elk gewoon level duurt 50 tot 80 seconden en heeft drie verstopte tandwielen (voor wie alles wil vinden).
- Een level gaat open als het vorige uitgespeeld is. Op de kaart zie je per level een ster (uitgespeeld) en de tandwielen.
- **Hartjes**: 3 bij Zelf lopen, 5 bij Vanzelf lopen. Alle hartjes kwijt = terug naar het laatste vlaggetje, met alle
  sterren die je al had. Niemand gaat dood en er is geen strafpunt.
- Het spel levert geen gezinssterren op en telt mee voor de app-tijd, zoals elk spelletje.

## Het figuurtje

- Elk kind speelt met wat het in de Kleerkast koos, als geschilderd blokjesmannetje. `src/data/blokfiguur.ts` koppelt elk stuk
  aan een plek op een blad (`blok`, `blokhoofden`, `hoofden2`, `truien2`, `delen2` en `handen`, allemaal `.webp`; bronnen en maten staan op branch
  `claude/project-thread-w6ts9o`, `prototypes/startscherm`); `blokpop.ts` snijdt de stukken uit en `kleuren.ts` verft huid, haar,
  shirt, broek en schoenen in de gekozen kleur, met behoud van de verfstreken.
- **Nog niet geschilderd?** Dan komt er een vervanger: een onbekende hoed toont het eigen haar, een onbekend shirt een effen shirt in de
  juiste kleur. `blokUiterlijk(f).ontbreekt` zegt wat er mist. Een nieuw stuk = één rij in `blokfiguur.ts`.
- Een tablet laadt alleen de bladen die dit kind nodig heeft (`blokBladen`).
- Het gezicht van het kind blijft, behalve als er iets gebeurt: lachen bij springen, schateren aan de sjaal, schrikken bij een botsing of diepe val.
- De cape golft mee met de snelheid. Een toverstaf, voetbal, knuffelbeer of zaklamp blijft in de hand en verdwijnt even bij een salto of het zweven.
- Wie als soort **Robot** koos, speelt met het oorspronkelijke robotje. Katje, ridder, astronaut en draakje lopen mee met hun eigen kop en staart (`soortVan` in `src/data/kleren.ts`).
- Alle houdingen komen uit de motor en zijn dezelfde als die van het robotje: stilstaan, zwaaien, lopen, remmen, duwen, springen,
  salto, vallen, landen, wankelen. De arm vooraan komt nooit voor het gezicht.
- Bij het zweven houdt het figuurtje de sjaal met twee gesloten vuisten boven zijn hoofd als een parachute (het robotje draait hem rond als een propeller).

## Vlot vanaf het begin

`opwarmen.ts` tekent voor het spel begint, nog achter het laadscherm, het hele level een keer (alle tekeningen uitgepakt en klaar) en meet dan
enkele beelden. Gaat dat te traag, dan verlaagt het de scherpte meteen, en die keuze blijft zolang de app openstaat. Vroeger gebeurde dat pas na
2 à 3 seconden haperen (Yuna, 26 december 2026). Treinrennen gebruikt hetzelfde.

## Besturing

- **Zelf lopen** (standaard voor lezers): pijltjes links, springknop rechts (of tik op het veld). Nog eens tikken in de
  lucht = dubbele sprong. Toetsenbord: pijltjes of A/D, spatie of pijl omhoog.
- **Vanzelf lopen** (standaard voor wie niet leest): het robotje loopt zelf en blijft staan voor elke hindernis; boven
  zijn hoofd verschijnt een knoop met een pijl. Een tik = springen. De tweede sprong en het zweven doet het zelf. In een
  kuil vallen kost dan geen hartje.

## Krachten

Elke wereld geeft één kracht, die daarna in alle levels werkt, ook in de oude (`geeft` in het level, `zweefLevel`).
Knutselland geeft de **zweefsjaal**: hou de springknop ingedrukt tijdens het vallen en de sjaal gaat open als een parachute. In een kolom opwaartse wind stijg je ermee. Wie hem pas heeft, ziet na Het lappenbos een cadeaukaart.

De Dinovallei geeft de **dinosloffen** (`stampLevel`): de groene knop met de dinopoot (toets: pijl omlaag of S) laat het figuurtje even hangen en dan
recht naar beneden klappen; vanaf de grond springt het eerst zelf op. De klap breekt gebarsten stenen (`barsten`) en kisten en plet beestjes in de buurt,
ook stekelbollen. Bij Vanzelf lopen stampt het figuurtje zelf: boven een gebarsten steen en boven de volle stofzak van Zuigorex.

## De baas: Krokoniet

Een nietmachine-krokodil. Hij schiet nietjes, rolt over de tafel en springt (met een schokgolf). Daarna zit hij even vast
(sterretjes en een pijl boven zijn kop): alleen dan heeft een sprong op zijn kop zin. Drie keer raken, bij Vanzelf lopen
twee keer. Elke volgende baas krijgt zijn eigen aanval en zwak punt (Frederique, 9 november 2026).

## De baas: Zuigorex

Een stofzuiger-tyrannosaurus (`soort: 'zuigorex'`, `zuigStap` in de motor). Hij blaast stofpluisjes (daar mag je op springen), springt tot er
druipstenen vallen en zuigt alles naar zich toe: weglopen. Dan zit zijn stofzak vol en krijgt hij de hik: nu telt een **stamp** op de zak, gewoon
springen is alleen een stuiter. Drie keer raken, bij Vanzelf lopen twee keer. Op het einde loopt hij leeg en vliegt hij weg als een ballon.

## Bestanden

| Bestand | Wat |
| --- | --- |
| `src/data/springland.ts` | werelden en levels, alleen gegevens; plekjes en bochten van het pad op de landkaart |
| `src/lib/springland/motor.ts` | spelregels, natuurkunde en houdingen van het robotje; geen DOM, altijd hetzelfde verloop |
| `src/lib/springland/tekenen.ts` | alles op het canvas; het robotje is een knipfiguur op een skelet |
| `src/lib/springland/veld.ts` | klok, tikken en toetsen; tekent minder scherp op een trage tablet |
| `src/lib/springland/poppetje.ts` | het figuurtje op de landkaart en op de cadeaukaart (zelfde motor en tekenwerk) |
| `src/data/blokfiguur.ts`, `src/lib/springland/blokpop.ts`, `kleuren.ts` | het geschilderde figuurtje van het kind: stukken, uitsnijden, omkleuren |
| `src/lib/springland/geluid.ts`, `beelden.ts` | klanken en deuntje (Web Audio), tekeningen laden |
| `src/lib/springland/testrobot.ts` | speelt een level uit door zetten vooruit te proberen |
| `src/schermen/Springen.tsx`, `SpringlandKaart.tsx`, `springen.css` | schermen: kaart, spel, eindkaart, cadeaukaart |

De route blijft `/kind/:id/springen` (sleutel `springen` in winkel, activiteitlog en wereldpoort). Ouders spelen op hun gsm
via `/ouder/springland`. De voortgang staat per tablet in `localStorage` (`springland-af-…`, `springland-plek-…`,
`record-springland-…`); bij Spelletjes proberen staat alles open en wordt niets bewaard.

## Een level toevoegen of aanpassen

1. Voeg een rij toe aan `springlandLevels` (maten in tegels, uitleg bij de velden in `SpringlandLevel`), zet de naam in
   `SpringlandLevelId` en geef het een plekje en bochten in `springlandWerelden`. De kaart is een tekening: een nieuw
   plekje vraagt ook een nieuwe kaarttekening.
2. Enkele sprong: 3,7 tegels hoog en 5 ver. Dubbele: 6,5 hoog en 9 ver. Met de zweefsjaal tot 12 ver (reken met 11).
3. Draai `npx vitest run src/lib/springland`. De testrobot speelt elk level uit met Zelf lopen, en een "kleuter" die
   alleen tikt als het robotje blijft staan (na 0,3, 0,6 en 1,1 seconde) moet elk level halen zonder al zijn hartjes te verliezen.
   Ze doen dat met de krachten die een kind op dat moment heeft.
4. Gangen maak je met `blokken` (zwevende rots) boven lage `grond`; een muur die hoger is dan 6,5 tegels dwingt om een `barsten`-steen stuk te stampen.
   Geen `blokken` boven een stuk met een `jacht`: de bol rolt er anders bovenop.
5. Een nieuwe omgeving is een rij in `OMGEVING` (`tekenen.ts`) met een achtergrond, een grond en eventueel een rij in het midden.

## Tekeningen

**De Dinovallei** is zelf geschilderd met code, zonder betaalde beelden: `scripts/schilder/springland.js`. `node scripts/schilder/maak.cjs springland` maakt
het blad met losse stukken (`dino.webp`) en de uitsnedes (`src/lib/springland/dinoblad.json`); `maak.cjs springlanddecor [naam]` de achtergronden, de grond,
de landkaart `kaart2.webp` en de stampknop (nodig: `NODE_PATH=$(npm root -g)`). Een volgende wereld kan op dezelfde manier.

**Knutselland** is gemaakt met de beeld-API van OpenAI via de workflow **Sprites maken** (`.github/workflows/sprites.yml`,
`scripts/sprites/maak.mjs`; de sleutel staat alleen als Actions-secret). Bronnen: `prototypes/springland-sprites/bron/`;
verkleind in `src/assets/springland/`. Alles is eigen ontwerp: geen bestaande figuren, merken of bouwsteentjes met noppen.
Een beeld kost ongeveer 4 tot 7 dollarcent; het budget is klein, dus eerst nadenken en dan pas laten tekenen.

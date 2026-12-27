# Filmstudio

Idee van Frederique (27 december 2026): "Soort filmstudio waar ze filmpjes kunnen bewerken". Eerst als speelbare proef, dezelfde dag in de app
("Maak maar", nieuwtje 0.203). Kindscherm `/kind/:id/filmstudio` (klapbord in de eigen kamer), ouders: Kinderen → Filmstudio.

## Wat een kind kan

- **De plank**: hoogstens 7 films, per kind apart. Een film weggooien vraagt eerst of het zeker is.
- **Filmen**: 3, 2, 1 en hoogstens 15 seconden per stukje, 8 stukjes per film. Voor- of achtercamera. Met de plusknop een filmpje kiezen dat al op de tablet staat.
- **De strook**: stukjes verslepen, naar de vuilbak slepen, en 7 seconden lang terugzetten.
- **Knippen** (schaar): twee gele grepen op de hele opname; wat ernaast valt, speelt niet mee maar blijft bewaard.
- **Stickers**: de eigen figuurtjes van de drie kinderen en voorwerpen uit de speelgoedkamers. Slepen, met de gele greep groter maken en draaien; ze wiebelen tijdens het afspelen.
- **Muziek**: vier muziekjes, zachter dan de stemmen.
- **Video maken** (pijltje op het beeld): één videobestand, daarna Bewaren in Downloads van de tablet.

Wie nog niet leest (Feline), krijgt geen schaar en geen tekst; de meldingen worden voorgelezen.

## Keuzes (van Claude, Frederique kan ze veranderen)

- Standaard uit; een ouder zet het per kind aan (`filmstudio_instellen`, migratie 20261227000100).
- Geen sterren, geen activiteitlog en geen app-tijd: iets maken, zoals tekenen.
- De films blijven op de tablet. Er gaat geen beeld of geluid naar de server en er is geen deelknop.
- Proberen als ouder (Spelletjes proberen) werkt volledig, maar bewaart niets.

## Hoe het werkt

- `src/lib/filmstudio/film.ts`: een film is een lijst van stukjes met `van`, `tot` en stickers (plaats als deel van het beeld). De opname zelf verandert nooit.
- `opslag.ts`: IndexedDB `filmstudio` met `films` (klein lijstje, bij elke verandering) en `beelden` (de opnames, één keer geschreven).
- `opname.ts`: MediaRecorder, eerst MP4 en anders WebM. `speler.ts`: twee videolagen om beurten, met geluid en muziek via WebAudio. Het videobestand is dezelfde
  afspeelbeurt, getekend op een doek van 1280 × 720 en opgenomen: dat duurt even lang als de film en de app moet open blijven.
- `muziek.ts`: de muziekjes staan als noten in `src/data/filmstudio.ts` en worden op de tablet uitgerekend. Een muziekje erbij = een rij erbij. Hetzelfde voor stickers (`filmStickers`).
- Schermen in `src/schermen/Filmstudio.tsx` en `src/schermen/filmstudio/`. Het klapbord (`src/assets/kamers/film.webp`) is samengesteld uit de geschilderde plank, lijst en ster.

## Nog te weten

Nagekeken in een browser met een nagebootste camera. Op de Redmi Pad, de OnePlus Pad en de Samsung moet nog blijken of filmen vlot gaat en of het videobestand lukt;
onder de film staat dan een regeltje met soort, lengte en beelden per seconde. Lukt het niet, dan speelt de film nog altijd in de app.

Ideeën voor later: een titel, inspreken en de speelgoedfilm (beeld per beeld).

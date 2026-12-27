# Filmstudio

Idee van Frederique (27 december 2026): "Soort filmstudio waar ze filmpjes kunnen bewerken". Gekozen als eerste stap: een **proef buiten de app**.
Staat dus niet in het menu, er is geen nieuwtje en geen migratie. Code: `prototypes/filmstudio/`, één bestand bouwen met
`node prototypes/filmstudio/bouw.mjs [map]`. De camera werkt alleen via https of localhost.

## Wat de proef kan

- Grote rode knop: 3, 2, 1 en filmen, hoogstens 15 seconden per stukje en 8 stukjes per film (samen 2 minuten). Voor- of achtercamera.
- Met de plusknop een filmpje kiezen dat al op de tablet staat (ook de uitweg als de camera niet mag).
- Stukjes verslepen op de filmstrook, naar de vuilbak slepen, en 7 seconden lang terugzetten.
- Stickers uit de speelgoedkamers en drie voorbeeldfiguurtjes: tikken, slepen, met de gele greep groter maken en draaien. Tijdens het afspelen wiebelen ze.
- Groen vinkje: de film wordt één videobestand en de app kijkt zelf na of dat bestand opent en even lang is.

## Hoe het werkt

- `film.ts`: de film is een lijst van stukjes met stickers (plaats als deel van het beeld). De video zelf verandert nooit. Bewaard in IndexedDB op de tablet.
- `opname.ts`: MediaRecorder, eerst MP4 en anders WebM, wat het toestel aankan.
- `studio.ts`: het scherm. Afspelen wisselt tussen twee videolagen; het videobestand is dezelfde afspeelbeurt, getekend op een doek van 1280 × 720 en
  opgenomen. Dat duurt dus even lang als de film, en het scherm moet aan blijven.

## Nog te weten

Nagekeken in een browser met een nagebootste camera. Op de Redmi Pad, de OnePlus Pad en de Samsung moet nog blijken of filmen vlot gaat en of het videobestand lukt.

## Voor het in de app kan

Eigen figuurtje van elk kind, aanzetten per kind door een ouder, geen knop om buiten het gezin te delen, `SCHERMEN` en een e2e-test, een nieuwtje.
Daarna pas knippen, muziek, titel, inspreken en de speelgoedfilm (beeld per beeld). Voorstel, nog niet beslist: geen sterren en geen app-tijd.

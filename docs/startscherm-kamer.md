# De speelgoedkamer: concept voor het startscherm van de kinderen

Vraag van Frederique (25 december 2026): het startscherm op het niveau van een topstudio, nu tekeningen gemaakt kunnen
worden. Dit is een **proef**, nog niet in de app. Speelbaar in `prototypes/startscherm/` (serveer de map, open `index.html`).

## Idee

- Het startscherm is een geschilderde kamer in de stijl van Knutselland, geen menu. De wereld (oude knop) zit er niet in.
- **Taken zijn voorwerpen.** Tik, Klaar!, en het voorwerp springt op een wagon van de taaktrein; er gaan peertjes aan.
  Een zandloper = mama of papa kijkt nog, een ster met lint = goedgekeurd, en dan vliegen de sterren in de pot.
- Alles geladen: de trein rijdt naar mama en papa en komt terug met de sterren. (In de proef gaat de goedkeuring vanzelf;
  in de app blijft de kernregel: sterren pas na goedkeuring.)
- **Het robotje** wijst de volgende taak aan. Feline ziet geen woorden: vinkje, luidspreker en stem.
- **Leren** (rekenen, lezen, schrijven) en **Spelen** (Springland, Memory, Puzzels) zijn hoeken van dezelfde kamer; de camera
  rijdt erheen. Winkel = het kraampje, sterren = de pot, chat = de brief, Ik = de ronde knop.
- Het licht volgt het uur: ochtend, middag, avond, nacht met maan en lampjes.

## Techniek

- PixiJS 8 (WebGL) als laag in één scherm; React, Supabase en de spelregels blijven zoals ze zijn.
- Geen filters of blur per beeld: onscherpte zit in de tekening, licht zijn zachte vlekken met `add`.
- Hoogstens 3 miljoen beeldpunten; onder 45 fps, 3 seconden lang, tekent het vanzelf minder scherp.
- Bij het bouwen in de app nog te doen: toegankelijke knoppen (HTML) boven het canvas, bladen verkleinen (nu 4 MB),
  meer dan 6 taken (volgende trein), een voorwerp voor elk `prentje`, avondeten, sterrenpot en huisdier een plaats geven,
  terugval zonder WebGL.

## Tekeningen

Vijf bladen via **Sprites maken** (opdrachten `kamer,taken,trein,leren,knoppen`, map `prototypes/startscherm/bron`).
Robotje, landschap en ster komen uit Springland.

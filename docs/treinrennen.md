# Treinrennen (speelbare proef)

Leerspel met het eigen geschilderde figuurtje: het rent over de daken van de speelgoedtrein en moet landen op de wagon met het
juiste antwoord. Idee van 25 december 2026. **Nog niet in de app voor de kinderen**: geen route, geen winkel, geen sterren uit de
sterrenpot en geen activiteitlog. Eerst uitproberen, dan beslissen.

Alle tekeningen bestonden al (Springland en de speelgoedkamers); er is niets nieuws gemaakt.

## Hoe het speelt

- Het grote bord toont de vraag, op drie wagons staan antwoorden. Juist: confetti, de som staat volledig op het bord en de trein versnelt.
  Fout: de wagon blaast het figuurtje met een wolk stoom terug, het antwoord wordt doorstreept en het kind kiest opnieuw.
- **Zelf springen** (Luca): pijltjes en springknop van Springland, dubbele sprong om over twee wagons te geraken. Onderweg paddenstoelen, hommels en sterren.
- **Tik op de wagon** (Yuna, Feline): het figuurtje loopt en springt zelf. Vallen kan niet. Na 7 seconden wijst een pijl om de beurt naar de wagons.
- **Krokoniet jaagt** (Luca): na twee vragen springt hij op de trein en komt dichterbij zolang je nadenkt. Drie hartjes. Bij sommen tot 1000 is hij trager.
  Op zijn kop springen maakt hem duizelig. Een robotspeler die 7 seconden per som nadenkt haalt het einde zonder hap, met 8 seconden niet meer.
- Elke rit heeft een ander landschap: weide, werkplaats bij nacht, wolken.

| Oefening | Vragen | Voor |
| --- | --- | --- |
| Tafels en tot 1000 (of apart) | 10: maal, delen, `8 × ? = 56`, plus en min tot 1000 | Luca |
| Letters en woorden (of alleen woorden) | 8: eerst de beginletter, dan het woord bij de prent, met woorden die erop lijken | Yuna |
| Kleuren en tellen (of alleen tellen) | 6: zelfde kleur, evenveel hartjes als sterren (1 tot 6); alles wordt voorgelezen | Feline |

## Bestanden

| Bestand | Wat |
| --- | --- |
| `src/data/treinrennen.ts` | woorden, kleuren, oefeningen en uitsnedes van de prentjes |
| `src/lib/treinrennen/vragen.ts` | vragen en foute antwoorden maken |
| `src/lib/treinrennen/rit.ts` | spelregels; gebruikt de motor van Springland. De trein staat stil in de wereld, het landschap schuift |
| `src/lib/treinrennen/tekenen.ts`, `beelden.ts`, `veld.ts` | tekenen, laden, klok en besturing |
| `src/schermen/TreinSpel.tsx`, `treinrennen.css` | het scherm: startkaart, spel, eindkaart |
| `prototypes/treinrennen/` | de proef buiten de app, met voorbeeldfiguurtjes: `npx vite --config prototypes/treinrennen/vite.config.ts` |

`npx vitest run src/lib/treinrennen`: robots spelen ritten uit op beide manieren.

## Om in de app te zetten

Een route met `SpelKader`, `figuurtjeVan(kind)` als figuurtje, een beslissing over sterren (leerdeel of spelletje), de zinnen laten inspreken, en een nieuwtje.

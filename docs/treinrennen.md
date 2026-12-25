# Treinrennen

Leerspel met het eigen geschilderde figuurtje: het rent over de daken van de speelgoedtrein naar de wagon met het juiste antwoord.
Idee van 25 december 2026, eerst als speelbare proef, dezelfde dag in de app na akkoord van Frederique (nieuwtje 0.200, migratie 20261225000200).

In de app is het een gewoon spelletje: 30 sterren, eerst vrij te geven in Winkelaanbod, geen sterren als beloning, telt mee voor de app-tijd en
komt in het activiteitlog. Het staat in de speelkamer en in de spelletjeskast. Welk kind welke oefeningen krijgt: `treinOefeningenVoor`.

Alle tekeningen bestonden al (Springland en de speelgoedkamers); er is niets nieuws gemaakt.

## Hoe het speelt

- Het grote bord toont de vraag, op drie wagons staan antwoorden. Juist: confetti, de som staat volledig op het bord en de trein versnelt.
  Fout: de wagon blaast het figuurtje met een wolk stoom terug, het antwoord wordt doorstreept en het kind kiest opnieuw.
- **Tikken op de wagon** is de enige besturing, voor alle drie (Frederique, 25 december 2026: zelf springen eruit). Het figuurtje loopt en springt zelf;
  vallen kan niet. Na 7 seconden wijst een pijl om de beurt naar de wagons.
- **Krokoniet jaagt** (Luca): na twee vragen springt hij op de trein en komt dichterbij zolang je nadenkt; een fout antwoord brengt hem een sprong
  dichterbij, dus gokken helpt niet. Drie hartjes. Bij sommen tot 1000 is hij trager.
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
| `src/lib/treinrennen/tekenen.ts`, `beelden.ts`, `veld.ts` | tekenen, laden, klok en tikken |
| `src/schermen/TreinSpel.tsx`, `treinrennen.css` | het scherm: startkaart, spel, eindkaart |
| `src/schermen/Treinrennen.tsx` | het scherm in de app: eigen figuurtje, onthoudt de keuzes, activiteitlog |
| `prototypes/treinrennen/` | de proef buiten de app, met voorbeeldfiguurtjes: `npx vite --config prototypes/treinrennen/vite.config.ts` |

`npx vitest run src/lib/treinrennen`: een robot speelt ritten uit, traag, snel, met fouten en gokkend.

## Voorlezen

Alle zinnen staan in `treinZeg` en gaan via `treinZinnen` mee in `vasteZinnen` (zinnen.ts), zodat de workflow stem.yml ze inspreekt.
Een nieuw woord in `treinrennen.ts` start die workflow vanzelf.

# Oefening van vandaag

Akkoord van Frederique op 2 januari 2027: elke dag een korte oefening op maat, waarin de sommen terugkomen die fout gingen. Voor Luca op het niveau van het derde leerjaar. Terug naar de kern: taken en leren.

## Voor het kind

- Op het prikbord in de taakkamer hangt een kaartje (krijtbord). Het is geen taak: het telt niet mee voor "Nog N taken" of het treintje, en er moet geen ouder goedkeuren. Zonder WebGL staat er een knop op het gewone startscherm.
- Scherm `/kind/:id/oefening` (`src/schermen/Oefening.tsx`, tekeningen in `OefenBeeld.tsx`).
- Fout antwoord: een tip en nog een kans; weer fout: het antwoord met uitleg. Op het einde komen hoogstens drie foute vragen nog een keer. Alleen het eerste antwoord telt.
- Wie niet leest, hoort elke vraag en tikt op een prent of een cijfer.
- Weggaan mag: de vragen en antwoorden van vandaag staan in localStorage (`oefening-<kind>`).

## Niveaus en soorten

Alles staat als data in `src/data/oefening.ts`.

| Niveau | Vragen | Wat |
| --- | --- | --- |
| Kleuter | 5 | tellen, waar zijn er meer, cijfers herkennen, samen tellen |
| Eerste leerjaar | 8 | rekenen tot 10 en 20, splitsen, letters en woorden, klok (uur, half) |
| Tweede leerjaar | 8 | rekenen tot 100, tafels, klok, geld |
| Derde leerjaar | 10 | tafels en delen, tot 1000, grote tafels, delen met rest, klok tot 5 minuten, geld, maten, breuken, vraagstukken |

Vanzelf: wie niet leest is kleuter, de oudste lezer derde leerjaar, de andere lezers eerste leerjaar (`vanzelfNiveau`). Een ouder kan het niveau zelf kiezen. De indeling per leerjaar is een inschatting van Claude, niet nagekeken met het leerplan van de school.

## Wat terugkomt

- Een vraag is een korte sleutel, zoals `tafels:7 × 8`; `vraagUit` in `src/lib/oefening/vragen.ts` bouwt er de hele vraag uit op. De server bewaart enkel sleutels.
- Fout: de volgende dag terug. Daarna goed: na 3 en dan na 7 dagen; drie keer goed = weg (`TERUG_NA` in `plan.ts`, de server rekent hetzelfde).
- Foute sommen uit het spelletje Rekenen komen er ook bij.
- Elke soort heeft trappen: drie keer na elkaar goed is een trap hoger, drie van de laatste vier fout een trap lager. Vragen die terugkomen tellen daar niet voor mee. Soorten die moeilijk gaan, komen vaker.

## Sterren

5 sterren per afgewerkte oefening, één keer per dag, ook met fouten. Ze vallen onder het dagplafond voor activiteiten, met een eigen limiet in Spelregels (`docs/sterrenlimiet.md`). Telt niet mee voor de app-tijd. De 5 is een keuze van Claude.

## Voor de ouders

Kinderen → Oefening van vandaag (`/ouder/oefening`): per kind aan of uit (standaard aan), niveau, welke soorten, hoe het de laatste twee weken ging en wat nog terugkomt.

## Server

Migratie `20270102000100_oefening.sql`: `oefening_instelling`, `oefening_dag`, `oefening_antwoord`, `oefening_fout` (RLS) en de functies `oefening_opslaan`, `oefening_fouten`, `oefening_instellen`. Test: `supabase/tests/oefening.test.sql`; planner en vragen: `src/lib/oefening/oefening.test.ts`.

## Iets toevoegen

Een vraagstuk, maat of letterwoord: een rij in `src/data/oefening.ts`. Een nieuwe soort: in `oefenSoorten` en in een niveau, en een geval in `vraagUit` en `nieuweSleutel`; de test loopt alle soorten en trappen na. Nieuwe zinnen voor de stem komen via `oefenZinnen` vanzelf mee met de workflow Voorleesstem.

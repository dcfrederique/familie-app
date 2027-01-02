# Dieetassistent (Gezondheid)

Gebouwd op 2 januari 2027. Frederique wilde de dieetassistent, maar **liefst geen AI**: alles komt uit vaste regels op het toestel. Roep hier dus geen AI-dienst aan zonder nieuwe vraag.

## Wat de ouder ziet (`/ouder/dieet`, `src/schermen/Dieet.tsx`)

- **Je dagdoel**: geschatte kcal per dag voor het doelgewicht, en hoeveel weken dat ongeveer duurt.
- **Je bord deze week**: bij elke avond van het weekmenu (vandaag en zes dagen verder) een tip voor het eigen bord; vanaf vier ingevulde dagen ook een opmerking over de hele week.
- **Vraag het**: vaste vragen met een antwoord; "Gaat het snel genoeg?" rekent met de wegingen van de laatste 30 dagen.

Tips en vragen zijn data in `src/data/dieet.ts`, het rekenwerk staat in `src/lib/dieet.ts` (met tests).

## Rekenregels

- Verbruik in rust: Mifflin-St Jeor (10 × kg + 6,25 × cm − 5 × jaar, +5 voor mannen, −161 voor vrouwen), maal 1,4 (weinig), 1,6 (gewoon) of 1,8 (veel bewegen).
- Afvallen: hoogstens 500 kcal minder per dag, ongeveer 0,5 kg per week (tempo volgens gezondheidenwetenschap.be). Aankomen: 300 kcal meer.
- Nooit onder het verbruik in rust, en nooit onder 1200 kcal (vrouw) of 1500 kcal (man).
- Geen vermageradvies onder 18 jaar, bij ondergewicht of bij een doel onder het gezonde gewicht: dan verwijst de app naar de huisarts.
- Bord (helft groenten, twee keer een kwart), tussendoortjes, drinken, wegen en 150 minuten bewegen: brochure van UZ Leuven (uzleuven.be/nl/brochure/700506).
- De factoren voor bewegen, de ondergrenzen en de tips per gerecht zijn gangbare vuistregels, gekozen door Claude en niet nagekeken door een diëtist.

## Privacy en database

Migratie `20270102000200_dieetassistent.sql`: `geslacht` en `activiteit` in `gezondheid_profielen`, met dezelfde RLS (alleen de ouder zelf). Er wordt niets naar buiten gestuurd en niets van de antwoorden bewaard.

# Nieuwjaarscadeau

Gevraagd door Frederique op 1 januari 2027. Van 1 tot en met 6 januari krijgt elk kind op zijn startscherm één keer een beeldvullend
feest: drie tikken op het pakje, het eigen figuurtje krijgt de feestkleren aan, en elke tik in de lucht geeft vuurwerk. Ook wie die dag al
in de app was, krijgt het. Het cadeautje van de dag (`docs/dagelijks-hoera.md`) komt erna, zoals altijd.

- **Wat**: Glinsterjas, Nieuwjaarshoed en Sprankelstokje (`src/data/nieuwjaar.ts`). De app vraagt alleen wat geschilderd is
  (`isGeschilderd`); komt er tijdens de feestdagen een stuk bij, dan gaat het scherm nog eens open met alleen dat stuk.
- **Geen sterren en geen minuten**: dat blijft bij de ouders. De kleren zijn aankopen met prijs 0 en hoeven niet vrijgegeven te zijn.
- **Server**: `public.nieuwjaarscadeau(p_kind, p_stukken)` (migratie `20270101000100`) bewaakt de dagen en de lijst, en geeft elk stuk één keer.
- **App**: `src/schermen/Nieuwjaar.tsx` (+ `nieuwjaar.css`), vuurwerk in `src/lib/vuurwerk.ts`. Het toestel onthoudt wat uitgepakt is
  (`nieuwjaar-2027:<kind>` in localStorage), dus kijken op de gsm van een ouder neemt het scherm op de tablet niet weg.
- **Beelden**: `nieuwjaar-*` in `scripts/schilder/spelen.js`. Opnieuw maken: `maak.cjs spelen nieuwjaar`.
- **Volgend jaar**: andere dagen, stukken en slinger (het jaartal is geschilderd), een nieuwe opslagsleutel en een nieuwe migratie.

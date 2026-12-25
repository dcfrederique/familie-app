# Resultaat 25 december 2026 (nieuwtje 0.193)

Thema: Oudejaarsavond en Nieuwjaar (een wens schrijven, opblijven tot middernacht).

## Gebouwd
- **Verhaal 89 "De wens van Oudejaarsavond"** (grote-ogen, 6 jaar, 6 bladzijden, ± 460 woorden), meteen beschikbaar, met bestaande decors en figuren.
- **Kleurplaat "Het vuurwerk boven de daken"** (`vuurwerk`, 13 vlakken, met voorbeeld), meteen beschikbaar.
- **Spelletje Middernachtlampjes** (`middernacht`, Lights Out met gloeilampjes, **25 sterren**, niet vrijgegeven): een tik wisselt het lampje en zijn buren, alle lampjes moeten branden. Elke puzzel wordt vanuit het volle bord gemaakt en is dus altijd oplosbaar; de kortste oplossing (`par`) komt uit GF(2)-eliminatie.
  - Makkelijk: 3 × 3 (2 tikken), onbeperkt tikken, wiebelend hulplampje na 10 s.
  - Middel: twee puzzels 4 × 4 (kortste oplossing minstens 4), drie Tips.
  - Moeilijk: 5 × 5 (plus), 6 × 6 met schuine kruisvorm, 6 × 6 met 4 kapotte lampjes (kortste oplossing minstens 6, 8 en 8), geen Tip, geen hulp, pluimen per puzzel (3 in het kortste aantal tikken, 2 tot twee extra, 1 tot vijf extra).
  - Afwijking van het plan: er is **geen harde grens** op het aantal tikken; de score loopt via de pluimen en de puzzel blijft doorspeelbaar (zoals het plan ook zegt).
  - Logica `src/lib/spelletjes/middernacht.ts` + 10 tests, scherm `Middernacht.tsx`, css `middernacht.css`, data `src/data/middernacht.ts`.
- **Zes stukken** (niet vrijgegeven): nieuwjaarshoed (hoofd 15), glinsterjas (shirt 20), sprankelstokje (extra 15), wensboom (tuin 25), lantaarnrij (tuin 20), gouden klok (huisextra 20). Migratie `20261225000100_middernacht.sql`.
- **Springland: tweede level van Het Kerstdorp, De lichtjesstraat** (gewoon, stijl bos, 5 egels, gaten 3, 2 en 3, trapje, lage plank met kersen, springveer met hoog plankje vol sterren, twee vlaggetjes): het robotje haalt het in Vanzelf lopen en Zelf lopen. Achtergrond `lichtjesbos` toegevoegd in `springenBeelden.ts`. `docs/springland.md` bijgewerkt (Het Kerstdorp 2/6).
- Nieuwtje 0.193 en een e2e-test voor Middernachtlampjes. Geen gebouw in De wereld.

## Open
- Het spelletje en de zes stukken staan klaar om vrij te geven in Kinderen → Winkelaanbod.
- Volgende nachten: nog drie gewone levels en de baas van Het Kerstdorp.

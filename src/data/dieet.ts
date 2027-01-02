import type { MaaltijdSoort } from './maaltijden.ts'

// Inhoud van de Dieetassistent (docs/dieetassistent.md): vaste tips, geen AI. Iedereen aan tafel eet hetzelfde;
// de tips gaan enkel over het bord van de ouder zelf.

/** Eén tip voor je eigen bord, per soort gerecht van het weekmenu. */
export const bordTips: Record<MaaltijdSoort, string> = {
  pasta: 'Vul eerst de helft van je bord met groenten of salade, dan pas pasta. Volkoren pasta vult langer.',
  ovenschotel: 'Neem een stuk ter grootte van je hand en leg er evenveel salade of groenten naast als er schotel ligt.',
  soep: 'Goede keuze. Neem er een volkoren boterham en iets met eiwit bij, zoals een ei of kip, dan heb je straks geen honger.',
  frietjes: 'Neem een kleine portie frietjes en maak de rest van je bord vol met groenten. Kies één lepel saus.',
  pizza: 'Houd het bij een halve pizza en eet er een grote salade bij.',
  vis: 'Goede keuze. Bak de vis in weinig vet en sla de roomsaus over of neem er weinig van.',
  kip: 'Goede keuze, zeker zonder vel of paneerlaag. Leg er groenten naast voor de helft van je bord.',
  balletjes: 'Neem twee of drie balletjes, weinig saus en extra groenten.',
  stoofpot: 'Neem vooral de groenten en het vlees en schep weinig saus op. Een kwart van je bord aardappelen of rijst volstaat.',
  vlees: 'Houd het bij een stuk zo groot als je handpalm en vul de helft van je bord met groenten.',
  worst: 'Eén worst volstaat. Maak de rest van je bord vol met groenten.',
  rijst: 'Schep eerst de groenten op, dan een kwart bord rijst. Zilvervliesrijst vult langer.',
  puree: 'Neem een kwart bord puree. In stoemp zitten al groenten, maar leg er gerust nog extra bij.',
  groenten: 'Goede keuze. Zorg ook voor iets met eiwit: ei, vis, kip, bonen of linzen.',
  wrap: 'Vul je wrap vooral met groenten en kip of bonen, en gebruik weinig kaas en saus. Eén of twee wraps volstaan.',
  hamburger: 'Eén hamburger met veel groenten, zonder frietjes erbij.',
  pannenkoek: 'Neem er twee met fruit in plaats van suiker of siroop. Een kom soep vooraf helpt tegen de honger.',
  eieren: 'Goede keuze. Eet er groenten en een volkoren boterham bij.',
  bord: 'De helft van je bord groenten, een kwart aardappelen of volkoren granen, een kwart vis, kip, ei of bonen.',
}

/** Gerechten die best niet te vaak op het weekmenu staan. */
export const nietTeVaak: MaaltijdSoort[] = ['frietjes', 'pizza', 'worst', 'hamburger', 'pannenkoek']

/** Vaste vragen met een vast antwoord; de vragen over je eigen cijfers staan in src/lib/dieet.ts. */
export const vasteVragen: { vraag: string; antwoord: string[] }[] = [
  { vraag: 'Ik heb honger tussendoor. Wat neem ik?', antwoord: [
    'Kies een stuk fruit, rauwkost, een potje yoghurt zonder suiker of een handje ongezouten noten.',
    'Drink eerst een glas water en wacht tien minuten. Heb je elke dag honger op hetzelfde uur, eet dan wat meer bij de maaltijd ervoor.',
  ] },
  { vraag: 'Hoe ziet een goed bord eruit?', antwoord: [
    'De helft groenten, een kwart aardappelen of volkoren granen en een kwart vis, kip, ei, peulvruchten of vlees.',
    'Zo kook je voor het hele gezin hetzelfde en pas je enkel je eigen bord aan.',
  ] },
  { vraag: 'Ik eet de restjes van de kinderen op. Erg?', antwoord: [
    'Af en toe niet, maar elke dag telt het op. Schep de kinderen kleinere porties op, ze mogen altijd bijvragen.',
    'Zet restjes meteen in de koelkast, dan zijn ze je middagmaal van morgen in plaats van een tweede portie.',
  ] },
  { vraag: 'Wat drink ik het best?', antwoord: [
    'Vooral water, minstens anderhalve liter per dag. Koffie en thee zonder suiker mogen ook, tot vier tassen.',
    'Frisdrank, fruitsap en alcohol leveren veel calorieën zonder dat je er minder honger van hebt.',
  ] },
  { vraag: 'We gaan uit eten of er is feest. Wat nu?', antwoord: [
    'Geniet ervan. Eén maaltijd verandert weinig, het gaat om de gewone dagen.',
    'Sla vooraf geen maaltijd over, want dan eet je vaak net meer. Eet de volgende dag gewoon zoals anders.',
  ] },
  { vraag: 'Hoeveel moet ik bewegen?', antwoord: [
    'Minstens 150 minuten per week, bijvoorbeeld vijf keer een half uur stevig stappen of fietsen.',
    'Twee keer per week je spieren oefenen helpt om spieren te behouden als je afvalt.',
  ] },
  { vraag: 'Wanneer weeg ik me het best?', antwoord: [
    'Eén keer per week, op dezelfde dag en hetzelfde moment, bijvoorbeeld zaterdagochtend voor het ontbijt.',
    'Van dag tot dag schommelt je gewicht makkelijk een kilo door vocht. Kijk dus naar de lijn over enkele weken.',
  ] },
]

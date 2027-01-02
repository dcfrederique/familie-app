import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { vasteVragen } from '../data/dieet.ts'
import { dagVan, vandaag } from '../lib/datum.ts'
import { dieetAdvies, menuTips, tempoAntwoord, weekOpmerkingen, type Advies, type Ontbreekt, type Reden } from '../lib/dieet.ts'
import { useGegevens } from '../lib/gegevens.ts'
import { opDatum } from '../lib/gewicht.ts'
import { useSessie } from '../lib/sessie.tsx'
import { zonderGewichtMigratie } from './Gewicht.tsx'
import OuderKader from './OuderKader.tsx'

const ontbreektNaam: Record<Ontbreekt, string> = {
  geboortedatum: 'je geboortedatum', lengte: 'je lengte', geslacht: 'je geslacht', activiteit: 'hoeveel je beweegt', weging: 'een weging',
}
const redenTekst: Record<Reden, string> = {
  minderjarig: 'De dieetassistent rekent enkel voor volwassenen.',
  ondergewicht: 'Je gewicht ligt onder het gezonde gewicht voor je lengte. Daarom geef ik geen advies om af te vallen. Bespreek het met je huisarts.',
  doel_te_laag: 'Je doelgewicht ligt onder het gezonde gewicht voor je lengte. Daarom reken ik er niet naartoe. Kies een hoger doel in je profiel, of bespreek het met je huisarts.',
}
const kcal = (n: number) => n.toLocaleString('nl-BE')
const dagNaam = (dag: string) => dag === vandaag() ? 'Vandaag' : new Date(`${dag}T12:00`).toLocaleDateString('nl-BE', { weekday: 'long', day: 'numeric', month: 'short' })
const en = (lijst: string[]) => lijst.length < 2 ? lijst.join('') : `${lijst.slice(0, -1).join(', ')} en ${lijst.at(-1)}`

// Gezondheid → Dieetassistent (docs/dieetassistent.md): vaste regels op het toestel, geen AI. Privé per ouder.
export default function Dieet() {
  const { bron, account, status } = useSessie()
  const opGsm = status === 'demo' || account?.soort === 'ouder'
  const { data, fout } = useGegevens(bron && opGsm ? async () => {
    const tot = new Date()
    tot.setDate(tot.getDate() + 6)
    const [profiel, wegingen, menu] = await Promise.all([bron.gezondheidProfiel(), bron.wegingen(), bron.weekmenu(vandaag(), dagVan(tot))])
    return { profiel, wegingen: opDatum(wegingen), menu }
  } : null, [bron, opGsm])

  if (!opGsm) {
    return (
      <OuderKader titel="Dieetassistent">
        <p className="tip">De dieetassistent staat alleen op de gsm van mama of papa, niet op de tablet van de kinderen.</p>
      </OuderKader>
    )
  }

  const advies = data && dieetAdvies(data.profiel, data.wegingen)
  const tips = data ? menuTips(data.menu) : []
  const week = weekOpmerkingen(tips)

  return (
    <OuderKader titel="Dieetassistent">
      {fout && <p className="fout kaart-breed" role="alert">{zonderGewichtMigratie(fout)}</p>}
      {advies && <Dagdoel advies={advies} />}

      {data && (
        <section className="kaart dieet-kaart">
          <h2>Je bord deze week</h2>
          {tips.length === 0
            ? <p>Er staat nog niets op het weekmenu. <Link to="/ouder/weekmenu">Vul het weekmenu in</Link>, dan krijg je hier een tip per avond.</p>
            : <ul className="dieet-menu">
                {tips.map((t) => (
                  <li key={t.dag}><small>{dagNaam(t.dag)}</small><b>{t.gerecht}</b><p>{t.tip}</p></li>
                ))}
              </ul>}
          {week.map((w) => <p key={w} className="dieet-week">{w}</p>)}
        </section>
      )}

      {data && advies && (
        <section className="kaart dieet-kaart">
          <h2>Vraag het</h2>
          <Vraag vraag="Gaat het snel genoeg?">{tempoAntwoord(advies, data.wegingen, vandaag()).map((a) => <p key={a}>{a}</p>)}</Vraag>
          {vasteVragen.map((v) => <Vraag key={v.vraag} vraag={v.vraag}>{v.antwoord.map((a) => <p key={a}>{a}</p>)}</Vraag>)}
        </section>
      )}

      <p className="tip kaart-breed">
        Algemene tips voor gezonde volwassenen, geen medisch advies. Ben je zwanger, geef je borstvoeding, ben je ziek of neem je medicatie? Vraag dan raad aan je huisarts of een diëtist. De tips gelden niet voor de kinderen. Alles wordt op je eigen toestel berekend, zonder AI, en alleen jij ziet het.
      </p>
    </OuderKader>
  )
}

function Vraag({ vraag, children }: { vraag: string; children: ReactNode }) {
  return <details className="dieet-vraag"><summary>{vraag}</summary>{children}</details>
}

function Dagdoel({ advies }: { advies: Advies }) {
  if (advies.soort === 'onvolledig') {
    return (
      <section className="kaart kaart-opvallend dieet-kaart">
        <h2>Nog even aanvullen</h2>
        <p>Om je dagdoel te berekenen heb ik nog {en(advies.ontbreekt.map((o) => ontbreektNaam[o]))} nodig. <Link to="/ouder/profiel">Naar mijn profiel</Link></p>
      </section>
    )
  }
  if (advies.soort === 'geen') {
    return <section className="kaart kaart-opvallend dieet-kaart"><h2>Geen dagdoel</h2><p>{redenTekst[advies.reden]}</p><p><Link to="/ouder/profiel">Naar mijn profiel</Link></p></section>
  }
  const { richting, verbruik, streef, weken } = advies
  return (
    <section className="kaart dieet-kaart">
      <h2>Je dagdoel</h2>
      <p className="gewicht-groot"><b>{kcal(streef)}</b> kcal per dag</p>
      <p>
        {richting === 'afvallen' && `Je verbruikt ongeveer ${kcal(verbruik)} kcal per dag. Met ${kcal(verbruik - streef)} kcal minder val je rustig af.`}
        {richting === 'aankomen' && `Je verbruikt ongeveer ${kcal(verbruik)} kcal per dag. Met ${kcal(streef - verbruik)} kcal meer kom je rustig aan.`}
        {richting === 'behouden' && 'Zoveel verbruik je ongeveer. Eet je dit, dan blijft je gewicht gelijk.'}
      </p>
      {weken !== null && <p>{weken > 52 ? 'Je doel is meer dan een jaar werk. Kies gerust een tussendoel, bijvoorbeeld 5% van je gewicht.' : `In dit tempo ben je er over ongeveer ${weken} ${weken === 1 ? 'week' : 'weken'}.`}</p>}
      <p className="tip">Dit is een schatting, je hoeft geen calorieën te tellen. <Link to="/ouder/profiel">Profiel aanpassen</Link></p>
    </section>
  )
}

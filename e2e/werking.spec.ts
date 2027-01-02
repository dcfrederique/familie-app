import { expect, test, type Page } from '@playwright/test'

// Werkingstests in de demo (geheugen, zonder Supabase): de hele sterrenlus en de belangrijkste kinderschermen.
// Navigeren gebeurt in de app zelf (klikken of history), want herladen wist de demo.

async function naar(page: Page, pad: string) {
  await page.evaluate((p) => { history.pushState({}, '', p); dispatchEvent(new PopStateEvent('popstate')) }, pad)
}

async function startAls(page: Page, kind: string) {
  await page.addInitScript((id) => { try { localStorage.setItem('demo-tablet-kind', id) } catch { /* */ } }, kind)
  await page.setViewportSize({ width: 1194, height: 834 })
  // Vaste klok binnen het tijdvenster (7:00 tot 20:00), anders kan tijd aanvragen 's nachts niet.
  await page.clock.setFixedTime(new Date('2026-10-26T10:00:00'))
  await page.goto(`/kind/${kind}`)
}

test('welkomstpad: figuurtje, verjaardag, thema en 10 sterren welkomstbonus', async ({ page }) => {
  await startAls(page, 'luca')
  await expect(page).toHaveURL(/\/kind\/luca\/welkom/)
  await page.getByRole('button', { name: 'Starten' }).click()
  await page.getByRole('button', { name: 'Verder' }).click()               // figuurtje
  await page.getByRole('button', { name: 'Weet ik niet' }).click()         // verjaardag
  await page.locator('.thema-keuze').first().click()
  await page.getByRole('button', { name: 'Verder' }).click()               // thema
  await page.getByRole('button', { name: 'Naar mijn startscherm' }).click()
  await expect(page).toHaveURL(/\/kind\/luca\/?$/)
  await expect(page.getByText('Hoi Luca!')).toBeVisible()
  // Demo: 40 startsterren + 10 welkomstbonus.
  await expect(page.locator('body')).toContainText('50')
})

test('sterrenlus: taak indienen, ouder keurt goed met pincode, tijd aanvragen en toekennen', async ({ page }) => {
  await startAls(page, 'luca')
  await doorWelkomstpad(page)
  await naar(page, '/kind/luca/taken')
  await page.getByRole('button', { name: 'Tafel dekken of afruimen: klaar!' }).click()
  await page.getByRole('button', { name: /Ja, klaar!/ }).click()
  await expect(page.getByRole('button', { name: 'Tafel dekken of afruimen: klaar!' })).toHaveCount(0)

  await naar(page, '/kind/luca/tijd')
  await page.locator('.blok-knop:not([disabled])').first().click()
  await expect(page.getByRole('region', { name: 'Vandaag gevraagd' })).toBeVisible()

  // Naar het ouderdeel via de knop op het startscherm (pincode als die gevraagd wordt).
  await naar(page, '/kind/luca/ik')
  await page.getByRole('link', { name: 'Voor mama of papa' }).click()
  await pincodeAlsGevraagd(page)
  await naar(page, '/ouder/goedkeuren')
  await page.getByRole('button', { name: 'Goedkeuren' }).first().click()
  await pincodeAlsGevraagd(page)
  await page.getByRole('button', { name: 'Toegekend' }).first().click()
  await pincodeAlsGevraagd(page)
  await expect(page.getByRole('button', { name: 'Toegekend' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Goedkeuren' })).toHaveCount(0)
})

test('speelgoedkamers: door de deuren, een taak afvinken en terug naar dezelfde kamer', async ({ page }) => {
  const fouten: string[] = []
  page.on('pageerror', (e) => fouten.push(e.message))
  await startAls(page, 'luca')
  await doorWelkomstpad(page)
  await expect(page.locator('.kamer-doek canvas')).toHaveCount(1)
  await page.getByRole('button', { name: 'Fiets binnenzetten: klaar!' }).click()
  await page.getByRole('button', { name: /Ja, klaar!/ }).click()
  await expect(page.getByRole('button', { name: 'Fiets binnenzetten: wacht op mama of papa' })).toBeVisible()
  await page.getByRole('link', { name: 'Leren' }).click()
  await expect(page).toHaveURL(/\/kind\/luca\/leren$/)
  await page.getByRole('link', { name: 'Rekenen' }).click()
  await expect(page).toHaveURL(/\/kind\/luca\/rekenen$/)
  await page.getByRole('link', { name: 'Terug' }).click()
  await expect(page).toHaveURL(/\/kind\/luca\/leren$/)
  await page.getByRole('link', { name: 'Mijn taken' }).click()
  await page.getByRole('link', { name: 'Mijn kamer' }).click()
  await page.getByRole('link', { name: 'Aankleden' }).click()
  await expect(page).toHaveURL(/\/kind\/luca\/figuurtje$/)
  expect(fouten).toEqual([])
})

test('oefening van vandaag: van het prikbord tot 5 sterren, een fout komt terug', async ({ page }) => {
  await startAls(page, 'luca')
  await doorWelkomstpad(page)
  await page.getByRole('link', { name: 'Oefening van vandaag' }).click()
  await expect(page).toHaveURL(/\/kind\/luca\/oefening$/)
  await expect(page.locator('.bolletjes > span')).toHaveCount(10)
  for (let i = 0; i < 11; i++) {
    await expect(page.getByLabel(`Vraag ${i + 1} van ${i ? 11 : 10}`)).toBeVisible()
    // De app bewaart onderweg welke vraag aan de beurt is; het antwoord rekent de test met dezelfde code uit.
    const goed = await page.evaluate(async () => {
      const b = JSON.parse(localStorage.getItem('oefening-luca')!), pad = '/src/lib/oefening/vragen.ts'
      return (await import(pad)).vraagUit(b.nr < 10 ? b.plan[b.nr].sleutel : b.nogEens[b.nr - 10]).antwoord as string
    })
    const geef = async (a: string) => {
      if (!await page.locator('.klavier').count()) return page.getByRole('button', { name: a, exact: true }).click()
      for (const c of a) await page.getByRole('button', { name: c, exact: true }).click()
      await page.getByRole('button', { name: 'Controleer' }).click()
    }
    if (i === 0) {
      if (await page.locator('.klavier').count()) await geef(goed === '1' ? '2' : '1')
      else await page.locator('.keuze').filter({ hasNotText: goed }).first().click()
      await expect(page.getByText(/^Bijna!/)).toBeVisible()
    }
    await geef(goed)
  }
  await expect(page.getByText('Klaar voor vandaag!')).toBeVisible()
  await expect(page.getByText('9 van 10 in één keer goed. De andere komen morgen terug.')).toBeVisible()
  await expect(page.getByText('5 sterren erbij!')).toBeVisible()
  // Een tweede keer kan niet: morgen staat er een nieuwe.
  await page.getByRole('link', { name: 'Naar mijn kamer' }).click()
  await expect(page.getByText('Hoi Luca!')).toBeVisible()
  await naar(page, '/kind/luca/oefening')
  await expect(page.getByText('Vandaag al klaar!')).toBeVisible()
  await naar(page, '/ouder/oefening')
  await pincodeAlsGevraagd(page)
  await expect(page.getByText('Komt nog terug (1)')).toBeVisible()
})

test('winkel: iets kopen met sterren', async ({ page }) => {
  await startAls(page, 'luca')
  await doorWelkomstpad(page)
  await naar(page, '/kind/luca/winkel')
  const koop = page.locator('button.winkel-kaart').first()
  await expect(koop).toBeVisible()
  const label = (await koop.getAttribute('aria-label'))!
  const naam = label.replace(/, kost .*/, '')
  const prijs = Number(label.match(/kost (\d+)/)![1])
  const saldo = async () => Number((await page.locator('main').innerText()).match(/(\d+)\s*sterren/)![1])
  const voor = await saldo()
  await koop.click()
  await page.getByRole('button', { name: 'Kopen' }).click()
  // Wat van jou is, schuift achteraan (soms naar een volgende bladzijde): de koopknop is weg, of er komt een hoera.
  await expect(page.getByRole('button', { name: `${naam}, kost`, exact: false })).toHaveCount(0)
  await expect.poll(saldo).toBe(voor - prijs)
})

test('Mijn huis en Mijn figuurtje: verrassing en bewaren', async ({ page }) => {
  await startAls(page, 'yuna')
  await doorWelkomstpad(page)
  for (const scherm of ['huis', 'figuurtje']) {
    await naar(page, `/kind/yuna/${scherm}`)
    await page.getByRole('button', { name: 'Verrassing' }).click()
    await page.getByRole('button', { name: 'Klaar' }).click()
    await expect(page).toHaveURL(/\/kind\/yuna\/ik$/)
  }
})

test('een verhaal lezen', async ({ page }) => {
  await startAls(page, 'feline')
  await doorWelkomstpad(page)
  await naar(page, '/kind/feline/verhalen')
  await page.locator('.verhaal-kaart').first().click({ force: true }) // de kaart wiebelt (thema)
  await expect(page).toHaveURL(/\/kind\/feline\/verhaal\/\d+/)
  await expect(page.locator('.verhaal-prent, svg').first()).toBeVisible()
})

test('Eigen prenten: verhalen, puzzelstukken en aantikbare kleurvlakken', async ({ page }) => {
  test.setTimeout(60_000)
  await startAls(page, 'feline')
  await doorWelkomstpad(page)
  const prenten = [
    ...Array.from({ length: 4 }, (_, i) => `dirk-${i + 1}`),
    ...Array.from({ length: 6 }, (_, i) => `dirk-hik-${i + 1}`),
    ...Array.from({ length: 8 }, (_, i) => `dirk-vulkaan-${i + 1}`),
    ...Array.from({ length: 4 }, (_, i) => `pip-zwemmen-${i + 1}`),
    ...Array.from({ length: 6 }, (_, i) => `pip-school-${i + 1}`),
    ...Array.from({ length: 4 }, (_, i) => `mo-sok-${i + 1}`),
    ...Array.from({ length: 6 }, (_, i) => `mo-zonnebloem-${i + 1}`),
    ...Array.from({ length: 7 }, (_, i) => `missie-maan-${i + 1}`),
    ...['eendjes-vijver', 'beer-ruimt-op', 'kleine-wolkje', 'tijs-poetst', 'kleurenregen', 'poesje-doos'].flatMap((reeks) =>
      Array.from({ length: 4 }, (_, i) => `${reeks}-${i + 1}`)),
    'eendjes-vijver', 'beer-met-de-bal', 'wolkje-en-bloemen',
    'tijs-poetst', 'regenboog-kleuren', 'poesje-in-de-doos',
    ...Array.from({ length: 4 }, (_, i) => `welterusten-boerderij-${i + 1}`),
    ...Array.from({ length: 5 }, (_, i) => `noor-taart-${i + 1}`),
    ...Array.from({ length: 6 }, (_, i) => `tilda-tovert-${i + 1}`),
    'koe-slaapt', 'bob-en-de-taart', 'kikker-met-hoed',
    ...['paard-danst', 'oude-kast', 'eekhoorns-ruilen'].flatMap((reeks) =>
      Array.from({ length: 6 }, (_, i) => `${reeks}-${i + 1}`)),
    'dansend-paard', 'vos-met-sjaal', 'eekhoorns-in-het-bos',
    ...['rode-vlieger', 'juf-fien'].flatMap((reeks) => Array.from({ length: 6 }, (_, i) => `${reeks}-${i + 1}`)),
    ...['rex-dinorace', 'bertha-auto'].flatMap((reeks) => Array.from({ length: 8 }, (_, i) => `${reeks}-${i + 1}`)),
    'rode-vlieger', 'fien-leest-voor', 'rex-en-zijn-beker', 'bertha-de-blauwe-auto',
    ...['ruben-bot', 'bram-dino', 'robot-b12'].flatMap((reeks) => Array.from({ length: 7 }, (_, i) => `${reeks}-${i + 1}`)),
    ...Array.from({ length: 8 }, (_, i) => `daan-fiets-${i + 1}`),
    'rubens-fossiel', 'de-gele-fiets', 'bram-en-mo', 'lachende-robot',
    'dirk-kleur', 'dirk-bakkerij', 'dirk-water', 'pip-plons', 'mo-water', 'maanraket',
  ]
  for (const naam of prenten) {
    const antwoord = await page.request.get(`/prenten/${naam}.webp`)
    expect(antwoord.ok()).toBeTruthy()
    expect(antwoord.headers()['content-type']).toBe('image/webp')
  }

  const eerstePrenten = [
    [1, 'dirk-1'], [2, 'mo-sok-1'], [3, 'pip-zwemmen-1'], [4, 'eendjes-vijver-1'],
    [5, 'beer-ruimt-op-1'], [6, 'tijs-poetst-1'], [7, 'kleurenregen-1'], [8, 'kleine-wolkje-1'],
    [9, 'poesje-doos-1'], [10, 'welterusten-boerderij-1'], [11, 'noor-taart-1'],
    [12, 'pip-school-1'], [13, 'tilda-tovert-1'], [14, 'mo-zonnebloem-1'], [16, 'dirk-hik-1'],
    [15, 'paard-danst-1'], [17, 'oude-kast-1'], [18, 'eekhoorns-ruilen-1'],
    [19, 'rode-vlieger-1'], [20, 'juf-fien-1'], [21, 'rex-dinorace-1'], [22, 'bertha-auto-1'],
    [23, 'missie-maan-1'], [24, 'ruben-bot-1'], [25, 'daan-fiets-1'], [26, 'bram-dino-1'],
    [28, 'tom-vuurtoren-1'],
    [29, 'boomhutplan-1'],
    [31, 'boe-spookje-1'],
    [32, 'sint-maarten-1'],
    [33, 'siep-herfstketting-1'],
    [34, 'daan-wortel-1'],
    [35, 'bram-schoen-1'],
    [36, 'lotte-kerstboom-1'],
    [37, 'pip-sneeuwman-1'],
    [38, 'lotte-kostuum-1'],
    [39, 'opa-doolhof-1'],
    [40, 'bram-winterslaap-1'],
    [41, 'ganzen-vijver-1'],
    [42, 'wachten-stoomboot-1'],
    [43, 'liedje-buurvrouw-1'],
    [44, 'daan-patchwork-1'],
    [27, 'robot-b12-1'], [30, 'dirk-vulkaan-1'],
  ]
  for (const [nr, beeld] of eerstePrenten) {
    await naar(page, `/kind/feline/verhaal/${nr}`)
    await expect(page.locator('.verhaal-prent image')).toHaveAttribute('href', `/prenten/${beeld}.webp`)
  }

  await naar(page, '/kind/feline/puzzel')
  await page.getByRole('button', { name: 'Dirk de draak telt sterren' }).click({ force: true })
  await expect(page.locator('#puzzel-beeld image')).toHaveAttribute('href', '/prenten/dirk-4.webp')
  await expect(page.locator('.puzzel-stuk use')).toHaveCount(4)
  await page.getByRole('button', { name: 'Andere prent' }).click()
  await page.getByRole('button', { name: 'Pip wil ook zwemmen' }).click({ force: true })
  await expect(page.locator('#puzzel-beeld image')).toHaveAttribute('href', '/prenten/pip-zwemmen-4.webp')
  await expect(page.locator('.puzzel-stuk use')).toHaveCount(4)

  await page.getByRole('button', { name: 'Andere prent' }).click()
  await page.getByRole('button', { name: 'Waar is de sok van Mo?' }).click({ force: true })
  await expect(page.locator('#puzzel-beeld image')).toHaveAttribute('href', '/prenten/mo-sok-4.webp')
  await expect(page.locator('.puzzel-stuk use')).toHaveCount(4)

  await page.getByRole('button', { name: 'Andere prent' }).click()
  const maanpuzzel = page.getByRole('button', { name: 'Missie Maan', exact: true })
  const volgendePuzzels = page.getByRole('navigation', { name: 'Meer puzzels' }).getByRole('button', { name: 'Volgende bladzijde' })
  while (!(await maanpuzzel.isVisible()) && await volgendePuzzels.isEnabled()) {
    await volgendePuzzels.click()
  }
  await maanpuzzel.click({ force: true })
  await expect(page.locator('#puzzel-beeld image')).toHaveAttribute('href', '/prenten/missie-maan-4.webp')
  await expect(page.locator('.puzzel-stuk use')).toHaveCount(4)

  const kleurplaten = [
    { naam: 'Dirk en de ster', inkt: 'dirk-kleur', x: 330, y: 90 },
    { naam: 'Dirk bij de bakker', inkt: 'dirk-bakkerij', x: 300, y: 160 },
    { naam: 'Dirk blust de vulkaan', inkt: 'dirk-water', x: 250, y: 135 },
    { naam: 'Pip maakt een plons', inkt: 'pip-plons', x: 145, y: 210 },
    { naam: 'Mo geeft water', inkt: 'mo-water', x: 289, y: 103 },
    { naam: 'Raket naar de maan', inkt: 'maanraket', x: 245, y: 115 },
    { naam: 'Eendjes in de vijver', inkt: 'eendjes-vijver', x: 105, y: 129 },
    { naam: 'Beer en zijn bal', inkt: 'beer-met-de-bal', x: 178, y: 62 },
    { naam: 'Wolkje geeft de bloemen water', inkt: 'wolkje-en-bloemen', x: 197, y: 65 },
    { naam: 'Tijs poetst zijn tanden', inkt: 'tijs-poetst', x: 202, y: 61 },
    { naam: 'Een regenboog vol kleuren', inkt: 'regenboog-kleuren', x: 198, y: 86 },
    { naam: 'Het poesje in de doos', inkt: 'poesje-in-de-doos', x: 184, y: 90 },
    { naam: 'De koe gaat slapen', inkt: 'koe-slaapt', x: 145, y: 155 },
    { naam: 'Bob en de aardbeientaart', inkt: 'bob-en-de-taart', x: 113, y: 83 },
    { naam: 'De kikker met zijn toverhoed', inkt: 'kikker-met-hoed', x: 155, y: 204 },
    { naam: 'Het dansende paard', inkt: 'dansend-paard', x: 201, y: 198 },
    { naam: 'De vos met de rode sjaal', inkt: 'vos-met-sjaal', x: 154, y: 96 },
    { naam: 'De eekhoorns en hun nootjes', inkt: 'eekhoorns-in-het-bos', x: 130, y: 77 },
    { naam: 'De rode vlieger', inkt: 'rode-vlieger', x: 130, y: 73 },
    { naam: 'Juf Fien leest voor', inkt: 'fien-leest-voor', x: 160, y: 84 },
    { naam: 'Rex en zijn beker', inkt: 'rex-en-zijn-beker', x: 158, y: 206 },
    { naam: 'Bertha de blauwe auto', inkt: 'bertha-de-blauwe-auto', x: 150, y: 175 },
    { naam: 'Licht op zee', inkt: 'licht-op-zee', x: 200, y: 145 },
    { naam: 'De hut in de eik', inkt: 'hut-in-de-eik', x: 200, y: 145 },
    { naam: 'Boe met zijn lampion', inkt: 'boe-met-lampion', x: 200, y: 145 },
    { naam: 'De sterrenlampion', inkt: 'sterrenlampion', x: 200, y: 145 },
    { naam: 'Sieps herfstketting', inkt: 'sieps-herfstketting', x: 200, y: 145 },
    { naam: 'Daan zoekt sporen', inkt: 'daan-zoekt-sporen', x: 200, y: 145 },
    { naam: 'Bram poetst zijn schoen', inkt: 'brams-schoen', x: 200, y: 145 },
    { naam: 'Lottes kerstboom', inkt: 'lottes-kerstboom', x: 200, y: 145 },
    { naam: 'Pips sneeuwvriend', inkt: 'pips-sneeuwvriend', x: 200, y: 145 },
    { naam: 'Lotte de herfstkoningin', inkt: 'herfstkoningin', x: 200, y: 145 },
    { naam: 'Het kussendoolhof', inkt: 'kussendoolhof', x: 200, y: 145 },
    { naam: 'Brams bladerbed', inkt: 'brams-bladerbed', x: 200, y: 145 },
    { naam: 'Een gans aan de vijver', inkt: 'gans-aan-de-vijver', x: 200, y: 145 },
    { naam: 'De boot van de Sint', inkt: 'boot-van-de-sint', x: 200, y: 145 },
    { naam: 'Lampionnen bij Els', inkt: 'lampionnen-bij-els', x: 200, y: 145 },
    { naam: 'Het pakje met Tijs', inkt: 'pakje-met-tijs', x: 200, y: 145 },
    { naam: 'Rubens fossiel', inkt: 'rubens-fossiel', x: 300, y: 90 },
    { naam: 'De gele fiets', inkt: 'de-gele-fiets', x: 88, y: 220 },
    { naam: 'Bram en Mo', inkt: 'bram-en-mo', x: 207, y: 205 },
    { naam: 'De lachende robot', inkt: 'lachende-robot', x: 308, y: 81 },
  ]
  for (const { naam, inkt, x, y } of kleurplaten) {
    await naar(page, '/kind/feline/kleurplaten')
    await expect(page.getByRole('link', { name: 'Zelf tekenen' })).toBeVisible()
    const kaart = page.getByRole('link', { name: naam })
    const volgendePlaten = page.getByRole('navigation', { name: 'Meer kleurplaten' }).getByRole('button', { name: 'Volgende bladzijde' })
    while (!(await kaart.isVisible()) && await volgendePlaten.isEnabled()) {
      await volgendePlaten.click()
    }
    await kaart.click({ force: true })
    const plaat = page.locator('.kleur-blad .kleurplaat')
    await expect(plaat.locator('image')).toHaveAttribute('href', `/prenten/${inkt}.webp`)
    const plek = await plaat.evaluate((svg: SVGSVGElement, punt) => {
      const p = new DOMPoint(punt.x, punt.y).matrixTransform(svg.getScreenCTM()!)
      return { x: p.x, y: p.y }
    }, { x, y })
    const ongekleurd = plaat.locator('path[fill="#FFFFFF"]')
    const vlakken = await ongekleurd.count()
    await page.mouse.click(plek.x, plek.y)
    await expect(ongekleurd).toHaveCount(vlakken - 1)
    await page.getByRole('button', { name: 'Ongedaan maken' }).click()
    await expect(ongekleurd).toHaveCount(vlakken)
  }
})

test.describe('Gsm met aanraakscherm', () => {
  test.use({ hasTouch: true })

  test('De sneeuwman van Pip als puzzel op een liggende gsm', async ({ page }) => {
    await startAls(page, 'feline')
    await doorWelkomstpad(page)
    await page.setViewportSize({ width: 800, height: 390 })
    await naar(page, '/kind/feline/puzzel')
    const pip = page.getByRole('button', { name: 'Pip en de sneeuwman', exact: true })
    const verder = page.getByRole('navigation', { name: 'Meer puzzels' }).getByRole('button', { name: 'Volgende bladzijde' })
    while (!(await pip.isVisible()) && await verder.isEnabled()) await verder.click()
    // De kaart beweegt zachtjes. Tik op haar zichtbare midden zoals op het toestel.
    await expect(pip).toBeInViewport()
    const kaart = await pip.boundingBox()
    if (!kaart) throw new Error('De puzzelkaart heeft geen positie')
    await page.touchscreen.tap(kaart.x + kaart.width / 2, kaart.y + kaart.height / 2)
    await expect(page.locator('#puzzel-beeld image')).toHaveAttribute('href', '/prenten/pip-sneeuwman-4.webp')
    await expect(page.locator('.puzzel-stuk use')).toHaveCount(4)
  })
})

async function doorWelkomstpad(page: Page) {
  for (let i = 0; i < 12 && page.url().includes('/welkom') || i === 0; i++) {
    await page.waitForTimeout(300)
    if (!page.url().includes('/welkom')) break
    const klaar = page.getByRole('button', { name: 'Naar mijn startscherm' })
    if (await klaar.count()) { await klaar.click(); continue }
    await page.getByRole('button', { name: /^(Starten|Verder)$/ }).click()
  }
  const hoera = page.getByRole('button', { name: 'Super!' })
  await hoera.waitFor({ timeout: 2500 }).then(() => hoera.click(), () => {})
}

async function pincodeAlsGevraagd(page: Page) {
  const pin = page.getByLabel('Pincode')
  if (await pin.isVisible().catch(() => false)) {
    await pin.fill('1234')
    await page.keyboard.press('Enter')
  }
}

test('wereldinstellingen: ouder zet 2.5D aan en loopt rond zonder fouten', async ({ page }) => {
  const fouten: string[] = []
  page.on('pageerror', (e) => fouten.push(e.message))
  await startAls(page, 'luca')
  await naar(page, '/ouder/wereld-instellingen')
  await pincodeAlsGevraagd(page)
  await page.getByRole('button', { name: '2.5D schuin' }).click()
  await page.getByRole('button', { name: 'Isometrisch' }).click()
  await expect(page.getByText('Bewaard.')).toBeVisible()
  await page.getByRole('link', { name: 'Proberen in de wereld' }).click()
  await expect(page.locator('canvas.wereld-veld')).toBeVisible()
  await page.keyboard.down('ArrowRight')
  await page.waitForTimeout(800)
  await page.keyboard.up('ArrowRight')
  await page.getByRole('button', { name: 'Wereldinstellingen proberen' }).click()
  await page.getByRole('button', { name: 'Plat (zoals nu)' }).click()
  await page.waitForTimeout(300)
  expect(fouten).toEqual([])
})

test('kaart bewerken: ouder zet het huis van Luca in het bos, Luca begint daar en loopt door de poort', async ({ page }) => {
  const fouten: string[] = []
  page.on('pageerror', (e) => fouten.push(e.message))
  await startAls(page, 'luca')
  await doorWelkomstpad(page)
  await naar(page, '/ouder/kaart')
  await pincodeAlsGevraagd(page)
  await page.getByRole('tab', { name: 'Huizen' }).click()
  await page.getByRole('button', { name: /Huis van Luca/ }).click()
  await page.getByRole('tab', { name: 'Bos' }).click()
  const vlak = page.locator('.kb-vlak')
  await vlak.scrollIntoViewIfNeeded()
  const doos = (await vlak.boundingBox())!
  await page.mouse.click(doos.x + doos.width * (20.5 / 56), doos.y + doos.height * (10.5 / 28))
  await page.getByRole('button', { name: 'Bewaar' }).click()
  await expect(page.locator('.kb-melding')).toContainText('Bewaard')
  // in de nieuwe wereld staan alle huizen in het dorp: Luca begint daar en kan gewoon lopen
  await naar(page, '/kind/luca/wereld')
  await expect(page.locator('canvas.wereld-veld')).toHaveAttribute('aria-label', 'Het dorp')
  await page.keyboard.down('ArrowDown')
  await page.waitForTimeout(400)
  await page.keyboard.up('ArrowDown')
  expect(fouten).toEqual([])
})

test('huisdier: een diertje kiezen, en Luca eet met zijn dinootje (kost 2 sterren)', async ({ page }) => {
  await startAls(page, 'yuna')
  await doorWelkomstpad(page)
  await naar(page, '/kind/yuna/mijn-huisdier')
  await expect(page.locator('.hd-ei-tegel')).toHaveCount(12)
  await page.getByRole('button', { name: 'Leeuwtje' }).click()
  await page.getByRole('button', { name: 'Simba' }).click()
  await page.getByRole('button', { name: 'Dit ei neem ik' }).click()
  await expect(page.locator('.hd-naam')).toHaveText('Simba')
  await expect(page.getByText('Het ei broedt…')).toBeVisible()
})

test('huisdier: samen spelen, verstoppertje uitspelen vult het Blij-meetertje', async ({ page }) => {
  await startAls(page, 'luca')
  await doorWelkomstpad(page)
  await naar(page, '/kind/luca/mijn-huisdier')
  await page.getByRole('link', { name: 'Samen spelen' }).click()
  await expect(page.locator('.hs-tegel')).toHaveCount(3)
  await page.getByRole('button', { name: 'Verstoppertje' }).click()
  for (let i = 0; i < 40 && !(await page.locator('.hs-klaar').count()); i++) {
    const open = page.locator('.hs-plek:not(.fout):not(.uit)')
    if (await open.count()) await open.first().click({ timeout: 2000 }).catch(() => {})
    await page.waitForTimeout(400)
  }
  await expect(page.locator('.hs-klaar')).toBeVisible()
  await page.getByRole('button', { name: 'Klaar' }).click()
  await expect(page.getByRole('img', { name: 'Blij: 5 van 5' })).toBeVisible()
})

test('huisdier: eten kost sterren en vult het buikje', async ({ page }) => {
  await startAls(page, 'luca')
  await doorWelkomstpad(page)
  await naar(page, '/kind/luca/mijn-huisdier')
  await expect(page.locator('.hd-naam')).toHaveText('Rokko')
  await expect(page.getByRole('img', { name: 'Buikje: 3 van 5' })).toBeVisible()
  await page.getByRole('button', { name: 'Eten', exact: true }).click()
  await expect(page.getByRole('img', { name: 'Buikje: 5 van 5' })).toBeVisible()
  await expect(page.locator('.hd-vandaag')).toContainText('2 van 6')
  await expect(page.getByRole('button', { name: 'Eten', exact: true })).toBeDisabled()
})

test('het nieuwe dorp: in het eigen huis binnenlopen en weer buiten', async ({ page }) => {
  const fouten: string[] = []
  page.on('pageerror', (e) => fouten.push(e.message))
  await startAls(page, 'luca')
  await doorWelkomstpad(page)
  await naar(page, '/kind/luca/wereld')
  const veld = page.locator('canvas.wereld-veld')
  await expect(veld).toHaveAttribute('aria-label', 'Het dorp')
  // het kind staat voor zijn eigen deur: de doen-knop toont naar binnen
  await expect(page.getByRole('button', { name: 'Naar binnen' })).toBeVisible()
  await page.getByRole('button', { name: 'Naar binnen' }).click()
  await expect(veld).toHaveAttribute('aria-label', 'Mijn kamer')
  await page.keyboard.down('ArrowDown')
  await page.waitForTimeout(500)
  await page.keyboard.up('ArrowDown')
  await expect(veld).toHaveAttribute('aria-label', 'Het dorp')
  await page.getByRole('button', { name: /Schatboek/ }).click()
  await expect(page.getByRole('dialog', { name: 'Mijn Schatboek' })).toBeVisible()
  expect(fouten).toEqual([])
})

test('het nieuwe dorp: een ouder loopt binnen bij een kind en door de oostpoort', async ({ page }) => {
  const fouten: string[] = []
  page.on('pageerror', (e) => fouten.push(e.message))
  await page.setViewportSize({ width: 1194, height: 834 })
  await page.clock.setFixedTime(new Date('2026-10-26T10:00:00'))
  await page.goto('/ouder')
  await pincodeAlsGevraagd(page)
  // Mama begint voor het huis van het eerste kind (tegel 6, 17), zoals na een terugkeer uit een ander scherm.
  await page.evaluate(() => sessionStorage.setItem('dorp-plek-mama', JSON.stringify({ s: 'dorp', tx: 6, ty: 17 })))
  await naar(page, '/ouder/wereld')
  const veld = page.locator('canvas.wereld-veld')
  await expect(veld).toHaveAttribute('aria-label', 'Het dorp')
  await page.getByRole('button', { name: 'Naar binnen' }).click()
  await expect(veld).toHaveAttribute('aria-label', /^De kamer van /)
  // naar buiten: de deur van de kamer ligt onderaan
  await page.keyboard.down('ArrowDown')
  await expect(veld).toHaveAttribute('aria-label', 'Het dorp', { timeout: 8000 })
  await page.keyboard.up('ArrowDown')
  expect(fouten).toEqual([])
})

test('het nieuwe dorp: een ouder gaat door de oostpoort naar het Meer', async ({ page }) => {
  const fouten: string[] = []
  page.on('pageerror', (e) => fouten.push(e.message))
  await page.setViewportSize({ width: 1194, height: 834 })
  await page.clock.setFixedTime(new Date('2026-10-26T10:00:00'))
  await page.goto('/ouder')
  await pincodeAlsGevraagd(page)
  await page.evaluate(() => sessionStorage.setItem('dorp-plek-mama', JSON.stringify({ s: 'dorp', tx: 31, ty: 12 })))
  await naar(page, '/ouder/wereld')
  const veld = page.locator('canvas.wereld-veld')
  await expect(veld).toHaveAttribute('aria-label', 'Het dorp')
  // een echte toets die je ingedrukt houdt, herhaalt zich; zo mist de test geen druk als het dorp net nog opstart
  await expect.poll(async () => { await page.keyboard.down('ArrowRight'); return veld.getAttribute('aria-label') }, { timeout: 8000 }).toBe('Het Meer')
  await page.keyboard.up('ArrowRight')
  expect(fouten).toEqual([])
})

test('het Dorpsbord: drie opdrachtjes klaar, dan de dagschat ophalen', async ({ page }) => {
  const fouten: string[] = []
  page.on('pageerror', (e) => fouten.push(e.message))
  await startAls(page, 'luca')
  await doorWelkomstpad(page)
  // alles van vandaag al gedaan (zoals na een ochtend in het dorp), en Luca staat bij het bord
  await page.evaluate(() => {
    const p = (n: number) => String(n).padStart(2, '0'), d = new Date(), dag = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
    localStorage.setItem('dorp-voortgang-luca', JSON.stringify({ dag, glinsters: Array.from({ length: 12 }, (_, i) => `g${i}`), appels: { appel0: 3, appel1: 3 }, boek: {}, nieuw: [], teller: { vis: 5, aai: 5, bram: 1, kamer: 1 }, schat: false }))
    sessionStorage.setItem('dorp-plek-luca', JSON.stringify({ s: 'dorp', tx: 13, ty: 8 }))
  })
  await naar(page, '/kind/luca/wereld')
  await page.getByRole('button', { name: 'Dorpsbord', exact: true }).click()
  const bord = page.getByRole('dialog', { name: 'Het Dorpsbord' })
  await expect(bord).toBeVisible()
  await bord.getByRole('button', { name: 'Dagschat ophalen' }).click()
  await expect(page.getByRole('dialog', { name: 'Hoera!' })).toBeVisible()
  expect(fouten).toEqual([])
})

test('het Platteland: een fiets nemen uit het rek', async ({ page }) => {
  const fouten: string[] = []
  page.on('pageerror', (e) => fouten.push(e.message))
  await startAls(page, 'luca')
  await doorWelkomstpad(page)
  await page.evaluate(() => {
    sessionStorage.setItem('wereld-plek-luca', JSON.stringify({ g: 'platteland', tx: 0, ty: 0 }))
    sessionStorage.setItem('dorp-plek-luca', JSON.stringify({ s: 'platteland', tx: 3, ty: 13 }))
  })
  await naar(page, '/kind/luca/wereld')
  await expect(page.locator('canvas.wereld-veld')).toHaveAttribute('aria-label', 'Het Platteland')
  await page.getByRole('button', { name: 'Fiets', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Zet terug' })).toBeVisible()
  expect(fouten).toEqual([])
})

test('Mijn tuintje water geven en de gezinsvlag bekijken', async ({ page }) => {
  const fouten: string[] = []
  page.on('pageerror', (e) => fouten.push(e.message))
  await startAls(page, 'luca')
  await doorWelkomstpad(page)
  await page.evaluate(() => sessionStorage.setItem('dorp-plek-luca', JSON.stringify({ s: 'dorp', tx: 8, ty: 17 })))
  await naar(page, '/kind/luca/wereld')
  await page.getByRole('button', { name: 'Water', exact: true }).click({ force: true })
  await expect(page.locator('.dorp-melding')).toContainText('kiempje')
  await expect(page.getByRole('button', { name: 'Tuintje', exact: true })).toBeVisible()
  await naar(page, '/kind/luca')
  await page.evaluate(() => sessionStorage.setItem('dorp-plek-luca', JSON.stringify({ s: 'dorp', tx: 8, ty: 8 })))
  await naar(page, '/kind/luca/wereld')
  await page.getByRole('button', { name: 'Samen', exact: true }).click({ force: true })
  await expect(page.getByRole('dialog', { name: 'De gezinsvlag' })).toContainText('Samen deze week')
  await expect(page.getByLabel('Luca: 0 glinsters')).toBeVisible()
  expect(fouten).toEqual([])
})

test('feest in het dorp en zwaaien met een sticker', async ({ page }) => {
  const fouten: string[] = []
  page.on('pageerror', (e) => fouten.push(e.message))
  await startAls(page, 'luca')
  await page.clock.setFixedTime(new Date('2026-11-20T10:00:00'))
  await doorWelkomstpad(page)
  await page.evaluate(() => sessionStorage.setItem('dorp-plek-luca', JSON.stringify({ s: 'dorp', tx: 22, ty: 9 })))
  await naar(page, '/kind/luca/wereld')
  await page.getByRole('button', { name: 'Praat', exact: true }).click({ force: true })
  await expect(page.locator('.dorp-melding')).toContainText('pepernoten')
  await page.getByRole('button', { name: 'Zwaai met een sticker' }).click()
  await page.getByRole('menuitem', { name: 'Hoera' }).click()
  await expect(page.getByRole('menu', { name: 'Stickers' })).toHaveCount(0)
  await page.getByRole('button', { name: /Mijn Schatboek/ }).click()
  await page.getByRole('tab', { name: 'Feesten' }).click()
  await expect(page.locator('.dorp-slot').first()).toHaveAttribute('aria-label', 'Nog niet gevonden')
  await expect(page.getByLabel('Pepernoten: 1 keer')).toBeVisible()
  expect(fouten).toEqual([])
})

test('de andere gebieden in de nieuwe stijl: elk iets te doen', async ({ page }) => {
  const fouten: string[] = []
  page.on('pageerror', (e) => fouten.push(e.message))
  await startAls(page, 'luca')
  await doorWelkomstpad(page)
  for (const [g, naam, x, y, knop, melding] of [
    ['meer', 'Het Meer', 4, 10, 'Praat', 'Visser Wim'],
    ['berg', 'De Berg', 16, 4, 'Vlag', 'top'],
    ['bos', 'Het Bos', 12, 9, 'Pluk', 'Bosbessen'],
    ['stadje', 'Het Stadje', 20, 9, 'IJsje', 'ijsje'],
    ['strand', 'Het Strand', 16, 11, 'Bouw', 'muur'],
    ['sport', 'Het Sportpark', 14, 9, 'Schiet', '!'],
  ] as const) {
    await page.evaluate(([g, x, y]) => {
      sessionStorage.setItem('wereld-plek-luca', JSON.stringify({ g, tx: 0, ty: 0 }))
      sessionStorage.setItem('dorp-plek-luca', JSON.stringify({ s: g, tx: x, ty: y }))
    }, [g, x, y] as const)
    await naar(page, '/kind/luca/wereld')
    await expect(page.locator('canvas.wereld-veld')).toHaveAttribute('aria-label', naam)
    await page.getByRole('button', { name: knop, exact: true }).click({ force: true })
    await expect(page.locator('.dorp-melding')).toContainText(melding)
    await naar(page, '/kind/luca')
  }
  expect(fouten).toEqual([])
})

test('draden ontwarren: een lampje slepen verplaatst het', async ({ page }) => {
  await startAls(page, 'luca')
  await doorWelkomstpad(page)
  await naar(page, '/kind/luca/ontwarren')
  await page.getByRole('button', { name: 'Makkelijk' }).click()
  const bord = page.locator('svg.draad-bord')
  await expect(bord).toBeVisible()
  const lamp = bord.locator('g.draad-lamp').first()
  const voor = await lamp.locator('circle').nth(0).boundingBox()
  const vak = (await bord.boundingBox())!
  // Een lampje zit op zijn plek (x, y in bordeenheden): sleep het naar de linkerbovenhoek van het bord.
  await page.mouse.move(voor!.x + voor!.width / 2, voor!.y + voor!.height / 2)
  await page.mouse.down()
  await page.mouse.move(vak.x + 30, vak.y + 30, { steps: 8 })
  await page.mouse.up()
  const na = await bord.locator('g.draad-lamp').first().locator('rect').first().boundingBox()
  expect(Math.abs(na!.x - voor!.x) + Math.abs(na!.y - voor!.y)).toBeGreaterThan(5)
})

test('verlanglijstje: ouder zet het aan, Luca kiest een prentje en tikt een wens, ouder ziet ze met status', async ({ page }) => {
  await startAls(page, 'luca')
  await doorWelkomstpad(page)
  await naar(page, '/kind/luca/ik')
  await page.getByRole('link', { name: 'Voor mama of papa' }).click()
  await pincodeAlsGevraagd(page)
  await naar(page, '/ouder/verlanglijstjes')
  await page.locator('.dagboek-kind').filter({ hasText: 'Luca' }).getByRole('checkbox').check()
  await pincodeAlsGevraagd(page)
  await expect(page.locator('.dagboek-kind').filter({ hasText: 'Luca' }).getByText('Nog geen wensen.')).toBeVisible()

  await naar(page, '/kind/luca/verlanglijstje')
  await page.getByRole('button', { name: 'Een wens erbij' }).click()
  await page.getByRole('button', { name: 'Een prentje' }).click()
  await page.getByRole('button', { name: 'een trein' }).click()
  await page.getByRole('button', { name: 'Klaar' }).click()
  await page.getByRole('button', { name: 'Een wens erbij' }).click()
  await page.getByRole('button', { name: 'Typen' }).click()
  await page.getByLabel('Je wens').fill('Een voetbal')
  await page.getByRole('button', { name: 'Klaar' }).click()
  await expect(page.getByText('2 / 10')).toBeVisible()
  await page.getByRole('button', { name: 'Allerliefste' }).first().click()

  await naar(page, '/ouder/verlanglijstjes')
  const kaart = page.locator('.dagboek-kind').filter({ hasText: 'Luca' })
  await expect(kaart.getByText('Allerliefste')).toBeVisible()
  await expect(kaart.getByText('Een voetbal')).toBeVisible()
  await kaart.getByLabel('Status').first().selectOption('gekocht')
  await expect(kaart.getByLabel('Status').first()).toHaveValue('gekocht')
})

test('rode en groene pakjes: een tik zet een pakje in een leeg vakje', async ({ page }) => {
  await startAls(page, 'luca')
  await doorWelkomstpad(page)
  await naar(page, '/kind/luca/pakjesrij')
  await page.getByRole('button', { name: 'Makkelijk' }).click()
  const raster = page.getByRole('grid', { name: 'Het bord met pakjes' })
  await expect(raster).toBeVisible()
  const leeg = raster.getByRole('gridcell', { name: 'Leeg vakje' })
  const voor = await leeg.count()
  await leeg.first().click()
  // Op makkelijk gaat een pakje dat niet past na een wiebel weer weg; meteen erna staat er in elk geval één pakje.
  await expect(leeg).toHaveCount(voor - 1)
})

test('gelijk plaatje: een tik op een plaatje van de kaart', async ({ page }) => {
  await startAls(page, 'luca')
  await doorWelkomstpad(page)
  await naar(page, '/kind/luca/gelijkplaatje')
  await page.getByRole('button', { name: 'Makkelijk' }).click()
  const plaatjes = page.locator('.twin-plaatje')
  await expect(plaatjes).toHaveCount(6)
  // Makkelijk: drie plaatjes per kaart; een tik op de kaart wiebelt of haalt de ronde, in elk geval blijft het spel doorlopen.
  await plaatjes.first().click()
  await expect(page.locator('.twin-teller')).toBeVisible()
})

test('linten verbinden: een lint trekken met de vinger tussen twee pakjes', async ({ page }) => {
  await startAls(page, 'luca')
  await doorWelkomstpad(page)
  await naar(page, '/kind/luca/linten')
  await page.getByRole('button', { name: 'Makkelijk' }).click()
  const bord = page.getByRole('img', { name: 'Het bord met pakjes en linten' })
  await expect(bord).toBeVisible()
  const doos = await bord.boundingBox()
  expect(doos).not.toBeNull()
  // Een sleep over het bord loopt zonder fout; de teller van de borden blijft zichtbaar.
  await page.mouse.move(doos!.x + 10, doos!.y + 10)
  await page.mouse.down()
  await page.mouse.move(doos!.x + doos!.width - 10, doos!.y + 10, { steps: 6 })
  await page.mouse.up()
  await expect(page.locator('.lint-teller')).toBeVisible()
})

test('blaadjes en vlokjes: een blaadje zetten op een gloeiend vakje', async ({ page }) => {
  await startAls(page, 'luca')
  await doorWelkomstpad(page)
  await naar(page, '/kind/luca/omsluiten')
  await page.getByRole('button', { name: 'Makkelijk' }).click()
  const bord = page.getByRole('img', { name: 'Het bord met blaadjes en vlokjes' })
  await expect(bord).toBeVisible()
  const doos = await bord.boundingBox()
  expect(doos).not.toBeNull()
  // Op een 4 × 4-bord mogen precies vier vakjes; (rij 0, kolom 1) omsluit het vlokje eronder.
  await expect(page.locator('.oms-vak.gloed')).toHaveCount(4)
  const vak = doos!.width / 4
  await page.mouse.click(doos!.x + vak * 1.5, doos!.y + vak * 0.5)
  // Daarna antwoordt de computer en gloeit het bord weer voor het kind.
  await expect(page.locator('.oms-vak.gloed').first()).toBeVisible()
})

test('dammen met kerstballen: een bal kiezen en op een gloeiend vakje zetten', async ({ page }) => {
  await startAls(page, 'luca')
  await doorWelkomstpad(page)
  await naar(page, '/kind/luca/dammen')
  await page.getByRole('button', { name: 'Makkelijk' }).click()
  const bord = page.getByRole('img', { name: 'Het bord met rode en gouden kerstballen' })
  await expect(bord).toBeVisible()
  const doos = await bord.boundingBox()
  expect(doos).not.toBeNull()
  const vak = doos!.width / 6
  // Op 6 × 6 staat een rode bal op rij 4, kolom 1: tik erop, dan gloeien de vakjes waar hij heen mag.
  await page.mouse.click(doos!.x + vak * 1.5, doos!.y + vak * 4.5)
  await expect(page.locator('.dam-vak.gloed')).toHaveCount(2)
  await page.mouse.click(doos!.x + vak * 0.5, doos!.y + vak * 3.5)
  // De computer antwoordt, daarna is het weer de beurt van het kind en gloeien er ballen.
  await expect(page.locator('.dam-stuk.gloed').first()).toBeVisible({ timeout: 8000 })
})

test('middernachtlampjes: een tik wisselt het lampje en zijn buren', async ({ page }) => {
  await startAls(page, 'luca')
  await doorWelkomstpad(page)
  await naar(page, '/kind/luca/middernacht')
  await page.getByRole('button', { name: 'Makkelijk' }).click()
  const lampen = page.locator('.mid-vak')
  await expect(lampen).toHaveCount(9)
  const aan = () => page.locator('.mid-lamp.aan').count()
  const voor = await aan()
  // Een tik op het middelste lampje wisselt vijf lampjes: het aantal brandende lampjes verandert.
  await lampen.nth(4).click()
  expect(await aan()).not.toBe(voor)
  await expect(page.locator('.mid-tikken')).toContainText('1')
  // Nog eens tikken zet alles terug.
  await lampen.nth(4).click()
  expect(await aan()).toBe(voor)
})

test('Springland: over de kaart naar het eerste level, uitspelen en het volgende gaat open', async ({ page }) => {
  await startAls(page, 'feline')
  await doorWelkomstpad(page)
  // de lus van het spel volgt de klok van het beeldscherm
  await page.clock.resume()
  await page.evaluate(() => localStorage.setItem('niveau-springen-feline', 'zelf'))
  await naar(page, '/kind/feline/springen')
  await expect(page.getByRole('button', { name: 'Het lappenbos (nog dicht)' })).toBeVisible()
  await page.getByRole('button', { name: 'De vilten weide' }).click()
  await expect(page.getByRole('button', { name: 'Springen' })).toBeVisible({ timeout: 15_000 })
  // vlak voor de poort zetten en zelf naar binnen lopen
  await page.evaluate(() => {
    const { motor } = (window as unknown as { springlandVeld: { motor: { h: { x: number; y: number }; POORT: { x: number; y: number } } } }).springlandVeld
    motor.h.x = motor.POORT.x - 200; motor.h.y = motor.POORT.y
  })
  await page.keyboard.down('ArrowRight')
  await expect(page.getByRole('dialog', { name: 'Gelukt!' })).toBeVisible({ timeout: 15_000 })
  await page.keyboard.up('ArrowRight')
  await page.getByRole('button', { name: 'Naar de kaart' }).click()
  await expect(page.getByRole('button', { name: 'De vilten weide (uitgespeeld)' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Het lappenbos', exact: true })).toBeVisible()
})

test('Springland: na Krokoniet gaat de Dinovallei open, en met de dinosloffen stamp je een gebarsten steen stuk', async ({ page }) => {
  test.setTimeout(60_000)
  await startAls(page, 'luca')
  await doorWelkomstpad(page)
  await page.clock.resume()
  await naar(page, '/kind/luca/springen')
  await expect(page.getByRole('button', { name: 'Naar De Dinovallei (nog dicht)' })).toBeVisible()
  await page.evaluate(() => { for (const l of ['weide', 'lappenbos', 'wolken', 'werkplaats', 'krokoniet', 'varens', 'nest']) localStorage.setItem(`springland-af-${l}-luca`, 'ja') })
  await naar(page, '/kind/luca/kiezen')
  await naar(page, '/kind/luca/springen')
  await page.getByRole('button', { name: 'Naar De Dinovallei' }).click()
  await expect(page.getByRole('button', { name: 'Zuigorex (nog dicht)' })).toBeVisible()
  await page.getByRole('button', { name: 'De glinstergrot' }).click()
  await expect(page.getByRole('button', { name: 'Stampen' })).toBeVisible({ timeout: 15_000 })
  type Veld = { motor: { h: { x: number; y: number }; barsten: { x: number; y: number; n: number; weg: boolean }[] } }
  const steen = () => page.evaluate(() => { const b = (window as unknown as { springlandVeld: Veld }).springlandVeld.motor.barsten[0]; return b.weg })
  await page.evaluate(() => { const { h, barsten: [b] } = (window as unknown as { springlandVeld: Veld }).springlandVeld.motor; h.x = (b.x + b.n / 2) * 48; h.y = b.y * 48 })
  expect(await steen()).toBe(false)
  await page.getByRole('button', { name: 'Stampen' }).click()
  await expect.poll(steen).toBe(true)
  await page.getByRole('button', { name: 'Naar de kaart' }).click()
  await page.getByRole('button', { name: 'Naar Knutselland' }).click()
  await expect(page.getByRole('button', { name: 'De vilten weide (uitgespeeld)' })).toBeVisible()
})

test('Treinrennen: eigen oefeningen per kind en een hele rit uitspelen door de juiste wagons te kiezen', async ({ page }) => {
  test.setTimeout(100_000)
  await startAls(page, 'feline')
  await doorWelkomstpad(page)
  await page.clock.resume()
  await naar(page, '/kind/feline/treinrennen')
  await expect(page.getByRole('button', { name: 'Kleuren en tellen' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Tafels', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Vertrekken' }).click()
  await expect(page.getByText('De trein komt eraan...')).toBeHidden({ timeout: 15_000 })
  // telkens op de wagon met het juiste antwoord, tot de trein er is
  const klaar = page.getByRole('dialog', { name: 'Aangekomen' })
  await expect(async () => {
    const goed = await page.evaluate(() => {
      const { rit } = (window as unknown as { treinVeld: { rit: { vragen: { goed: number }[]; rit: { nr: number } } } }).treinVeld
      return rit.vragen[Math.min(rit.rit.nr, rit.vragen.length - 1)].goed
    })
    await page.keyboard.press(`Digit${goed + 1}`)
    await expect(klaar).toBeVisible({ timeout: 300 })
  }).toPass({ timeout: 60_000 })
  await expect(klaar).toContainText('6 van de 6 meteen juist')
  await klaar.getByRole('button', { name: 'Stoppen' }).click()
  await page.getByRole('link', { name: 'Terug' }).click()
  await expect(page).toHaveURL(/\/kind\/feline\/kiezen$/)
})

test.describe('filmstudio', () => {
  test('een stukje filmen, een sticker plakken en terugvinden op de plank', async ({ page }) => {
    // De rode knop klopt zacht zolang de film leeg is; stil is hij te klikken.
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await startAls(page, 'luca')
    await doorWelkomstpad(page)
    await naar(page, '/kind/luca/filmstudio')
    await page.getByRole('button', { name: 'Een nieuwe film maken' }).click()
    await page.getByRole('button', { name: 'Filmen', exact: true }).click()
    await page.getByRole('button', { name: 'Opnemen' }).click()
    await expect(page.getByRole('button', { name: 'Stoppen', exact: true })).toBeVisible({ timeout: 10_000 })
    await page.waitForTimeout(1500)
    await page.getByRole('button', { name: 'Stoppen', exact: true }).click()
    await expect(page.locator('.fs-clip')).toHaveCount(1)
    await page.getByRole('button', { name: 'Sticker Luca' }).click()
    await expect(page.locator('.fs-sticker')).toHaveCount(1)
    await page.getByRole('link', { name: 'Terug' }).click()
    await page.getByRole('button', { name: /^Film 1 openen/ }).click()
    await expect(page.locator('.fs-clip')).toHaveCount(1)
    await expect(page.locator('.fs-sticker')).toHaveCount(1)
  })

  test('een ouder zet de filmstudio uit: het kind krijgt de vraag en het klapbord is weg', async ({ page }) => {
    await startAls(page, 'luca')
    await doorWelkomstpad(page)
    await naar(page, '/kind/luca/ik')
    await page.getByRole('link', { name: 'Voor mama of papa' }).click()
    await pincodeAlsGevraagd(page)
    await naar(page, '/ouder/filmstudio')
    await page.locator('.dagboek-kind').filter({ hasText: 'Luca' }).getByRole('checkbox').uncheck()
    await naar(page, '/kind/luca/filmstudio')
    await expect(page.getByText('Vraag aan mama of papa')).toBeVisible()
  })
})

test('nieuwjaarscadeau: uitpakken, meteen aandoen, en daarna niet meer', async ({ page }) => {
  await startAls(page, 'feline')
  await page.clock.setFixedTime(new Date('2027-01-01T10:00:00'))
  for (let i = 0; i < 12 && !await page.getByRole('dialog', { name: 'Gelukkig nieuwjaar!' }).count(); i++) {
    await page.getByRole('button', { name: /^(Starten|Verder|Naar mijn startscherm)$/ }).click()
    await page.waitForTimeout(400)
  }
  const pak = page.getByRole('button', { name: 'Maak je cadeau open' })
  for (let i = 0; i < 3; i++) await pak.click()
  await expect(page.getByRole('img', { name: 'Jouw figuurtje in feestkleren' })).toBeVisible()
  // Het cadeautje van de dag wacht tot het feest voorbij is.
  await expect(page.getByRole('dialog', { name: 'Hoera!' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Meteen aandoen' }).click()
  await expect(page.getByRole('dialog', { name: 'Gelukkig nieuwjaar!' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Super!' }).click()
  await naar(page, '/kind/feline/figuurtje')
  await naar(page, '/kind/feline')
  await page.waitForTimeout(1500)
  await expect(page.getByRole('dialog', { name: 'Gelukkig nieuwjaar!' })).toHaveCount(0)
})

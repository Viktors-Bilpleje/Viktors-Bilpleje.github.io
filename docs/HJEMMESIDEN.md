# Viktors Bilpleje – alt om hjemmesiden

Opslagsværk til Viktor og til Claude i fremtidige chats. Læs dette først, så behøver du ikke gennemgå hele koden for at forstå, hvordan siden ser ud og virker.

Sidst gennemgået: 12. december 2026 (efter galleri- og video-opgraderingen, commit `8a78428`).

- Live: https://viktors-bilpleje.github.io/
- Repo: `Viktors-Bilpleje/Viktors-Bilpleje.github.io`, gren `main`
- Skærmbilleder: [`docs/skaermbilleder/`](skaermbilleder/) (se afsnit 9)

---

## 1. Forretningen kort

| | |
|---|---|
| Navn | Viktors Bilpleje (Viktors fritidsprojekt) |
| Hvad | Håndvask af biler, indvendig og udvendig, ude hos kunden |
| Base | Blistrup, Nordsjælland (geo 56.0855, 12.2135) |
| Område | Frederiksværk til Hornbæk og ned til Hillerød/Fredensborg. Byer nævnt: Gilleleje, Helsinge, Græsted, Vejby, Tisvildeleje, Frederiksværk, Ølsted, Skævinge, Hillerød, Fredensborg, Tikøb, Hornbæk, Dronningmølle |
| Telefon / SMS | 61 30 22 94 (`+4561302294`) |
| Mail | viktorbilpleje@gmail.com |
| Facebook | https://www.facebook.com/profile.php?id=100070083647103 |
| Betaling | Kontant eller MobilePay, efter vasken |
| Tone på siden | Dansk, venlig, kort. Om Viktor i 3. person ("Viktor kommer ud til dig"), men vilkår og privatliv i 1. person ("jeg") |

## 2. Priser (gælder bookinger lavet før 1. januar 2027)

| Pakke | Personbil | Stor bil | Varevogn | Tid |
|---|---|---|---|---|
| **Premiumvask** (populær) | 600 kr. | 700 kr. | – | ca. 2–3 timer + voks |
| **Standardvask** (ind + ud) | 500 kr. | 600 kr. | – | ca. 2–3 timer |
| Standard Udvendig | 250 kr. | 350 kr. | – | ca. 30 min – 1 time |
| Premium Udvendig | 300 kr. | 400 kr. | – | ca. 30 min – 1 time + voks |
| Standard Indvendig | 300 kr. | 400 kr. | 250 kr. (kun førerkabinen) | ca. 1–2 timer (varevogn ca. 1–1½ time) |

Rækkefølgen overalt er: Premiumvask, Standardvask, Standard Udvendig, Premium Udvendig, Standard Indvendig.

**Biltyper**
- Personbil: 3- og 5-dørs biler og almindelige familiebiler, fx stationcars.
- Stor bil: 7-personers, store SUV'er, pickups og lignende.
- Varevogn: kun indvendig vask af førerkabinen. Kræver kun strøm, ikke vandslange.

**Hvad pakkerne indeholder**
- *Standard Udvendig*: forvask i to trin med aktivt skum og højtryk, insektfjerner, fælgrens og dæksider, skånsom håndvask med mikrofiberhandske oppefra og ned, ingen børster, dørkarme og tankdæksel, ruder udvendigt, håndtørring med mikrofiber.
- *Premium Udvendig*: Standard Udvendig + voks/lakforsegling, dækshine, glasforsegling af ruder.
- *Standard Indvendig*: oprydning af småt affald, støvsugning af gulv, sæder og bagagerum, måtter banket og støvsuget, kopholdere/konsol, aftørring af instrumentbræt og dørpaneler, dørkarme/dørtrin/pedaler, rat, gearstang og håndtag desinficeret, lette pletter i sæder (ikke dybe), ruder indvendigt.
- *Standardvask*: Standard Udvendig + Standard Indvendig, billigere end hver for sig.
- *Premiumvask*: Standardvask + voks, dækshine, glasforsegling + læderpleje hvis bilen har læder.

**Tillæg og rabatter**
| | |
|---|---|
| Kørsel | Gratis op til 20 km fra Blistrup. 20–40 km +50 kr., 40–60 km +100 kr. (50 kr. pr. påbegyndt 20 km, regnet i køreafstand) |
| Ingen vandslange | Bilen vaskes hjemme hos Viktor i Blistrup, +50 kr. pr. bil (ikke varevogne) |
| Ekstra beskidt bil (meget mudder og jord) | +150 kr. pr. bil. Eksempel: Kia'en på priser.html#beskidt (tog 4 timer for 2 personer) |
| Hundehår | Op til +150 kr. afhængigt af mængden (kun ved indvendig vask) |
| Velkomsttilbud | 20 % på selve vasken (ikke tillæg) første gang, én gang pr. husstand, alle biler på samme bestilling. Til og med 31. januar 2027 |
| Tilfredshedsgaranti | Kan noget rettes, kommer Viktor tilbage gratis (skriv senest dagen efter) |
| Nye priser 2027 | Bookinger fra 1. januar 2027 koster 50–100 kr. mere pr. pakke. Bookinger lavet før 1. januar beholder de gamle priser, også hvis vasken er senere. **De nye priser er ikke lagt ind i koden endnu.** |

**Hvor priserne står i koden** (skal alle rettes, når priserne ændres):
1. `book.js` → `const PRICES` (bookingsiden, regner totalen ud)
2. `priser.html` → `data-price='{"car":…,"big":…}'` på hvert pakkekort (5 steder), og tekster som "250kr."
3. `index.html` → "Fra 600 kr." osv. på pakkekortene, hero-stikket "Fra 250 kr.", og JSON-LD `priceRange` og `description`
4. `index.html`, `priser.html`, `book.html`: tekster om "Nye priser 2027" og rabat til 31. jan.
5. `script.js` → `PRICES`/`PKGPRICE` i den gamle bestillingsformular (død kode, se afsnit 10)
6. `<meta name="description">` / `og:description` på index ("fra 250 kr.")

## 3. Regler (vilkaar.html og FAQ)

- **Afbud**: gratis senest dagen før kl. 18 (SMS eller opkald). Senere afbud koster 200 kr., også hvis bilen ikke er der, eller Viktor ikke kan komme til den. Aflyser Viktor (vejr eller forhindret), er det gratis.
- **Booking**: på bookingsiden, SMS eller telefon. Tiden er først aftalt, når Viktor har bekræftet på SMS. Han kan komme lidt før/efter.
- **Vejr**: ved sne, regn, frost eller kraftig blæst kan Viktor aflyse/flytte gratis. Ved 0 grader eller koldere laves kun indvendig vask; udvendig flyttes gratis.
- **Inden vasken**: vandslange og strøm skal være der (Viktor kan forlænge slangen). Tag værdigenstande og børnesæder ud. Fortæl om skader/løse dele. Viktor tager billeder før.
- **Betaling**: kontant eller MobilePay, når kunden har set resultatet.
- **Ansvar**: Viktor er ikke ansvarlig for eksisterende skader (ridser, stenslag, rust, dårlig lak), løse/eftermonterede dele, elektronik/motor, efterladte ting, pletter der ikke kan fjernes ved almindelig vask.
- **Ikke tilfreds**: sig det på stedet, eller skriv senest dagen efter med billede, så kommer Viktor gratis tilbage. Gamle pletter i sæder er undtaget.
- **Privatliv**: oplysninger bruges kun til vasken, ligger i Viktors SMS'er. Før/efter-billeder kun med kundens ja og altid sløret nummerplade. Ingen reklame-cookies, intet cookie-banner. Anonym besøgstælling med Cloudflare Web Analytics.
- Vilkår og privatliv er "Sidst opdateret: 21. november 2026" (ret datoen ved ændringer).

## 4. Tider og kalender (book.js, øverst i filen)

Viktor vasker som udgangspunkt **lørdag og søndag**, formiddag kl. 9–12 eller eftermiddag kl. 12.30–16. Konstanter øverst i `book.js` styrer kalenderen (datoer skrives `år-måned-dag`):

| Konstant | Betydning | Nu |
|---|---|---|
| `FIRST_FREE` | Første dag der kan bookes ("Fuldt booket indtil …") | `2026-12-01` |
| `BOOKED` | Fuldt bookede dage | 5., 6., 12., 13., 19., 20., 26., 27. dec 2026 og 3. jan 2027 |
| `NO_MORNING` | Kun eftermiddag | 20. dec 2026, 30. jan 2027 |
| `ONLY_UDV` | Kun ledig til Standard Udvendig | tom |
| `SPECIAL` | Én fast tid, uanset ugedag | 28. dec, 2. jan, 3. jan: kl. 10–13 |
| `SINGLE` | Én tid til én bil med Indvendig/Udvendig/Premium Udvendig | 8. dec: kl. 13 |
| `WEEKDAY_FROM` / `WEEKDAY_TIME` | Hverdage (man–fre) for Standardvask/Premiumvask på 1–2 biler (ikke varevogn) | fra 4. jan 2027, kl. 9–16 |
| `NO_SUNDAY_MONTHS` | Måneder uden søndage | januar og februar |

Hverdagsregel: Viktor tager 2 biler pr. hverdag. Bestiller man 1 bil, bekræftes dagen først, når en anden kunde også har booket samme dag.

Når Viktor siger "X er fuldt booket": tilføj datoen til `BOOKED` i `book.js`. (Der er en ældre kopi af `BOOKED` i `script.js`, som ikke bruges af nogen side.)

## 5. Sådan virker bookingen

Der er **ingen server eller database**. Alt kører i browseren:

- `book.html` + `book.js` + `book.css`: en guide i 7 trin: **Bil → Pakke → Tilvalg → Dato og tid → Adresse → Dine oplysninger → Opsummering** (derefter en "bekræftet"-skærm).
  - Bil: vælg en eller flere biltyper og antal.
  - Pakke: pakke pr. bil. Pris opdateres live.
  - Tilvalg: "Vi har ingen vandslange" (+50 kr./bil), "Bilen er ekstra beskidt" (+150 kr./bil), "Der er hundehår i bilen" (op til +150 kr., kun ved indvendig).
  - Dato og tid: månedskalender ud fra reglerne i afsnit 4, formiddag/eftermiddag, valgfrit ønske til tidspunkt.
  - Opsummering: pris med rabat og tillæg, afbudsregler, links til vilkår.
  - Til sidst bygges en færdig SMS (`sms:+4561302294?&body=…`), som kunden selv sender. På computer er der et link "Send bestillingen på mail i stedet" (`mailto:`).
- Pakkeknapper på forside og prisside linker til `book.html?pakke=voks|fuld|udv|uvoks|ind`, så pakken er valgt på forhånd.
- Anmeldelser: formularen på `anmeldelser.html` laver også bare en SMS til Viktor. Godkendte anmeldelser lægges manuelt ind i `REVIEWS`-listen i `script.js` (de bedste først, 4 stjerner og under nederst). Efternavne maskeres automatisk (`maskName`). Gennemsnit og antal beregnes automatisk (nu 13 anmeldelser, 4,9).

## 6. Sidestruktur

8 sider, alle med samme header, burger-menu (skuffe fra venstre), footer og på mobil en fast bundbjælke med **Ring / SMS / Book vask**.

| Side | Fil | Indhold i rækkefølge |
|---|---|---|
| Forside | `index.html` | Hero med skumbillede (Mercedes EQC), rating-pille, H1 "Bilvask i hånden, hjemme hos dig.", knapper Book en tid / Se priser, stikord (20 %, fra 250 kr., 20 km) → Før/efter-slider (Tesla Model Y) → Anmeldelser (nyeste) → Pakker (#pakker) med "Nye priser 2027"-boks → Sådan foregår det (4 trin) → Område med kort + kørselspriser + vandslange/betaling/vejr (#kontakt) → "Book på 2 minutter" → FAQ (#faq, 10 spørgsmål) → footer |
| Priser | `priser.html` | H1, Nye priser 2027-boks, "Ekstra beskidt"-notits, 20 %-rabat med kontakt "Det er vores første vask" (viser rabatpris), faneblade Personbil/Store biler/Varevogn, 5 pakkekort, Ekstra beskidt-sektion (#beskidt) med 4 Kia-billeder, Område/kort, Book-teaser |
| Booking | `book.html` | H1, prisbesked, "Hellere ringe?"-kort, booking-guiden (afsnit 5) |
| Galleri | `galleri.html` | Filterbjælke (Alle / Før og efter / Indvendig / Udvendig / Arbejdet / Video), blokke `.g-block`: Udvalgte resultater, Indvendig, Udvendig, Midt i vasken, På video. Før/efter-sliders, stor visning (lightbox) med bladring/swipe |
| Anmeldelser | `anmeldelser.html` | Samlet score + fordeling i % (Trustpilot-stil), liste, formular "Skriv en anmeldelse" (#r-form) |
| Hvorfor os | `hvorfor.html` | Håndvask vs. vaskehal: ridser, kalkpletter, glemte hjørner, sammenligning, "Det kan betale sig" |
| Vilkår | `vilkaar.html` | Afbud, booking, vejr, inden vasken, betaling, ansvar, ikke tilfreds (ankre) |
| Privatliv | `privatliv.html` | Hvad gemmes, billeder, anmeldelser, hjemmesiden/cookies |

Topmenu (computer): Ydelser (index#pakker), Priser, Anmeldelser, Hvorfor os + telefonnummer + gul "Book en tid". Burger-menuen: Forside, Priser og booking, Hvorfor os?, Billedgalleri, Anmeldelser + "Skriv SMS eller ring". Galleriet er kun i burger-menuen og footeren, ikke i topmenuen.

## 7. Design

Siden er **altid mørk** (lys/mørk-tilstand er overskrevet). `style.css` er bygget i lag: flere `:root`-blokke efter hinanden, og **den sidste vinder**. Ændrer du farver, så ret den sidste blok (søg efter `:root,:root:not([data-theme="light"]),:root[data-theme]`).

**Farver (gældende)**
| Variabel | Værdi | Brug |
|---|---|---|
| `--bg` | `#060D12` | Baggrund (næsten sort blågrå) |
| `--surface` | `#0D1820` | Kort og bokse |
| `--ink` | `#F2EEE6` | Tekst (varm hvid) |
| `--muted` | `#BAC5CB` | Sekundær tekst |
| `--line` | `#1C2B35` | Streger og kanter |
| `--signal` | `#FFD23F` | Gul accent: knapper "Book en tid", rabat-badge, stjerner |
| `--on-signal` | `#141000` | Tekst på gule knapper |
| `--water` | `#E9C46A` | Guld/dæmpet gul til små overskrifter ("Nye priser 2027"), ikoner |
| `--fee` / `--fee-soft` | `#8A5A2B` / `#2A2312` | Brun boks for gebyrer ("Ekstra beskidt") |
| theme-color | `#08161F` | Browserbjælke på mobil |

**Typografi**: Inter (Google Fonts, vægt 400–800) til alt. Store, tætte, fede overskrifter (H1 ca. 80–90 px på computer). Tal vises med klassen `.mono` (også Inter nu).

**Former**: runde hjørner `--r: 24px`, pille-formede knapper (gul primær, mørk med tynd kant sekundær), bløde skygger `--shadow`. Max bredde `--max: 1120px`.

**Komponenter**: `.btn .btn-signal` (gul knap), `.hero`, `.fee-notice` (brun gebyr-boks), pakkekort med flueben-liste og "Populær"-mærke, før/efter-slider (træk i stregen, glider automatisk første gang), lightbox, filterchips, FAQ som fold-ud, stjerner (SVG), fast bundbjælke på mobil, burger-skuffe (`#drawer` + `#scrim`), kort (MapLibre, mørk stil fra OpenFreeMap, gult område = Viktors område, egne bynavne).

**Bevægelse**: GSAP + ScrollTrigger og Lenis hentes fra cdnjs efter siden er vist: overskrift ord for ord, priser hopper op, magnetiske knapper, blød scroll på computer. Alt slås fra ved "reducer bevægelse". Siden virker fint uden.

**Breakpoints** i `style.css`: 900, 820, 760, 560, 520 og 420 px.

## 8. Billeder og video

- Gamle billeder: `galleri/*.jpg` (før/efter-par navngivet `<bil>-<sted>-foer.jpg` / `-efter.jpg`, fx Tesla, Kia, Audi, Mazda, Touran, Suzuki, Outlander, Opel m.fl.), pakkebilleder `galleri/pakke-*.jpg`, klip `galleri/klip-*.mp4`.
- Nye (fra 6. dec 2026): `galleri/<bil>/` som WebP i to størrelser (`-800.webp` og fuld 1600) og video som 960×540 H.264 MP4 uden lyd + WebP-plakat. Første mappe: `galleri/aygo/` (Toyota Aygo). Arbejdsnoter: projektfilen `galleri-aygo/oversigt.md`.
- Galleri-elementer har `data-cat` med en eller flere af `foer-efter`, `indvendig`, `udvendig`, `arbejdet`, `video` (filterbjælken bruger dem). Lige nu ca. 49 før/efter, 7 "midt i vasken", 8 videoer.
- Videoer har `muted loop playsinline preload="none"` og afspilles først, når de er på skærmen.
- **Regler fra Viktor**: nummerplader skal altid sløres (lille boks i pladens egen farve, ikke stor blur). Video: rolig og stabil, ingen effekter (ingen farvefilter, vignet, hastighed, overtoninger), hårde klip, kun de roligste stykker.
- Øvrige filer i roden: `bil-skum.jpg` (hero), `deling.jpg` (1200×630 delingsbillede), `logo-fuld.png`, `logo-ikon.png`, `favicon.png`, `apple-touch-icon.png`.

## 9. Skærmbilleder

Taget 12. dec 2026 lokalt (kort og animationer kunne ikke hentes i sandkassen, så kortet står som "Kortet indlæses …").

| Side | Computer (1440 px) | Mobil (iPhone 13) |
|---|---|---|
| Forside | [top](skaermbilleder/computer-index-top.jpg) · [hel](skaermbilleder/computer-index-hel.jpg) | [top](skaermbilleder/mobil-index-top.jpg) · [hel](skaermbilleder/mobil-index-hel.jpg) · [menu](skaermbilleder/mobil-menu.jpg) |
| Priser | [top](skaermbilleder/computer-priser-top.jpg) · [hel](skaermbilleder/computer-priser-hel.jpg) | [top](skaermbilleder/mobil-priser-top.jpg) · [hel](skaermbilleder/mobil-priser-hel.jpg) |
| Booking | [top](skaermbilleder/computer-book-top.jpg) · [hel](skaermbilleder/computer-book-hel.jpg) | [top](skaermbilleder/mobil-book-top.jpg) · [hel](skaermbilleder/mobil-book-hel.jpg) |
| Galleri | [top](skaermbilleder/computer-galleri-top.jpg) | [top](skaermbilleder/mobil-galleri-top.jpg) |
| Anmeldelser | [top](skaermbilleder/computer-anmeldelser-top.jpg) · [hel](skaermbilleder/computer-anmeldelser-hel.jpg) | [top](skaermbilleder/mobil-anmeldelser-top.jpg) · [hel](skaermbilleder/mobil-anmeldelser-hel.jpg) |
| Hvorfor os | [top](skaermbilleder/computer-hvorfor-top.jpg) · [hel](skaermbilleder/computer-hvorfor-hel.jpg) | [top](skaermbilleder/mobil-hvorfor-top.jpg) · [hel](skaermbilleder/mobil-hvorfor-hel.jpg) |
| Vilkår | [top](skaermbilleder/computer-vilkaar-top.jpg) · [hel](skaermbilleder/computer-vilkaar-hel.jpg) | [top](skaermbilleder/mobil-vilkaar-top.jpg) · [hel](skaermbilleder/mobil-vilkaar-hel.jpg) |
| Privatliv | [top](skaermbilleder/computer-privatliv-top.jpg) · [hel](skaermbilleder/computer-privatliv-hel.jpg) | [top](skaermbilleder/mobil-privatliv-top.jpg) · [hel](skaermbilleder/mobil-privatliv-hel.jpg) |

Nye skærmbilleder: start en lokal server og kør et Playwright-script (se afsnit 10).

## 10. Teknik, drift og arbejdsgang

- **Ren statisk side**: HTML, CSS og JavaScript uden byggetrin, uden `package.json`, uden tests. `.nojekyll` i roden.
- **Udgivelse**: GitHub Pages. Alt der lander på `main`, er live efter 1–2 minutter (GitHubs egen "pages build and deployment").
- **Filer**: `style.css` (fælles, ca. 86 KB), `script.js` (fælles: menu, priser-faner, anmeldelser, galleri, slider, kort, animationer), `book.css` + `book.js` (kun bookingsiden).
- **Cache-nøgler**: HTML henter `style.css?v=…`, `script.js?v=…` og `book.js?v=…`. Ret du i en af dem, så skift `?v=` til en ny værdi i **alle 8 HTML-filer** (fx de første 8 tegn af filens md5).
- **Eksterne ting**: Google Fonts (Inter), Cloudflare Web Analytics (`static.cloudflareinsights.com`), MapLibre fra unpkg + kortfliser fra OpenFreeMap, GSAP fra cdnjs. Ingen API-nøgler eller hemmeligheder.
- **SEO**: hver side har title, description, canonical, Open Graph. Forsiden har JSON-LD `AutoWash` (adresse, område, priceRange, betaling) og `FAQPage` (skal holdes ens med FAQ-teksten). `sitemap.xml` (8 sider, ret `lastmod`), `robots.txt`, Google Search Console-verifikation i index.
- **Test lokalt**: `python3 -m http.server 8765` i repo-roden, åbn `http://localhost:8765/`. Tjek med Playwright (fx viewport 1440×900 og `devices['iPhone 13']`). I Claudes sandkasse er unpkg, cdnjs og cloudflareinsights blokeret, så kort og animationer mangler der; det er normalt.
- **Arbejdsgang for Claude**: lav en `claude/…`-gren, ret, tjek på computer og mobil, lav en pull request mod `main`. Viktor merger.

### Typiske opgaver
| Opgave | Hvor |
|---|---|
| Dag fuldt booket | `BOOKED` i `book.js` |
| Ny anmeldelse | `REVIEWS` i `script.js` (+ ret `lastmod` for anmeldelser i sitemap) |
| Ændre pris | Se listen i afsnit 2 |
| Ny FAQ | `index.html`: både den synlige FAQ og JSON-LD `FAQPage` |
| Nye billeder/video | `galleri/<bil>/`, WebP/MP4 som i afsnit 8, tilføj blok i `galleri.html` med `data-cat` |
| Ændre farver | Sidste `:root`-blok i `style.css` |
| Ændre regler | `vilkaar.html` + FAQ på index + kortteksten i bookingens opsummering (`book.js`) |

## 11. Ting der halter og idéer til forbedringer

Fundet ved gennemgangen 12. dec 2026:

1. **Nye priser 1. januar 2027 er ikke klar.** Siden siger "50–100 kr. mere", men koden har kun de nuværende priser. Før 1. januar skal Viktor beslutte de nye priser, og alle steder i afsnit 2 rettes, og "Book inden 1. januar"-boksene fjernes.
2. **Velkomsttilbuddet udløber 31. januar 2027.** Tekster om 20 % (hero, prisside, bookingside, FAQ) skal fjernes eller forlænges da.
3. **Død kode i `script.js`**: den gamle bestillingsformular (ca. linje 157–420, `#order`, egen `PRICES` og `BOOKED`) bruges ikke af nogen side. Dens `BOOKED` mangler 27. dec. Kan slettes, så der kun er ét sted at rette.
4. **Mobil-headeren er høj**: logo, "Book en tid" og menupillerne fylder ca. 380 px øverst, og "Hvorfor os" klippes af. Bundbjælken har allerede Book, så den øverste gule knap og pillerne kunne skjules på mobil, så heroen ses med det samme (se `mobil-index-top.jpg`).
5. **"Book en bilvask"-overskriften på bookingsiden** er lille og grå på mobil og ligner ikke en H1.
6. **Galleriet er ikke i topmenuen** på computer, selvom det er en af de stærkeste sider.
7. **Sitemap `lastmod`** er ikke opdateret efter galleri-opgraderingen (galleri står til 17. nov).
8. **3. januar** står både i `BOOKED` og `SPECIAL` (BOOKED vinder). Ryd op, når datoen er passeret, og fjern generelt gamle datoer fra listerne.
9. **Store filer**: `galleri.html` er 87 KB og de gamle `galleri/*.jpg` er ikke WebP. Kan konverteres som de nye for hurtigere side på mobil.
10. **Lokal SEO**: Google Business Profile, flere anmeldelser på Google, evt. egne sider for de største byer (Gilleleje, Helsinge, Hillerød).
11. **Gavekort** (julegave) og **abonnement/fast vask** (fx hver 3. måned med rabat) er oplagte at tilbyde, hvis Viktor vil.

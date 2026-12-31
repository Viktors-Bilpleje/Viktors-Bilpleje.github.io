# Browsertests (Playwright)

Kør fra repo-roden med en lokal server:

```
python3 -m http.server 8765 &
node tests/booking.test.js   # almindelig booking, fast vask, priser, SMS, kalender, stoppet velkomstrabat
node tests/scenarier.test.js # 37 kundescenarier fra bilvalg til færdig besked (nummer som argument kører kun ét)
node tests/mobil.test.js     # layout, knapstørrelser og labels på 13 skærmbredder
node tests/side.test.js      # links, menuer, SEO, sitemap, priser på alle sider, galleri, anmeldelser
node tests/saeson.test.js    # årstider, måneder, vejr, vand og strøm, fleksibel dato, kampagnelinks, galleri efter årstid (nummer som argument kører kun én del)
node tests/fase2.test.js     # pakkevælger, sammenligning, deling, galleri, billedvisning, menu, priser før og efter årsskiftet, priskombinationer (nummer som argument kører kun én del)
node tests/forloeb.test.js  # 72 hele bookingforløb, hvor prisen regnes ud uafhængigt og sammenlignes på skærm, i SMS og i mail, plus lukkeperioden
node tests/regler.test.js   # uden browser: alle beløb på siderne findes i prisdata.js, og reglerne er de godkendte
```

`EKSEMPLER=fil.json node tests/forloeb.test.js` gemmer de færdige beskeder med opdigtede kunder, så appen kan testes med dem.

Datoer kan testes med `?dato=2027-02-01` i adressen. Det virker kun på localhost, ikke på den rigtige hjemmeside.

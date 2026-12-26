# Browsertests (Playwright)

Kør fra repo-roden med en lokal server:

```
python3 -m http.server 8765 &
node tests/booking.test.js   # almindelig booking, fast vask, priser, SMS, kalender, velkomstrabat
node tests/scenarier.test.js # 37 kundescenarier fra bilvalg til færdig besked (nummer som argument kører kun ét)
node tests/pris.test.js      # prissidens tillæg, skrifter, overlap og effekt (mappe med gsap.min.js og ScrollTrigger.min.js som argument tester også effekten)
node tests/mobil.test.js     # layout, knapstørrelser og labels på 13 skærmbredder
node tests/side.test.js      # links, menuer, SEO, sitemap, priser på alle sider, galleri, anmeldelser
node tests/fase2.test.js     # pakkevælger, sammenligning, deling, galleri, billedvisning, menu, årsskifte, priskombinationer (nummer som argument kører kun én del)
```

Datoer kan testes med `?dato=2027-02-01` i adressen. Det virker kun på localhost, ikke på den rigtige hjemmeside.

# Viktors Bilpleje – hjemmeside

Statisk dansk hjemmeside (GitHub Pages) for Viktors Bilpleje, håndvask af biler i Nordsjælland.

**Læs [`docs/HJEMMESIDEN.md`](docs/HJEMMESIDEN.md) først.** Den beskriver priser, regler, kalender, sidestruktur, design, billeder, drift og kendte mangler, med skærmbilleder i `docs/skaermbilleder/`.

Det vigtigste:
- Ingen byggetrin, ingen tests. Test lokalt med `python3 -m http.server` og Playwright (computer + mobil).
- Bookingen har ingen server: `book.js` bygger en SMS/mail. Fuldt bookede dage: `BOOKED` øverst i `book.js`.
- Priser står flere steder (se afsnit 2 i dokumentet). Ret dem alle.
- Ret du `style.css`, `script.js` eller `book.js`, så skift `?v=` i alle 8 HTML-filer.
- Farver: den sidste `:root`-blok i `style.css` gælder. Siden er altid mørk med gul accent.
- Al tekst på dansk, kort og venlig. Nummerplader sløres altid i billeder og video.
- Hold `docs/HJEMMESIDEN.md` opdateret, når priser, regler eller struktur ændres.

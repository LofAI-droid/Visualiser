# De Eeuwige Wandelaar — "Mannetje"

Een vervolg op het artefact *De Eeuwige Wandelaar*: hetzelfde 8-bit mannetje (hoed, rugzak, wandelstok) stapt
door een eindeloos parallaxlandschap en tilt zijn hoedje op naar alles wat hij tegenkomt. Alleen loopt het in
deze variant telkens op een absurde manier slecht af. Daarna groet zijn spookje nog één keer, verschijnt
**"Einde."**, en stapt er alweer een nieuwe wandelaar het beeld in. Eeuwig dus.

| # | Titel | Wat er gebeurt |
|---|-------|----------------|
| 1 | De piano | Hij groet een roodborstje en een schaap. Onder hem groeit een schaduw. Hij kijkt omhoog, groet de lucht… en er valt een vleugelpiano. |
| 2 | Te beleefd | Bij elke groet gaat zijn hoed hoger. Bij de laatste blijft hij gaan: het hoedje trekt hem als een ballon de ruimte in, en daar wordt hij een ster. |
| 3 | De beek | Op het bruggetje groet hij de springende visjes. Dan komen er belletjes… en schiet er een walvis uit de piepkleine beek. Zijn hoed komt nog even boven via de spuitstraal. |
| 4 | De rand | Hij groet een bordje "Einde van de wereld", stapt over de rand en loopt gewoon door in de leegte. Hij kijkt naar beneden, groet de kijker en valt. |
| 5 | De vallende ster | 's Nachts groet hij een vallende ster. Die keert om, komt terug en landt precies op hem. Verkoold knippert hij nog twee keer met zijn ogen en valt dan uiteen. |

Elke aflevering duurt 30 seconden (1920×1080, 30 fps) en heeft een eigen chiptune-muziekje met geluidseffecten,
allemaal in code gemaakt.

## Bestanden

- `index.html`: speler in de browser. Kies een aflevering, speel af, spoel en zet het geluid aan of uit.
- `engine.js`: de pixelwereld, het mannetje, het spookje, het pixellettertype en de beeld-per-beeldtekening.
- `episodes.js`: de vijf afleveringen (timing, groeten, objecten en het absurde einde).
- `audio.js`: de muziek en de effecten, berekend uit het geluidsplan van elke aflevering.
- `render.js`: maakt van elke aflevering een MP4 in `videos/`.
- `videos/`: de vijf gerenderde video's.

## Video's opnieuw renderen

```bash
node mannetje/render.js          # alle afleveringen
node mannetje/render.js 2 4      # alleen aflevering 2 en 4
node mannetje/render.js --stills # controlebeelden (PNG) in videos/stills/
```

Je hebt Playwright (Chromium) en ffmpeg nodig.

## Een nieuwe aflevering toevoegen

Voeg in `episodes.js` een object toe aan `eps` met `n`, `id`, `title`, en verder:
`stops` (wanneer hij stilstaat), `greets` (wanneer hij groet, `h` = hoe hoog), `back`, `front` en `top`
(wat er getekend wordt, achter of voor hem), `hide` (wanneer het mannetje weg is), `ghost`, `shakes`,
`music` en `sfx`. `S.at(T)` geeft de wereldpositie die op tijdstip `T` precies onder het mannetje ligt,
en `S.sx(x)` zet een wereldpositie om naar een schermpositie.

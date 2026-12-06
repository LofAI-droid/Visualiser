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
| 6 | De paddenstoel | Hij springt op een reuzenpaddenstoel en veert steeds hoger (en groet in de lucht), tot hij uit beeld verdwijnt. Even later boort hij zich kop-eerst in de grond. Zijn hoed dwarrelt neer op zijn laars. |
| 7 | Het gat | Een levend gat glijdt voor zijn voeten. Hij groet het en springt er netjes over. Het gat sluipt terug en hij valt erin. Later komt de mol met zijn hoedje op uit het gat om te groeten. |
| 8 | De regenwolk | Een regenwolkje volgt hem en regent alleen op hem. Bij elke groet krimpt hij verder, tot hij nog één pixel groot is. Een roodborstje pikt hem op. |
| 9 | De fout | Er verschijnen kopieën van hem die allemaal synchroon wandelen en groeten. Alles bevriest, een foutmelding verschijnt, iemand klikt op "Afsluiten" en hij wordt van boven naar onder gewist. |
| 10 | De sneeuwbal | In een besneeuwde wereld groet hij een sneeuwpop en een den. Een sneeuwbal rolt van de bergen, wordt steeds groter en neemt hem mee, met zijn laarzen eruit. In de verte een klap, en zijn hoed vliegt terug. |
| 11 | De dominosteen | Zijn groet doet een reuzendominosteen omvallen. De ketting loopt de hele wereld rond en komt van achteren terug: de laatste steen valt op hem. Zijn laarzen steken eronderuit, zijn hoed springt erbovenop. |
| 12 | De deur | Midden in de wei staat een deur. Hij groet, klopt, en de deur gaat open naar een sterrenhemel. Hij stapt erin, de deur slaat dicht… en krijgt benen, zet zijn hoed op, groet en wandelt weg. |
| 13 | De kauwgom | Hij groet een bordje "Pas op: kauwgom" en stapt er meteen in. Hij trekt tot de kauwgom hem als een katapult terugschiet, de wereld rond, over ons hoofd… en weer precies in de kauwgom. |
| 14 | De vliegenmepper | Een vlieg zoemt rond zijn hoofd. Een reuzenvliegenmepper slaat twee keer mis. Hij groet de mepper beleefd, en de derde klap neemt hem mee als een sticker. De vlieg groet met zijn hoed. |
| 15 | De tovenaar | Een tovenaar groet terug en tovert hem om in een kikker, een kip, een theepot… en weer terug. Opgelucht groet hij. Dan moet de tovenaar niezen. |

Elke aflevering duurt 30 seconden (1920×1080, 30 fps) en heeft een eigen chiptune-muziekje met geluidseffecten,
allemaal in code gemaakt.

## Bestanden

- `index.html`: speler in de browser. Kies een aflevering, speel af, spoel en zet het geluid aan of uit.
- `engine.js`: de pixelwereld, het mannetje, het spookje, het pixellettertype en de beeld-per-beeldtekening.
- `episodes.js`: afleveringen 1 tot 5; `episodes2.js`: 6 tot 10; `episodes3.js`: 11 tot 15 (timing, groeten, objecten en het absurde einde).
- `audio.js`: de muziek en de effecten, berekend uit het geluidsplan van elke aflevering.
- `render.js`: maakt van elke aflevering een MP4 in `videos/`.
- `videos/`: de vijftien gerenderde video's.

## Video's opnieuw renderen

```bash
node mannetje/render.js          # alle afleveringen
node mannetje/render.js 2 4      # alleen aflevering 2 en 4
node mannetje/render.js --stills # controlebeelden (PNG) in videos/stills/
```

Je hebt Playwright (Chromium) en ffmpeg nodig.

## Een nieuwe aflevering toevoegen

Voeg in `episodes3.js` (of een nieuw bestand dat je in `index.html` en `render.js` laadt) een object toe aan `eps` met `n`, `id`, `title`, en verder:
`stops` (wanneer hij stilstaat), `greets` (wanneer hij groet, `h` = hoe hoog), `back`, `front` en `top`
(wat er getekend wordt, achter of voor hem), `hide` (wanneer het mannetje weg is), `ghost`, `shakes`,
`music`, `sfx`, en optioneel `speed`, `walker`, `tint`, `sky` en `night`. `S.at(T)` geeft de wereldpositie die op tijdstip `T` precies onder het mannetje ligt,
en `S.sx(x)` zet een wereldpositie om naar een schermpositie.

# Kerel — zandanimatie

Een cool mannetje uit de jaren 80, getekend als zand op verlicht glas. Elke aflevering duurt 30 seconden
(1920×1080, 30 fps, met geluid) en volgt hetzelfde verloop:

1. Hij wandelt in beeld en draait zich naar de kijker.
2. De camera zoomt in tot een close-up, en hij doet iets geks (per aflevering iets anders).
3. Hij loopt naar de jukebox en draait aan het rad met vijf iconische dansen.
4. Hij danst ze allemaal na, en na de eerste dans dansen vijf figuren synchroon mee.

| # | Titel | Close-up | Het rad |
|---|-------|----------|---------|
| 1 | Kerel | Zonnebril omlaag, wenkbrauwen, knipoog, bril terug omhoog | Elvis (hip shake), The Bangles (Egyptian walk), Madonna (vogue), Prince (spin & split), Michael Jackson (moonwalk) |
| 2 | Disco | Hij kamt zijn kuif | John Travolta (disco point), Village People (Y.M.C.A.), Van McCoy (the hustle), Boney M. (kozakkendans), Chic (le freak) |
| 3 | Jaren 90 | Kauwgombel blazen… die ontploft in zijn gezicht | MC Hammer (hammer time), Los del Río (macarena), House of Pain (jump around), Vanilla Ice (running man), 2 Unlimited (fist pump) |
| 4 | Rock | Bril omlaag, tong uit, rock-hand | Chuck Berry (duck walk), The Who (windmill), Mick Jagger (hanenpas), Metallica (headbang), Queen (stomp stomp clap) |
| 5 | Feest | Wenkbrauwendans en dubbele knipoog | Chubby Checker (the twist), De vogeltjesdans, PSY (Gangnam style), Las Ketchup (Aserejé), Gloria Estefan (conga) |
| 6 | Robot | Schokkerig robothoofd, glimmende bril, robotogen | Kraftwerk (de robot), Michael Jackson (Thriller), Electric Boogaloos (arm wave), Technotronic (pump up the jam), B-boys (breakdance freeze) |

De muziek is eenvoudige, zelf gecomponeerde MIDI-/chiptunestijl, met per dans een eigen groove in de stijl van
het genre (rock-'n-roll, disco, hiphop, latin, eurodance, polka, power chords, ...). Het zijn geen echte nummers
van die artiesten, en de sterren zelf worden niet getekend: ze zijn er alleen via hun naam op het rad en hun
kenmerkende danspasjes.

## Bestanden

- `kerel.js`: de motor: het zand, het licht, de figuur met al zijn gezichtsuitdrukkingen, de jukebox, en aflevering 1.
- `afleveringen.js`: afleveringen 2 tot 6 (grap, dansen, meedansers, kleuren en muziekstijl).
- `audio.js`: de muziek en de geluidseffecten.
- `index.html`: speler in de browser, met een keuze uit de zes afleveringen.
- `render.js`: maakt de MP4's in `videos/`.
- `videos/`: de zes video's.

```bash
node kerel/render.js              # alle afleveringen
node kerel/render.js 2 4          # alleen aflevering 2 en 4
node kerel/render.js --stills 3   # controlebeelden (PNG) in kerel/videos/stills/
```

Je hebt Playwright (Chromium) en ffmpeg nodig.

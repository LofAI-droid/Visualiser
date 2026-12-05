# Kerel — zandanimatie

Een cool mannetje uit de jaren 80, getekend als zand op verlicht glas (30 s, 1920×1080, 30 fps, met geluid).

1. Hij wandelt in beeld en draait zich naar de kijker.
2. De camera zoomt in tot een close-up. Hij laat zijn zonnebril zakken, trekt zijn wenkbrauwen op en knipoogt. Daarna duwt hij de bril weer omhoog.
3. Hij loopt naar de jukebox en draait aan het rad met hits van iconische dansers. Het rad landt op Elvis.
4. Hij danst in de stijl van elk vak: **Elvis** (hip shake), **The Bangles** (Egyptian walk), **Madonna** (vogue), **Prince** (spin & split) en **Michael Jackson** (moonwalk). Na het eerste vak komen er vijf figuren bij die synchroon meedansen.

De muziek is eenvoudige, zelf gecomponeerde MIDI-/chiptunestijl met per dans een eigen jaren-80-groove. Het zijn geen echte nummers van die artiesten, en de sterren zelf worden niet getekend: ze zijn er alleen via hun naam op het rad en hun kenmerkende danspasjes.

## Bestanden

- `kerel.js`: het zand, het licht, de figuren, de dansen en de jukebox. Elk beeld is een functie van de tijd.
- `audio.js`: de muziek en de geluidseffecten.
- `index.html`: speler in de browser.
- `render.js`: maakt `videos/kerel.mp4`. Met `--stills` maakt het controlebeelden.
- `videos/kerel.mp4`: de video.

```bash
node kerel/render.js           # de video
node kerel/render.js --stills  # PNG-controlebeelden in kerel/videos/stills/
```

Je hebt Playwright (Chromium) en ffmpeg nodig.

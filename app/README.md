# HELP – macOS app

Teljesen szimulált desktop élmény (Electron). Semmit nem módosít a rendszeren, ESC / Cmd+Q mindig kilép.

## Futtatás fejlesztéshez
    npm install
    npm start

## .app építése a saját Mac-edre
    npm run build        # dist/HELP-darwin-<arch>/HELP.app
    npm run zip          # dist/HELP-mac-<arch>.zip  (ezt töltsd fel a letöltőoldalnak)
    npm run build:all    # Intel + Apple Silicon egyszerre

## Beállítások: src/renderer/app.js, CONFIG
WAVES (ablakok hullámonként), FIRST_WINDOW_DELAY, SHOW_EXIT_HINT, DEFAULT_VOLUME, RAMP_SECONDS.

## Hangerő futás közben
Fel/Le nyíl: hangerő, M: némítás. A zene: assets/music.mp3 (cseréhez ugyanezen a néven mentsd).

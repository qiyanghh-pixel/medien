# Medien: Hinweise für Claude Code

Aufbau und Dateien stehen in `README.md`. Hier steht, worauf es beim Ändern ankommt.

## Veröffentlichen

- `main` ist live (GitHub Pages, https://qiyanghh-pixel.github.io/medien/). Nach dem Push dauert es 30 bis 90 Sekunden.
- Immer zuerst `git pull --ff-only`. Eine geplante Aufgabe schreibt jeden Morgen `vorschlaege/heute.json` und `verlauf.json` auf `main`.
- Bei jeder Änderung an der App in `sw.js` die Nummer `medien-NN` erhöhen, neue Dateien in die Liste `F` aufnehmen.
- Größere Umbauten am Aussehen erst als Bild zeigen, dann bauen.

## Datenschutz

- Das Repo ist öffentlich. Keine persönlichen Daten, Playlist-Links oder Schlüssel in Code, Tests, Commits oder `vorschlaege/`.
- Nutzerdaten liegen nur im Gerät (IndexedDB `medien-app`, Store `kv`: `liste`, `quellen`, `stand`, `gesehen`, `schluessel`, `kanaele`). `schluessel` darf nie in die Sicherung.
- Datenformate nur erweitern, nie umbenennen: Auf dem Handy liegen echte Daten, es gibt keine Kopie auf einem Server.

## Musik

- Quelle = `{id, art:'yt'|'sp', ref, titel, musik, podcast, videos:[{id, titel, kanal, grund?, gehoert?}]}`.
- `ref:'spaeter'` ist die Merkliste „Später hören“ (`spQ()`, `offenSp()`, `reihe()`, `hoerFertig()`, `istSp()`). Sie ist immer da, steht vorn und ist nicht löschbar. `gehoert` ist ein Zeitstempel: Gehörtes rutscht nach unten und wird beim Abspielen übersprungen.
- `+` bei Liedern und Klassik legt in „Später hören“, bei Videos in „Einzelne Videos“. Nie in importierte YouTube-Playlists schreiben, das Aktualisieren überschreibt sie.
- `umzug()` lief einmalig und verschiebt ältere gemerkte Vorschläge aus „Einzelne Lieder“.
- Links führen zu YouTube, nicht zu YouTube Music. Hintergrundwiedergabe geht im eingebetteten Player nicht.

## iPhone

- Der Streifen oben braucht das echte Element `#kante`, sonst verwischt iOS die Überschrift.
- Das Kippen der Cover läuft über CSS (`view-timeline`), nicht über Skripte beim Scrollen. So bleibt es flüssig.
- Zielgröße 440 × 956, hell und dunkel prüfen.

## Bilder

App-Icon: Kinokatze als Pixel Art, Vorlage `icons/36.png` (36 × 36). Gezeichnet wird sie mit `icons/zeichnen.py`, das alle Größen neu schreibt. iOS übernimmt ein neues Icon erst nach neuem Hinzufügen zum Home-Bildschirm.

Keine offiziellen Filmplakate oder Buchcover einbauen. Die Sammlung nutzt eigene Illustrationen aus `art.js`.

## Tests

`pip install playwright && playwright install chromium`, dann einzeln `python3 tests/t15.py`. YouTube, Apple und Google sind darin nachgebaut. Die Tests geben Ergebnisse aus und legen Bilder in `/tmp/medien-tests` ab. Echte Wiedergabe, 120 Hz und Statusleiste lassen sich nur auf dem iPhone prüfen.

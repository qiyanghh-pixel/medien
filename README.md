# Medien

Web-App für den Home-Bildschirm: YouTube-Playlists, Podcasts, Direktlinks und eine Sammlung für Filme, Serien und Bücher. Kein Build-Schritt, kein Server, kein Schlüssel im Code.

- `store.js`: Speicher auf dem Gerät (IndexedDB `medien-app`), dazu Sicherung und Wiederherstellung
- `flow.js`: Cover zum Wischen, für Sammlung und Musik
- `modus.js`: Hell und Dunkel, nach Gerät oder fest gewählt
- `medien.js`: Start, Schauen (YouTube), Hören (Podcasts und Musik aus YouTube-Playlists), Link-Erkennung
- `liste.js`: Sammlung mit Listen- und Cover-Ansicht, Stand (Folge, Minute, Seite) und Startlink
- `art.js`: eigene Illustrationen
- `fonts/`: Schriften liegen lokal, damit kein fremder Server angefragt wird
- `sw.js`: Offline-Kopie. Bei neuen Dateien die Liste `F` ergänzen und `C` hochzählen

Videobeschreibungen kommen aus der YouTube Data API. Dafür trägt man in der App einen eigenen Schlüssel ein, er bleibt auf dem Gerät und steht nicht in der Sicherung.
Playlist-Inhalte kommen aus dem YouTube-Player, Podcast-Folgen aus Apples freiem Verzeichnis (`itunes.apple.com`).

„Später hören“ ist die Merkliste für Musik: `+` bei einem Vorschlag oder ein Link legt ein Lied hinein, Gehörtes rutscht nach unten.

Hier liegen keine persönlichen Daten. Alles, was man einträgt, bleibt im Speicher des eigenen Geräts.

`vorschlaege/`: „Für dich heute“. Eine geplante Aufgabe schreibt jeden Morgen `heute.json`, geprüft mit `bauen.py`. Darin stehen nur Vorschläge, nichts über den Nutzer. „Neu von deinen Kanälen“ entsteht auf dem Gerät.

`tests/`: Abläufe mit Playwright. `CLAUDE.md`: Hinweise für die Arbeit mit Claude Code.

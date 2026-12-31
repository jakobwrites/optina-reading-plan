# The Optina Rule for Reading Scripture

An offline-ready daily Scripture reader for the Optina Monastery rule:

- **New Testament (89-day cycle):** one chapter of the Gospels each day and two chapters of the Apostol through Day 82, then Revelation 16–22 one chapter per day on Days 83–89 so both finish together.
- **Psalter (20-day cycle):** one kathisma each day, cycling independently of the 89-day New Testament cycle.

## Features

- **Independent 89-day & 20-day cycles:** set a start date and starting kathisma on the home page (or switch kathisma directly on any day page). Navigating past Day 89 wraps to Day 1 while advancing the Psalter smoothly from Kathisma 9 to Kathisma 10.
- **LXX & BSB psalm numbering:** every kathisma and psalm heading displays both Septuagint (LXX) and Berean Standard Bible (BSB) numbers where they differ.
- **Day & OLED Night modes + text size (`A−` / `A+`):** saved locally with zero flash on load.
- **Progress & auto-saving notes:** mark days read, write notes that save automatically on your device, and view, copy, export, or restore all notes from `notes.html`.
- **Offline PWA:** save all 89 days and 20 kathismata for offline reading in the browser, or build the standalone Android APK.

## Live Site & Android APK

- **Web (GitHub Pages):** https://jakobwrites.github.io/optina-reading-plan/
- **Android APK:** download the latest signed `.apk` from [GitHub Releases](https://github.com/jakobwrites/optina-reading-plan/releases).

To build the Android APK from source (`android/`):

```bash
OPTINA_KEYSTORE=/path/to/optina-release.jks OPTINA_KEY_PASS=... bash android/build.sh
```

## Regenerating Pages

All HTML pages are generated from `data/scripture.json` (Berean Standard Bible, public domain):

```bash
python3 scripts/build_site.py
```

## Fonts

Cormorant Garamond, Newsreader, and Inter are bundled locally in `fonts/` under the SIL Open Font License so both the site and APK work offline without calling out to external servers.

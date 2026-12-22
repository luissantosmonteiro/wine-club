# Wine Club

The tastings, wines and grapes of a friends' wine club, in an app that installs on a phone and works offline. It is also a learning project: wine through flashcards and a 12-week plan, programming through katas in several languages and through the code itself.

The app speaks English and Portuguese. The code and docs are in English.

## Run it

```sh
npm install
npm run dev        # http://localhost:5173
npm test
npm run build      # final version, in dist/
```

## Where things are

| Folder | What it holds |
|---|---|
| `src/domain` | Rules without a screen: counts, search, similarity, Leitner boxes, quiz. Start here. |
| `src/ui` | Screens. `html.ts` escapes every value it inserts. |
| `src/i18n` | One file per language |
| `src/content` | Flashcards (with sources) and the 12-week plan, in both languages |
| `src/store.ts` | What the user creates, kept only in their browser |
| `tools` | Export from the Obsidian vault, in Python |
| `practice` | Katas in several languages, with a checker |
| `docs/learning.md` | How to study with this, and why |

## Add a language

1. Copy `src/i18n/en.ts` to a new file and translate it. TypeScript reports any missing key.
2. Add it to `LOCALES` in `src/i18n/index.ts`.
3. Add the same language code to each entry in `src/content/cards.json` and `src/content/plan.json`.

Wine and producer names stay as they are on the label. Grape descriptions come from the club's notes, in English. Tasting themes are typed in Portuguese, and `theme` in `en.ts` translates the known ones.

## Update the data

```sh
npm run data       # macOS: reads the vault, writes public/data/club.json and public/img
```

The vault is only read, never written. Members appear as initials. The export leaves out note bodies, future events, contacts and photos with people. A photo is published only if it is listed in `tools/photos.local.json`, which stays out of git (see `tools/photos.example.json`). Image metadata, GPS included, is removed.

## Publish

`.github/workflows/pages.yml` tests every push to `main` and publishes it to GitHub Pages.

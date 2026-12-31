# BanglaType

BanglaType is a small, dependency-free web app for practicing Bangla typing with
Bijoy key hints. Enter a sample sentence, type it in Bangla, and use the visual
keyboard to find the corresponding keys.

## Features

- Editable sample text and live typing feedback.
- Optional Bijoy English-key input with live Bangla output shown side-by-side in equally sized text areas; a system Bangla keyboard is not required in this mode.
- Word-level Bijoy key sequences that remain visible until the word is correct.
- Keyboard highlights advance through keys as Bijoy strokes are typed, or through Bangla graphemes as they are entered.
- The practice hints include the previous and next word with their Bijoy key sequences.
- In Bijoy input mode, the active key advances with each keystroke and the progress bar tracks key-level progress.
- The target sentence stays on one auto-scrolling line; a toggle controls whether the visual keyboard sticks to the viewport bottom.
- A physical-style keyboard with English, Bangla, and combined key-label views.
- Full active-word key sequences with a per-stroke highlight, progress, accuracy, and elapsed time.
- Bengali letters, signs, digits, and common Unicode-normalized nukta forms.
- Responsive layout with no backend, analytics, external assets, or runtime dependencies.

The app guides typing using the standard Bijoy base layout. Enter Bangla with a
compatible input method, or enable **English keys (Bijoy)** to type the same
Bijoy sequences shown in the hints. Use uppercase letters for keys that require
Shift.

The base keyboard mapping was checked against the
[Bijoy Ekushe typing page](https://bijoyekushe.net.bd/index.php?action=typing2).
Visible Bangla key legends and their shifted key sequences are covered by tests.

## Practice sample data

`data/practice-samples.json` contains original Bangla sentences at beginner,
intermediate, and advanced levels. Use **নতুন বাক্য** to cycle through the
samples; you can also edit the sample text yourself. The dataset uses a
versioned top-level schema (`schemaVersion`, `language`, and `samples`); each
sample has an `id`, `difficulty`, `topic`, `text`, and `focus` tags.

## Run locally

Because the app uses native JavaScript modules, run it through a local HTTP
server rather than opening `index.html` as a `file://` URL. From the project
directory, start:

```powershell
python -m http.server 8000
```

Then open <http://localhost:8000>.

There is no package installation or build step. If Node.js is available, check
the JavaScript modules with:

```powershell
node --check app.js
node --check src/bijoy.js
node --check src/practice-ui.js
node --check src/practice-controller.js
node --check src/bijoy-input.js
node --test tests/bijoy-input.test.js
```

## Publish with GitHub Pages

1. Push the project files to a GitHub repository.
2. Open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select the publishing branch and the `/(root)` folder, then save.

GitHub Pages will serve `index.html` from the repository root.

## Configuration and privacy

This static app does not read environment variables, so no `.env` file is
needed. `.gitignore` excludes local environment files, generated output, logs,
local planning notes, and the local Bijoy reference PDF. Do not publish that
PDF unless you have permission to redistribute it.

Practice text is processed in the browser and is not sent to a server.

## Project files

- `index.html` — app markup and metadata.
- `styles.css` — responsive styles and keyboard appearance.
- `app.js` — small JavaScript module entry point.
- `src/bijoy.js` — Bijoy mappings, grapheme handling, and key sequences.
- `src/bijoy-input.js` — converts Bijoy English-key strokes into Bangla text.
- `src/practice-controller.js` — practice state, timing, and event wiring.
- `src/practice-ui.js` — rendering for prompts, hints, and keyboard highlights.
- `tests/bijoy-input.test.js` — focused tests for English-key conversion.
- `data/practice-samples.json` — starter practice text dataset.
- `LICENSE` — MIT license.

## License

Copyright (c) 2026 Mehedi7242. This project is licensed under the MIT License;
see [LICENSE](LICENSE) for details.

## Contact

For hiring opportunities, email [Mehedi7242](mailto:mehedi2hasan7@gmail.com).

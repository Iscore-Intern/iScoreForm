# iScore Forms — Frontend

Two builder pages, bilingual (English / العربية) with full RTL support:

- **Create Questionnaire** — `questionnaire.html`
- **Create Prize Draw** — `prize-draw.html`

Both are currently UI-only: submissions are validated client-side, logged to the console, and shown as a success state. No backend calls yet.

## Commands

```bash
npm install
npm run dev      # dev server with a preview nav switching between both pages
npm run build    # outputs dist/
npm run preview  # serve the production build locally
```

## Embedding into the corporate site

`npm run build` emits self-contained pages into `dist/`:

```
dist/questionnaire.html
dist/prize-draw.html
dist/assets/…          (hashed JS, CSS, and font files)
```

Copy the whole `dist/` folder to the host site (paths are relative, so any subdirectory works) and either link to the pages directly or embed one:

```html
<iframe src="/forms/questionnaire.html" style="width:100%;height:900px;border:0"></iframe>
```

Each page bundles its own fonts and styles, so nothing leaks in or out of the host page's CSS.

## Structure

| Path | Purpose |
| --- | --- |
| `src/styles/tokens.css` | Brand colors (`#503996` purple, `#42C1C7` teal), spacing, typography scale |
| `src/styles/fonts.css` | `@font-face` for Roboto (Latin) and Almarai (Arabic) |
| `src/i18n/strings.js` | All EN/AR copy, including validation messages |
| `src/i18n/LanguageContext.jsx` | Language state, `dir` switching, `localStorage` persistence |
| `src/components/form/` | Shared field primitives used by both pages |
| `src/components/layout/PageShell.jsx` | Header, brand mark, language switcher |
| `src/utils/validation.js` | Pure validators for both forms |

Language choice drives `<html dir>` and the active font; layout mirroring relies on CSS logical properties, so there is no separate RTL stylesheet.

## Pending

The header currently renders a text wordmark. Once the iScore logo file is added to `src/assets/`, swap the marked line in `src/components/layout/PageShell.jsx` for an `<img>`.

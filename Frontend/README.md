# iScore Forms — Frontend

Bilingual (English / العربية) forms with full RTL support, in two halves:

**Admin builders**
- **Create Questionnaire** — `questionnaire.html`
- **Create Prize Draw** — `prize-draw.html`

**Public respondent view**
- **Fill in / enter** — `form.html?d=<payload>`

Saving a form in a builder produces a shareable link. The form definition is encoded into that link's `d` parameter, so `form.html` needs no backend to render it — it decodes the payload and shows either the questionnaire to answer or the prize draw to enter.

Everything is still UI-only: submissions are validated client-side, logged to the console, and shown as a success state. No backend calls yet.

## Link payloads are untrusted

Anyone can edit the `d` parameter, so `src/utils/formLink.js` validates every decoded payload against a strict schema — allowed question types and entry methods, `YYYY-MM-DD` dates, end-after-start, and hard caps on payload size, question count, and every string length. Anything that fails returns `null` and the visitor gets the invalid-link screen; nothing renders partially. Form content is only ever rendered as text through React's escaping — there is no `dangerouslySetInnerHTML` anywhere in this app, and the test suite asserts that script-shaped input stays inert.

Prize draws also refuse entries outside their own start/end window.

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
dist/form.html         (public respondent view)
dist/assets/…          (hashed JS, CSS, and font files)
```

Keep `form.html` alongside the builders — the share links they generate are resolved relative to their own location.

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
| `src/components/layout/PageShell.jsx` | Header, hero band, language switcher |
| `src/utils/validation.js` | Pure validators for the builder forms |
| `src/utils/formLink.js` | Link encoding plus strict decoding of untrusted payloads |
| `src/pages/RespondQuestionnairePage.jsx` | Public questionnaire, one control per question type |
| `src/pages/EnterPrizeDrawPage.jsx` | Public prize draw entry, with open/closed window handling |

Language choice drives `<html dir>` and the active font; layout mirroring relies on CSS logical properties, so there is no separate RTL stylesheet.

## Pending

The header currently renders a text wordmark. Once the iScore logo file is added to `src/assets/`, swap the marked line in `src/components/layout/PageShell.jsx` for an `<img>`.

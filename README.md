# Ms. Samar's English Resource Library

A curated, responsive web directory of trusted tools, interactive games, listening hubs, grammar apps, and AI speaking platforms for English learners and educators.

**Live Site:** [tryomar.github.io/ms-samar-english](https://tryomar.github.io/ms-samar-english/)

---

## Screenshots

| Desktop (Light) | Desktop (Midnight Dark) | Mobile |
| --- | --- | --- |
| ![Desktop light view of Ms. Samar's English Resource Library](assets/screenshot-desktop.png) | ![Desktop Midnight dark view of Ms. Samar's English Resource Library](assets/screenshot-dark.png) | ![Mobile view of Ms. Samar's English Resource Library](assets/screenshot-mobile.png) |

---

## Data Source & Access

The library loads its resource catalog dynamically from a Google Sheet via the Google Sheets v4 API:

- **Google Sheet:** [Ms. Samar's English Resources (Google Sheets)](https://docs.google.com/spreadsheets/d/1sv3u28K_GZgOdbuWWKI9FGNw_V-HgY7fh7U7n2BSnG8/edit)
- **Access Policy:** Direct access to edit or manage the spreadsheet is **restricted to selected and approved contributors only**. Visitors can browse all published resources on the live site without needing spreadsheet access; if you need edit access, please request permission from the repository/sheet owner.

Expected spreadsheet columns in `Sheet1`:

| Column | Purpose |
| --- | --- |
| `Website / App Name` | Resource title shown on the card |
| `Category` | Topic tags separated by `/` or `,` |
| `Pricing` | Cost tier (`Free`, `Partial`, or `Paid`) |
| `Description` | Concise summary of how the tool helps learners |
| `URL` | Destination website or app store link |

---

## Features

- **Instant Search & Keyboard Shortcut:** Search across resource names, descriptions, topics, and domains, with `/` to focus search and a quick clear button.
- **Topic & Pricing Filters:** Segmented pricing filter (`All`, `Free`, `Free + Paid`) paired with frequency-sorted topic chips. On mobile, topics sit in a scrollable horizontal rail with an expand toggle (`All topics` / `Show less`) so cards stay immediately visible above the fold.
- **Bookmarks & Quick Actions:** Save favorite tools locally in `localStorage` (`Saved`), copy resource links in one click, or use **Pick one for me** for a roulette spotlight with a sparkle burst.
- **Interactive 3D & Motion:** Features a draggable ~5–6 KB COBE 3D WebGL globe in the header (synced to light/dark themes), subtle CSS 3D card tilt and cursor spotlight, native View Transitions when filtering, and a 3D flipping **Word / Idiom of the Day** card.
- **Midnight Study Dark Mode:** Sun/Moon toggle with a smooth circular View Transition wipe, persisted in `localStorage` with zero flash on reload.
- **Responsive & Accessible:** Built with semantic HTML, visible `:focus-visible` states, skeleton loading placeholders, smart favicon/category-icon fallbacks, and full `prefers-reduced-motion` support.

---

## Project Structure

```text
ms-samar-english/
├── index.html                  # Semantic page layout and controls
├── style.css                   # Responsive styles, design tokens, and mobile layout
├── app.js                      # Google Sheets integration, filtering, bookmarks, and icons
├── assets/
│   ├── screenshot-desktop.png  # Desktop UI preview
│   └── screenshot-mobile.png   # Mobile UI preview
└── README.md                   # Project documentation
```

## Local Preview

Because the app fetches data over `fetch()`, serve the folder with any static HTTP server:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000` in your browser.

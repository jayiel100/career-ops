# 📖 EPUB Reader

A minimal, **Apple Books–style** EPUB reader built with **SvelteKit**, **Tailwind CSS v4**
and **PostgreSQL**. Import your `.epub` files, read them in a clean paginated view, and pick
up exactly where you left off — with full control over fonts, themes and spacing.

![library + reader](docs/preview.png)

## Features

- **Library** — Apple Books–style cover grid. Books with no cover get a generated gradient cover.
- **Import** — click _Import_ or **drag & drop** one or more `.epub` files anywhere on the page.
- **Reader** — paginated (page‑turn) or continuous scroll, powered by [epub.js](https://github.com/futurepress/epub.js).
- **Typography** — change **font family**, **font size**, **line spacing** and **margins** live.
- **Reading themes** — White / Sepia / Night, independent of the app theme.
- **Dark & Light mode** for the whole app, with no flash on load. Remembered across sessions.
- **Table of contents** drawer and a draggable **progress scrubber**.
- **Resume reading** — your position (an EPUB CFI) and progress % are saved automatically.
- **PostgreSQL storage** — the EPUB binary, cover, metadata, progress and preferences all live
  in Postgres, so the library is fully self‑contained.

## Tech stack

| Layer    | Choice                                             |
| -------- | -------------------------------------------------- |
| Framework | SvelteKit (Svelte 5 runes) + `adapter-node`       |
| Styling  | Tailwind CSS v4                                     |
| Rendering | epub.js                                            |
| Parsing  | `fflate` (unzip) + `fast-xml-parser` (OPF metadata) |
| Database | PostgreSQL via Drizzle ORM (`postgres` driver)     |

## Getting started

### 1. Prerequisites

- Node.js 20+
- A PostgreSQL database

### 2. Configure the database

```bash
cp .env.example .env
# edit .env so DATABASE_URL points at your Postgres instance
```

Create the database/role if needed, then push the schema:

```bash
npm install
npm run db:push      # creates the `books` and `settings` tables
```

### 3. Run

```bash
# Development (hot reload)
npm run dev

# Production
npm run build
ORIGIN=http://localhost:3000 PORT=3000 node build
```

> **Note:** the Node build enforces SvelteKit's CSRF protection. When self‑hosting the
> production server you **must** set the `ORIGIN` environment variable to the URL the app is
> served from, otherwise file uploads are rejected as cross‑site. `npm run dev` handles this
> automatically.

Then open the app, click **Import**, and pick an `.epub`.

## Project layout

```
src/
├─ lib/
│  ├─ server/
│  │  ├─ db/            # Drizzle schema + connection
│  │  └─ epub.ts        # server-side EPUB metadata/cover extraction
│  ├─ components/       # BookCard, BookCover, ReaderSettings, TocDrawer
│  ├─ stores/settings.ts# app + reader preferences (persisted to the API)
│  └─ types.ts
└─ routes/
   ├─ +page.svelte      # library
   ├─ read/[id]/        # reader (epub.js)
   └─ api/
      ├─ books/         # list / import / file / cover / progress / delete
      └─ settings/      # app + reader preferences
```

## Scripts

| Command            | Description                          |
| ------------------ | ------------------------------------ |
| `npm run dev`      | Dev server with hot reload           |
| `npm run build`    | Production build (`adapter-node`)    |
| `npm run preview`  | Preview the production build         |
| `npm run check`    | Type-check with `svelte-check`       |
| `npm run db:push`  | Apply the Drizzle schema to Postgres |
| `npm run db:studio`| Browse the database in Drizzle Studio|

A throwaway sample book for testing the importer can be generated with:

```bash
node scripts/make-sample-epub.mjs sample.epub
```

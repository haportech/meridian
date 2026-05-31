<div align="center">
  <br/>
  <img src="https://img.shields.io/badge/status-active-818cf8?style=flat-square" alt="Status"/>
  <img src="https://img.shields.io/badge/license-MIT-818cf8?style=flat-square" alt="License"/>
  <img src="https://img.shields.io/badge/PRs-welcome-22d3ee?style=flat-square" alt="PRs"/>
  <br/><br/>

  # Meridian

  **A self-hosted second brain — block-based notes, bidirectional links, knowledge graphs, and daily journaling.**

  <br/>
  <i>Navigate ideas. Connect thoughts. Build knowledge.</i>
  <br/><br/>
</div>

---

## Overview

Meridian is a full-stack, offline-first personal knowledge base designed for the way you actually think. It combines the fluidity of block-based editing with the power of bidirectional linking — inspired by tools like Obsidian, Notion, and Roam Research — but fully self-hosted and under your control.

Built with **Node.js**, **React**, **TipTap**, and **SQLite**, Meridian stores everything locally. No cloud dependency, no subscription, no data leaving your machine.

---

## Features

### Block-Based Editor
Rich text editing via **TipTap** with support for headings, bullet lists, numbered lists, checklists, blockquotes, code blocks, dividers, inline images (drag & drop), and callout boxes. Slash-command menu (`/`) for quick block insertion.

### Bidirectional Wiki Links
Type `[[` to autocomplete note titles and create seamless bidirectional links. Hover over any link to see a floating preview of the linked note. A backlinks panel at the bottom of every note shows all notes that reference it.

### Inline Tags
`#tag` anywhere in your note body — automatically parsed, stored, and clickable. Filter notes by tag or browse the tag cloud in the sidebar.

### Interactive Knowledge Graph
A D3.js force-directed graph visualizes your entire note ecosystem. Node size scales with connection count. Click any node to preview its contents in a side panel without leaving the graph. Filter by tag, zoom and pan, drag to rearrange. Orphan notes cluster separately.

### Daily Journal
Auto-creates a journal entry each day with today's date. Customizable templates for morning intentions, tasks, and reflections. Calendar heatmap (GitHub-style) and streak counter to track consistency.

### Full-Text Search
`Cmd+K` global command palette — search across all note content with highlighted snippets, create new notes, jump to the graph, or open today's journal. Keyboard-driven and instant.

### Organization
- **Sidebar tree** — collapsible folders, all notes listed hierarchically
- **Starred notes** — pin important notes to the top of the sidebar
- **Tags list** — browse by tag with note counts
- **Sorting** — by last modified, created date, title, or most linked
- **Filters** — by tag, folder, or orphan status

### Import & Export
- Export single notes as Markdown
- Export entire vault as a `.zip` of `.md` files
- Import folders of Markdown files — wiki links parsed automatically

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 18, Vite 6, React Router 6, TipTap 2, D3.js 7 |
| **Backend** | Node.js 22, Express 4 |
| **Database** | SQLite (better-sqlite3), FTS5 full-text search |
| **Design** | Glassmorphism dark theme — Manrope & Inter, indigo/cyan accents, backdrop blur |
| **Icons** | Lucide React |

---

## Quick Start

```bash
# Clone & enter
git clone https://github.com/haportech/meridian.git
cd meridian

# Install dependencies
npm run install:all      # installs both server and client deps

# Run development
npm run dev:server       # terminal 1 — API at http://localhost:3001
npm run dev:client       # terminal 2 — frontend at http://localhost:5173

# Production build
npm run build
npm start                # serves API + static frontend on :3001
```

---

## Project Structure

```
meridian/
├── client/                   # React + Vite frontend
│   ├── src/
│   │   ├── components/       # Editor, sidebar, graph, search, journal, common
│   │   ├── hooks/            # useTheme
│   │   ├── styles/           # Global CSS (design system tokens)
│   │   ├── utils/            # API client
│   │   ├── App.jsx           # Root component + routing
│   │   └── main.jsx          # Entry point
│   ├── index.html
│   ├── vite.config.js
│   └── package.json
├── server/                   # Node.js + Express API
│   ├── routes/               # notes, tags, graph, journal, export
│   ├── db.js                 # Schema, migrations, helpers (wiki-links, tags)
│   ├── index.js              # Express app bootstrap
│   └── package.json
├── package.json              # Root scripts
└── README.md
```

---

## API Overview

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/notes` | List notes (sort, filter, search, paginate) |
| `GET` | `/api/notes/search?q=` | Full-text search with snippets |
| `GET` | `/api/notes/:id` | Get single note |
| `GET` | `/api/notes/:id/backlinks` | Get notes that link to this one |
| `POST` | `/api/notes` | Create note |
| `PUT` | `/api/notes/:id` | Update note |
| `DELETE` | `/api/notes/:id` | Delete note |
| `PATCH` | `/api/notes/:id/star` | Toggle starred |
| `GET` | `/api/graph?tag=` | Graph nodes + edges |
| `GET` | `/api/tags` | List all tags with counts |
| `GET` | `/api/journal/today` | Get or create today's journal |
| `GET` | `/api/journal/streak` | Journal streak counter |
| `GET` | `/api/journal/heatmap` | Calendar heatmap days |
| `GET` | `/api/export/note/:id` | Export note as `.md` |
| `GET` | `/api/export/vault` | Export all notes as `.zip` |
| `POST` | `/api/export/import` | Import `.md` files |

---

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `⌘K` / `Ctrl+K` | Open command palette |
| `⌘N` / `Ctrl+N` | New note |
| `⌘G` / `Ctrl+G` | Open knowledge graph |
| `[[` | Insert wiki link (in editor) |
| `#` | Insert inline tag (in editor) |
| `/` | Block type menu (in editor) |

---

## License

MIT

---

<div align="center">
  <sub>Built by <a href="https://github.com/haportech">haportech</a></sub>
</div>

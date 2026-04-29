# Pipeline - Prospect & Lead Tracker

A lightweight CRM tool for tracking prospects, analytics signals, and hot leads.

## Setup

```bash
npm install
node server.js
```

Open http://localhost:3000. First run creates `data.json` with sample data and `users.json` with default credentials.

## Features

- **Prospect Tracker** - Pipeline counts, weeks-left indicators, to-add queue
- **Analytics & Intent** - Weekly signal tracking, ZoomInfo intent, heat scoring
- **Hot Leads** - Touchpoint tracker with TP1-TP4, channel/status tracking
- **Account Info** - Unified view per company with logo, notes, signal history

## Auth

Basic auth with SHA-256 hashed passwords. Edit `server.js` to change default credentials before first run.

## Data

All data stored in `data.json` on disk. Export/import backup available in the app footer.

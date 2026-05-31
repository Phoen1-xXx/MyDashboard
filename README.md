# Kanban

A private Next.js Kanban dashboard with local SQLite storage and local authentication for up to five users.

## Setup

```bash
npm install
ADMIN_EMAIL=admin@example.com ADMIN_PASSWORD='change-me-now' npm run db:seed
npm run dev
```

The app stores data in `data/kanban.sqlite` by default. To share it with a small team, run the app on one reachable private machine/server.

## Environment

- `KANBAN_DB_PATH`: optional SQLite file path.
- `SESSION_SECRET`: optional signing secret for session cookies.
- `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`: used by `npm run db:seed`.

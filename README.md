# Family Business Hub

Shared app for two separate family businesses — one login, one shell,
two independent modules. Modeled on a "VS Code with extensions" pattern:
a thin shell handles login/navigation, and each business is a
self-contained module that never touches the other's code or data.

## Modules

- **Balut ni Dodong** (`/balut`) — balut, penoy, eco², pastil, and
  drinks. Daily tally, batch/spoilage tracking, losses, capital fund.
  Cash-only, no utang.
- **SariLedger** (`/sari`) — sari-sari store inventory + utang
  (credit) ledger. Customers, transactions, partial/full payments.

## Stack

- Node.js + Express (backend, HTTPS via mkcert)
- Vanilla HTML/CSS/JS (frontend, no framework)
- MySQL, one database (`family_business_hub`), tables namespaced
  `balut_*` and `sari_*`; `users` table shared by both
- express-session + MySQL session store (cookie-based auth, bcrypt
  password hashing)
- PWA: installable via manifest + service worker (app-shell caching
  only — API responses always come from the network)

## First-time setup

1. Install dependencies:
   ```
   npm install
   ```

2. Set up HTTPS certs — see `certs/README.md` for the full mkcert walkthrough.

3. Copy `.env.example` to `.env` and fill in real values (DB
   credentials, session secret, cert paths).

4. Create the database:
   ```
   mysql -u root -p < database/schema.sql
   ```

5. Start the server:
   ```
   npm start
   ```
   or, for auto-restart on file changes during development:
   ```
   npm run dev
   ```

6. Visit `https://localhost:3443` (or your machine's LAN IP + port,
   e.g. `https://192.168.1.23:3443`, from your phone).

7. Register the first account — it's automatically made the `owner`.
   Every account after that defaults to `staff`.

## Folder structure

```
family-business-hub/
├── server/
│   ├── server.js              — entry point (HTTPS, sessions, routing)
│   ├── config.js              — reads .env, nothing else touches process.env
│   ├── middleware/
│   │   └── requireAuth.js     — session gate for protected routes
│   ├── routes/
│   │   ├── auth.js            — register / login / logout / session check
│   │   ├── balut.js           — balut module API (placeholder endpoints)
│   │   └── sari.js            — sari-sari module API (placeholder endpoints)
│   └── db/
│       ├── pool.js            — shared MySQL connection pool
│       ├── auth.queries.js    — users table queries
│       ├── balut.queries.js   — balut_* table queries (to be filled in)
│       └── sari.queries.js    — sari_* table queries (to be filled in)
├── public/
│   ├── login/                 — public login/register page
│   ├── shell/                 — business switcher (post-login landing)
│   ├── balut/                 — Balut ni Dodong module frontend
│   ├── sari/                  — SariLedger module frontend
│   ├── icons/                 — PWA icons (add icon-192.png, icon-512.png)
│   ├── manifest.json          — PWA manifest
│   └── service-worker.js      — caches app shell only, never /api/*
├── database/
│   └── schema.sql             — users table + namespaced placeholders
├── certs/
│   └── README.md              — mkcert setup walkthrough
├── .env.example
├── .gitignore
└── package.json
```

## What's real vs. placeholder right now

- **Real and working:** folder structure, Express server with HTTPS,
  session-based auth (register/login/logout), route protection,
  static file serving, PWA manifest + service worker.
- **Placeholder (next steps):** the actual `balut_*` and `sari_*`
  database tables, their query modules, their API endpoints, and both
  modules' real frontend UI (Daily Tally, Dashboard, History, Reports
  for balut; Inventory, Customers, Transactions, Utang for sari-sari).
- **Not yet added:** PWA icon image files (`public/icons/icon-192.png`,
  `icon-512.png`) — need actual artwork.

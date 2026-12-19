# Maventa

A calm, multi-user to-do list web app built by **ML Mavericks** for the ATF AI Challenge Kenya warm-up. Sign up, create lists, set due dates, and manage tasks across every browser and device.

| | |
| --- | --- |
| **Live app** | _TODO: add the URL after deploying_ |
| **Test account** | Given with the submission. Locally, `pnpm db:seed` creates `demo@example.com` with the `SEED_PASSWORD` from your `.env` (`DemoPass123!` in `.env.example`) |
| **API docs (local only)** | http://localhost:3000/api/docs |

---

## Contents

1. [Features](#features)
2. [Tech stack](#tech-stack)
3. [How it works](#how-it-works)
4. [Project structure](#project-structure)
5. [Running it locally](#running-it-locally)
6. [Scripts](#scripts)
7. [Environment variables](#environment-variables)
8. [API reference](#api-reference)
9. [Database and migrations](#database-and-migrations)
10. [Testing](#testing)
11. [Deploying](#deploying)
12. [Troubleshooting](#troubleshooting)
13. [Known issues](#known-issues)

---

## Features

**Landing & branding**
- Dedicated **Maventa** landing page (`/`) for signed-out visitors with a product preview and feature highlights.
- Custom Warm Savanna palette (terracotta & deep forest), matching SVG favicon, and Open Graph / Twitter link-preview metadata.
- Two-column split-screen **Log in** and **Create account** pages.
- **Privacy & Cookies** notice (`/privacy`) aligned with Kenya's Data Protection Act (2019), documenting the single strictly necessary `httpOnly` session cookie.

**Accounts**
- Sign up with an email and password. You're logged in straight away.
- Log in and log out.
- You stay logged in across page refreshes until you log out or 7 days pass. Each device has its own session, so logging in on your phone doesn't log out your laptop.
- Accessing a protected list while signed out redirects to the login page, then back to the page you wanted after logging in.
- Clear errors for empty fields, invalid emails, short passwords, wrong credentials and duplicate accounts.

**Lists**
- Create lists from the centered workspace panel, rename and delete lists with confirmation dialogs.
- Collapsible left sidebar on desktop (`Hide sidebar` / `Show lists`) with total open-task count badge.
- Completion progress bar under each list header.
- You see your own lists and nobody else's.

**Items**
- Add items, edit their text inline (or via the **Edit** button), tick them done/undo, and delete them.
- Explicit labeled action buttons (**Done**/**Undo**, **Edit**, **Due**/**Date**, **Delete**) so every control is clear at a glance.
- Done items are struck through and moved to a "Completed" section below the open ones.
- Filter items by **All**, **Open**, and **Done**.
- Clear all completed items from a list with a confirmation dialog.
- Set optional due dates (`YYYY-MM-DD`) on items, with overdue incomplete items highlighted in red and items due today highlighted in accent terracotta. Completed items are never shown as overdue.

**Quality**
- Works on phones (one screen at a time, with account/logout pinned to the bottom) and desktops (collapsible sidebar and main panel side by side).
- Light and dark mode follow your operating system setting by default, with a manual top-right theme toggle saved in `localStorage`.
- Touch targets are at least 44px. Every control works from the keyboard and has a screen-reader label.
- Ticking, editing and deleting update the screen instantly and undo themselves if the server fails.

**Security**
- Passwords are hashed with bcrypt and never stored in plain text.
- Every database query for lists and items is filtered by the logged-in user. Changing an id in the URL or API request gets a 404, and sending fields like `userId` gets a 400.
- The access token is kept only in memory. The session cookie is `httpOnly`, `SameSite=Strict`, and `Secure` in production.
- Login and sign-up are rate-limited.
- Secrets live in environment variables, never in the repo.

## Tech stack

| Layer | Technology | Why |
| --- | --- | --- |
| Language | TypeScript everywhere | One language for frontend and backend |
| Backend | [NestJS 11](https://nestjs.com) on Node.js | Structured modules, guards and validation |
| Validation | class-validator / class-transformer | Rejects bad input and unknown fields |
| Database | PostgreSQL ([Neon](https://neon.tech) in production) | Relational data (users → lists → items), free managed hosting |
| ORM and migrations | [Drizzle ORM](https://orm.drizzle.team) + drizzle-kit | Type-safe queries, plain SQL migration files |
| Auth | JWT access tokens (`@nestjs/jwt`), database-backed sessions, bcryptjs | No third-party auth service needed |
| Frontend | React 19 + [Vite](https://vite.dev) | Fast builds, simple single-page app |
| Routing | React Router | Landing page, protected routes, and redirects |
| Server state | TanStack Query | Caching, instant updates, rollback on error |
| Forms | react-hook-form + zod | Field-level validation messages |
| Styling | Tailwind CSS 4, Radix UI (dialog), lucide icons | Responsive layouts, accessible dialog, light/dark themes |
| Tests | Jest + Supertest | Unit tests and end-to-end API testing |
| Package manager | pnpm workspaces (root = API, `web/` = frontend) | One install and one lockfile for both |
| Hosting | One web service (Render or Railway) + Neon Postgres | One URL, one deploy |

## How it works

```mermaid
graph LR
  B[Browser] -->|"/ , /lists/..."| S[NestJS server]
  B -->|"/api/..."| S
  S -->|serves| W["React build (web/dist)"]
  S -->|SQL| D[(PostgreSQL)]
```

**One server, one URL.** The NestJS server serves the built React app and the API (everything under `/api`) from the same address. The browser only ever talks to one origin, so there's no CORS setup and the session cookie can be strict. In development, Vite runs the frontend on port 5173 and forwards `/api` to the API on port 3000, which behaves the same way.

**How login works:**
1. Logging in or signing up returns a short-lived **access token** (15 minutes) and sets a **session cookie** (7 days, `httpOnly`, so JavaScript can't read it). A matching row is created in the `sessions` table.
2. The frontend keeps the access token in memory and sends it as `Authorization: Bearer ...` on every API call.
3. When the page loads, or the access token expires, the frontend calls `POST /api/auth/refresh`. The browser sends the cookie automatically, and the server replies with a new access token.
4. Logging out deletes that device's session row and clears the cookie.

## Project structure

```text
atf-todo-app/
├── src/                      # Backend (NestJS)
│   ├── main.ts               # Startup: migrations, global pipes, Swagger, listen
│   ├── app.module.ts         # Wires modules, global guards, static frontend serving
│   ├── app.controller.ts     # GET /api/health
│   ├── auth/                 # Register, login, refresh, logout, password reset, sessions
│   │   ├── auth.service.ts
│   │   └── auth.service.spec.ts  # Authentication unit tests
│   ├── lists/                # Lists CRUD with open/total counts
│   ├── items/                # Items create/update/delete
│   ├── users/                # User lookups (shared)
│   ├── admin/                # Admin-only user management
│   ├── common/               # Guards (auth, roles), decorators, error filter, input trimming
│   ├── config/               # Environment variable checks at startup
│   └── db/
│       ├── schema.ts         # Tables: users, sessions, lists, items
│       ├── index.ts          # Database connection (node-postgres)
│       ├── migrate.ts        # Applies migrations (on startup, or `pnpm db:migrate`)
│       └── seed.ts           # Creates the demo account (`pnpm db:seed`)
├── drizzle/                  # Generated SQL migration files (committed)
├── test/                     # End-to-end API tests
├── web/                      # Frontend (React + Vite)
│   ├── index.html            # Title, favicon, Open Graph & Twitter link preview tags
│   ├── public/               # favicon.svg, og-image.svg
│   ├── vite.config.ts        # Dev server on :5173, proxies /api to :3000
│   └── src/
│       ├── main.tsx          # App entry: React Query, auth provider, toasts
│       ├── App.tsx           # Routes, landing/auth switch, login redirect guards
│       ├── index.css         # Tailwind and Maventa colour tokens (light/dark)
│       ├── lib/              # api.ts (fetch + token refresh), auth.tsx, queries.ts, types.ts
│       ├── routes/           # LandingPage, AuthPage, PrivacyPage, AppLayout, ListsIndex, ListPage
│       └── components/       # ItemRow, ConfirmDialog, ThemeToggle, shared UI pieces
├── docker-compose.yml        # Optional local Postgres
├── .env.example              # Template for your .env
└── pnpm-workspace.yaml       # Declares web/ as a workspace package
```

## Running it locally

### 1. Install the prerequisites

| Tool | Version | How to check / install |
| --- | --- | --- |
| Node.js | 20.12 or newer | `node -v`, or download from [nodejs.org](https://nodejs.org) |
| pnpm | 10 (pinned in `package.json`) | Run `corepack enable` once; Node then uses the right pnpm automatically |
| Git | any | `git --version` |
| PostgreSQL | 15+ | Use Neon (no install) **or** Docker. See step 4 |

### 2. Get the code and install dependencies

```bash
git clone https://github.com/JustTrying652/atf-todo-app.git
cd atf-todo-app
pnpm install
```

`pnpm install` at the root installs both the API and the frontend (`web/`), because they share one pnpm workspace.

### 3. Create your `.env`

```bash
cp .env.example .env
```

Open `.env` and set at least these two:

- `DATABASE_URL`: see step 4.
- `JWT_ACCESS_SECRET`: any long random string. Generate one with:
  ```bash
  node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
  ```

Never commit `.env`. It's already in `.gitignore`.

### 4. Get a database (pick one)

**Option A: Neon (nothing to install, recommended)**
1. Sign up free at [neon.tech](https://neon.tech) and create a project.
2. Create a branch called `dev`, so local testing never touches production data.
3. Copy the **pooled** connection string for the `dev` branch into `DATABASE_URL`. It looks like `postgresql://user:pass@ep-xxx-pooler.region.aws.neon.tech/neondb?sslmode=require`.

**Option B: Docker**
```bash
docker compose up -d
```

Then set `DATABASE_URL=postgresql://postgres@localhost:5432/todo`.

### 5. Create the tables and the demo account

```bash
pnpm db:seed
```

This applies all migrations from `drizzle/` and creates `demo@example.com` with two sample lists. The password is `SEED_PASSWORD` from your `.env` (`DemoPass123!` if you kept the example value). It's safe to run again: it resets the demo account's lists.

### 6. Run the app

You can run it in development mode (live reload) or production mode (like the deployed site).

**Development mode (two terminals):**

```bash
# Terminal 1: the API, restarts on file changes
pnpm start:dev
```

```bash
# Terminal 2: the frontend, updates instantly on file changes
pnpm dev:web
```

Then open:
- **App:** http://localhost:5173
- **API docs (Swagger):** http://localhost:3000/api/docs
- **Health check:** http://localhost:3000/api/health

Use the 5173 address for the app. Vite forwards API calls to port 3000 behind the scenes.

**Production mode (one process, like the live site):**

```bash
pnpm build        # builds web/ into web/dist, then the API into dist/
pnpm start:prod   # serves both on http://localhost:3000
```

Code changes need another `pnpm build` in this mode.

### Trying the API in Swagger

Swagger, at `/api/docs`, is an interactive page listing every endpoint. It's only enabled when `NODE_ENV` isn't `production`.
1. Open **Auth → POST /api/auth/login**, click **Try it out**, enter the demo email and password, and click **Execute**.
2. Copy the `accessToken` from the response.
3. Click **Authorize** at the top, paste the token, and confirm. You can now call the Lists and Items endpoints.

## Scripts

Run these from the repo root.

| Command | What it does |
| --- | --- |
| `pnpm start:dev` | API in watch mode on :3000 |
| `pnpm dev:web` | Frontend dev server on :5173 (proxies `/api` to :3000) |
| `pnpm build` | Builds frontend and backend |
| `pnpm build:api` | Builds only the API |
| `pnpm start:prod` | Runs the built app (API and frontend) on `PORT` |
| `pnpm db:seed` | Applies migrations and creates or resets the demo account |
| `pnpm db:migrate` | Applies pending migrations only |
| `pnpm db:generate` | Creates a new migration after you edit `src/db/schema.ts` |
| `pnpm db:studio` | Opens Drizzle Studio, a browser view of the database |
| `pnpm lint` | Lints and auto-fixes the backend |
| `pnpm --filter web typecheck` | Type-checks the frontend |
| `pnpm test` | Runs backend unit tests |
| `pnpm test:e2e` | Runs database-backed end-to-end API tests |
| `pnpm test:watch` | Runs unit tests in watch mode |
| `pnpm test:cov` | Runs unit tests with coverage |

## Environment variables

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `DATABASE_URL` | **Yes** | | Postgres connection string. On Neon use the pooled one |
| `JWT_ACCESS_SECRET` | **Yes** | | Secret for signing access tokens. At least 32 characters in production |
| `JWT_ACCESS_EXPIRES_IN` | No | `15m` | Access token lifetime |
| `PORT` | No | `3000` | Port the server listens on (hosts set this for you) |
| `NODE_ENV` | No | | `production` turns on secure cookies and hides Swagger |
| `APP_URL` | No | `http://localhost:3000` | Public URL, used in password reset links |
| `RESEND_API_KEY` | No | | Sends reset emails via [Resend](https://resend.com). Without it, reset links are printed to the server log |
| `EMAIL_FROM` | No | `onboarding@resend.dev` | Sender address for emails |
| `MIGRATE_ON_START` | No | `true` | Apply pending migrations when the server starts |
| `DATABASE_POOL_MAX` | No | `10` | Maximum database connections |
| `SEED_EMAIL` | No | `demo@example.com` | Demo account email for `pnpm db:seed` |
| `SEED_PASSWORD` | For `db:seed` | | Demo account password. No default, so production never gets a password that's published in this repo |

## API reference

Base path is `/api`. Every route needs `Authorization: Bearer <accessToken>`, except the public auth routes and the health check.

| Method | Path | Body | Returns |
| --- | --- | --- | --- |
| POST | `/auth/register` | `{ email, password, name? }` | `201 { accessToken, user }` and sets the session cookie |
| POST | `/auth/login` | `{ email, password }` | `200 { accessToken, user }` and sets the session cookie |
| POST | `/auth/refresh` | (cookie) | `200 { accessToken, user }`, or `401` if not logged in |
| POST | `/auth/logout` | (cookie) | `200`, ends this device's session |
| GET | `/auth/me` | | Current user |
| POST | `/auth/forgot-password` | `{ email }` | Always `200` (doesn't reveal whether the email exists) |
| POST | `/auth/reset-password` | `{ token, password }` | `200`, signs out all devices |
| GET | `/lists` | | `[{ id, name, openCount, totalCount, createdAt, updatedAt }]` |
| POST | `/lists` | `{ name }` | The new list |
| GET | `/lists/:id` | | The list with `items: [...]` |
| PATCH | `/lists/:id` | `{ name }` | The renamed list |
| DELETE | `/lists/:id` | | `200`, deletes the list and its items |
| POST | `/lists/:listId/items` | `{ text, dueDate? }` | The new item |
| PATCH | `/items/:id` | `{ text?, done?, dueDate? }` | The updated item |
| DELETE | `/items/:id` | | `200` |
| GET | `/health` | | `{ status: "ok" }` (also checks the database) |

**Errors** always look like `{ "statusCode": 400, "message": "..." }`. For validation errors, `message` is an array of strings. Common codes:
- `400`: invalid input or unknown fields
- `401`: not logged in, or the token expired
- `403`: not allowed (admin routes)
- `404`: not found, including other users' lists and items
- `409`: duplicate account
- `429`: too many attempts

## Database and migrations

**Tables** (defined in `src/db/schema.ts`):
- `users`: email (unique), password hash, name, role
- `sessions`: one row per logged-in device, storing a hash of the cookie token and an expiry
- `lists`: belongs to a user
- `items`: belongs to a list, with `text`, `done`, and nullable `due_date` (migration `0001_lively_morg.sql`)

Deleting a user deletes their lists, items and sessions. Deleting a list deletes its items.

**Changing the schema:**
1. Edit `src/db/schema.ts`.
2. Run `pnpm db:generate`. This creates a new SQL file in `drizzle/`, such as `0001_lively_morg.sql`. Read it to check it does what you expect.
3. Commit the SQL file with your code.
4. It's applied automatically the next time the server starts, both locally and on deploy. You can also run `pnpm db:migrate` yourself.

Don't use `drizzle-kit push`. Mixing push with migrations leaves the databases out of step.

## Testing

The project uses Jest for unit tests and Jest + Supertest for end-to-end (E2E) API tests.

### Unit tests

Run:

```bash
pnpm test
```

The unit tests focus on individual services with dependencies mocked, so they do not require a live database connection.

Current coverage includes the AuthService:

- User registration and session creation.
- Duplicate email rejection.
- Successful login and incorrect password rejection.
- Invalid refresh sessions.
- Logout and session revocation.
- Invalid password-reset tokens.
- Successful password reset and revocation of existing sessions.

### End-to-end tests

Run:

```bash
pnpm test:e2e
```

E2E tests start the application and exercise its API against a real PostgreSQL database. The test setup loads environment variables from `.env`.

The suite verifies:

- Sign-up and login validation.
- Duplicate accounts and incorrect credentials.
- Session restoration after a page refresh.
- Multiple devices staying signed in.
- List and item creation, editing, completion and deletion.
- Open-item counts.
- Rejection of fields the client may not set.
- Cross-user data isolation.
- Malformed IDs and logout.

**Important:** Use a separate development or throwaway database for E2E tests. The suite creates real test users and records. Never run it against production data.

### Production build

Run:

```bash
pnpm build
```

This type-checks and builds the frontend, then compiles the NestJS backend.

## Deploying

The app deploys as **one web service** plus a **Neon database**.

**1. Database (once)**
- Create a Neon project. The `main` branch is production.
- Copy its **pooled** connection string. Use a fresh database: the first migration expects empty tables.

**2. Web service (Render or Railway)**
- Create a new web service from this GitHub repo with these settings:
  | Setting | Value |
  | --- | --- |
  | Build command | `corepack enable && pnpm install --frozen-lockfile --prod=false && pnpm build` |
  | Start command | `pnpm start:prod` |
  | Health check path | `/api/health` |
  | Node version | 20.12+ (22 recommended) |
- Set environment variables: `DATABASE_URL`, `JWT_ACCESS_SECRET` (a new random value, not your local one), `NODE_ENV=production`, and `APP_URL` (the service's public URL).
- `--prod=false` matters. With `NODE_ENV=production`, pnpm would otherwise skip the build tools and the build would fail.

**3. First deploy**
- On startup the server creates the tables automatically.
- Create the judges' test account once, from your machine, with a password of your choice:
  ```bash
  DATABASE_URL="<production connection string>" SEED_EMAIL="judge@example.com" SEED_PASSWORD="<choose one>" pnpm db:seed
  ```

**Later deploys:** push to `main`. Data is kept between deploys, and any new migrations run on startup.

**Free-tier notes:**
- Render's free plan sleeps after 15 minutes idle, so the first visit takes about a minute. Use Railway or a paid Render plan during judging.
- Neon's free database suspends when idle, but wakes in under a second.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `DATABASE_URL is not set` | Create `.env` from `.env.example` (step 3) and run commands from the repo root |
| `Missing environment variables: JWT_ACCESS_SECRET` | Add it to `.env` (step 3) |
| `type "user_role" already exists` on startup | The database has tables from the old version. Use a fresh Neon database or branch |
| `EADDRINUSE: address already in use :3000` | Something else is using port 3000. Stop it, or set `PORT=3001` in `.env` (in dev, also change the proxy target in `web/vite.config.ts`) |
| App at :5173 shows "Can't reach the server" | The API isn't running. Start `pnpm start:dev` in another terminal |
| `pnpm: command not found` | Run `corepack enable`, then open a new terminal |
| Logged out on every refresh in production | Make sure the site is served over HTTPS (the cookie is `Secure`) and the frontend and API are on the same domain |
| Blank or outdated page at :3000 in dev mode | Expected. In dev, use :5173. Port 3000 serves whatever was last built into `web/dist` by `pnpm build` |

## Known issues

- Password reset works in the API but has no screen in the app yet. Emails only reach real inboxes after a sending domain is verified in Resend.
- Automated backend unit and E2E tests are available. Automated frontend tests and a CI pipeline are not yet configured.
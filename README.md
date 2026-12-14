# ATF Warm-Up: To-Do List App

Team ML Mavericks. ATF AI Challenge warm-up exercise.
Deadline: Wed 16 Dec 2026, 14:35 UTC (17:35 Kenya). Internal target: submit by 10:00 Kenya time on Wed.


## Test account

| Email | Password |
|---|---|
| <test email> | <test password> |

Contains several lists with a mix of done and open items.

## Stack

Next.js (App Router, TypeScript, Tailwind), Supabase (Auth and Postgres),
hosted on Vercel. All data is stored on the server.

## Team and roles (proposed, confirm in the call)

| Person | GitHub | Area |
|---|---|---|
| 1 | JustTrying652 | Authentication, project setup, deployment, merging |
| 2 | BYTECODENINJA | Data and security |
| 3 | Stmakori | Lists |
| 4 | Dennismk21 | Items |
| 5 | RizikiLily | QA, test account, README, demo video |

### Person 1: Authentication, setup and deployment
- [ ] Create the Supabase project and invite the team.
- [ ] Create the Vercel project from this repo and add environment variables. Deploy the starter page first.
- [ ] Sign up, log in, log out with email and password
- [ ] Session persists across refresh
- [ ] Middleware sends signed-out visitors to /login
- [ ] Clear errors: wrong credentials, duplicate account, empty fields

### Person 2: Data and security
- [ ] `supabase/schema.sql`: `lists(id, user_id, name, created_at)` and `items(id, list_id, user_id, text, done, created_at)`. Push this FIRST so others can build on it.
- [ ] Row-level security on both tables: users can only select, insert, update and delete rows where `user_id = auth.uid()`
- [ ] Supabase client helpers in `src/lib/supabase/` (browser and server)
- [ ] Test with two accounts, including opening the other user's list URL

### Person 3: Lists
- [ ] /lists page: show only my lists, each with its open-item count
- [ ] Create a list with a name, rename a list
- [ ] Delete a list with an in-page confirmation modal (no browser confirm())

### Person 4: Items
- [ ] /lists/[id] page: add, edit, delete an item
- [ ] Mark done and not done, done items visibly different
- [ ] Empty and loading states, open count updates immediately

### Person 5: QA, test account, docs
- [ ] `docs/TEST_PLAN.md` built from the brief's requirements, with a two-account isolation test
- [ ] Test on a phone and a desktop browser against the LIVE url
- [ ] Create the test account with lists and a mix of done and open items
- [ ] Finish this README (stack, local run, known issues). Record the optional demo video.

## Build order

1. Person 1 deploys the starter page and shares the Supabase keys privately.
2. Persons 1 and 2 build auth and schema in parallel.
3. Persons 3 and 4 start their UI with placeholder data, then connect it once the schema is merged.
4. Person 5 tests as features land. Fix bugs, then stretch goals only if everything works on the live URL.
5. Submit.

## How we work

- Branch from `main`: `feat/<area>-<short-name>`
- Small pull requests, one review each, then merge. Pull `main` before starting new work.
- Only edit files in your own area. Tell the owner if you need a change elsewhere.
- Never commit secrets. Use `.env.local` locally and Vercel environment variables when deployed.
- Share Supabase keys in a private message, never in issues or pull requests.

## Run it locally

1. Install Node.js (LTS) and Git.
2. `git clone <repo URL>` then `cd atf-todo-app`
3. `npm install`
4. Copy `.env.example` to `.env.local` and fill in the Supabase values.
5. `npm run dev`, then open http://localhost:3000

## Submission checklist

- [ ] Public HTTPS URL works
- [ ] Public repository, no secrets in it
- [ ] README complete
- [ ] Test account works on the live URL
- [ ] Every requirement in the brief works on the LIVE URL

## Known issues

- <list honestly, or "None known">
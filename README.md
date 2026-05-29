# Padea Operations — Catering (order → delivery)

A system that runs Padea's weekly catering process end-to-end: it turns each
session's enrolled roster into the **right** boxed-meal order (dietary-safe and
varied for taste), emails it to the correct caterer with the delivery details
the driver needs, and captures feedback that feeds back into meal selection and
caterer-quality tracking — removing the program coordinator from the weekly
bottleneck.

The goal isn't "meals get ordered and delivered." It's **student satisfaction →
retention → revenue**, with caterer quality actively managed over time.

---

## Tech stack

| Layer | Choice |
|------|--------|
| App / UI | **Nuxt 4** (SPA mode) + **Tailwind CSS** |
| API | Nuxt/Nitro server routes |
| Data | **PostgreSQL** via **Prisma 7** (pg driver adapter) |
| Auth | Cookie session (h3) + bcrypt, role-based page/API permissions |
| Deploy | **Docker** (multi-stage) + docker-compose (app + Postgres) |

---

## Quick start

### Option A — Docker (everything, one command)

```bash
docker compose up --build
```

This starts Postgres, applies migrations, seeds the database from the resource
files, and serves the app at **http://localhost:3000**.

### Option B — Local dev

Prerequisites: Node 20+, and a Postgres (the compose file can provide one).

```bash
# 1. Start Postgres only
docker compose up -d db

# 2. Install deps + generate the Prisma client
npm install

# 3. Create the schema and seed from the resource files
npx prisma migrate dev
npx prisma db seed   # if not already run by migrate

# 4. Run the app
npm run dev          # http://localhost:3000
```

Environment (`.env`, see `.env.example`):

```
DATABASE_URL="postgresql://padea:padea@localhost:5432/padea?schema=public"
NUXT_SESSION_PASSWORD="a-long-random-string-min-32-chars"
```

### Demo accounts (password `padea1234`)

| Email | Role | Access |
|-------|------|--------|
| admin@padea.com.au | Administrator | Everything |
| coordinator@padea.com.au | Coordinator | All operational pages, no user/role admin |
| viewer@padea.com.au | Viewer | Read-only |

---

## Using it

1. **Sign in** and land on the **Dashboard** (meals/week, caterer quality,
   dietary mix, weekly schedule).
2. Go to **Orders**, pick the *week of* (a Monday) and click **Generate
   orders**. The engine builds one order per session:
   - excludes opt-outs and any year levels cancelled by an exclusion,
   - picks dietary-safe, varied meals and quantities,
   - prices it (GST-normalised), and
   - checks each caterer's weekly minimum (MOQ).
3. Click **View** on an order to see the line items and the **ready-to-send
   email** (correct To/Cc, delivery window, location, manager mobile). Click
   **Mark as sent**.
4. **Feedback** captures meal ratings; higher-rated meals are then preferred by
   the selection engine, and caterer quality trends surface on the dashboard.
5. **Caterers / Menus / Sessions / Students** are management/reference views.
   **Users / Roles** manage accounts and page/API access.

---

## How the messy data was modelled (key decisions)

The resources were deliberately messy. The cleaning/modelling decisions — the
heart of the task — are:

- **Day-of-week is the schedule key, not the `date` column.** Every row's date
  disagreed with its weekday label, so dates are treated as stale. The single
  sample date is kept only to link the provided exclusion/absence records.
- **Opt-out overrides everything.** 7 students opted out (one also lists other
  diets); they are never ordered a meal and are excluded from paid quantity.
- **Two dietary vocabularies are reconciled.** Free-text student terms (Halal,
  No Beef, No Red Meat, No Seafood, …) are normalised to canonical tags; menu
  items carry explicit attributes (GF/DF/NF/VO from the menu, plus
  protein/allergen contents inferred from dish names). *Halal = non-pork* per
  the menu rule; *VO = a vegetarian option can be supplied*.
- **MOQ is per caterer, per week, across all their schools**, and scales with
  the number of distinct menu items — checked at the aggregated caterer-week
  level, not per session.
- **Pricing is normalised** (GST inclusive vs exclusive; three delivery-fee
  models) so true cost is comparable.
- **"Serves" vs "Able to serve"** is modelled as current-vs-capability, the
  lever for switching caterers when quality declines.
- **Email routing rules**: order goes to the primary contact; chefs are CC'd
  **only if they want to be** (one explicitly doesn't).
- **Exclusions** cancel a session fully or **partially by year level** (order
  only the remaining levels). **Absences** are historical and intentionally do
  **not** reduce orders (enrolment is per-term; absences aren't known ahead).

### Known simplifications / curation risks
- Protein contents for menu items without explicit tags are **inferred from
  dish names** — a reviewer should confirm them with caterers.
- Session **room** is missing from the source data (only building); surfaced as
  a gap rather than invented.
- Exclusions are applied to the generated week to demonstrate the behaviour
  (in production they'd match by date/occurrence).

---

## Project layout

```
prisma/
  schema.prisma        # data model (commented)
  seed.ts              # ingests xlsx + curated PDF data, applies cleaning rules
  seed-data.ts         # transcribed menus/contacts/MOQ/exclusions + dietary map
server/
  utils/               # prisma client, auth/RBAC, dietary matching, pricing,
                       # ordering engine, email composer, dates
  api/                 # REST endpoints (auth, dashboard, orders, …)
app/
  layouts/             # collapsible maroon shell + auth layout
  pages/               # dashboard, orders, sessions, students, caterers,
                       # menus, feedback, users, roles, login
  components/          # sidebar, cards, badges
docs/PROCESS-FLOW.md   # order→delivery flowchart
```

## Useful scripts

```bash
npm run dev            # dev server
npm run build          # production build
npm run db:seed        # re-seed (idempotent: wipes + reloads)
npm run db:reset       # drop, re-migrate and re-seed
```

See **docs/PROCESS-FLOW.md** for the order-to-delivery flowchart.

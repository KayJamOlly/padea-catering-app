# Process flow — order to delivery

How the solution executes the catering process: **who or what** does each step,
**where data lives**, and **how it flows** between steps.

> **Interactive diagram:** open `canvases/catering-process-flow.canvas.tsx` in
> Cursor to view the live flowchart beside the chat.

---

## High-level flow (five phases)

```mermaid
flowchart LR
    subgraph P1["① Ingest"]
        A[Resource files]
        B[seed.ts]
        C[(PostgreSQL)]
        A --> B --> C
    end

    subgraph P2["② Master data"]
        D[Coordinator\nSchools · Sessions ·\nStudents · Caterers · Menus]
        D <--> C
    end

    subgraph P3["③ Weekly orders"]
        E[Generate orders]
        F{{Ordering engine}}
        G[Orders + lines]
        C --> F
        E --> F --> G --> C
    end

    subgraph P4["④ Send & deliver"]
        H[Review & email]
        I[[Caterer]]
        J[Driver + manager]
        G --> H --> I --> J
    end

    subgraph P5["⑤ Feedback loop"]
        K[Ratings]
        K --> C
        C -.->|avg rating| F
        J --> K
    end
```

---

## Swimlane flowchart (actors)

```mermaid
flowchart TB
    subgraph SYS["System"]
        S1[seed.ts — normalise & load resources]
        S2[Ordering engine — eligibility, dietary match,\nmeal selection, pricing, MOQ]
        S3[Email composer — To/Cc, delivery details]
    end

    subgraph DB["PostgreSQL (Prisma)"]
        D1[(Schools · Sessions · Students)]
        D2[(Caterers · Menus · MOQ · Contacts)]
        D3[(Orders · OrderLines)]
        D4[(MealFeedback)]
    end

    subgraph COORD["Program coordinator"]
        C1[Manage master data]
        C2[Pick week of · Generate orders]
        C3[Review MOQ & special-diet flags]
        C4[Mark order as sent]
    end

    subgraph CAT["Caterer & driver"]
        K1[Cook boxed meals]
        K2[Deliver 5–10 min before dinner]
    end

    subgraph MGR["On-site manager"]
        M1[Receive delivery · set up meals]
        M2[Log meal feedback]
    end

  %% Ingest
    R[Resource files\nxlsx + PDFs] --> S1
    S1 --> D1 & D2

  %% Master data
    C1 <-->|CRUD APIs| D1 & D2

  %% Weekly generation
    C2 -->|POST /api/orders/generate| S2
    D1 & D2 --> S2
    D4 -.->|historical ratings| S2
    S2 -->|upsert Order + lines| D3
    D3 --> C3
    C3 --> S3
    S3 --> C4
    C4 -->|status SENT| D3
    C4 --> K1

  %% Delivery
    K1 --> K2
    K2 --> M1
    K2 -.->|confirm / late / find room| M1

  %% Feedback loop
    M2 -->|POST /api/feedback| D4
    D4 -.->|raises selection score| S2
    D4 -.->|caterer quality trend| C1
```

---

## Weekly order generation (detail)

What happens when the coordinator clicks **Generate orders**:

```mermaid
flowchart TD
    START([Coordinator: week of + Generate]) --> LOAD[Load all sessions from DB]

    LOAD --> LOOP{For each session}

    LOOP --> ELIG[Build eligible roster\n− opt-outs\n− year levels in exclusion]
    ELIG --> CANCEL{Full exclusion?}
    CANCEL -->|yes| ZERO[Order status CANCELLED\n0 meals]
    CANCEL -->|no| MATCH[For each student:\nmenu items safe for ALL dietary tags]
    MATCH --> PICK[Greedy set-cover:\npick few meals, prefer high ratings]
    PICK --> UNMATCH{Any unmatched?}
    UNMATCH -->|yes| FLAG[Note on order:\nN need special meal]
    UNMATCH -->|no| QTY[Assign quantities\n1 box per student]
    FLAG --> QTY
    QTY --> PRICE[Price: GST-normalised +\ndelivery model]
    PRICE --> SAVE[Upsert Order + OrderLines]
    ZERO --> SAVE

    SAVE --> LOOP
    LOOP -->|done| MOQ[Aggregate per caterer/week\nCheck MOQ tier]
    MOQ --> DONE([Show summary:\nmeals, sessions, MOQ, unmatched])
```

| Engine input (from DB) | Engine output (to DB) |
|------------------------|------------------------|
| Session roster + dietary tags | `Order` (status, totals, notes) |
| Caterer menu items + attributes | `OrderLine` (menuItemId, quantity, unitPrice) |
| Session exclusions | Caterer-week MOQ pass/fail (UI only) |
| `MealFeedback` averages | — |

---

## Who / what does each step

| Step | Actor | System action |
|------|-------|---------------|
| Ingest source data | **System** (one-off) | `seed.ts` normalises dietary text, loads schools/sessions/students/caterers/menus/exclusions |
| Maintain schools, sessions, students, caterers, menus | **Coordinator** | UI pages → REST APIs → PostgreSQL |
| Trigger weekly run | **Coordinator** | Orders page: pick Monday, **Generate orders** |
| Build each order | **Ordering engine** | Eligibility → dietary match → meal/qty selection → pricing → MOQ check |
| Review draft | **Coordinator** | Confirms MOQ met, handles unmatched dietary cases |
| Send order | **Coordinator** → **Caterer** | View email draft (To/Cc, location, manager mobile); **Mark as sent** |
| Cook & deliver | **Caterer** + driver | Arrive 5–10 min before dinner; may call manager |
| Set up meals | **On-site manager** | Uses building + manager contact from order email |
| Capture feedback | **Manager** / student | Feedback page → ratings stored in DB |
| Improve next week | **System** (loop) | Higher-rated items preferred; dashboard shows caterer quality → switch via *able to serve* |

---

## Data flow summary

| From | To | What moves |
|------|-----|------------|
| Resource files | PostgreSQL | Cleaned master data via `seed.ts` |
| Coordinator UI | PostgreSQL | Ongoing CRUD (schools, sessions, students, caterers, menu items) |
| PostgreSQL | Ordering engine | Rosters, menus, exclusions, feedback averages |
| Ordering engine | PostgreSQL | `Order` + `OrderLine` for the target week |
| PostgreSQL | Email draft | Lines, contacts, session location, manager mobile |
| Coordinator | Caterer | Order email (composed in app; sent manually in MVP) |
| Manager / student | PostgreSQL | `MealFeedback` (rating, comment, menu item) |
| PostgreSQL | Ordering engine | Feedback closes the loop on meal selection |

---

## Order status lifecycle

```mermaid
stateDiagram-v2
    [*] --> DRAFT: legacy
    [*] --> PROPOSED: Generate orders
    PROPOSED --> SENT: Mark as sent
    SENT --> CONFIRMED: caterer confirms (manual)
    CONFIRMED --> DELIVERED: delivery day (manual)
    PROPOSED --> CANCELLED: full exclusion
    SENT --> CANCELLED: rare cancel
```

In the current MVP, **Mark as sent** is the main coordinator action after review;
later statuses can be tracked manually as the process matures.

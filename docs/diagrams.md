# JobLens — Architecture & Flow Diagrams

These diagrams document the JobLens admin console: its architecture, database, ingestion pipeline, authentication, frontend structure, and core user flows. All diagrams use [Mermaid](https://mermaid.js.org/) and render automatically in GitHub, GitLab, VS Code, Obsidian, and similar Markdown viewers.

## 1. System Architecture

```mermaid
flowchart LR
  subgraph Client["Browser"]
    UI["React 18 SPA"]
    CTX["Contexts: Auth, Theme, Bookmarks"]
    LS["localStorage: JWT token + theme"]
  end

  subgraph Hosting["Vercel"]
    CDN["Static CDN<br/>dist/"]
    FN["Serverless Function<br/>api/index.js"]
  end

  subgraph Backend["Express API: server/index.js"]
    AUTH["Auth routes<br/>/api/auth/*"]
    JOBS["Jobs routes<br/>/api/jobs*"]
    OV["Overview route<br/>/api/overview"]
    BOOK["Bookmark routes<br/>/api/bookmarks*"]
    DATA["Dataset route<br/>/api/dataset"]
  end

  DB[("MongoDB Atlas<br/>database: joblens")]
  JSON["new_job_listings.json"]
  IMP["server/import.js"]

  JSON --> IMP
  IMP -->|normalize, dedupe, insert| DB

  UI -->|fetch /api/*| FN
  UI --> CTX
  CTX <--> LS
  CDN --> UI
  FN --> AUTH
  FN --> JOBS
  FN --> OV
  FN --> BOOK
  FN --> DATA

  AUTH --> DB
  JOBS --> DB
  OV --> DB
  BOOK --> DB
  DATA --> DB
```

## 2. Deployment & Request Routing

```mermaid
flowchart LR
  Dev["Developer push"] --> Repo["GitHub repository"]
  Repo --> Vercel["Vercel project"]
  Vercel --> Build["npm run build"]
  Build --> Dist["Static assets<br/>dist/"]
  Vercel --> Func["/api/index.js<br/>serverless function"]

  Func --> Express["Express app<br/>server/index.js"]
  Express --> Mongo[("MongoDB Atlas")]

  Browser["Browser"] -->|GET /| Dist
  Browser -->|GET /api/*| Func

  Vercel --> Rewrite["vercel.json rewrite<br/>/api/(.*) -> /api/index"]
```

## 3. Database Schema

```mermaid
erDiagram
  JOB {
    ObjectId _id PK
    string title
    string company
    string location
    string job_url UK
    string apply_link
    date posted_at
    number posted_hours
    string posted_date_approx
    string matched_searches "array of track names"
    mixed positions_by_search "map of track -> rank"
    string city
    string region
    string search_keyword
    string data_source
    string listing_type
    number order
    date createdAt
    date updatedAt
  }

  BOOKMARK {
    ObjectId _id PK
    string user "admin email"
    ObjectId job_id FK
    string job_url
    date createdAt
    date updatedAt
  }

  DATASET {
    ObjectId _id PK
    string key UK "default"
    string collected_at
    string collected_date
    mixed filters
    string source_reference
    string posting_time_note
    string source_file
    number result_count
    string scope_note
    string searches "array of search metadata"
    date seeded_at
  }

  JOB ||--o{ BOOKMARK : "bookmarked as"
```

## 4. Ingestion Pipeline (`npm run import`)

```mermaid
flowchart TD
  A["new_job_listings.json"] --> B["readSource()"]
  B --> C["normalizeListing()"]
  C --> D{"Valid posted_at,<br/>posted_date,<br/>posted_date_approx?"}
  D -->|No| E["Skip invalid row"]
  D -->|Yes| F["Deduplicate by job_url<br/>within the file"]
  F --> G["Find existing job URLs<br/>in MongoDB"]
  G --> H["Keep only new listings"]
  H --> I["Assign negative order<br/>newest listings first"]
  I --> J["Job.insertMany()"]
  J --> K["Update Dataset key=default<br/>merge searches and counts"]
  K --> L[("MongoDB joblens")]
  J --> L
  E --> END["Log skipped count"]
  K --> END2["Log inserted count and totals"]
```

## 5. Authentication Flow

```mermaid
sequenceDiagram
  actor U as User
  participant R as React App
  participant A as Express API
  participant M as MongoDB

  U->>R: Enter email and password
  R->>A: POST /api/auth/login
  A->>A: Check email against ADMIN_EMAILS
  A->>A: Compare password with ADMIN_PASSWORD
  A-->>R: JWT token (12h) + user profile
  R->>R: Store token in localStorage
  R->>A: GET /api/auth/me with Bearer token
  A-->>R: Current user
  Note over R,A: All subsequent data requests include Bearer token
  A-->>R: 401 Unauthorized
  R->>R: Clear token and dispatch joblens:unauthorized
  R->>R: Redirect to Login screen
```

## 6. Frontend Component Tree

```mermaid
flowchart TD
  App["App.jsx"] --> ThemeProvider["ThemeProvider"]
  ThemeProvider --> AuthProvider["AuthProvider"]
  AuthProvider --> Gate{"Authenticated?"}
  Gate -->|No| Login["Login.jsx"]
  Gate -->|Yes| BookmarkProvider["BookmarkProvider"]
  BookmarkProvider --> Shell["Shell.jsx"]

  Shell --> Sidebar["Sidebar navigation"]
  Shell --> Topbar["Topbar<br/>search, ThemeSwitch, refresh"]
  Shell --> Pages["Active page"]
  Shell --> JobDrawer["JobDrawer.jsx"]
  Shell --> Footer["Footer status"]

  Pages --> Overview["Overview.jsx"]
  Pages --> Jobs["Jobs.jsx"]
  Pages --> Analytics["Analytics.jsx"]
  Pages --> Dataset["Dataset.jsx"]

  Overview --> JobCard["JobCard.jsx"]
  Jobs --> JobCard
  Overview --> BarList["BarList / Donut / ColumnChart"]
  Analytics --> Charts["Charts and breakdowns"]

  JobCard --> BookmarkHook["useBookmarks()"]
  JobDrawer --> BookmarkHook
  Shell --> ThemeHook["useTheme()"]
  Shell --> AuthHook["useAuth()"]
```

## 7. Jobs Search & Bookmark Flow

```mermaid
sequenceDiagram
  actor U as User
  participant J as Jobs page
  participant B as BookmarkContext
  participant A as Express API
  participant M as MongoDB

  U->>J: Enter search, location, sort, or Saved filter
  J->>A: GET /api/jobs?q=&location=&sort=&page=&bookmarked=
  A->>M: Job.find(query)
  M-->>A: Matching jobs and facets
  A-->>J: items, total, pages, facets
  J-->>U: Render job cards / table

  U->>J: Click bookmark icon
  J->>B: toggle(job)
  B->>B: Optimistic update of bookmark ID set

  alt Job not yet saved
    B->>A: POST /api/bookmarks/:id
    A->>M: Upsert Bookmark for user and job_id
  else Job already saved
    B->>A: DELETE /api/bookmarks/:id
    A->>M: Delete Bookmark for user and job_id
  end

  A-->>B: Success
  B-->>J: Increment version to refresh saved filter
```

## 8. Overview Role Categorization

```mermaid
flowchart LR
  Jobs["Jobs collection"] --> Fetch["GET /api/overview"]
  Fetch --> Fields["Select title + matched_searches"]
  Fields --> Classify["classifyJobRole()<br/>server/roles.js"]
  Classify --> Rules["Priority keyword rules"]
  Rules --> Roles["10 role categories<br/>Software, Data, AI/ML, Cloud, QA, etc."]
  Roles --> Bar["roleCounts -> BarList"]
  Fetch --> Stats["Stats: total, companies,<br/>search tracks, multi-track, freshness"]
  Fetch --> Locations["locationCounts"]
  Fetch --> Buckets["postedBuckets"]
  Fetch --> Primary["primarySearchCounts"]
  Fetch --> Recent["recent listings -> JobCard"]
```

## Diagram Files

- This file: `docs/diagrams.md`
- Brand asset: `docs/banner.svg`
- UI screenshots: `docs/screenshots/`

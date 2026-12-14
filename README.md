# Contract Tracker

**End-to-end freelance contract, milestone deliverable, approval, and payment tracking platform built with the MERN stack.**

[![CI](https://github.com/your-username/contract-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/your-username/contract-tracker/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-indigo.svg)](./LICENSE)

> **Live Demo:** `https://your-vercel-app.vercel.app` *(placeholder — deploy and update after setup)*

---

## Why This Project

Freelance engagements frequently break down over scattered scope agreements, unversioned deliverable links in chat threads, unclear revision expectations, and manual payment tracking in spreadsheets.

**Contract Tracker** unifies the entire contract lifecycle in one structured workflow: freelancers draft milestone-backed contracts whose breakdown must match the contract total to the exact paisa, clients review and approve terms before work starts, deliverables are organized by revision round, and every transition writes to an append-only audit trail with targeted in-app notifications.

---

## Features

### Freelancer Capabilities
- Create draft contracts, edit terms, and manage ordered milestones (add, edit, delete, reorder) with live integer-paise budget reconciliation.
- Send contracts to registered or unregistered client emails (clients are auto-linked if/when they register).
- Start milestones sequentially, upload deliverable files (`.pdf`, `.png`, `.jpg`, `.jpeg`, `.webp`, `.zip`, `.doc`, `.docx`, `.txt`, `.md` up to 10 MB) or `http`/`https` links, delete current-round submissions, and submit for approval.
- Resume work after revision requests with clear client feedback and preserved round history.
- View real-time earnings, awaiting payment, in-progress value, upcoming deadlines, and overdue alerts on the dashboard.

### Client Capabilities
- Review pending contract offers and accept or reject with an optional reason.
- Inspect deliverables grouped by revision round from the milestone timeline.
- Approve submitted milestones or request revisions with detailed notes (minimum 5 characters).
- Record payments with optional payment references; marking the final milestone paid automatically completes the contract.
- View pending approvals queue, total payable vs. paid amounts, upcoming deadlines, and activity history.

### System, Workflow & Security
- **Authentication**: Short-lived JWT access token stored strictly in React memory paired with a rotating `httpOnly` refresh cookie (`jti`-uniqueness prevents token replay).
- **Server-Side RBAC & Isolation**: Role middleware (`authorizeRoles`), participant verification (`loadContract`), and `404` responses for non-participants and client draft access so resource existence is never leaked.
- **Atomic State Machines**: Explicit contract and milestone state machines enforced on the backend using atomic `findOneAndUpdate` queries to prevent concurrent double-approvals.
- **Auditability & Notifications**: Append-only `ActivityLog` schema hooks block updates/deletes; `eventService` dispatches role-appropriate in-app notifications while never notifying actors of their own actions.

---

## Screenshots

> Add screenshots to `docs/screenshots/` after running the app with seeded demo data.

| View | Preview | Description |
|---|---|---|
| **Dashboard** | `docs/screenshots/dashboard.png` | Role-based KPIs, upcoming/overdue deadlines, pending approvals, and recent activity feed. |
| **Contract Builder** | `docs/screenshots/contract-builder.png` | Two-column draft editor with milestone ordering, paise-exact remaining indicator, and send guard. |
| **Contract Detail** | `docs/screenshots/contract-detail.png` | Contract summary header, progress bar, contract actions, and tabbed Activity / Details views. |
| **Milestone Workflow** | `docs/screenshots/milestone-workflow.png` | Vertical milestone timeline with expandable deliverables, upload progress, and revision rounds. |
| **Notifications** | `docs/screenshots/notifications.png` | Navbar unread badge dropdown and `/notifications` management view with All/Unread filters. |

---

## Architecture & State Machines

### System Architecture

```mermaid
flowchart LR
    Client["React Client (Vite + Tailwind + React Query)"]
    Proxy["Vercel / Vite Same-Origin /api Proxy"]
    API["Express API (Helmet, Compression, Rate Limit, JWT)"]
    DB[("MongoDB Atlas / Mongoose")]
    Cloud[("Cloudinary File Storage")]

    Client -->|"HTTPS + httpOnly Cookie"| Proxy
    Proxy -->|"Proxied /api/* Requests"| API
    API -->|"Mongoose Queries & Aggregations"| DB
    API -->|"Upload / Delete Streams"| Cloud
```

### Contract Status State Machine

```mermaid
stateDiagram-v2
    [*] --> draft: Create (Freelancer)
    draft --> pending: Send (Freelancer)
    draft --> cancelled: Cancel (Freelancer)
    pending --> active: Accept (Client)
    pending --> rejected: Reject (Client)
    pending --> cancelled: Cancel (Freelancer)
    active --> completed: All Milestones Paid (System)
    active --> cancelled: Cancel (Freelancer)
    completed --> [*]
    rejected --> [*]
    cancelled --> [*]
```

### Milestone Status State Machine

```mermaid
stateDiagram-v2
    [*] --> pending: Add in Draft (Freelancer)
    pending --> in_progress: Start (Freelancer)
    in_progress --> submitted: Submit w/ Deliverables (Freelancer)
    submitted --> approved: Approve (Client)
    submitted --> revision_requested: Request Revision (Client)
    revision_requested --> in_progress: Resume / Start (Freelancer)
    approved --> paid: Mark Paid (Client)
    paid --> [*]
```

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19 (JavaScript), Vite, Tailwind CSS v4, React Router, TanStack React Query, Axios, React Hook Form, Zod, Lucide Icons, React Hot Toast |
| **Backend** | Node.js (ESM), Express.js, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, Zod, Multer, Compression, Helmet, CORS, `express-rate-limit` |
| **Database & Storage** | MongoDB (Atlas), Cloudinary |
| **Testing & CI** | Jest, Supertest, `mongodb-memory-server`, Vitest, React Testing Library, `jsdom`, GitHub Actions |
| **Deployment** | Render (API), Vercel (Frontend + `/api` rewrite), MongoDB Atlas |

---

## Folder Structure

```text
contract-tracker/
├── .github/workflows/
│   └── ci.yml                 # Node 20 CI pipeline (server tests, client tests, lint, build)
├── client/
│   ├── src/
│   │   ├── api/               # Axios instance (in-memory token + silent refresh) & API modules
│   │   ├── components/
│   │   │   ├── common/        # ActivityFeed, ConfirmModal, DeadlineBadge, Logo, ProgressBar, StatCard, StatusBadge
│   │   │   ├── contracts/     # ContractCard
│   │   │   ├── layout/        # AppLayout, Navbar, NotificationBell, ProtectedRoute, RoleRoute
│   │   │   ├── milestones/    # FileDropzone, MilestoneCard, MilestoneForm, MilestoneSummary, SubmissionForm, SubmissionList
│   │   │   └── ui/            # Reusable design-system primitives (Button, Input, Select, Card, Modal, Skeleton, etc.)
│   │   ├── context/           # AuthContext
│   │   ├── hooks/             # React Query hooks & cache invalidation helpers
│   │   ├── pages/             # Landing, Login, Register, Dashboard, ContractsList, ContractNew, ContractEdit, ContractDetail, Notifications, NotFound
│   │   ├── test/              # Vitest unit & component tests
│   │   └── utils/             # Formatters (INR/en-IN, dates) and status constants
│   ├── .env.example
│   ├── vercel.json            # Production /api/* proxy rewrite & SPA fallback
│   ├── vitest.config.js
│   └── vite.config.js
├── server/
│   ├── scripts/
│   │   └── seed.js            # Demo dataset seeder (with production safety guard)
│   ├── src/
│   │   ├── config/            # env validation, MongoDB connection, Cloudinary config
│   │   ├── controllers/       # Route handlers (auth, contracts, milestones, submissions, activity, notifications, dashboard)
│   │   ├── middleware/        # authenticate, authorizeRoles, loadContract, loadMilestone, validate, upload, errorHandler, notFound
│   │   ├── models/            # Mongoose schemas (User, Contract, Milestone, Submission, ActivityLog, Notification)
│   │   ├── routes/            # Express route modules + /api/health
│   │   ├── services/          # activityService, contractCompletion, eventService, notificationService, storage
│   │   ├── utils/             # state machines, money (paise) helpers, JWT/cookie helpers, ApiError, asyncHandler
│   │   ├── validators/        # Zod request schemas
│   │   ├── app.js             # Express app factory (importable without DB/listen)
│   │   └── server.js          # Process entrypoint (connectDB, listen, SIGTERM/SIGINT graceful shutdown)
│   ├── tests/
│   │   ├── unit/              # State machine & paise arithmetic unit tests
│   │   └── integration/       # Supertest suites against in-memory MongoDB + mocked Cloudinary
│   ├── .env.example
│   ├── jest.config.js
│   └── render.yaml
├── LICENSE
├── package.json               # Root scripts (dev, dev:server, dev:client, install:all, test)
└── README.md
```

---

## Data Model Overview

- **User**: `name`, `email` (unique), `password` (bcrypt hashed), `role` (`freelancer` | `client`), `refreshTokenHash` (SHA-256).
- **Contract**: `title`, `description`, `freelancer`, `client` (nullable until client registers), `clientEmail`, `totalAmount`, `currency`, `startDate`, `endDate`, `status`, lifecycle timestamps, `rejectionReason`.
- **Milestone**: `contract`, `title`, `description`, `amount`, `dueDate`, `order` (unique compound index `{ contract, order }`), `status`, `revisionNotes`, `revisionCount`, `submissionNote`, `paymentReference`, lifecycle timestamps.
- **Submission**: `contract`, `milestone`, `submittedBy`, `type` (`file` | `link`), `fileUrl`/`publicId`/`resourceType`/`originalName`/`mimeType`/`size` or `linkUrl`, `note`, `revisionRound`.
- **ActivityLog**: `contract`, `milestone`, `actor`, `actorRole`, `action`, `message`, `meta`, `createdAt` (append-only).
- **Notification**: `user`, `type`, `message`, `contract`, `milestone`, `link`, `read`, `readAt`.

---

## Key Engineering Decisions

1. **In-Memory Access Token + Rotating `httpOnly` Refresh Cookie**: Access tokens are never written to `localStorage` or `sessionStorage`. Concurrent `401` responses share a single in-flight `POST /api/auth/refresh` promise, and refresh tokens embed a random `jti` UUID and store a SHA-256 hash in MongoDB to detect replay attacks even within the same second.
2. **Server-Enforced Role & Participant Isolation**: Middleware checks user roles (`authorizeRoles`) and contract participation (`loadContract`). Non-participants and clients querying draft contracts receive `404 Not Found` so contract existence is never leaked.
3. **Atomic Milestone State Transitions**: Milestone workflow changes use `findOneAndUpdate` conditioned on the expected `status`, ensuring concurrent requests (such as double-clicking Approve) yield one `200 OK` and one `409 Conflict`.
4. **Integer Paise Monetary Math**: All budget allocations, milestone sums, and completion checks convert amounts into integer paise (`Math.round(amount * 100)`) via [money.js](server/src/utils/money.js) so splits like `3333.33 + 3333.33 + 3333.34` reconcile without floating-point errors.
5. **Append-Only Audit Trail**: `ActivityLog` installs Mongoose `pre` hooks blocking `updateOne`, `findOneAndUpdate`, `deleteOne`, and `findOneAndDelete` at the model layer.
6. **Strict Upload & Link Validation**: File uploads verify both extension and MIME type before streaming to Cloudinary with random unguessable public IDs; link submissions restrict URLs to `http:` and `https:` schemes.

---

## Getting Started

### Prerequisites
- Node.js 20+ (LTS) and npm 10+
- MongoDB Atlas URI or local MongoDB instance
- *(Optional)* Cloudinary account for file uploads (link submissions work without Cloudinary)

### Installation

```bash
git clone https://github.com/your-username/contract-tracker.git
cd contract-tracker
npm run install:all
```

### Environment Variables

Copy `.env.example` files before running:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

#### Server (`server/.env`)

| Variable | Required | Default | Description |
|---|---|---|---|
| `PORT` | No | `5000` | Express server port |
| `NODE_ENV` | No | `development` | `development`, `production`, or `test` |
| `MONGO_URI` | Yes | — | MongoDB connection string |
| `JWT_ACCESS_SECRET` | Yes | — | Secret for access JWTs (in `production`, >= 32 chars and non-example) |
| `JWT_REFRESH_SECRET` | Yes | — | Secret for refresh JWTs (in `production`, >= 32 chars and non-example) |
| `JWT_ACCESS_EXPIRES_IN` | No | `15m` | Access token TTL |
| `CLIENT_URL` | No | `http://localhost:5173` | Allowed CORS origin(s), comma-separated |
| `COOKIE_SAME_SITE` | No | `lax` | Refresh cookie `SameSite` (`lax`, `strict`, or `none`) |
| `ALLOW_SEED` | No | `false` | Set `true` only if explicitly allowing `npm run seed` in production |
| `CLOUDINARY_CLOUD_NAME` | No | `""` | Cloudinary cloud name (optional; omit to disable file uploads) |
| `CLOUDINARY_API_KEY` | No | `""` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | No | `""` | Cloudinary API secret |

#### Client (`client/.env`)

| Variable | Required | Default | Description |
|---|---|---|---|
| `VITE_API_URL` | No | `/api` | Base API path. Keep `/api` to use the Vite dev proxy and Vercel rewrite. |

### Running Locally

```bash
# Run both server (port 5000) and client (port 5173) together
npm run dev

# Or run individually
npm run dev:server
npm run dev:client
```

### Seeding Demo Data

Populate realistic contracts across all statuses (`draft`, `pending`, `active`, `completed`, `rejected`, `cancelled`) with upcoming and overdue deadlines:

```bash
npm --prefix server run seed
```

Demo accounts created by the seeder:
- **Freelancer**: `demo.freelancer@example.com` / `Demo@1234`
- **Client**: `demo.client@example.com` / `Demo@1234`

---

## Frontend Pages

| Route | Access | Purpose |
|---|---|---|
| `/` | Public | Product overview landing page |
| `/login`, `/register` | Public-only | Authentication with Zod validation and role selection |
| `/dashboard` | Authenticated | Role-specific metrics, deadlines, pending approvals, recent activity |
| `/contracts` | Authenticated | Status filter chips, debounced search, URL-synced pagination |
| `/contracts/new` | Freelancer | Create a draft contract and redirect to builder |
| `/contracts/:id/edit` | Freelancer (`draft`) | Two-column contract & milestone builder with paise summary |
| `/contracts/:id` | Participant | Header, contract actions, milestone timeline, deliverables, activity log |
| `/notifications` | Authenticated | Paginated notifications with All/Unread filter and bulk mark-read |

---

## API Overview

| Method | Path | Role / Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | API & MongoDB connection state (`200` connected / `503` disconnected) |
| `POST` | `/api/auth/register` | Public | Register freelancer or client, set refresh cookie |
| `POST` | `/api/auth/login` | Public | Authenticate user, set refresh cookie |
| `POST` | `/api/auth/refresh` | Cookie | Rotate access & refresh tokens |
| `POST` | `/api/auth/logout` | Authenticated | Revoke stored refresh hash & clear cookie |
| `GET` | `/api/auth/me` | Authenticated | Fetch current user profile |
| `POST` | `/api/contracts` | Freelancer | Create contract in `draft` status |
| `GET` | `/api/contracts` | Participant | List visible contracts (excludes drafts for clients) |
| `GET` | `/api/contracts/:id` | Participant | Get contract details, milestones, and progress |
| `PATCH` | `/api/contracts/:id` | Freelancer | Update `draft` contract fields |
| `DELETE` | `/api/contracts/:id` | Freelancer | Delete `draft` contract |
| `POST` | `/api/contracts/:id/send` | Freelancer | Send `draft` to client (requires exact milestone sum) |
| `POST` | `/api/contracts/:id/accept` | Client | Accept `pending` contract (`active`) |
| `POST` | `/api/contracts/:id/reject` | Client | Reject `pending` contract with optional reason |
| `POST` | `/api/contracts/:id/cancel` | Freelancer | Cancel `draft`, `pending`, or `active` contract |
| `POST` | `/api/contracts/:id/milestones` | Freelancer | Add milestone to `draft` contract |
| `GET` | `/api/contracts/:id/milestones` | Participant | List ordered milestones with submission counts |
| `PUT` | `/api/contracts/:id/milestones/reorder` | Freelancer | Reorder milestones in `draft` contract |
| `PATCH` | `/api/contracts/:id/milestones/:milestoneId` | Freelancer | Update milestone in `draft` contract |
| `DELETE` | `/api/contracts/:id/milestones/:milestoneId` | Freelancer | Delete milestone in `draft` and renumber orders |
| `POST` | `/api/contracts/:id/milestones/:milestoneId/start` | Freelancer | Start/resume milestone (sequential guard enforced) |
| `POST` | `/api/contracts/:id/milestones/:milestoneId/submit` | Freelancer | Submit `in_progress` milestone for approval |
| `POST` | `/api/contracts/:id/milestones/:milestoneId/approve` | Client | Approve `submitted` milestone |
| `POST` | `/api/contracts/:id/milestones/:milestoneId/request-revision` | Client | Request revision with notes (min 5 chars) |
| `POST` | `/api/contracts/:id/milestones/:milestoneId/mark-paid` | Client | Mark `approved` milestone `paid`; auto-completes contract |
| `POST` | `/api/contracts/:id/milestones/:milestoneId/submissions` | Freelancer | Upload deliverable file or add `http`/`https` link |
| `GET` | `/api/contracts/:id/milestones/:milestoneId/submissions` | Participant | List submissions grouped by revision round |
| `DELETE` | `/api/contracts/:id/milestones/:milestoneId/submissions/:submissionId` | Freelancer | Delete current-round submission |
| `GET` | `/api/contracts/:id/activity` | Participant | Paginated contract activity log (optional milestone filter) |
| `GET` | `/api/notifications` | Authenticated | List user notifications (`unread`, pagination) |
| `GET` | `/api/notifications/unread-count` | Authenticated | Count unread notifications |
| `PATCH` | `/api/notifications/:id/read` | Authenticated | Mark single notification as read |
| `POST` | `/api/notifications/read-all` | Authenticated | Mark all notifications as read |
| `DELETE` | `/api/notifications/:id` | Authenticated | Delete a notification |
| `GET` | `/api/dashboard/stats` | Authenticated | Aggregated role-specific dashboard metrics |

---

## Testing

```bash
# Run both server and client test suites from root
npm test

# Run server tests only (Jest + Supertest + in-memory MongoDB)
npm --prefix server test

# Run server coverage report
npm --prefix server run test:coverage

# Run client tests, lint, and production build
npm --prefix client test
npm --prefix client run lint
npm --prefix client run build
```

Backend tests use `mongodb-memory-server` with a mocked Cloudinary `storage` service and strictly isolated test environment variables — no real database or external network calls are made during test runs.

---

## Deployment Guide

### 1. MongoDB Atlas & Cloudinary
1. Create a MongoDB Atlas cluster and database user; copy the SRV connection string for `MONGO_URI`.
2. *(Optional)* Create a Cloudinary account and note `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET`.

### 2. Backend on Render (`server/render.yaml`)
Create a Render Web Service pointing to `/server` (or apply [server/render.yaml](server/render.yaml)):
- **Build Command**: `npm install`
- **Start Command**: `npm start`
- **Health Check Path**: `/api/health`
- **Environment Variables**:
  - `NODE_ENV=production`
  - `MONGO_URI=<atlas-connection-string>`
  - `JWT_ACCESS_SECRET=<random-32+-char-secret>`
  - `JWT_REFRESH_SECRET=<random-32+-char-secret>`
  - `JWT_ACCESS_EXPIRES_IN=15m`
  - `CLIENT_URL=https://your-vercel-app.vercel.app`
  - `COOKIE_SAME_SITE=lax` (use `none` only if bypassing the Vercel proxy)
  - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

### 3. Frontend on Vercel (`client/vercel.json`)
1. Update the `/api/:path*` rewrite destination in [client/vercel.json](client/vercel.json) from `https://your-render-backend.onrender.com/api/:path*` to your actual Render service URL. This keeps `/api/*` requests first-party on the Vercel domain so `httpOnly` refresh cookies work without cross-site cookie blocking.
2. Deploy `/client` in Vercel with:
   - **Root Directory**: `client`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Environment Variable**: `VITE_API_URL=/api`

---

## Known Limitations & Roadmap

- **Current Limitations**:
  - Uploaded deliverable URLs on Cloudinary are unguessable public IDs rather than time-limited signed URLs.
  - Free-tier Render instances spin down after inactivity, causing an initial cold-start request delay.
- **Planned Roadmap (Phase 9+)**:
  - Transactional email notifications (contract invitations, approval requests, payouts) via Resend / SendGrid
  - Automated cron jobs for upcoming & overdue milestone deadline reminders
  - Server-side PDF contract & invoice summary export
  - Escrow payment simulation / webhook integration
  - Revenue & turnaround analytics charts

---

## License

MIT — see [LICENSE](./LICENSE).

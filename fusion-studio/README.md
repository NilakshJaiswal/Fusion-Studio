# AI Video Fusion Studio (FusionStudio)

A full-stack MERN SaaS for AI video generation with two generation modes —
**Motion Control** (drive a still image with a reference video's motion) and
**Animate Replace** (replace a video's subject using a reference image) —
powered by KIE.ai, fully backend-driven so generation survives page
refreshes, logout, and browser closure.

---

## Stack

**Frontend:** React 18, Vite, React Router 7, Axios, Tailwind CSS, Framer
Motion, React Hook Form, React Toastify, Recharts, Lucide.

**Backend:** Node/Express, MongoDB Atlas + Mongoose, JWT auth (access +
rotating refresh), Multer, Cloudinary, Nodemailer, node-cron, Helmet, rate
limiting.

**External services:** KIE.ai (generation), Cloudinary (permanent file
hosting), SMTP (email — optional), Stripe (billing — scaffolded, optional).

---

## Local setup

### Prerequisites
- Node 18+
- A MongoDB Atlas cluster (free M0 is fine) — **whitelist your IP** under
  Network Access (or use `0.0.0.0/0` for local dev), and make sure your
  `MONGO_URI` includes a database name in the path (e.g. `.../fusion-studio?...`)
- A Cloudinary account
- A KIE.ai API key

### Backend
```bash
cd backend
npm install
cp .env.example .env      # fill in the values — see below
npm run dev
```
On boot you should see: Mongo connected, mailer status, and the cron
starting (`[CRON] Video generation cron started...`).

If MongoDB fails to connect on Jio or similar ISPs, `server.js` already
forces Google DNS (`8.8.8.8`/`8.8.4.4`) at the top of the file to work around
unreliable SRV record resolution.

### Frontend
```bash
cd frontend
npm install
npm run dev
```
Vite serves on `:5173` and proxies `/api` to `localhost:5000` in dev.

---

## Required environment variables (`backend/.env`)

| Variable | Purpose |
|---|---|
| `MONGO_URI` | MongoDB Atlas connection string, including a database name |
| `JWT_SECRET` / `JWT_REFRESH_SECRET` | Two **different** random strings — `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `KIE_API_KEY` | Your KIE.ai key |
| `KIE_CALLBACK_SECRET` | Random string — HMAC key signing the webhook callback URL |
| `CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET` | From your Cloudinary dashboard |

Everything else (`CRON_*`, `SMTP_*`, `STRIPE_*`) is optional with sane
defaults or graceful fallbacks — see `.env.example` for the full list.

---

## How generation works

1. User picks a mode — **Motion Control** or **Animate Replace** — in the
   sidebar, uploads an image + video, optionally a prompt (and resolution,
   for Animate Replace).
2. Backend measures the video's real duration server-side (ffprobe) and
   checks affordability — **no credits are deducted at request time.**
3. Files upload to Cloudinary; KIE.ai is called with a model-specific
   payload — `backend/config/kieModels.js` is the single place mapping a
   `generationType` to a KIE model string and its input shape.
4. Backend responds immediately (202). **The frontend never owns the
   generation lifecycle** — closing the tab, logging out, or losing
   connection does not affect it.
5. A `node-cron` job (`backend/cron/videoGenerationCron.js`) sweeps every
   `CRON_INTERVAL_SECONDS` (default 30) for pending jobs and finalizes them.
   KIE's webhook callback can finalize faster when reachable (needs a public
   `https://` `SERVER_URL`); both paths share an atomic per-job lock so they
   never double-process or double-charge.
6. On success, the result video is **re-hosted to Cloudinary** (permanent —
   KIE's own URLs expire in ~14 days) and **only then** are credits
   deducted, recorded in the `CreditHistory` ledger. A generation is never
   marked "completed" while pointing at a temporary/expiring link.
7. On failure or cancellation, **no credits are ever charged.**
8. The "All Videos" page auto-refreshes while anything is active, so a
   completed video appears without a manual reload; a failed video can be
   retried in one click, resubmitting its original source files.

---

## Navigation

Sidebar order: Dashboard → All Videos → Motion Control → Animate Replace →
Usage History → Training → Bonuses → Support (external link).

`/all-videos` and `/campaigns` both render the same gallery component — no
duplicated logic, two URLs for convenience/backward compatibility.

---

## Billing

`backend/config/plans.js` defines three catalogs: `SUBSCRIPTION_PLANS`
(Basic/Pro/Creator Studio/Agency — recurring), `CREDIT_BUNDLES` (large
one-time top-ups), and `CREDIT_PACKS` (small one-time top-ups). One
`POST /api/billing/checkout` endpoint handles all three via each item's
`billingType`. Stripe integration points are commented in
`billing.controller.js` — the app runs fully without Stripe configured,
showing "checkout opens soon" on the Upgrade page.

---

## Adding a third generation type

Add one entry to `backend/config/kieModels.js` with the KIE model string and
a `buildInput()` function — no other backend file needs to change. On the
frontend, create a new page rendering `<GenerationWorkspace generationType="..." />`
and add it to the sidebar's `NAV` array and `App.jsx`'s routes.

---

## Deployment notes

- **Vercel (frontend):** `vercel.json` includes the SPA rewrite required so
  deep links (like password reset) don't 404 on refresh. Set `VITE_API_URL`
  to your deployed backend origin.
- **Render (backend):** set `SERVER_URL` to your Render URL (must be
  `https://`) to enable KIE's webhook callback path; `CLIENT_URL` to your
  Vercel domain (required for CORS + cookies).
- **Stripe webhook:** if you enable billing, mount `/api/billing/webhook`
  with `express.raw()` **before** `express.json()` in `server.js` — Stripe
  needs the raw request body to verify its signature.

---

## Security notes

- Passwords: bcrypt (12 rounds), never returned in any response.
- Refresh tokens rotate on every use; reuse is detected and rejected.
- Uploads validated on MIME **and** extension; image ≤10MB, video ≤100MB,
  3–30 seconds.
- The generation callback is signature-verified (HMAC, time-limited), not a
  static secret.
- KIE key and Cloudinary secret never reach the client.
- Every generation/credit/billing route enforces ownership via the
  authenticated user's ID — no cross-user data access.

# HomeLedger owner app

Next.js (App Router) app for owners: see the portfolio, add properties and photos, create and publish listings, answer enquiries, draft and send leases, manage tenants, and preview rent collection and maintenance. Built with **shadcn/ui** on Tailwind v4, with the HomeLedger palette in light and dark. Part of the [HomeLedger repo](../README.md); it talks to [`server/`](../server).

## Run it

Start the server first (see [server/README.md](../server/README.md)), then:

```bash
cp .env.example .env.local
npm install
npm run dev                   # http://localhost:3001
```

Sign in with `owner@homeledger.dev` / `password123`. This app accepts only owner accounts; the tenant app is at `NEXT_PUBLIC_TENANT_APP_URL`.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Development server on port 3001 |
| `npm run build` | Production build |
| `npm start` | Serve the production build on port 3001 |
| `npm run typecheck` | `tsc --noEmit` |

## Environment

| Variable | Default | Notes |
|---|---|---|
| `SERVER_API_URL` | `http://localhost:4000` | Where the server is. Browser calls go to `/api/*` on this app and are rewritten to it (`next.config.ts`), so the refresh cookie stays first-party. Server components fetch it directly. |
| `NEXT_PUBLIC_TENANT_APP_URL` | `http://localhost:3000` | Links to the tenant app |
| `NEXT_PUBLIC_OWNER_APP_URL` | `http://localhost:3001` | Links to the owner app |

`NEXT_PUBLIC_*` values are baked in at build time.

## Docker

`Dockerfile` builds a small production image from Next.js standalone output (`NEXT_OUTPUT=standalone` is set only inside the Docker build, so Vercel and `npm start` are unchanged).

```bash
docker build -t homeledger-owner --build-arg SERVER_API_URL=http://server:4000 .
docker run -p 3001:3001 homeledger-owner
```

`next build` bakes in the `/api` proxy target and the `NEXT_PUBLIC_*` URLs, so pass them as build args: `SERVER_API_URL`, `NEXT_PUBLIC_TENANT_APP_URL`, `NEXT_PUBLIC_OWNER_APP_URL`, and optionally `GIT_COMMIT` for the version info. Rebuild the image when they change.

## Screens

| Route | Screen | Data |
|---|---|---|
| `/login`, `/register` | Sign in, create an owner account | Real |
| `/dashboard` | Portfolio: stats, properties table, enquiries, applicant, owner score | Properties, leases, listings, enquiries, rent roll and 6-month collection chart are real; score is sample (Phase 4) |
| `/properties`, `/properties/new`, `/properties/[id]` | Properties list, add a property, property detail with photos, listings and leases | Real |
| `/listings`, `/listings/new`, `/listings/[id]` | Listings table, add a listing (price and tenant terms), listing detail with enquiries and status actions; takedown notice from HomeLedger admins | Real (minimum score Phase 4, maintenance terms Phase 3 shown disabled) |
| `/leases`, `/leases/new`, `/leases/[id]` | Leases, draft a lease, lease detail with send, withdraw, cancel, notice and end | Real |
| `/tenants` | Current tenants and applicants, month-by-month rent record per lease | Real (score sample Phase 4, ratings Phase 5) |
| `/rent` | Collected, due and overdue; payments tenants say they made to you (confirm or reject); invoices with filters, record a payment, void; online rent payout account; rent rules per lease | Real (Phase 2) |
| `/maintenance` | Tickets and tenant-paid repairs | Sample, Phase 3 |

"Sample" screens are designed and interactive where it makes sense, tagged **Sample data · Phase N**, and read from `src/lib/demo.ts` until their phase is built.

## Structure

```
src/
  app/                 routes (App Router); signed-in screens live under (app)/ behind RequireAuth
    globals.css        Tailwind v4 + shadcn theme tokens (HomeLedger palette, .dark)
    layout.tsx         fonts (Inter, Space Grotesk), theme script, providers
    providers.tsx      React Query + auth
  components/
    ui/                shadcn/ui component sources (see below)
    common.tsx         HomeLedger building blocks made from shadcn parts: Page, PageTitle, Panel, Pill (Badge),
                       Field (Label), Check (Checkbox), Segmented (ToggleGroup), Bar (Progress), Gauge, Avatar, ButtonLink…
    form-select.tsx    shadcn Select that works in plain HTML forms (hidden input under `name`)
    confirm-button.tsx button that confirms in an AlertDialog (cancel lease, end tenancy)
    TopBar.tsx         top bar with nav, theme toggle and account menu (DropdownMenu)
    AuthForm.tsx       sign in / sign up screen
    PropertyForm.tsx   add/edit property
    PhotoManager.tsx   presigned photo uploads, cover, delete
    ListingEditor.tsx  add/edit listing with live preview
    EnquiryList.tsx    enquiries with status actions
    LeaseForm.tsx      draft/edit lease terms
    LeaseDetails.tsx   lease terms, parties, timeline, notice form
    OwnerScore.tsx     owner score card (sample, Phase 4)
    theme.tsx          light/dark toggle (class `dark` on <html>, saved in localStorage `hl-theme`)
  contracts/           GENERATED copy of server/src/contracts (run scripts/sync-contracts.sh; don't edit)
  lib/
    api.ts             fetch wrapper: access token in memory, silent refresh, X-HomeLedger-App header
    auth.tsx           auth context and RequireAuth
    demo.ts            sample data for later-phase screens
    links.ts           URLs of the other apps
    utils.ts           cn() for class names
components.json        shadcn/ui config (same as admin/)
```

## UI: shadcn/ui

Same setup as [`admin/`](../admin): `components.json` (new-york style, CSS variables, lucide icons), `src/lib/utils.ts`, and the HomeLedger palette mapped onto shadcn's variables in `globals.css` (`--background`, `--card`, `--primary`, `--muted-foreground`, `--accent`…, plus `good`/`warn`/`bad`/`info` tones for badges).

Screens use shadcn components directly: Button, Input, Textarea, Select, Checkbox, RadioGroup, ToggleGroup, Table, Badge, Card, Avatar, Progress, DropdownMenu, Breadcrumb, AlertDialog, Slider and others in `src/components/ui/`.

The copies of `button`, `input`, `textarea` and `select` differ from admin's only in size (the redesign's 44px touch targets, 48px for large buttons), and `button` adds `destructive-outline` and `warn` variants. Each changed file notes it on its first line.

To add a component: `ui.shadcn.com` can be blocked from some networks, so fetch the source from `raw.githubusercontent.com/shadcn-ui/ui/main/apps/v4/registry/new-york-v4/ui/<name>.tsx` (or run `npx shadcn add <name>` where it works), save it in `src/components/ui/`, and point its imports at `@/lib/utils` and `@/components/ui/*`.


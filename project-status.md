# AasaMedChem IMS — Project Status

> Compact, developer-focused snapshot of repository state, API surface, DB status, auth, and next actions.

**Directory Tree (src/ — top-level)**

```
src/
  app/
    admin/
      layout.tsx
      page.tsx (dashboard)
      inventory/
        page.tsx
      orders/
        page.tsx
      products/
        page.tsx (list)
        new/page.tsx
        [id]/edit/page.tsx
    api/
      auth/[...nextauth]/route.ts
      products/route.ts
      products/[id]/route.ts
      categories/route.ts
      inventory/[id]/route.ts
    globals.css
    layout.tsx (root)
    login/page.tsx
    seller/
      layout.tsx
      page.tsx (redirect to /seller/products)
      products/page.tsx
  components/
    AddToCartDialog.tsx
    ProductCard.tsx
    providers/SessionProviderWrapper.tsx
    ui/ConfirmDialog.tsx
  lib/
    api/
      products.ts
      inventory.ts
      dashboard.ts
    auth.ts
    db.ts
    units.ts
    types.ts
  db/seed.ts

Other top-level: package.json, tsconfig.json, next.config.ts, proxy.ts, .env.local.example
```

**Database Schema (notes & inferred columns)**

- Migration files: NONE found in repository. No SQL `CREATE TABLE` or migration scripts present.
- Canonical seeding script: `src/db/seed.ts` (use this as reference for expected columns). Validate schema against the real Neon/Postgres database before production.

Inferred table shapes (derived from `seed.ts` and SQL queries in `src/lib/api/*`) — treat types below as "inferred" and verify in DB:

-- users (inferred from seed and auth queries)
- id: uuid/text (inferred)
- email: text, unique
- password_hash: text
- name: text
- role: text ('admin' | 'seller')
- created_at: timestamptz

-- categories
- id: uuid/text
- name: text
- description: text nullable

-- products
- id: uuid/text
- name: text
- sku: text, unique
- description: text nullable
- category_id: uuid/null (FK -> categories.id)
- base_unit: text ('g' | 'mL' | 'item')
- base_price_paise: integer (price stored in paise)
- stock_quantity_base: integer (stored in base unit, e.g., grams or mL)
- is_active: boolean
- created_at: timestamptz
- updated_at: timestamptz

-- orders (inferred from dashboard & recent orders queries)
- id: uuid/text
- user_id: uuid/null
- user_email: text
- user_name: text
- status: text ('pending' | 'confirmed' | 'rejected' | 'fulfilled')
- total_amount_paise: bigint/integer
- notes: text nullable
- created_at: timestamptz
- updated_at: timestamptz

-- order_items
- id: uuid/text
- order_id: uuid (FK -> orders.id)
- product_id: uuid/null
- product_name: text
- product_sku: text
- quantity_ordered: integer
- unit_ordered: text (DisplayUnit: 'g'|'kg'|'mL'|'L'|'item')
- quantity_in_base: integer
- base_unit: text
- unit_price_paise: integer
- subtotal_paise: integer


**Auth & Session Configuration**

- Provider: NextAuth CredentialsProvider (configured in `src/lib/auth.ts`).
- Session strategy: `jwt` (session contains `user.id` and `user.role`) — see `callbacks.jwt` and `callbacks.session`.
- Sign-in page: `/login` (client-side form at `src/app/login/page.tsx` uses `signIn('credentials')`).
- Route-level protection: `proxy.ts` (root) uses `next-auth/jwt#getToken` and protects:
  - `/admin/*` — requires token && role === 'admin'
  - `/seller/*` — requires token
  - `/login` — redirects authenticated users to `/admin` or `/seller` based on role

**DB client init**

- `src/lib/db.ts` exports `sql` created with `@neondatabase/serverless`'s `neon(databaseUrl)`.
- Important: `sql` is conditionally created only when `process.env.DATABASE_URL` is present; otherwise `sql` is `(null as any)` to avoid build-time failures. Ensure `DATABASE_URL` is set in runtime environments.

**API Routes (server)**

- `GET /api/products` — `src/app/api/products/route.ts`
  - Auth required (any logged-in user). Admins receive inactive products too.
- `POST /api/products` — `src/app/api/products/route.ts`
  - Admin only. Payload validated with Zod.
- `GET /api/products/:id` — `src/app/api/products/[id]/route.ts`
  - Auth required.
- `PUT /api/products/:id` — `src/app/api/products/[id]/route.ts`
  - Admin only. Partial updates validated.
- `DELETE /api/products/:id` — `src/app/api/products/[id]/route.ts`
  - Admin only. Performs soft-delete (sets `is_active = false`).
- `GET /api/categories` — `src/app/api/categories/route.ts` (public)
- `POST /api/categories` — `src/app/api/categories/route.ts` (admin)
- `PATCH /api/inventory/:id` — `src/app/api/inventory/[id]/route.ts` (admin only)
  - Payload: `{ quantity, unit, operation }` where unit ∈ ['g','kg','mL','L','item'] and operation ∈ ['set','add','subtract']
- `GET/POST /api/auth/[...nextauth]` — NextAuth handler

**Pages & Layouts (high level)**

- Root layout: `src/app/layout.tsx` — global fonts, `SessionProviderWrapper`, `Toaster`.
- Login page: `src/app/login/page.tsx` — credentials form, redirects based on session role.
- Admin section: `src/app/admin/layout.tsx` (client), pages:
  - Dashboard: `src/app/admin/page.tsx` (server) — uses `getDashboardStats()` and `getRecentOrders()`.
  - Products admin: listing/new/edit at `src/app/admin/products/*`.
  - Inventory: `src/app/admin/inventory/page.tsx` — stock edits.
  - Orders: placeholder `src/app/admin/orders/page.tsx`.
- Seller section: `src/app/seller/layout.tsx` (client) — top nav, cart icon (badge currently hardcoded `0`), sign out.
  - Seller products list: `src/app/seller/products/page.tsx` — search, filters, product grid, `AddToCartDialog` integration.

**Key Components & Libraries**

- `src/components/ProductCard.tsx` — product display card used in seller catalog.
- `src/components/AddToCartDialog.tsx` — dialog to choose unit & quantity; computes subtotal using `src/lib/units.ts` helpers.
- `src/components/providers/SessionProviderWrapper.tsx` — wraps `next-auth` SessionProvider.
- `src/components/ui/ConfirmDialog.tsx` — generic modal used in admin delete flows.
- Domain helpers: `src/lib/units.ts` (unit conversions, formatting), `src/lib/types.ts` (TS domain types).
- DB APIs: `src/lib/api/products.ts`, `inventory.ts`, `dashboard.ts`.

**Environment Variables (required / recommended)**

- Required (in `.env` / hosting env):
  - `DATABASE_URL` — Neon Postgres connection string (required at runtime). The app will compile without it, but DB calls will fail at runtime.
  - `NEXTAUTH_SECRET` — secret for NextAuth JWT.
  - `NEXTAUTH_URL` — base URL (used in `.env.local.example`).

**Assignment spec → Implementation mapping**

Primary objectives (from the original brief) and status:
- Next.js App Router (App dir): ✅ implemented (`src/app/*` with server/client components)
- Tailwind CSS: ✅ present (`globals.css`, Tailwind dependencies)
- Neon PostgreSQL integration: ✅ client wrapper in `src/lib/db.ts` and `sql` usage across `src/lib/api/*` (seed script exists)
- NextAuth credentials provider: ✅ implemented (`src/lib/auth.ts`, NextAuth route)
- Admin product CRUD: ✅ implemented (APIs + admin UI at `/admin/products`)
- Admin dashboard & inventory: ✅ implemented (`/admin` dashboard, inventory editing)
- Seller product browse experience: ✅ implemented (`/seller/products`, `ProductCard`, `AddToCartDialog`) — cart behavior is placeholder

Outstanding / partial items:
- CartContext & persistent cart + `/seller/cart` page: ⚠ not implemented — `AddToCartDialog` currently only shows toast (placeholder).
- Orders persistence & seller checkout flow: ⚠ not implemented (orders table inferred; no create-order API present).
- DB migrations: ⚠ missing — repository contains `src/db/seed.ts` but no migration files.

**Known Issues & TODOs (developer-focused)**

- Missing DB migrations: add SQL migration files or a migration tool (e.g., pg-migrate, Prisma Migrate, Flyway). Current `seed.ts` helps boot data but does not establish canonical schema.
- `src/lib/db.ts` uses conditional `sql` creation to allow builds without `DATABASE_URL`. Ensure runtime env includes `DATABASE_URL` or guard runtime pages that call DB.
- `SellerLayout` uses hardcoded `userName` and `cartCount` — wire to `useSession()` and implement `CartContext` to reflect real cart count.
- Orders flow: add API to create orders from cart and ensure transactional writes to `orders` and `order_items`.
- Type completeness: verify `DisplayUnit` / `BaseUnit` usage across codebase (some imports rely on `units.ts` exports — keep consistent with `src/lib/types.ts`).
- Tests & CI: no tests present. Add unit/integration tests (at least for API routes and `units` helpers).

**Next Recommended Steps (short-term)**

1. Add DB migrations and a schema SQL snapshot; run locally to create the expected tables and types.
2. Implement `CartContext` (client) and `/seller/cart` page; persist cart to localStorage or DB (decide lexicon: client-only vs server-side cart).
3. Add `POST /api/orders` to create orders from cart; update admin orders list and dashboard statistics accordingly.
4. Wire `SellerLayout` to `useSession()` so the user's name and role-based UI show correctly.
5. Add basic tests and a GitHub Actions workflow to run lint/build on PRs.

**Where to look for code of interest**

- Auth config: `src/lib/auth.ts`
- Important APIs: `src/app/api/products/route.ts`, `src/app/api/products/[id]/route.ts`, `src/app/api/inventory/[id]/route.ts`
- Seller catalog UI: `src/app/seller/products/page.tsx`
- Admin product UI: `src/app/admin/products/page.tsx`
- Seed script: `src/db/seed.ts`
- DB wrapper: `src/lib/db.ts`

---

If you want, I can now:
- Implement `CartContext` + `/seller/cart` page and wire `SellerLayout` to session (next logical PR), or
- Add DB migration SQL + a small migration runner script and update `seed.ts` to depend on migrations.

Which would you prefer next?
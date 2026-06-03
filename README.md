# AasaMedChem IMS

A B2B Inventory Management System for chemical and medical supply operations. Sellers browse products, build quotation carts with multi-unit pricing, and submit orders. Admins manage products, inventory stock levels, and process quotations through a full order lifecycle.

## Live Demo

> **Vercel URL:** [_https://your-vercel-deployment.vercel.app_](https://inventory-order-system-rho.vercel.app/)

## Test Credentials

| Role   | Email              | Password     |
| ------ | ------------------ | ------------ |
| Admin  | admin@aasa.com     | Admin@123    |
| Seller | seller@aasa.com    | Seller@123   |

## Project Overview

AasaMedChem IMS is a full-stack B2B platform built for a hackathon-style engineering evaluation. The system models a real-world chemical supply chain where sellers submit quotation requests and admins approve, reject, or fulfil them. The entire pricing pipeline is built on integer arithmetic (paise) and precise unit conversions to avoid floating-point rounding errors — a critical requirement for financial and scientific software.

The application implements role-based access control via NextAuth.js JWT strategy. Admins access a dashboard with product CRUD, stock management, and order processing. Sellers browse a product catalogue with search, filter, and sort capabilities, then build a cart with live price calculations across multiple unit systems (grams/kilograms, millilitres/litres, items).

The architecture follows Next.js App Router conventions with colocated API routes, client-side state management for the cart (React Context + useReducer + localStorage persistence), and server-side session validation for all protected endpoints. The database layer uses Neon PostgreSQL accessed via the `@neondatabase/serverless` driver with tagged template literals.

## Tech Stack

| Layer               | Technology                          | Version    |
| ------------------- | ----------------------------------- | ---------- |
| Framework           | Next.js (App Router, Turbopack)     | 16.2.7     |
| Language            | TypeScript                          | ^5         |
| React               | React                               | 19.2.4     |
| Database            | Neon PostgreSQL                     | ^1.1.0     |
| Authentication      | NextAuth.js (Credentials, JWT)      | 4.24.14    |
| Styling             | Tailwind CSS                        | ^4         |
| Validation          | Zod                                 | ^3.23.2    |
| Password Hashing    | bcryptjs                            | ^2.4.3     |
| Toast Notifications | react-hot-toast                     | ^2.4.0     |
| Linting             | ESLint + eslint-config-next         | ^9         |

## Architecture

```
┌──────────────────────────────────────────────────────────────────┐
│                        BROWSER (Client)                          │
│                                                                  │
│  /login ─── /seller/products ─── /seller/cart ─── /seller/orders │
│                                                                  │
│  /admin ─── /admin/products ─── /admin/inventory ─── /admin/orders│
│                                                                  │
│         CartContext (useReducer + localStorage)                   │
└──────────────────────┬───────────────────────────────────────────┘
                       │ fetch()
                       ▼
┌──────────────────────────────────────────────────────────────────┐
│                     proxy.ts (Middleware)                         │
│              JWT token check · role-based guards                 │
│         /admin/* → admin only · /seller/* → any token            │
└──────────────────────┬───────────────────────────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────────────────────────┐
│                    API Routes (Server)                            │
│                                                                  │
│  /api/auth/[...nextauth]  ─── NextAuth CredentialsProvider       │
│  /api/products            ─── GET (all) · POST (admin)           │
│  /api/products/[id]       ─── GET · PUT · DELETE (soft)          │
│  /api/categories          ─── GET · POST (admin)                 │
│  /api/inventory/[id]      ─── PATCH (admin)                      │
│  /api/orders              ─── GET (seller's) · POST (create)     │
│  /api/admin/orders        ─── GET (all orders, admin)            │
│  /api/admin/orders/[id]   ─── PATCH (status update, admin)       │
│                                                                  │
│         getServerSession(authOptions) for auth checks            │
└──────────────────────┬───────────────────────────────────────────┘
                       │ sql`` tagged templates
                       ▼
┌──────────────────────────────────────────────────────────────────┐
│                   Neon PostgreSQL                                 │
│                                                                  │
│  users · categories · products · orders · order_items            │
└──────────────────────────────────────────────────────────────────┘
```

## Database Schema

### users

| Column        | Type        | Notes                   |
| ------------- | ----------- | ----------------------- |
| id            | uuid / text | PK                      |
| email         | text        | unique                  |
| password_hash | text        | bcrypt                  |
| name          | text        |                         |
| role          | text        | `'admin'` or `'seller'` |
| created_at    | timestamptz |                         |

### categories

| Column      | Type        | Notes    |
| ----------- | ----------- | -------- |
| id          | uuid / text | PK       |
| name        | text        |          |
| description | text        | nullable |

### products

| Column              | Type          | Notes                             |
| ------------------- | ------------- | --------------------------------- |
| id                  | uuid / text   | PK                                |
| name                | text          |                                   |
| sku                 | text          | unique                            |
| description         | text          | nullable                          |
| category_id         | uuid          | FK → categories.id, nullable      |
| base_unit           | text          | `'g'` \| `'mL'` \| `'item'`      |
| base_price_paise    | bigint        | price per 1 base unit, in paise   |
| stock_quantity_base  | numeric(18,6) | stored in base unit               |
| is_active           | boolean       | soft-delete flag                   |
| created_at          | timestamptz   |                                   |
| updated_at          | timestamptz   |                                   |

### orders

| Column             | Type        | Notes                                               |
| ------------------ | ----------- | --------------------------------------------------- |
| id                 | uuid        | PK, gen_random_uuid()                                |
| user_id            | text        | nullable (from session)                              |
| user_email         | text        | denormalized from session                            |
| user_name          | text        | denormalized from session                            |
| status             | text        | `'pending'`\|`'confirmed'`\|`'rejected'`\|`'fulfilled'` |
| total_amount_paise | bigint      | sum of all item subtotals                            |
| notes              | text        | nullable                                             |
| created_at         | timestamptz |                                                      |
| updated_at         | timestamptz |                                                      |

### order_items

| Column           | Type          | Notes                                          |
| ---------------- | ------------- | ---------------------------------------------- |
| id               | uuid          | PK                                             |
| order_id         | uuid          | FK → orders.id ON DELETE CASCADE               |
| product_id       | uuid          | nullable (product may be deleted)               |
| product_name     | text          | denormalized snapshot                           |
| product_sku      | text          | denormalized snapshot                           |
| quantity_ordered | numeric(18,6) | in the unit the seller chose                    |
| unit_ordered     | text          | DisplayUnit: `'g'`\|`'kg'`\|`'mL'`\|`'L'`\|`'item'` |
| quantity_in_base | numeric(18,6) | converted to base_unit                          |
| base_unit        | text          | `'g'`\|`'mL'`\|`'item'`                         |
| unit_price_paise | bigint        | price per 1 unit_ordered, in paise              |
| subtotal_paise   | bigint        | quantity_ordered × unit_price_paise             |

### Supported Quantity Units

The system manages products with the following 5 quantity units:

| Unit | Full Name    | Dimension | Base Unit | Conversion Factor |
| ---- | ------------ | --------- | --------- | ----------------- |
| `g`  | Grams        | Weight    | g         | 1                 |
| `kg` | Kilograms    | Weight    | g         | × 1000            |
| `mL` | Millilitres  | Volume    | mL        | 1                 |
| `L`  | Litres       | Volume    | mL        | × 1000            |
| `item` | Items/Count | Count     | item      | 1                 |

- **Base units** (`g`, `mL`, `item`) are stored in the database.
- **Display units** (`g`, `kg`, `mL`, `L`, `item`) are what users see and select in the UI.
- Conversions are handled in `src/lib/units.ts` using `CONVERSION_TO_BASE` factors.

### Prices Displayed as INR

All prices are displayed as INR amounts using `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })`. Examples:
- Product price: "₹5.00/g", "₹5,000.00/kg"
- Quotation totals: "₹25,000.00"
- Cart subtotals: "₹1,250.00"

### Why Paise for Money (BIGINT)

All monetary values are stored as **BIGINT in paise** (1 INR = 100 paise). This eliminates floating-point rounding errors that plague financial calculations. Division by 100 happens **only at display time** via `formatINR()`, which internally calls `Intl.NumberFormat` with `format(paise / 100)`.

**Why BIGINT?** PostgreSQL's `BIGINT` supports values up to 9.2 × 10¹⁸ — enough to store ₹92 quadrillion in paise. It is exact (no rounding), supports native arithmetic (`SUM`, `+`, `*`), and is more efficient than `NUMERIC` for simple integer operations.

### Why NUMERIC(18,6) for Quantities

Scientific and chemical quantities require sub-gram and sub-millilitre precision. `NUMERIC(18,6)` provides:
- **6 decimal places** — precision down to 0.000001 g or 0.000001 mL, critical for laboratory measurements
- **18 total digits** — supports quantities up to 999,999,999,999 (10¹² − 1) in the integer portion
- **Exact arithmetic** — unlike `FLOAT` or `DOUBLE PRECISION`, `NUMERIC` never loses precision during multiplication or division
- **Consistent storage** — PostgreSQL stores `NUMERIC` as a decimal, not binary floating-point

**Important note:** Neon PostgreSQL returns `NUMERIC` and `BIGINT` columns as **strings** in JavaScript. All functions in `units.ts` coerce inputs via `parseFloat(String(x))` before arithmetic to handle this.

### Why Denormalized product_name/sku in order_items

Order items snapshot the product name and SKU at the time of order placement. If a product is later renamed, deleted, or its SKU changes, historical orders remain accurate. The `product_id` field is nullable to handle soft-deleted products gracefully.

### Conversion Factors

| From → To | Factor |
| --------- | ------ |
| g → kg    | ÷ 1000 |
| kg → g    | × 1000 |
| mL → L    | ÷ 1000 |
| L → mL    | × 1000 |
| item      | × 1    |

### Where Conversions Happen in Code

| Location                          | What it does                                                    |
| --------------------------------- | --------------------------------------------------------------- |
| `src/lib/units.ts` → `toBaseUnit()` | Converts display unit quantity to base unit (e.g., 2 kg → 2000 g) |
| `src/lib/units.ts` → `fromBaseUnit()` | Converts base unit quantity to display unit                    |
| `src/lib/units.ts` → `priceInDisplayUnit()` | Calculates price per display unit from base price        |
| `src/lib/units.ts` → `calcSubtotal()` | Computes subtotal: `toBaseUnit(qty, unit) × basePricePaise`  |
| `src/components/AddToCartDialog.tsx` | Computes `quantityInBase` before adding to cart               |
| `src/context/CartContext.tsx`        | Recomputes `quantityInBase` on quantity updates               |
| `src/app/api/orders/route.ts`        | Stores both `quantity_ordered` and `quantity_in_base` in DB   |

## Local Setup

```bash
# 1. Clone the repository
git clone <repo-url>
cd my-app

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.local.example .env.local
# Edit .env.local with your values:
#   DATABASE_URL=postgresql://...    (Neon connection string)
#   NEXTAUTH_URL=http://localhost:3000
#   NEXTAUTH_SECRET=your-secret-here

# 4. Create database tables and seed data
#    Run the migration SQL in src/db/migrations/003_orders.sql against your Neon database
#    Then seed:
npx ts-node src/db/seed.ts

# 5. Start development server
npm run dev
# → Open http://localhost:3000

# 6. Build for production
npm run build

# 7. Start production server
npm start
```

## Deployment

### Vercel

1. Push the repository to GitHub
2. Import the project on [vercel.com](https://vercel.com)
3. Set the following environment variables in Vercel project settings:

   | Variable         | Value                                |
   | ---------------- | ------------------------------------ |
   | `DATABASE_URL`   | Neon PostgreSQL connection string     |
   | `NEXTAUTH_URL`   | Your Vercel deployment URL            |
   | `NEXTAUTH_SECRET`| A strong random secret (e.g., `openssl rand -base64 32`) |

4. Deploy — Vercel auto-detects Next.js and builds with Turbopack
5. Run the seed script against your Neon database to populate initial data

## Feature Walkthrough

### Admin Flow

1. Log in with `admin@aasa.com` / `Admin@123`
2. View the **Dashboard** with product count, category count, and inventory stats
3. Navigate to **Products** to see the full product list
4. Click **New Product** to create a product — set name, SKU, category, base unit, base price (in paise), and initial stock
5. Click **Edit** on any product to modify its details
6. Navigate to **Inventory** to adjust stock levels — set absolute value, add, or subtract
7. Navigate to **Orders** to see all seller quotations
8. Use **filter tabs** (All / Pending / Confirmed / Rejected / Fulfilled) to narrow results
9. Click **Confirm** or **Reject** on pending orders
10. Click **Mark Fulfilled** on confirmed orders
11. Review the **Base Qty** column to verify unit conversions (e.g., 2 kg → 2000 g)

### Seller Flow

1. Log in with `seller@aasa.com` / `Seller@123`
2. Browse the **Products** catalogue with search, category filter, unit type filter, and sort options
3. Click **Add to Cart** on a product to open the unit/quantity selector dialog
4. Choose a display unit (e.g., kg instead of g) and enter the desired quantity
5. Review the **live price preview** showing the calculated subtotal
6. Click **Add to Cart** — the cart badge in the navbar updates
7. Navigate to **Cart** to review items, adjust quantities, or remove items
8. Add optional notes and click **Place Quotation →**
9. View the order on the **My Quotations** page with status tracking
10. Expand any order to see full line item details

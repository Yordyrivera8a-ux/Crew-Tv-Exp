---
name: Products handle column
description: The products table has a handle column (slug like "ctz") that was missing from the Drizzle schema, causing 500 errors on handle-based lookups.
---

The `products` table in PostgreSQL has a `handle` text column (e.g. `ctz`, `casa-blanca-l`) that was NOT in `lib/db/src/schema/products.ts`. Any `eq(productsTable.handle, value)` query generated invalid SQL (`WHERE  = $1`) and crashed with 500.

**Fix applied:** Added `handle: text("handle")` to the schema, then ran `pnpm run typecheck:libs` to rebuild declarations.

**How to apply:** If a DB column exists in psql but queries return 500 with `WHERE  = $1`, check that the column is declared in the Drizzle table definition in `lib/db/src/schema/`.

**Route logic:** `/api/products/handle/:handle` first looks up by `handle` string column, then falls back to numeric ID parse. This covers both slug URLs (`/product/ctz`) and direct ID navigation (`/product/151`).

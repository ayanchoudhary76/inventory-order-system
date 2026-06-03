-- Migration: Create orders and order_items tables
-- Run against Neon PostgreSQL manually or via seed

CREATE TABLE IF NOT EXISTS orders (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id             TEXT,
    user_email          TEXT NOT NULL,
    user_name           TEXT NOT NULL,
    status              TEXT NOT NULL DEFAULT 'pending',
    total_amount_paise  BIGINT NOT NULL,
    notes               TEXT,
    created_at          TIMESTAMPTZ DEFAULT NOW(),
    updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id          UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id        UUID,
    product_name      TEXT NOT NULL,
    product_sku       TEXT NOT NULL,
    quantity_ordered  NUMERIC(18,6) NOT NULL,
    unit_ordered      TEXT NOT NULL,
    quantity_in_base  NUMERIC(18,6) NOT NULL,
    base_unit         TEXT NOT NULL,
    unit_price_paise  BIGINT NOT NULL,
    subtotal_paise    BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS order_items_order_id_idx ON order_items(order_id);

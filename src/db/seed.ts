import bcrypt from 'bcryptjs';
import { sql } from '../lib/db';

const saltRounds = 12;

const users = [
    {
        email: 'admin@aasa.com',
        password: 'Admin@123',
        role: 'admin',
        name: 'Admin User',
    },
    {
        email: 'seller@aasa.com',
        password: 'Seller@123',
        role: 'seller',
        name: 'Priya Sharma',
    },
] as const;

const categories = [
    { name: 'Chemicals', description: 'Chemical reagents and raw materials.' },
    { name: 'Solvents', description: 'Laboratory-grade solvents and liquids.' },
    { name: 'Lab Supplies', description: 'Consumables and small laboratory supplies.' },
    { name: 'Equipment', description: 'Laboratory instruments and durable equipment.' },
] as const;

const products = [
    {
        name: 'Sodium Chloride (NaCl)',
        sku: 'CHEM-001',
        category: 'Chemicals',
        description: 'High-purity sodium chloride for laboratory use.',
        base_unit: 'g',
        base_price_paise: 500,
        stock_quantity_base: 500.0,
    },
    {
        name: 'Potassium Permanganate',
        sku: 'CHEM-002',
        category: 'Chemicals',
        description: 'Oxidizing agent used in analytical chemistry.',
        base_unit: 'g',
        base_price_paise: 1200,
        stock_quantity_base: 300.0,
    },
    {
        name: 'Ethanol 99.9%',
        sku: 'SOLV-001',
        category: 'Solvents',
        description: 'High-purity ethanol suitable for laboratory applications.',
        base_unit: 'mL',
        base_price_paise: 300,
        stock_quantity_base: 2000.0,
    },
    {
        name: 'Acetone (HPLC Grade)',
        sku: 'SOLV-002',
        category: 'Solvents',
        description: 'HPLC-grade acetone for chromatography and cleaning.',
        base_unit: 'mL',
        base_price_paise: 250,
        stock_quantity_base: 1500.0,
    },
    {
        name: 'Hydrochloric Acid 37%',
        sku: 'SOLV-003',
        category: 'Solvents',
        description: 'Concentrated hydrochloric acid for laboratory use.',
        base_unit: 'mL',
        base_price_paise: 400,
        stock_quantity_base: 1000.0,
    },
    {
        name: 'Calcium Carbonate',
        sku: 'CHEM-003',
        category: 'Chemicals',
        description: 'Fine calcium carbonate powder for laboratory use.',
        base_unit: 'g',
        base_price_paise: 300,
        stock_quantity_base: 1200.0,
    },
    {
        name: 'Glass Beaker 250mL',
        sku: 'EQUP-001',
        category: 'Equipment',
        description: '250mL borosilicate glass beaker.',
        base_unit: 'item',
        base_price_paise: 45000,
        stock_quantity_base: 20.0,
    },
    {
        name: 'Micropipette Tips 1000μL',
        sku: 'LAB-001',
        category: 'Lab Supplies',
        description: 'Pack of disposable 1000μL micropipette tips.',
        base_unit: 'item',
        base_price_paise: 200,
        stock_quantity_base: 500.0,
    },
] as const;

async function seed() {
    console.log('Starting seed...');

    // Create orders table
    await sql`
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
        )
    `;

    // Create order_items table
    await sql`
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
        )
    `;

    await sql`
        CREATE INDEX IF NOT EXISTS order_items_order_id_idx ON order_items(order_id)
    `;

    for (const user of users) {
        const password_hash = await bcrypt.hash(user.password, saltRounds);
        await sql`
      INSERT INTO users (email, password_hash, name, role)
      VALUES (${user.email}, ${password_hash}, ${user.name}, ${user.role})
      ON CONFLICT (email) DO NOTHING
    `;
    }

    const categoryMap = new Map<string, string>();
    for (const category of categories) {
        const result = await sql`
      INSERT INTO categories (name, description)
      VALUES (${category.name}, ${category.description})
      ON CONFLICT (name) DO UPDATE SET description = EXCLUDED.description
      RETURNING id
    `;

        if (result.length > 0 && result[0].id) {
            categoryMap.set(category.name, result[0].id as string);
        }
    }

    for (const product of products) {
        const category_id = categoryMap.get(product.category) ?? null;
        await sql`
      INSERT INTO products (
        name,
        sku,
        description,
        category_id,
        base_unit,
        base_price_paise,
        stock_quantity_base,
        is_active
      ) VALUES (
        ${product.name},
        ${product.sku},
        ${product.description},
        ${category_id},
        ${product.base_unit},
        ${product.base_price_paise},
        ${product.stock_quantity_base},
        true
      )
      ON CONFLICT (sku) DO UPDATE SET
        name = EXCLUDED.name,
        description = EXCLUDED.description,
        category_id = EXCLUDED.category_id,
        base_unit = EXCLUDED.base_unit,
        base_price_paise = EXCLUDED.base_price_paise,
        stock_quantity_base = EXCLUDED.stock_quantity_base,
        is_active = EXCLUDED.is_active
    `;
    }

    console.log('Seed complete.');
}

seed().catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
});

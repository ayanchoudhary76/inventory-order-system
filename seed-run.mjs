import { readFileSync } from 'fs'
import { neon } from '@neondatabase/serverless'
import bcrypt from 'bcryptjs'

// Read DATABASE_URL from .env.local
const envFile = readFileSync('.env.local', 'utf-8')
const dbUrl = envFile.match(/DATABASE_URL=(.+)/)?.[1]?.trim()
if (!dbUrl) { console.error('DATABASE_URL not found in .env.local'); process.exit(1) }

const sql = neon(dbUrl)

console.log('🌱 Seeding database...')

// Users
const adminHash = await bcrypt.hash('Admin@123', 10)
const sellerHash = await bcrypt.hash('Seller@123', 10)
await sql`
  INSERT INTO users (email, password_hash, name, role) VALUES
  ('admin@aasa.com', ${adminHash}, 'Admin User', 'admin'),
  ('seller@aasa.com', ${sellerHash}, 'Test Seller', 'seller')
  ON CONFLICT (email) DO NOTHING
`
console.log('✅ Users created')

// Categories
await sql`
  INSERT INTO categories (name, description) VALUES
  ('Reagents',   'Chemical reagents for laboratory use'),
  ('Solvents',   'Organic and inorganic solvents'),
  ('Acids',      'Laboratory grade acids'),
  ('Bases',      'Laboratory grade bases'),
  ('Indicators', 'pH indicators and stains')
  ON CONFLICT DO NOTHING
`
console.log('✅ Categories created')

// Get category IDs
const cats = await sql`SELECT id, name FROM categories`
const c = Object.fromEntries(cats.map(r => [r.name, r.id]))

// Products (base_price_paise = price per 1 base unit in paise)
await sql`
  INSERT INTO products 
    (name, sku, description, category_id, base_unit, base_price_paise, stock_quantity_base, is_active)
  VALUES
  ('Sodium Chloride',   'NACL-001',  'Laboratory grade NaCl, 99% pure',  ${c['Reagents']},   'g',    5,   50000, true),
  ('Ethanol 99%',       'ETH-001',   'Absolute ethanol, HPLC grade',     ${c['Solvents']},   'mL',   8,   20000, true),
  ('Hydrochloric Acid', 'HCL-001',   'Concentrated HCl 37%',             ${c['Acids']},      'mL',   12,  10000, true),
  ('Sodium Hydroxide',  'NAOH-001',  'Pellets, laboratory grade',        ${c['Bases']},      'g',    6,   30000, true),
  ('Acetone',           'ACE-001',   'HPLC grade acetone',               ${c['Solvents']},   'mL',   9,   15000, true),
  ('Glucose',           'GLU-001',   'D-Glucose anhydrous, 99%',         ${c['Reagents']},   'g',    4,   40000, true),
  ('Sulfuric Acid',     'H2SO4-001', 'Concentrated 98%, AR grade',       ${c['Acids']},      'mL',   10,   8000, true),
  ('Phenolphthalein',   'PHEN-001',  'pH indicator solution 1%',         ${c['Indicators']}, 'mL',   20,   2000, true)
  ON CONFLICT (sku) DO NOTHING
`
console.log('✅ Products created')
console.log('')
console.log('🎉 Done! Credentials:')
console.log('   Admin:  admin@aasa.com  /  Admin@123')
console.log('   Seller: seller@aasa.com /  Seller@123')
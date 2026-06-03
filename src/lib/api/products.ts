import { sql } from '../db';
import type { Category, Product } from '../types';

export async function getAllProducts(includeInactive = false): Promise<Product[]> {
    const products = await sql`
    SELECT p.*, c.name AS category_name
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE (${includeInactive} OR p.is_active = true)
    ORDER BY p.created_at DESC
  `;

    return products as Product[];
}

export async function getProductById(id: string): Promise<Product | null> {
    const products = await sql`
    SELECT p.*, c.name AS category_name
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    WHERE p.id = ${id}
  `;

    return (products[0] as Product) ?? null;
}

export async function createProduct(data: {
    name: string;
    sku: string;
    description?: string;
    category_id?: string;
    base_unit: 'g' | 'mL' | 'item';
    base_price_paise: number;
    stock_quantity_base: number;
}): Promise<Product> {
    const [product] = await sql`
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
      ${data.name},
      ${data.sku},
      ${data.description ?? null},
      ${data.category_id ?? null},
      ${data.base_unit},
      ${data.base_price_paise},
      ${data.stock_quantity_base},
      true
    ) RETURNING *
  `;

    return product as Product;
}

export async function updateProduct(
    id: string,
    data: Partial<{
        name: string;
        sku: string;
        description?: string;
        category_id?: string;
        base_unit: 'g' | 'mL' | 'item';
        base_price_paise: number;
        stock_quantity_base: number;
    }>
): Promise<Product> {
    const setClauses: string[] = [];
    const values: unknown[] = [];

    if (data.name !== undefined) {
        setClauses.push(`name = $${values.length + 1}`);
        values.push(data.name);
    }
    if (data.sku !== undefined) {
        setClauses.push(`sku = $${values.length + 1}`);
        values.push(data.sku);
    }
    if (data.description !== undefined) {
        setClauses.push(`description = $${values.length + 1}`);
        values.push(data.description);
    }
    if (data.category_id !== undefined) {
        setClauses.push(`category_id = $${values.length + 1}`);
        values.push(data.category_id);
    }
    if (data.base_unit !== undefined) {
        setClauses.push(`base_unit = $${values.length + 1}`);
        values.push(data.base_unit);
    }
    if (data.base_price_paise !== undefined) {
        setClauses.push(`base_price_paise = $${values.length + 1}`);
        values.push(data.base_price_paise);
    }
    if (data.stock_quantity_base !== undefined) {
        setClauses.push(`stock_quantity_base = $${values.length + 1}`);
        values.push(data.stock_quantity_base);
    }

    if (setClauses.length === 0) {
        const [product] = await sql`
      UPDATE products
      SET updated_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `;
        return product as Product;
    }

    const setClause = setClauses.join(', ');
    const query = `UPDATE products SET ${setClause}, updated_at = NOW() WHERE id = $${values.length + 1} RETURNING *`;

    const result = await sql.query(query, [...values, id]);
    return result[0] as Product;
}

export async function softDeleteProduct(id: string): Promise<void> {
    await sql`
    UPDATE products
    SET is_active = false,
        updated_at = NOW()
    WHERE id = ${id}
  `;
}

export async function getAllCategories(): Promise<Category[]> {
    const categories = await sql`
    SELECT *
    FROM categories
    ORDER BY name ASC
  `;

    return categories as Category[];
}

export async function createCategory(name: string, description?: string): Promise<Category> {
    const [category] = await sql`
    INSERT INTO categories (name, description)
    VALUES (${name}, ${description ?? null})
    RETURNING *
  `;

    return category as Category;
}

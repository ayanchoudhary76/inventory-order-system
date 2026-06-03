import { sql } from '../db';
import type { Product } from '../types';

export async function getInventoryLevels(): Promise<Product[]> {
    const products = await sql`
    SELECT p.*, c.name AS category_name
    FROM products p
    LEFT JOIN categories c ON p.category_id = c.id
    ORDER BY p.stock_quantity_base ASC
  `;

    return products as Product[];
}

export async function updateStock(productId: string, newQuantityBase: number): Promise<Product> {
    const [product] = await sql`
    UPDATE products
    SET stock_quantity_base = ${newQuantityBase},
        updated_at = NOW()
    WHERE id = ${productId}
    RETURNING *
  `;

    return product as Product;
}

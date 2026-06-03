import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../../../lib/auth';
import { sql } from '../../../../lib/db';

export async function GET() {
    try {
        const session = await getServerSession(authOptions);

        if (!session || session.user.role !== 'admin') {
            return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
        }

        const orders = await sql`
            SELECT o.*,
                json_agg(
                    json_build_object(
                        'id', oi.id,
                        'productId', oi.product_id,
                        'productName', oi.product_name,
                        'productSku', oi.product_sku,
                        'quantityOrdered', oi.quantity_ordered,
                        'unitOrdered', oi.unit_ordered,
                        'quantityInBase', oi.quantity_in_base,
                        'baseUnit', oi.base_unit,
                        'unitPricePaise', oi.unit_price_paise,
                        'subtotalPaise', oi.subtotal_paise
                    ) ORDER BY oi.id
                ) AS items
            FROM orders o
            LEFT JOIN order_items oi ON oi.order_id = o.id
            GROUP BY o.id
            ORDER BY o.created_at DESC
        `;

        return NextResponse.json(orders);
    } catch (error) {
        console.error('GET /api/admin/orders error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../../lib/auth';
import { sql } from '../../../lib/db';

interface OrderItemPayload {
    productId: string | undefined;
    productName: string;
    productSku: string;
    unitOrdered: string;
    quantityOrdered: number;
    quantityInBase: number;
    baseUnit: string;
    unitPricePaise: number;
    subtotalPaise: number;
}

export async function POST(request: Request) {
    try {
        const session = await getServerSession(authOptions);

        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }

        const body = await request.json();
        const { items, notes } = body as { items: OrderItemPayload[]; notes?: string };

        if (!Array.isArray(items) || items.length === 0) {
            return NextResponse.json({ error: 'Items must be a non-empty array' }, { status: 400 });
        }

        for (const item of items) {
            if (item.quantityOrdered <= 0 || item.subtotalPaise <= 0) {
                return NextResponse.json(
                    { error: 'Each item must have quantityOrdered > 0 and subtotalPaise > 0' },
                    { status: 400 },
                );
            }
        }

        const totalAmountPaise = items.reduce((sum, i) => sum + i.subtotalPaise, 0);

        const orderResult = await sql`
            INSERT INTO orders (user_id, user_email, user_name, total_amount_paise, notes)
            VALUES (
                ${session.user.id ?? null},
                ${session.user.email},
                ${session.user.name},
                ${totalAmountPaise},
                ${notes?.trim() || null}
            )
            RETURNING id
        `;

        const orderId = orderResult[0].id as string;

        await Promise.all(
            items.map((item) =>
                sql`
                    INSERT INTO order_items (
                        order_id, product_id, product_name, product_sku,
                        quantity_ordered, unit_ordered, quantity_in_base, base_unit,
                        unit_price_paise, subtotal_paise
                    ) VALUES (
                        ${orderId},
                        ${item.productId ?? null},
                        ${item.productName},
                        ${item.productSku},
                        ${item.quantityOrdered},
                        ${item.unitOrdered},
                        ${item.quantityInBase},
                        ${item.baseUnit},
                        ${item.unitPricePaise},
                        ${item.subtotalPaise}
                    )
                `,
            ),
        );

        return NextResponse.json(
            { orderId, status: 'pending', totalAmountPaise },
            { status: 201 },
        );
    } catch (error) {
        console.error('POST /api/orders error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

export async function GET() {
    try {
        const session = await getServerSession(authOptions);

        if (!session) {
            return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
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
            WHERE o.user_email = ${session.user.email}
            GROUP BY o.id
            ORDER BY o.created_at DESC
        `;

        return NextResponse.json(orders);
    } catch (error) {
        console.error('GET /api/orders error:', error);
        return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
    }
}

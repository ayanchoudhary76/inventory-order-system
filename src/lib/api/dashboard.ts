import { sql } from '../db';

export async function getDashboardStats(): Promise<{
    totalProducts: number;
    activeProducts: number;
    pendingOrders: number;
    totalOrdersThisMonth: number;
    revenueThisMonthPaise: number;
    lowStockCount: number;
}> {
    const [stats] = await sql`
    WITH total_products AS (
      SELECT COUNT(*)::int AS count FROM products
    ),
    active_products AS (
      SELECT COUNT(*)::int AS count FROM products WHERE is_active = true
    ),
    pending_orders AS (
      SELECT COUNT(*)::int AS count FROM orders WHERE status = 'pending'
    ),
    month_orders AS (
      SELECT COUNT(*)::int AS count, COALESCE(SUM(total_amount_paise), 0)::bigint AS revenue
      FROM orders
      WHERE created_at >= date_trunc('month', NOW())
        AND status IN ('confirmed', 'fulfilled')
    ),
    low_stock AS (
      SELECT COUNT(*)::int AS count FROM products WHERE is_active = true AND stock_quantity_base < 100
    )
    SELECT
      total_products.count AS total_products,
      active_products.count AS active_products,
      pending_orders.count AS pending_orders,
      month_orders.count AS total_orders_this_month,
      month_orders.revenue AS revenue_this_month_paise,
      low_stock.count AS low_stock_count
    FROM total_products, active_products, pending_orders, month_orders, low_stock
  `;

    return {
        totalProducts: Number(stats.total_products),
        activeProducts: Number(stats.active_products),
        pendingOrders: Number(stats.pending_orders),
        totalOrdersThisMonth: Number(stats.total_orders_this_month),
        revenueThisMonthPaise: Number(stats.revenue_this_month_paise),
        lowStockCount: Number(stats.low_stock_count),
    };
}

export async function getRecentOrders(limit = 10): Promise<Array<{
    id: string;
    user_name: string;
    user_email: string;
    status: string;
    total_amount_paise: number;
    item_count: number;
    created_at: string;
}>> {
    const rows = await sql`
    SELECT
      o.id,
      o.user_name,
      o.user_email,
      o.status,
      o.total_amount_paise,
      COUNT(oi.id)::int AS item_count,
      o.created_at
    FROM orders o
    LEFT JOIN order_items oi ON o.id = oi.order_id
    GROUP BY o.id
    ORDER BY o.created_at DESC
    LIMIT ${limit}
  `;

    return rows.map((row: any) => ({
        id: row.id,
        user_name: row.user_name,
        user_email: row.user_email,
        status: row.status,
        total_amount_paise: Number(row.total_amount_paise),
        item_count: Number(row.item_count),
        created_at: row.created_at,
    }));
}

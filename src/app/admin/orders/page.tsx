'use client';

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { formatINR, formatQty } from '@/lib/units';

interface OrderItem {
    id: string;
    productId: string | null;
    productName: string;
    productSku: string;
    quantityOrdered: string;
    unitOrdered: string;
    quantityInBase: string;
    baseUnit: string;
    unitPricePaise: number;
    subtotalPaise: number;
}

interface Order {
    id: string;
    user_id: string | null;
    user_email: string;
    user_name: string;
    status: string;
    total_amount_paise: number;
    notes: string | null;
    items: OrderItem[];
    created_at: string;
    updated_at: string;
}

type FilterStatus = 'all' | 'pending' | 'confirmed' | 'rejected' | 'fulfilled';

const statusBadge: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-700',
    confirmed: 'bg-green-100 text-green-700',
    rejected: 'bg-red-100 text-red-600',
    fulfilled: 'bg-blue-100 text-blue-700',
};

const filterTabs: { value: FilterStatus; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'pending', label: 'Pending' },
    { value: 'confirmed', label: 'Confirmed' },
    { value: 'rejected', label: 'Rejected' },
    { value: 'fulfilled', label: 'Fulfilled' },
];

export default function AdminOrdersPage() {
    const [orders, setOrders] = useState<Order[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [filterStatus, setFilterStatus] = useState<FilterStatus>('all');

    useEffect(() => {
        async function fetchOrders() {
            try {
                const res = await fetch('/api/admin/orders');
                if (!res.ok) throw new Error('Failed to fetch orders');
                const data: Order[] = await res.json();
                setOrders(data);
            } catch (err) {
                console.error(err);
                toast.error('Failed to load orders');
            } finally {
                setIsLoading(false);
            }
        }
        fetchOrders();
    }, []);

    const filteredOrders =
        filterStatus === 'all'
            ? orders
            : orders.filter((o) => o.status === filterStatus);

    const updateOrderStatus = async (orderId: string, newStatus: string) => {
        try {
            const res = await fetch(`/api/admin/orders/${orderId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status: newStatus }),
            });

            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error ?? 'Failed to update order');
            }

            setOrders((prev) =>
                prev.map((o) =>
                    o.id === orderId ? { ...o, status: newStatus, updated_at: new Date().toISOString() } : o,
                ),
            );
            toast.success(`Order ${newStatus}`);
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Something went wrong');
        }
    };

    return (
        <div>
            {/* Header */}
            <div className="flex items-baseline gap-2 mb-2">
                <h2 className="text-2xl font-bold text-slate-900">Quotations &amp; Orders</h2>
                <span className="text-sm text-slate-500">
                    {filteredOrders.length} order{filteredOrders.length !== 1 ? 's' : ''}
                </span>
            </div>

            {/* Filter tabs */}
            <div className="flex gap-2 mt-4 mb-6 flex-wrap">
                {filterTabs.map((tab) => {
                    const active = filterStatus === tab.value;
                    return (
                        <button
                            key={tab.value}
                            type="button"
                            onClick={() => setFilterStatus(tab.value)}
                            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-all ${
                                active
                                    ? 'bg-purple-600 text-white shadow-sm'
                                    : 'bg-white border border-slate-200 text-slate-600 hover:border-purple-300'
                            }`}
                        >
                            {tab.label}
                        </button>
                    );
                })}
            </div>

            {/* Loading */}
            {isLoading ? (
                <div className="flex flex-col gap-4 max-w-5xl">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="animate-pulse h-32 bg-slate-100 rounded-2xl" />
                    ))}
                </div>
            ) : filteredOrders.length === 0 ? (
                /* Empty */
                <div className="text-center py-20">
                    <span className="text-5xl opacity-20">📋</span>
                    <p className="text-slate-400 text-lg mt-4">
                        No {filterStatus === 'all' ? '' : filterStatus + ' '}orders yet
                    </p>
                </div>
            ) : (
                /* Orders list */
                <div className="flex flex-col gap-4 max-w-5xl">
                    {filteredOrders.map((order) => (
                        <div
                            key={order.id}
                            className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden"
                        >
                            {/* Top row */}
                            <div className="px-6 py-4 flex justify-between items-start bg-slate-50/50">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="font-mono text-sm font-bold text-slate-600">
                                            #{order.id.slice(0, 8).toUpperCase()}
                                        </span>
                                        <span
                                            className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${
                                                statusBadge[order.status] ?? 'bg-slate-100 text-slate-600'
                                            }`}
                                        >
                                            {order.status}
                                        </span>
                                        <span className="text-sm text-slate-700 font-medium ml-1">
                                            {order.user_name}
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-400 mt-1">
                                        {order.user_email} · {new Date(order.created_at).toLocaleDateString('en-IN', {
                                            day: 'numeric',
                                            month: 'short',
                                            year: 'numeric',
                                        })}
                                    </p>
                                </div>
                                <div className="text-right">
                                    <p className="text-lg font-bold text-slate-900 tabular-nums">
                                        {formatINR(order.total_amount_paise)}
                                    </p>
                                    <div className="mt-2 flex gap-2 justify-end">
                                        {order.status === 'pending' && (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => updateOrderStatus(order.id, 'confirmed')}
                                                    className="bg-green-600 text-white text-xs px-3 py-1.5 rounded-lg font-medium transition hover:bg-green-700"
                                                >
                                                    Confirm
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => updateOrderStatus(order.id, 'rejected')}
                                                    className="border border-red-200 text-red-600 text-xs px-3 py-1.5 rounded-lg font-medium transition hover:bg-red-50"
                                                >
                                                    Reject
                                                </button>
                                            </>
                                        )}
                                        {order.status === 'confirmed' && (
                                            <button
                                                type="button"
                                                onClick={() => updateOrderStatus(order.id, 'fulfilled')}
                                                className="border border-blue-200 text-blue-600 text-xs px-3 py-1.5 rounded-lg font-medium transition hover:bg-blue-50"
                                            >
                                                Mark Fulfilled
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {/* Items section */}
                            <div className="px-6 py-4">
                                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
                                    Order Items
                                </p>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm">
                                        <thead>
                                            <tr className="text-xs text-slate-500 border-b border-slate-200">
                                                <th className="text-left pb-2 font-semibold">Product</th>
                                                <th className="text-left pb-2 font-semibold">SKU</th>
                                                <th className="text-right pb-2 font-semibold">Ordered</th>
                                                <th className="text-left pb-2 font-semibold pl-3">Unit</th>
                                                <th className="text-right pb-2 font-semibold">Base Qty</th>
                                                <th className="text-right pb-2 font-semibold">Unit Price</th>
                                                <th className="text-right pb-2 font-semibold">Subtotal</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-50">
                                            {order.items.map((item) => (
                                                <tr key={item.id}>
                                                    <td className="py-2.5 font-medium text-slate-900">
                                                        {item.productName}
                                                    </td>
                                                    <td className="py-2.5 font-mono text-xs text-slate-500">
                                                        {item.productSku}
                                                    </td>
                                                    <td className="py-2.5 text-right tabular-nums font-semibold text-slate-800">
                                                        {formatQty(
                                                            item.quantityOrdered,
                                                            item.unitOrdered,
                                                        )}
                                                    </td>
                                                    <td className="py-2.5 pl-3">
                                                        <span className="text-xs bg-blue-50 text-blue-700 rounded-full px-2 py-0.5 font-medium">
                                                            {item.unitOrdered}
                                                        </span>
                                                    </td>
                                                    <td className="py-2.5 text-right text-sm text-slate-700 tabular-nums bg-slate-50/50 rounded">
                                                        {formatQty(
                                                            item.quantityInBase,
                                                            item.baseUnit,
                                                        )}
                                                    </td>
                                                    <td className="py-2.5 text-right text-slate-700 tabular-nums">
                                                        {formatINR(item.unitPricePaise)}/{item.unitOrdered}
                                                    </td>
                                                    <td className="py-2.5 text-right font-semibold text-slate-900 tabular-nums">
                                                        {formatINR(item.subtotalPaise)}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                {order.notes && (
                                    <p className="italic text-xs text-slate-500 mt-3 bg-slate-50 rounded-lg p-2 border border-slate-100">
                                        📝 {order.notes}
                                    </p>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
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
    user_email: string;
    user_name: string;
    status: string;
    total_amount_paise: number;
    notes: string | null;
    items: OrderItem[];
    created_at: string;
}

const statusBadge: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-700',
    confirmed: 'bg-green-100 text-green-700',
    rejected: 'bg-red-100 text-red-600',
    fulfilled: 'bg-blue-100 text-blue-700',
};

export default function SellerOrdersPage() {
    const [orders, setOrders] = useState<Order[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [expandedId, setExpandedId] = useState<string | null>(null);

    useEffect(() => {
        async function fetchOrders() {
            try {
                const res = await fetch('/api/orders');
                if (!res.ok) throw new Error('Failed to fetch orders');
                const data: Order[] = await res.json();
                setOrders(data);
            } catch (err) {
                console.error(err);
            } finally {
                setIsLoading(false);
            }
        }
        fetchOrders();
    }, []);

    return (
        <div className="max-w-3xl mx-auto px-6 py-8">
            <h1 className="text-2xl font-bold text-slate-900 mb-6">My Quotations</h1>

            {isLoading ? (
                <div className="flex flex-col gap-4">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="animate-pulse h-24 rounded-2xl bg-slate-100" />
                    ))}
                </div>
            ) : orders.length === 0 ? (
                <div className="min-h-[40vh] flex flex-col items-center justify-center text-center">
                    <span className="text-6xl opacity-20">📋</span>
                    <p className="text-xl font-semibold text-slate-400 mt-4">No quotations yet</p>
                    <p className="text-sm text-slate-400 mt-1">Place your first quotation</p>
                    <Link
                        href="/seller/products"
                        className="bg-blue-600 text-white px-6 py-2.5 rounded-xl mt-6 font-medium transition hover:bg-blue-700 hover:shadow-md hover:shadow-blue-200"
                    >
                        Browse Products
                    </Link>
                </div>
            ) : (
                <div className="flex flex-col gap-4">
                    {orders.map((order) => {
                        const isExpanded = expandedId === order.id;
                        return (
                            <div
                                key={order.id}
                                className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden"
                            >
                                {/* Header row */}
                                <button
                                    type="button"
                                    className="w-full p-5 flex justify-between items-center cursor-pointer hover:bg-slate-50 transition-colors text-left"
                                    onClick={() =>
                                        setExpandedId(isExpanded ? null : order.id)
                                    }
                                >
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
                                        </div>
                                        <p className="text-xs text-slate-400 mt-0.5">
                                            {new Date(order.created_at).toLocaleDateString('en-IN', {
                                                day: 'numeric',
                                                month: 'short',
                                                year: 'numeric',
                                            })}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className="font-bold text-slate-900">
                                            {formatINR(order.total_amount_paise)}
                                        </span>
                                        <span
                                            className={`text-slate-400 text-sm transition-transform duration-200 ${
                                                isExpanded ? 'rotate-180' : ''
                                            }`}
                                        >
                                            ▼
                                        </span>
                                    </div>
                                </button>

                                {/* Expanded section */}
                                {isExpanded && (
                                    <div className="border-t border-slate-100 bg-slate-50/50 p-5">
                                        <div className="overflow-x-auto">
                                            <table className="w-full text-sm">
                                                <thead>
                                                    <tr className="text-xs text-slate-500 border-b border-slate-200">
                                                        <th className="text-left pb-2 font-semibold">Product</th>
                                                        <th className="text-left pb-2 font-semibold">SKU</th>
                                                        <th className="text-right pb-2 font-semibold">Qty</th>
                                                        <th className="text-left pb-2 font-semibold pl-3">Unit</th>
                                                        <th className="text-right pb-2 font-semibold">Unit Price</th>
                                                        <th className="text-right pb-2 font-semibold">Subtotal</th>
                                                    </tr>
                                                </thead>
                                                <tbody className="divide-y divide-slate-100">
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
                                                                <span className="text-xs bg-slate-100 text-slate-600 rounded-full px-2 py-0.5 font-medium">
                                                                    {item.unitOrdered}
                                                                </span>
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
                                            <p className="italic text-xs text-slate-500 mt-3 bg-white rounded-lg p-2 border border-slate-100">
                                                📝 {order.notes}
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

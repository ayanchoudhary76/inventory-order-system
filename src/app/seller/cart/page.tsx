'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import toast from 'react-hot-toast';
import { useCart } from '@/context/CartContext';
import { formatINR, formatQty } from '@/lib/units';

export default function SellerCartPage() {
    const { items, itemCount, totalPaise, removeFromCart, updateQuantity, clearCart } = useCart();
    const router = useRouter();
    const [notes, setNotes] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handlePlaceQuotation = async () => {
        setIsSubmitting(true);
        try {
            const res = await fetch('/api/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    items: items.map((i) => ({
                        productId: i.product.id,
                        productName: i.product.name,
                        productSku: i.product.sku,
                        unitOrdered: i.unitOrdered,
                        quantityOrdered: i.quantityOrdered,
                        quantityInBase: i.quantityInBase,
                        baseUnit: i.product.base_unit,
                        unitPricePaise: i.unitPricePaise,
                        subtotalPaise: i.subtotalPaise,
                    })),
                    notes: notes.trim() || undefined,
                }),
            });

            if (!res.ok) {
                const data = await res.json();
                throw new Error(data.error ?? 'Failed to place quotation');
            }

            clearCart();
            toast.success('Quotation placed!');
            router.push('/seller/orders');
        } catch (err: unknown) {
            toast.error(err instanceof Error ? err.message : 'Something went wrong');
        } finally {
            setIsSubmitting(false);
        }
    };

    if (items.length === 0) {
        return (
            <div className="min-h-[60vh] flex flex-col items-center justify-center">
                <span className="text-7xl opacity-20">🛒</span>
                <p className="text-xl font-semibold text-slate-400 mt-4">Your cart is empty</p>
                <p className="text-sm text-slate-400 mt-1">Browse products and add items</p>
                <Link
                    href="/seller/products"
                    className="bg-blue-600 text-white px-6 py-2.5 rounded-xl mt-6 font-medium transition hover:bg-blue-700 hover:shadow-md hover:shadow-blue-200"
                >
                    Browse Products
                </Link>
            </div>
        );
    }

    return (
        <div className="max-w-5xl mx-auto px-6 py-8">
            {/* Header */}
            <div className="mb-8 flex items-baseline gap-3">
                <h1 className="text-3xl font-bold text-slate-900">Your Cart</h1>
                <span className="text-slate-500">
                    {itemCount} item{itemCount !== 1 ? 's' : ''}
                </span>
            </div>

            <div className="flex flex-col lg:flex-row gap-8">
                {/* LEFT — Cart Items */}
                <div className="flex-1 flex flex-col gap-4">
                    {items.map((item) => {
                        const step = item.product.base_unit === 'item' ? 1 : 0.001;

                        return (
                            <div
                                key={item.cartItemId}
                                className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5"
                            >
                                {/* Row 1: Name + unit badge + delete */}
                                <div className="flex justify-between items-start">
                                    <div className="flex items-center gap-2">
                                        <span className="font-bold text-slate-900">
                                            {item.product.name}
                                        </span>
                                        <span className="text-xs bg-blue-50 text-blue-700 rounded-full px-2.5 py-0.5 font-medium">
                                            {item.unitOrdered}
                                        </span>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => removeFromCart(item.cartItemId)}
                                        className="text-slate-300 hover:text-red-500 transition-colors text-lg p-1"
                                        title="Remove item"
                                    >
                                        🗑
                                    </button>
                                </div>

                                {/* Row 2: SKU */}
                                <p className="text-xs font-mono text-slate-400 mt-0.5">
                                    {item.product.sku}
                                </p>

                                {/* Row 3: Quantity controls */}
                                <div className="mt-4 flex items-center gap-3">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            updateQuantity(
                                                item.cartItemId,
                                                Math.max(step, item.quantityOrdered - step),
                                            )
                                        }
                                        className="w-9 h-9 rounded-xl border border-slate-200 flex items-center justify-center hover:bg-slate-50 text-slate-700 transition-colors"
                                    >
                                        −
                                    </button>
                                    <input
                                        type="number"
                                        value={item.quantityOrdered}
                                        step={step}
                                        min={step}
                                        onChange={(e) => {
                                            const v = parseFloat(e.target.value);
                                            if (!isNaN(v) && v > 0) {
                                                updateQuantity(item.cartItemId, v);
                                            }
                                        }}
                                        className="w-24 text-center rounded-xl border border-slate-200 px-2 py-1.5 text-sm font-bold outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-400"
                                    />
                                    <button
                                        type="button"
                                        onClick={() =>
                                            updateQuantity(
                                                item.cartItemId,
                                                item.quantityOrdered + step,
                                            )
                                        }
                                        className="w-9 h-9 rounded-xl border border-slate-200 flex items-center justify-center hover:bg-slate-50 text-slate-700 transition-colors"
                                    >
                                        +
                                    </button>
                                    <span className="text-sm text-slate-500">{item.unitOrdered}</span>
                                </div>

                                {/* Row 4: Base qty info + subtotal */}
                                <div className="mt-3 flex justify-between items-center">
                                    <span className="text-xs text-slate-500">
                                        {formatQty(item.quantityInBase, item.product.base_unit)} (base)
                                    </span>
                                    <span className="font-bold text-lg text-slate-900">
                                        {formatINR(item.subtotalPaise)}
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* RIGHT — Order Summary */}
                <div className="w-full lg:w-80 lg:sticky lg:top-24 h-fit">
                    <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
                        <h2 className="font-bold text-xl text-slate-900 mb-5">Order Summary</h2>
                        <div className="flex justify-between text-sm">
                            <span className="text-slate-500">Items</span>
                            <span className="font-semibold text-slate-900">{itemCount}</span>
                        </div>
                        <div className="flex justify-between items-baseline mt-3">
                            <span className="text-slate-500 text-sm">Subtotal</span>
                            <span className="font-bold text-2xl text-slate-900">
                                {formatINR(totalPaise)}
                            </span>
                        </div>
                        <hr className="border-slate-100 my-5" />
                        <textarea
                            placeholder="Notes or special instructions (optional)"
                            rows={3}
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            className="w-full rounded-xl border-slate-200 border text-sm p-3 focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none resize-none"
                        />
                        <button
                            type="button"
                            onClick={handlePlaceQuotation}
                            disabled={isSubmitting || items.length === 0}
                            className={`w-full mt-4 rounded-2xl py-4 font-bold text-base transition-all ${
                                isSubmitting || items.length === 0
                                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                    : 'bg-blue-600 hover:bg-blue-700 text-white hover:shadow-lg hover:shadow-blue-200'
                            }`}
                        >
                            {isSubmitting ? (
                                <span className="flex items-center justify-center gap-2">
                                    <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                                    Placing...
                                </span>
                            ) : (
                                'Place Quotation →'
                            )}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

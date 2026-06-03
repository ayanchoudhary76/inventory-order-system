'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import { toast } from 'react-hot-toast';
import { AVAILABLE_UNITS, formatINR } from '../../../lib/units';
import type { Product } from '../../../lib/types';

type OperationType = 'set' | 'add' | 'subtract';

const getStatusBadge = (quantity: number) => {
    if (quantity === 0) return { label: 'Out of Stock', classes: 'bg-red-100 text-red-700' };
    if (quantity < 100) return { label: 'Very Low', classes: 'bg-orange-100 text-orange-700' };
    if (quantity < 500) return { label: 'Low Stock', classes: 'bg-amber-100 text-amber-700' };
    return { label: 'In Stock', classes: 'bg-green-100 text-green-700' };
};

export default function AdminInventoryPage() {
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [activeEditId, setActiveEditId] = useState<string | null>(null);
    const [quantity, setQuantity] = useState('0');
    const [unit, setUnit] = useState<'g' | 'kg' | 'mL' | 'L' | 'item'>('g');
    const [operation, setOperation] = useState<OperationType>('set');
    const [updating, setUpdating] = useState(false);

    useEffect(() => {
        async function fetchProducts() {
            setLoading(true);
            setError('');
            try {
                const response = await fetch('/api/products');
                if (!response.ok) throw new Error('Failed to load products');
                const data: Product[] = await response.json();
                setProducts(data);
            } catch (err) {
                setError('Unable to load inventory.');
            } finally {
                setLoading(false);
            }
        }

        fetchProducts();
    }, []);

    const lowStockCount = useMemo(() => products.filter((p) => {
        const qty = parseFloat(String(p.stock_quantity_base));
        return qty > 0 && qty < 100;
    }).length, [products]);

    const outOfStockCount = useMemo(() => products.filter((p) => {
        const qty = parseFloat(String(p.stock_quantity_base));
        return qty === 0;
    }).length, [products]);

    const displayText = (product: Product) => {
        const qty = parseFloat(String(product.stock_quantity_base));
        if (isNaN(qty)) return '—';
        if (product.base_unit === 'g') {
            if (qty >= 1000) return `${(qty / 1000).toFixed(3)} kg`;
            return `${qty.toFixed(3)} g`;
        }
        if (product.base_unit === 'mL') {
            if (qty >= 1000) return `${(qty / 1000).toFixed(3)} L`;
            return `${qty.toFixed(3)} mL`;
        }
        return `${qty.toFixed(0)} items`;
    };

    const handleEdit = (product: Product) => {
        setActiveEditId(product.id);
        setQuantity('0');
        setUnit(product.base_unit === 'g' ? 'g' : product.base_unit === 'mL' ? 'mL' : 'item');
        setOperation('set');
    };

    const handleUpdateStock = async (product: Product) => {
        if (!activeEditId) return;
        setUpdating(true);

        try {
            const qty = Number(quantity);
            if (Number.isNaN(qty) || qty < 0) {
                throw new Error('Quantity must be a valid number');
            }

            const response = await fetch(`/api/inventory/${activeEditId}`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ quantity: qty, unit, operation }),
            });

            if (!response.ok) {
                throw new Error('Could not update stock');
            }

            const updatedProduct: Product = await response.json();
            setProducts((prev) => prev.map((item) => (item.id === updatedProduct.id ? updatedProduct : item)));
            setActiveEditId(null);
            toast.success('Stock updated');
        } catch (err) {
            toast.error('Unable to update stock.');
        } finally {
            setUpdating(false);
        }
    };

    const getStockColor = (product: Product) => {
        const qty = parseFloat(String(product.stock_quantity_base));
        if (qty === 0) return 'text-red-700';
        if (qty < 100) return 'text-red-600';
        if (qty < 500) return 'text-amber-600';
        return 'text-green-600';
    };

    return (
        <div>
            {/* Header */}
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900">Stock Management</h2>
                    <p className="mt-1 text-sm text-slate-500">Monitor and update inventory levels.</p>
                </div>
                <div className="flex gap-3">
                    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
                        <p className="text-xs text-slate-500 font-medium">Low Stock</p>
                        <p className="text-lg font-bold text-amber-600">{lowStockCount}</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
                        <p className="text-xs text-slate-500 font-medium">Out of Stock</p>
                        <p className="text-lg font-bold text-red-600">{outOfStockCount}</p>
                    </div>
                </div>
            </div>

            {/* Table */}
            <div className="rounded-2xl bg-white shadow-sm border border-slate-100 overflow-x-auto">
                <table className="min-w-[900px] w-full text-left text-sm">
                    <thead className="bg-slate-50 border-b border-slate-100">
                        <tr>
                            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">SKU</th>
                            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Product</th>
                            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Unit</th>
                            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Stock (base)</th>
                            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Display</th>
                            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Price</th>
                            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            Array.from({ length: 6 }).map((_, index) => (
                                <tr key={index} className="border-b border-slate-50">
                                    <td className="px-6 py-4"><div className="h-4 w-20 rounded-full bg-slate-100 animate-pulse" /></td>
                                    <td className="px-6 py-4"><div className="h-4 w-36 rounded-full bg-slate-100 animate-pulse" /></td>
                                    <td className="px-6 py-4"><div className="h-4 w-12 rounded-full bg-slate-100 animate-pulse" /></td>
                                    <td className="px-6 py-4"><div className="h-4 w-20 rounded-full bg-slate-100 animate-pulse ml-auto" /></td>
                                    <td className="px-6 py-4"><div className="h-4 w-24 rounded-full bg-slate-100 animate-pulse ml-auto" /></td>
                                    <td className="px-6 py-4"><div className="h-4 w-20 rounded-full bg-slate-100 animate-pulse ml-auto" /></td>
                                    <td className="px-6 py-4"><div className="h-4 w-16 rounded-full bg-slate-100 animate-pulse" /></td>
                                    <td className="px-6 py-4"><div className="h-4 w-20 rounded-full bg-slate-100 animate-pulse" /></td>
                                </tr>
                            ))
                        ) : (
                            products.map((product) => {
                                const stockNum = parseFloat(String(product.stock_quantity_base));
                                const status = getStatusBadge(stockNum);
                                const isEditing = activeEditId === product.id;
                                return (
                                    <Fragment key={product.id}>
                                        <tr className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                                            <td className="px-6 py-4 font-mono text-xs text-slate-500">{product.sku}</td>
                                            <td className="px-6 py-4 font-medium text-slate-900">{product.name}</td>
                                            <td className="px-6 py-4">
                                                <span className="text-xs bg-blue-50 text-blue-700 rounded-full px-2.5 py-0.5 font-medium">
                                                    {product.base_unit}
                                                </span>
                                            </td>
                                            <td className={`px-6 py-4 text-right font-mono text-sm tabular-nums font-medium ${getStockColor(product)}`}>
                                                {isNaN(stockNum) ? '—' : stockNum.toFixed(3)}
                                            </td>
                                            <td className="px-6 py-4 text-right text-sm text-slate-600 tabular-nums">{displayText(product)}</td>
                                            <td className="px-6 py-4 text-right text-sm font-medium text-slate-900 tabular-nums">{formatINR(product.base_price_paise)}</td>
                                            <td className="px-6 py-4">
                                                <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${status.classes}`}>
                                                    {status.label}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4">
                                                <button
                                                    type="button"
                                                    onClick={() => handleEdit(product)}
                                                    className="rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-purple-700"
                                                >
                                                    Update
                                                </button>
                                            </td>
                                        </tr>
                                        {isEditing ? (
                                            <tr className="border-b border-slate-100 bg-slate-50/50">
                                                <td colSpan={8} className="px-6 py-4">
                                                    <div className="rounded-xl bg-white p-5 shadow-sm border border-slate-100">
                                                        <div className="grid gap-4 lg:grid-cols-4">
                                                            <div>
                                                                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Quantity</label>
                                                                <input
                                                                    type="number"
                                                                    min="0"
                                                                    step="0.001"
                                                                    value={quantity}
                                                                    onChange={(event) => setQuantity(event.target.value)}
                                                                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-100"
                                                                />
                                                            </div>
                                                            <div>
                                                                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Unit</label>
                                                                <select
                                                                    value={unit}
                                                                    onChange={(event) => setUnit(event.target.value as 'g' | 'kg' | 'mL' | 'L' | 'item')}
                                                                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-100"
                                                                >
                                                                    {AVAILABLE_UNITS[product.base_unit].map((option) => (
                                                                        <option key={option} value={option}>{option}</option>
                                                                    ))}
                                                                </select>
                                                            </div>
                                                            <div>
                                                                <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Operation</label>
                                                                <select
                                                                    value={operation}
                                                                    onChange={(event) => setOperation(event.target.value as OperationType)}
                                                                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-purple-400 focus:outline-none focus:ring-2 focus:ring-purple-100"
                                                                >
                                                                    <option value="set">Set to</option>
                                                                    <option value="add">Add</option>
                                                                    <option value="subtract">Subtract</option>
                                                                </select>
                                                            </div>
                                                            <div className="flex items-end gap-2">
                                                                <button
                                                                    type="button"
                                                                    disabled={updating}
                                                                    onClick={() => handleUpdateStock(product)}
                                                                    className="flex-1 rounded-xl bg-purple-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-70"
                                                                >
                                                                    {updating ? 'Saving...' : 'Save'}
                                                                </button>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setActiveEditId(null)}
                                                                    className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
                                                                >
                                                                    Cancel
                                                                </button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                            </tr>
                                        ) : null}
                                    </Fragment>
                                );
                            })
                        )}
                    </tbody>
                </table>
            </div>

            {error ? <p className="mt-4 text-sm text-red-600">{error}</p> : null}
        </div>
    );
}

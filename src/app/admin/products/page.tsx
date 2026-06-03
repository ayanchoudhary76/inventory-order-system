'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { formatINR, formatQty } from '../../../lib/units';
import type { Product } from '../../../lib/types';
import ConfirmDialog from '../../../components/ui/ConfirmDialog';

export default function AdminProductsPage() {
    const [products, setProducts] = useState<Product[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [deleteId, setDeleteId] = useState<string | null>(null);
    const [deleteLoading, setDeleteLoading] = useState(false);

    useEffect(() => {
        async function load() {
            setLoading(true);
            setError('');
            try {
                const response = await fetch('/api/products');
                if (!response.ok) {
                    throw new Error('Unable to load products');
                }
                const data: Product[] = await response.json();
                setProducts(data);
            } catch (err) {
                setError('Failed to load products.');
            } finally {
                setLoading(false);
            }
        }

        load();
    }, []);

    const filteredProducts = useMemo(
        () =>
            products.filter((product) => {
                const query = searchTerm.toLowerCase();
                return (
                    product.name.toLowerCase().includes(query) ||
                    product.sku.toLowerCase().includes(query)
                );
            }),
        [products, searchTerm]
    );

    const handleDelete = async () => {
        if (!deleteId) {
            return;
        }
        setDeleteLoading(true);

        try {
            const response = await fetch(`/api/products/${deleteId}`, {
                method: 'DELETE',
            });
            if (!response.ok) {
                throw new Error('Delete failed');
            }
            setProducts((prev) => prev.filter((product) => product.id !== deleteId));
            setDeleteId(null);
        } catch (err) {
            setError('Could not delete the product.');
        } finally {
            setDeleteLoading(false);
        }
    };

    const getStockColor = (product: Product) => {
        const qty = parseFloat(String(product.stock_quantity_base));
        if (isNaN(qty) || qty === 0) return 'text-red-600';
        if (qty < 100) return 'text-orange-600';
        if (qty < 500) return 'text-amber-600';
        return 'text-green-600';
    };

    const renderStockLabel = (product: Product) => {
        const qty = parseFloat(String(product.stock_quantity_base));
        if (isNaN(qty)) return null;

        if (product.base_unit === 'g' && qty >= 1000) {
            const kilos = qty / 1000;
            return <span className="text-xs text-slate-400 ml-1">({formatQty(kilos, 'kg')})</span>;
        }

        if (product.base_unit === 'mL' && qty >= 1000) {
            const liters = qty / 1000;
            return <span className="text-xs text-slate-400 ml-1">({formatQty(liters, 'L')})</span>;
        }

        return null;
    };

    return (
        <div>
            {/* Header */}
            <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900">Products</h2>
                    <p className="mt-1 text-sm text-slate-500">{products.length} products in catalog</p>
                </div>
                <div className="flex items-center gap-3">
                    <div className="w-full sm:w-72">
                        <input
                            id="search"
                            value={searchTerm}
                            onChange={(event) => setSearchTerm(event.target.value)}
                            placeholder="Search by name or SKU..."
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 focus:bg-white focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
                        />
                    </div>
                    <Link
                        href="/admin/products/new"
                        className="inline-flex items-center justify-center rounded-xl bg-purple-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-purple-700 whitespace-nowrap"
                    >
                        + Add Product
                    </Link>
                </div>
            </div>

            {/* Table */}
            <div className="rounded-2xl bg-white shadow-sm border border-slate-100 overflow-x-auto">
                <table className="min-w-[900px] w-full text-left">
                    <thead className="bg-slate-50 border-b border-slate-100">
                        <tr>
                            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">SKU</th>
                            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Name</th>
                            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Category</th>
                            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Unit</th>
                            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Price</th>
                            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider text-right">Stock</th>
                            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Status</th>
                            <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading
                            ? Array.from({ length: 5 }).map((_, index) => (
                                <tr key={index} className="border-b border-slate-50 animate-pulse">
                                    <td className="px-6 py-4"><div className="h-4 w-20 rounded-full bg-slate-100" /></td>
                                    <td className="px-6 py-4"><div className="h-4 w-40 rounded-full bg-slate-100" /></td>
                                    <td className="px-6 py-4"><div className="h-4 w-24 rounded-full bg-slate-100" /></td>
                                    <td className="px-6 py-4"><div className="h-4 w-12 rounded-full bg-slate-100" /></td>
                                    <td className="px-6 py-4"><div className="h-4 w-20 rounded-full bg-slate-100 ml-auto" /></td>
                                    <td className="px-6 py-4"><div className="h-4 w-20 rounded-full bg-slate-100 ml-auto" /></td>
                                    <td className="px-6 py-4"><div className="h-4 w-16 rounded-full bg-slate-100" /></td>
                                    <td className="px-6 py-4"><div className="h-4 w-24 rounded-full bg-slate-100" /></td>
                                </tr>
                            ))
                            : filteredProducts.length > 0
                                ? filteredProducts.map((product) => (
                                    <tr key={product.id} className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors">
                                        <td className="px-6 py-4 font-mono text-xs text-slate-500">{product.sku}</td>
                                        <td className="px-6 py-4 font-medium text-slate-900">{product.name}</td>
                                        <td className="px-6 py-4 text-sm text-slate-600">{product.category_name ?? '—'}</td>
                                        <td className="px-6 py-4">
                                            <span className="text-xs bg-blue-50 text-blue-700 rounded-full px-2.5 py-0.5 font-medium">
                                                {product.base_unit}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-right text-sm font-medium text-slate-900 tabular-nums">
                                            {formatINR(product.base_price_paise)}/{product.base_unit}
                                        </td>
                                        <td className={`px-6 py-4 text-right text-sm tabular-nums font-medium ${getStockColor(product)}`}>
                                            {formatQty(product.stock_quantity_base, product.base_unit)}
                                            {renderStockLabel(product)}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                                    product.is_active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'
                                                }`}
                                            >
                                                {product.is_active ? 'Active' : 'Inactive'}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2">
                                                <Link
                                                    href={`/admin/products/${product.id}/edit`}
                                                    className="text-blue-600 hover:text-blue-800 text-sm font-medium transition-colors"
                                                >
                                                    Edit
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() => setDeleteId(product.id)}
                                                    className="text-red-500 hover:text-red-700 text-sm font-medium transition-colors"
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                                : (
                                    <tr className="border-b border-slate-50">
                                        <td colSpan={8} className="px-6 py-16 text-center text-slate-400">
                                            No products found.
                                        </td>
                                    </tr>
                                )}
                    </tbody>
                </table>
            </div>

            {error ? <p className="mt-4 text-sm text-red-600">{error}</p> : null}

            <ConfirmDialog
                isOpen={Boolean(deleteId)}
                title="Delete product"
                message="This will mark the product as inactive. Are you sure?"
                confirmLabel="Delete"
                confirmVariant="red"
                isLoading={deleteLoading}
                onConfirm={handleDelete}
                onCancel={() => setDeleteId(null)}
            />
        </div>
    );
}

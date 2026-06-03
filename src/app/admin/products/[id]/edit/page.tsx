'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import { formatQty } from '../../../../../lib/units';
import type { Category, Product } from '../../../../../lib/types';

interface EditProductPageProps {
    params: { id: string };
}

export default function EditProductPage({ params }: EditProductPageProps) {
    const router = useRouter();
    const [product, setProduct] = useState<Product | null>(null);
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [name, setName] = useState('');
    const [sku, setSku] = useState('');
    const [description, setDescription] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [baseUnit, setBaseUnit] = useState<'g' | 'mL' | 'item'>('g');
    const [priceINR, setPriceINR] = useState('0.00');
    const [stock, setStock] = useState('0');

    useEffect(() => {
        async function loadData() {
            setLoading(true);
            try {
                const [productRes, categoriesRes] = await Promise.all([
                    fetch(`/api/products/${params.id}`),
                    fetch('/api/categories'),
                ]);

                if (!productRes.ok) {
                    throw new Error('Unable to load product');
                }

                const productData: Product = await productRes.json();
                const categoryData: Category[] = await categoriesRes.json();

                setProduct(productData);
                setName(productData.name);
                setSku(productData.sku);
                setDescription(productData.description ?? '');
                setCategoryId(productData.category_id ?? '');
                setBaseUnit(productData.base_unit);
                setPriceINR((productData.base_price_paise / 100).toFixed(2));
                setStock(productData.stock_quantity_base.toString());
                setCategories(categoryData);
            } catch (error) {
                toast.error('Unable to load product details.');
            } finally {
                setLoading(false);
            }
        }

        loadData();
    }, [params.id]);

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSaving(true);

        try {
            const base_price_paise = Math.round(Number(priceINR) * 100);
            const stock_quantity_base = Number(stock);

            const response = await fetch(`/api/products/${params.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name,
                    sku,
                    description: description || undefined,
                    category_id: categoryId || undefined,
                    base_unit: baseUnit,
                    base_price_paise,
                    stock_quantity_base,
                }),
            });

            if (!response.ok) {
                throw new Error('Update failed');
            }

            toast.success('Product updated successfully.');
            router.push('/admin/products');
        } catch (error) {
            toast.error('Unable to save changes.');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <div className="rounded-3xl bg-white p-8 shadow-sm">
                <div className="animate-pulse space-y-4">
                    <div className="h-10 w-72 rounded-2xl bg-slate-200" />
                    <div className="h-6 w-52 rounded-2xl bg-slate-200" />
                    <div className="h-72 rounded-3xl bg-slate-200" />
                </div>
            </div>
        );
    }

    if (!product) {
        return <div className="rounded-3xl bg-white p-8 text-slate-700">Product not found.</div>;
    }

    return (
        <div>
            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <Link href="/admin/products" className="text-sm text-blue-600 hover:underline">
                        ← Products
                    </Link>
                    <h1 className="mt-4 text-3xl font-semibold text-slate-900">Edit Product</h1>
                    <p className="mt-2 text-sm text-slate-500">Editing {product.name}</p>
                </div>
            </div>

            <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
                <div className="rounded-3xl bg-white p-8 shadow-sm">
                    <form className="space-y-6" onSubmit={handleSubmit}>
                        <div>
                            <label htmlFor="name" className="block text-sm font-medium text-slate-700">
                                Product Name
                            </label>
                            <input
                                id="name"
                                value={name}
                                onChange={(event) => setName(event.target.value)}
                                required
                                className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                            />
                        </div>

                        <div>
                            <label htmlFor="sku" className="block text-sm font-medium text-slate-700">
                                SKU
                            </label>
                            <input
                                id="sku"
                                value={sku}
                                onChange={(event) => setSku(event.target.value)}
                                required
                                className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                            />
                            <p className="mt-2 text-sm text-slate-500">Unique identifier e.g. CHEM-001</p>
                        </div>

                        <div>
                            <label htmlFor="description" className="block text-sm font-medium text-slate-700">
                                Description
                            </label>
                            <textarea
                                id="description"
                                value={description}
                                onChange={(event) => setDescription(event.target.value)}
                                rows={3}
                                className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                            />
                        </div>

                        <div>
                            <label htmlFor="category" className="block text-sm font-medium text-slate-700">
                                Category
                            </label>
                            <select
                                id="category"
                                value={categoryId}
                                onChange={(event) => setCategoryId(event.target.value)}
                                className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                            >
                                <option value="">Select a category</option>
                                {categories.map((category) => (
                                    <option key={category.id} value={category.id}>
                                        {category.name}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <span className="block text-sm font-medium text-slate-700">Base Unit</span>
                            <div className="mt-3 grid gap-3 sm:grid-cols-3">
                                {[
                                    { value: 'g', label: 'Grams (g)', description: 'for powders and solids', icon: '⚖️' },
                                    { value: 'mL', label: 'Milliliters (mL)', description: 'for liquids', icon: '💧' },
                                    { value: 'item', label: 'Items (item)', description: 'for countable products', icon: '📦' },
                                ].map((option) => (
                                    <button
                                        key={option.value}
                                        type="button"
                                        onClick={() => setBaseUnit(option.value as 'g' | 'mL' | 'item')}
                                        className={`rounded-3xl border px-4 py-4 text-left transition ${baseUnit === option.value
                                                ? 'border-blue-600 bg-blue-50'
                                                : 'border-slate-200 bg-white hover:border-slate-300'
                                            }`}
                                    >
                                        <div className="flex items-center gap-3 text-sm font-semibold text-slate-900">
                                            <span>{option.icon}</span>
                                            <span>{option.label}</span>
                                        </div>
                                        <p className="mt-2 text-sm text-slate-500">{option.description}</p>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div>
                            <label htmlFor="price" className="block text-sm font-medium text-slate-700">
                                Price (₹ per {baseUnit})
                            </label>
                            <input
                                id="price"
                                type="number"
                                min="0"
                                step="0.01"
                                value={priceINR}
                                onChange={(event) => setPriceINR(event.target.value)}
                                required
                                className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                            />
                            <p className="mt-2 text-sm text-slate-500">Stored as paise internally. Users can order in larger units.</p>
                        </div>

                        <div>
                            <label htmlFor="stock" className="block text-sm font-medium text-slate-700">
                                Initial Stock ({baseUnit})
                            </label>
                            <input
                                id="stock"
                                type="number"
                                min="0"
                                step="0.001"
                                value={stock}
                                onChange={(event) => setStock(event.target.value)}
                                className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={saving}
                            className="w-full rounded-2xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70"
                        >
                            {saving ? 'Saving...' : 'Save Changes'}
                        </button>
                    </form>
                </div>

                <aside className="rounded-3xl bg-slate-50 p-8 shadow-sm">
                    <div className="rounded-3xl bg-white p-6 shadow-sm">
                        <p className="text-sm font-semibold text-slate-900">Product info</p>
                        <div className="mt-5 space-y-4 text-sm text-slate-600">
                            <div>
                                <p className="text-slate-500">Created</p>
                                <p>{new Date(product.created_at).toLocaleString()}</p>
                            </div>
                            <div>
                                <p className="text-slate-500">Last Updated</p>
                                <p>{new Date(product.updated_at).toLocaleString()}</p>
                            </div>
                            <div>
                                <p className="text-slate-500">Current Stock</p>
                                <p>{formatQty(product.stock_quantity_base, product.base_unit)}</p>
                            </div>
                        </div>
                    </div>
                </aside>
            </div>
        </div>
    );
}

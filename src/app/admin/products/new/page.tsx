'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'react-hot-toast';
import type { Category } from '../../../../lib/types';

export default function NewProductPage() {
    const router = useRouter();
    const [name, setName] = useState('');
    const [sku, setSku] = useState('');
    const [description, setDescription] = useState('');
    const [categoryId, setCategoryId] = useState('');
    const [categories, setCategories] = useState<Category[]>([]);
    const [baseUnit, setBaseUnit] = useState<'g' | 'mL' | 'item'>('g');
    const [priceINR, setPriceINR] = useState('0.00');
    const [stock, setStock] = useState('0');
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [newCategoryName, setNewCategoryName] = useState('');
    const [newCategoryDescription, setNewCategoryDescription] = useState('');
    const [showNewCategoryInput, setShowNewCategoryInput] = useState(false);

    useEffect(() => {
        async function loadCategories() {
            setLoading(true);
            try {
                const response = await fetch('/api/categories');
                const data: Category[] = await response.json();
                setCategories(data);
            } catch (error) {
                toast.error('Unable to load categories.');
            } finally {
                setLoading(false);
            }
        }

        loadCategories();
    }, []);

    const autoGenerateSku = () => {
        const prefix = name.trim().slice(0, 4).toUpperCase().replace(/[^A-Z0-9]/g, '') || 'PRD';
        const suffix = Math.floor(100 + Math.random() * 900).toString();
        setSku(`${prefix}-${suffix}`);
    };

    const createCategory = async () => {
        if (!newCategoryName.trim()) {
            toast.error('Enter a new category name first.');
            return;
        }

        try {
            const response = await fetch('/api/categories', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name: newCategoryName.trim(), description: newCategoryDescription.trim() || undefined }),
            });
            if (!response.ok) {
                throw new Error('Category creation failed');
            }
            const category: Category = await response.json();
            setCategories((prev) => [...prev, category]);
            setCategoryId(category.id);
            setShowNewCategoryInput(false);
            setNewCategoryName('');
            setNewCategoryDescription('');
            toast.success('Category created.');
        } catch (err) {
            toast.error('Could not create category.');
        }
    };

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSubmitting(true);

        try {
            const base_price_paise = Math.round(Number(priceINR) * 100);
            const stock_quantity_base = Number(stock);

            const response = await fetch('/api/products', {
                method: 'POST',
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
                throw new Error('Product creation failed');
            }

            toast.success('Product created successfully.');
            router.push('/admin/products');
        } catch (error) {
            toast.error('Unable to create product.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div>
            <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <Link href="/admin/products" className="text-sm text-blue-600 hover:underline">
                        ← Products
                    </Link>
                    <h1 className="mt-4 text-3xl font-semibold text-slate-900">Add New Product</h1>
                </div>
            </div>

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
                        <div className="flex items-center justify-between">
                            <label htmlFor="sku" className="block text-sm font-medium text-slate-700">
                                SKU
                            </label>
                            <button
                                type="button"
                                onClick={autoGenerateSku}
                                className="text-sm font-medium text-blue-600 hover:text-blue-800"
                            >
                                Auto-generate
                            </button>
                        </div>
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
                            value={categoryId || (showNewCategoryInput ? '__new__' : '')}
                            onChange={(event) => {
                                if (event.target.value === '__new__') {
                                    setShowNewCategoryInput(true);
                                    setCategoryId('');
                                } else {
                                    setShowNewCategoryInput(false);
                                    setCategoryId(event.target.value);
                                }
                            }}
                            className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        >
                            <option value="">Select a category</option>
                            {categories.map((category) => (
                                <option key={category.id} value={category.id}>
                                    {category.name}
                                </option>
                            ))}
                            <option value="__new__">+ Add new category</option>
                        </select>
                        {showNewCategoryInput ? (
                            <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                                <div className="mb-4">
                                    <label htmlFor="newCategoryName" className="block text-sm font-medium text-slate-700">
                                        New category name
                                    </label>
                                    <input
                                        id="newCategoryName"
                                        value={newCategoryName}
                                        onChange={(event) => setNewCategoryName(event.target.value)}
                                        className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    />
                                </div>
                                <div className="mb-4">
                                    <label htmlFor="newCategoryDescription" className="block text-sm font-medium text-slate-700">
                                        Description
                                    </label>
                                    <input
                                        id="newCategoryDescription"
                                        value={newCategoryDescription}
                                        onChange={(event) => setNewCategoryDescription(event.target.value)}
                                        className="mt-2 w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    />
                                </div>
                                <button
                                    type="button"
                                    onClick={createCategory}
                                    className="rounded-2xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
                                >
                                    Create category
                                </button>
                            </div>
                        ) : null}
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
                        {Number(priceINR) > 0 && baseUnit === 'g' ? (
                            <p className="mt-2 text-sm text-slate-600">= ₹{(Number(priceINR) * 1000).toFixed(2)} per kg</p>
                        ) : null}
                        {Number(priceINR) > 0 && baseUnit === 'mL' ? (
                            <p className="mt-2 text-sm text-slate-600">= ₹{(Number(priceINR) * 1000).toFixed(2)} per L</p>
                        ) : null}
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
                        disabled={submitting}
                        className="w-full rounded-2xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70"
                    >
                        {submitting ? 'Creating...' : 'Create Product'}
                    </button>
                </form>
            </div>
        </div>
    );
}

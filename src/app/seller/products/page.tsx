'use client';

import { useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import ProductCard from '../../../components/ProductCard';
import AddToCartDialog from '../../../components/AddToCartDialog';
import { useCart } from '@/context/CartContext';
import type { Product } from '../../../lib/types';
import type { DisplayUnit } from '../../../lib/units';

const sortOptions = [
    { value: 'name-asc', label: 'Name A–Z' },
    { value: 'name-desc', label: 'Name Z–A' },
    { value: 'price-asc', label: 'Price: Low → High' },
    { value: 'price-desc', label: 'Price: High → Low' },
] as const;

type SortOption = (typeof sortOptions)[number]['value'];
type UnitFilter = 'all' | 'g' | 'mL' | 'item';

export default function SellerProductsPage() {
    const { addToCart } = useCart();
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All Categories');
    const [unitFilter, setUnitFilter] = useState<UnitFilter>('all');
    const [sortOption, setSortOption] = useState<SortOption>('name-asc');
    const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
    const [isDialogOpen, setIsDialogOpen] = useState(false);

    useEffect(() => {
        async function fetchProducts() {
            setLoading(true);
            try {
                const response = await fetch('/api/products');
                if (!response.ok) throw new Error('Unable to fetch products');
                const data: Product[] = await response.json();
                setProducts(data);
            } catch (error) {
                console.error(error);
            } finally {
                setLoading(false);
            }
        }

        fetchProducts();
    }, []);

    const categories = useMemo(() => {
        return [
            'All Categories',
            ...Array.from(
                new Set(
                    products
                        .map((product) => product.category_name)
                        .filter((category): category is string => Boolean(category)),
                ),
            ),
        ];
    }, [products]);

    const filteredProducts = useMemo(() => {
        return products
            .filter((product) => {
                const query = searchQuery.trim().toLowerCase();
                const matchesQuery = query
                    ? product.name.toLowerCase().includes(query) || product.sku.toLowerCase().includes(query)
                    : true;
                const matchesCategory =
                    selectedCategory === 'All Categories' || product.category_name === selectedCategory;
                const matchesUnit =
                    unitFilter === 'all'
                        ? true
                        : unitFilter === 'g'
                            ? product.base_unit === 'g'
                            : unitFilter === 'mL'
                                ? product.base_unit === 'mL'
                                : product.base_unit === 'item';

                return matchesQuery && matchesCategory && matchesUnit;
            })
            .sort((a, b) => {
                switch (sortOption) {
                    case 'name-asc':
                        return a.name.localeCompare(b.name);
                    case 'name-desc':
                        return b.name.localeCompare(a.name);
                    case 'price-asc':
                        return parseFloat(String(a.base_price_paise)) - parseFloat(String(b.base_price_paise));
                    case 'price-desc':
                        return parseFloat(String(b.base_price_paise)) - parseFloat(String(a.base_price_paise));
                    default:
                        return 0;
                }
            });
    }, [products, searchQuery, selectedCategory, unitFilter, sortOption]);

    const handleAddToCart = (product: Product) => {
        setSelectedProduct(product);
        setIsDialogOpen(true);
    };

    const handleConfirmAddToCart = (item: {
        product: Product;
        unitOrdered: DisplayUnit;
        quantityOrdered: number;
        quantityInBase: number;
        unitPricePaise: number;
        subtotalPaise: number;
    }) => {
        addToCart({
            product: item.product,
            unitOrdered: item.unitOrdered,
            quantityOrdered: item.quantityOrdered,
            quantityInBase: item.quantityInBase,
            unitPricePaise: item.unitPricePaise,
            subtotalPaise: item.subtotalPaise,
        });
        toast.success(`${item.product.name} added to cart!`);
        setIsDialogOpen(false);
        setSelectedProduct(null);
    };

    const resetFilters = () => {
        setSearchQuery('');
        setSelectedCategory('All Categories');
        setUnitFilter('all');
        setSortOption('name-asc');
    };

    return (
        <div className="pb-10">
            <div className="px-4 pt-6 sm:px-6 lg:px-8">
                {/* Header */}
                <div className="mb-6">
                    <h1 className="text-2xl font-bold text-slate-900">Browse Products</h1>
                    <p className="mt-1 text-sm text-slate-500">
                        Showing {filteredProducts.length} of {products.length} products
                    </p>
                </div>

                {/* Filter bar */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 mb-6">
                    <div className="flex flex-wrap gap-3 items-center">
                        {/* Search */}
                        <div className="flex-1 min-w-48">
                            <input
                                type="search"
                                value={searchQuery}
                                onChange={(event) => setSearchQuery(event.target.value)}
                                placeholder="Search by name or SKU..."
                                className="w-full rounded-xl border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 border focus:bg-white focus:border-blue-400 focus:ring-2 focus:ring-blue-100 outline-none transition"
                            />
                        </div>

                        {/* Category */}
                        <select
                            value={selectedCategory}
                            onChange={(event) => setSelectedCategory(event.target.value)}
                            className="rounded-xl border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 border outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition"
                        >
                            {categories.map((category) => (
                                <option key={category} value={category}>{category}</option>
                            ))}
                        </select>

                        {/* Unit type pills */}
                        <div className="flex gap-2">
                            {[
                                { value: 'all', label: 'All' },
                                { value: 'g', label: '⚖️ Weight' },
                                { value: 'mL', label: '💧 Volume' },
                                { value: 'item', label: '📦 Count' },
                            ].map((filter) => {
                                const active = unitFilter === filter.value;
                                return (
                                    <button
                                        key={filter.value}
                                        type="button"
                                        onClick={() => setUnitFilter(filter.value as UnitFilter)}
                                        className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-all ${
                                            active
                                                ? 'bg-blue-600 text-white border-blue-600'
                                                : 'bg-white text-slate-600 border-slate-200 hover:border-blue-300'
                                        }`}
                                    >
                                        {filter.label}
                                    </button>
                                );
                            })}
                        </div>

                        {/* Sort */}
                        <select
                            value={sortOption}
                            onChange={(event) => setSortOption(event.target.value as SortOption)}
                            className="rounded-xl border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 border outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition"
                        >
                            {sortOptions.map((option) => (
                                <option key={option.value} value={option.value}>{option.label}</option>
                            ))}
                        </select>

                        {/* Reset */}
                        <button
                            type="button"
                            onClick={resetFilters}
                            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
                        >
                            Reset
                        </button>
                    </div>
                </div>
            </div>

            <div className="px-4 sm:px-6 lg:px-8">
                {loading ? (
                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {Array.from({ length: 8 }).map((_, index) => (
                            <div key={index} className="animate-pulse rounded-2xl border border-slate-100 bg-white p-5">
                                <div className="h-5 w-3/5 rounded-full bg-slate-100" />
                                <div className="mt-3 h-4 w-2/5 rounded-full bg-slate-100" />
                                <div className="mt-5 h-28 rounded-xl bg-slate-100" />
                                <div className="mt-5 h-10 rounded-xl bg-slate-100" />
                            </div>
                        ))}
                    </div>
                ) : filteredProducts.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                        <p className="text-xl font-semibold text-slate-900">No products found</p>
                        <p className="mt-2 text-sm text-slate-500">Try adjusting your filters.</p>
                        <button
                            type="button"
                            onClick={resetFilters}
                            className="mt-6 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
                        >
                            Reset Filters
                        </button>
                    </div>
                ) : (
                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {filteredProducts.map((product) => (
                            <ProductCard key={product.id} product={product} onAddToCart={handleAddToCart} />
                        ))}
                    </div>
                )}
            </div>

            <AddToCartDialog
                product={selectedProduct}
                isOpen={isDialogOpen}
                onClose={() => setIsDialogOpen(false)}
                onConfirm={handleConfirmAddToCart}
            />
        </div>
    );
}

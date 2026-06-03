'use client';

import { formatINR, priceInDisplayUnit } from '../lib/units';
import type { Product } from '../lib/types';

const categoryColors: Record<string, string> = {
    Chemicals: 'bg-blue-100 text-blue-700',
    Reagents: 'bg-purple-100 text-purple-700',
    Solvents: 'bg-emerald-100 text-emerald-700',
    Compounds: 'bg-orange-100 text-orange-700',
    Formulations: 'bg-pink-100 text-pink-700',
    Acids: 'bg-red-100 text-red-700',
    Bases: 'bg-cyan-100 text-cyan-700',
    Indicators: 'bg-violet-100 text-violet-700',
    'Lab Supplies': 'bg-teal-100 text-teal-700',
    Equipment: 'bg-amber-100 text-amber-700',
};

const nameForCategory = (categoryName?: string) => categoryName || 'Uncategorized';

const getBadgeClasses = (categoryName?: string) => {
    const label = nameForCategory(categoryName);
    return categoryColors[label] ?? 'bg-slate-100 text-slate-700';
};

const stockBadge = (stock: number) => {
    if (stock === 0) return { label: 'Out of Stock', classes: 'bg-red-50 text-red-600' };
    if (stock < 100) return { label: 'Very Low', classes: 'bg-orange-50 text-orange-700' };
    if (stock < 500) return { label: 'Low Stock', classes: 'bg-amber-50 text-amber-700' };
    return { label: 'In Stock', classes: 'bg-green-50 text-green-700' };
};

const baseUnitLabel = (unit: string) => {
    if (unit === 'g') return 'g';
    if (unit === 'mL') return 'mL';
    return 'item';
};

export default function ProductCard({
    product,
    onAddToCart,
}: {
    product: Product;
    onAddToCart: (product: Product) => void;
}) {
    const stock = parseFloat(String(product.stock_quantity_base));
    const badge = stockBadge(isNaN(stock) ? 0 : stock);
    const baseUnit = baseUnitLabel(product.base_unit);

    const primaryPrice = formatINR(priceInDisplayUnit(product.base_price_paise, baseUnit));
    const secondaryPrice =
        product.base_unit === 'g'
            ? formatINR(priceInDisplayUnit(product.base_price_paise, 'kg'))
            : product.base_unit === 'mL'
                ? formatINR(priceInDisplayUnit(product.base_price_paise, 'L'))
                : null;

    return (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md hover:border-blue-200 transition-all duration-200 flex flex-col overflow-hidden">
            {/* Top section */}
            <div className="p-5 flex-1">
                <div className="flex justify-between items-start mb-3">
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${getBadgeClasses(product.category_name)}`}>
                        {nameForCategory(product.category_name)}
                    </span>
                    <span className={`text-xs font-medium px-2 py-1 rounded-full ${badge.classes}`}>
                        {badge.label}
                    </span>
                </div>
                <h3 className="font-bold text-slate-900 text-base leading-tight mb-1 line-clamp-2">{product.name}</h3>
                <p className="font-mono text-xs text-slate-400">{product.sku}</p>
            </div>

            {/* Price section */}
            <div className="bg-gradient-to-br from-slate-50 to-blue-50/30 mx-4 mb-4 rounded-xl p-4">
                <p className="text-xs font-semibold text-slate-400 tracking-wider mb-2">PRICE</p>
                <p className="text-xl font-bold text-slate-900">{primaryPrice} / {baseUnit}</p>
                {secondaryPrice ? (
                    <p className="text-sm text-slate-500 mt-0.5">
                        {secondaryPrice} / {product.base_unit === 'g' ? 'kg' : 'L'}
                    </p>
                ) : null}
            </div>

            {/* Button */}
            <div className="p-4 pt-0">
                <button
                    type="button"
                    onClick={() => onAddToCart(product)}
                    disabled={isNaN(stock) || stock <= 0}
                    className={`w-full py-2.5 rounded-xl font-medium text-sm transition-all duration-200 ${
                        isNaN(stock) || stock <= 0
                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            : 'bg-blue-600 hover:bg-blue-700 text-white hover:shadow-md hover:shadow-blue-200'
                    }`}
                >
                    Add to Cart
                </button>
            </div>
        </div>
    );
}

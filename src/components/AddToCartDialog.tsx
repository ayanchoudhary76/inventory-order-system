'use client';

import { useEffect, useState } from 'react';
import { AVAILABLE_UNITS, UNIT_LABELS, calcSubtotal, formatINR, formatQty, priceInDisplayUnit, toBaseUnit } from '../lib/units';
import type { Product } from '../lib/types';
import type { DisplayUnit } from '../lib/units';

const PRESET_QUANTITIES: Record<DisplayUnit, number[]> = {
    g: [10, 50, 100, 500],
    kg: [0.5, 1, 5, 10],
    mL: [10, 50, 100, 500],
    L: [0.5, 1, 5, 10],
    item: [1, 5, 10, 25],
};

export default function AddToCartDialog({
    product,
    isOpen,
    onClose,
    onConfirm,
}: {
    product: Product | null;
    isOpen: boolean;
    onClose: () => void;
    onConfirm: (item: {
        product: Product;
        unitOrdered: DisplayUnit;
        quantityOrdered: number;
        quantityInBase: number;
        unitPricePaise: number;
        subtotalPaise: number;
    }) => void;
}) {
    const [selectedUnit, setSelectedUnit] = useState<DisplayUnit>('item');
    const [quantity, setQuantity] = useState(1);

    useEffect(() => {
        if (!product) return;
        const available = AVAILABLE_UNITS[product.base_unit];
        setSelectedUnit(available[0]);
        setQuantity(product.base_unit === 'item' ? 1 : 1);
    }, [product]);

    const availableUnits = product ? AVAILABLE_UNITS[product.base_unit] : [];
    const unitPricePaise = product ? priceInDisplayUnit(product.base_price_paise, selectedUnit) : 0;
    const subtotalPaise = product ? calcSubtotal(quantity, selectedUnit, product.base_price_paise) : 0;
    const quantityStep = selectedUnit === 'item' ? 1 : 0.001;
    const isQuantityValid = !Number.isNaN(quantity) && quantity > 0;
    const presets = PRESET_QUANTITIES[selectedUnit] ?? [1, 5, 10];

    if (!isOpen || !product) return null;

    return (
        <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm px-0 sm:px-4"
            onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
        >
            <div className="relative w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl overflow-hidden animate-in">
                {/* Gradient header */}
                <div className="bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-700 px-6 py-5 text-white">
                    <div className="flex justify-between items-start">
                        <div>
                            <h3 className="font-bold text-lg leading-tight">{product.name}</h3>
                            <p className="font-mono text-blue-200 text-xs mt-1">{product.sku}</p>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center text-white transition-colors text-sm"
                        >
                            ✕
                        </button>
                    </div>
                    <div className="mt-3 flex items-baseline gap-2">
                        <span className="text-2xl font-bold">{formatINR(unitPricePaise)}</span>
                        <span className="text-blue-200 text-sm">per {UNIT_LABELS[selectedUnit].toLowerCase()}</span>
                    </div>
                </div>

                <div className="px-6 py-5 space-y-5">
                    {/* Unit selector — visual cards */}
                    <div>
                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Choose Unit</label>
                        <div className="grid grid-cols-2 gap-3 mt-3">
                            {availableUnits.map((unit) => {
                                const active = selectedUnit === unit;
                                const price = priceInDisplayUnit(product.base_price_paise, unit);
                                return (
                                    <button
                                        key={unit}
                                        type="button"
                                        onClick={() => {
                                            setSelectedUnit(unit);
                                            setQuantity(unit === 'item' ? 1 : 1);
                                        }}
                                        className={`relative p-4 rounded-2xl border-2 text-left transition-all duration-200 ${
                                            active
                                                ? 'border-blue-600 bg-blue-50 shadow-sm'
                                                : 'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50'
                                        }`}
                                    >
                                        {active && (
                                            <span className="absolute top-2 right-2 w-5 h-5 bg-blue-600 rounded-full flex items-center justify-center">
                                                <span className="text-white text-xs">✓</span>
                                            </span>
                                        )}
                                        <span className={`text-lg font-bold block ${active ? 'text-blue-700' : 'text-slate-900'}`}>
                                            {unit}
                                        </span>
                                        <span className={`text-xs block mt-0.5 ${active ? 'text-blue-600' : 'text-slate-500'}`}>
                                            {UNIT_LABELS[unit]}
                                        </span>
                                        <span className={`text-sm font-semibold block mt-2 ${active ? 'text-blue-700' : 'text-slate-700'}`}>
                                            {formatINR(price)}/{unit}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Quantity section */}
                    <div>
                        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                            Quantity ({UNIT_LABELS[selectedUnit]})
                        </label>

                        {/* Preset buttons */}
                        <div className="flex flex-wrap gap-2 mt-3">
                            {presets.map((preset) => (
                                <button
                                    key={preset}
                                    type="button"
                                    onClick={() => setQuantity(preset)}
                                    className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${
                                        quantity === preset
                                            ? 'bg-blue-600 text-white border-blue-600'
                                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-blue-300'
                                    }`}
                                >
                                    {preset} {selectedUnit}
                                </button>
                            ))}
                        </div>

                        {/* Custom quantity input */}
                        <div className="flex items-center gap-2 mt-3">
                            <button
                                type="button"
                                onClick={() => setQuantity((prev) => Math.max(quantityStep, Number((prev - quantityStep).toFixed(3))))}
                                className="w-11 h-11 rounded-xl border-2 border-slate-200 bg-white flex items-center justify-center text-lg text-slate-700 hover:bg-slate-50 hover:border-blue-300 transition-all font-bold"
                            >
                                −
                            </button>
                            <div className="flex-1 relative">
                                <input
                                    type="number"
                                    min={quantityStep}
                                    step={quantityStep}
                                    value={quantity}
                                    onChange={(event) => setQuantity(Number(event.target.value))}
                                    className="w-full text-center text-xl font-bold text-slate-900 border-2 border-slate-200 rounded-xl px-4 py-2.5 focus:ring-2 focus:ring-blue-100 focus:border-blue-400 outline-none transition-all"
                                />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm font-medium">
                                    {selectedUnit}
                                </span>
                            </div>
                            <button
                                type="button"
                                onClick={() => setQuantity((prev) => Number((prev + quantityStep).toFixed(3)))}
                                className="w-11 h-11 rounded-xl border-2 border-slate-200 bg-white flex items-center justify-center text-lg text-slate-700 hover:bg-slate-50 hover:border-blue-300 transition-all font-bold"
                            >
                                +
                            </button>
                        </div>
                    </div>

                    {/* Price summary */}
                    <div className="bg-gradient-to-br from-slate-50 to-blue-50/50 rounded-2xl p-4 border border-slate-100">
                        {isQuantityValid ? (
                            <>
                                <div className="flex justify-between items-center text-sm text-slate-600">
                                    <span>Calculation</span>
                                    <span className="font-mono text-xs text-slate-400">
                                        {formatQty(quantity, selectedUnit)} × {formatINR(unitPricePaise)}/{selectedUnit}
                                    </span>
                                </div>
                                <div className="flex justify-between items-baseline mt-2">
                                    <span className="text-sm font-medium text-slate-700">Total</span>
                                    <span className="text-3xl font-bold text-blue-700">{formatINR(subtotalPaise)}</span>
                                </div>
                                {selectedUnit !== product.base_unit && (
                                    <p className="text-xs text-slate-400 mt-2 text-right">
                                        = {formatQty(toBaseUnit(quantity, selectedUnit), product.base_unit)} in base unit
                                    </p>
                                )}
                            </>
                        ) : (
                            <p className="text-sm text-slate-400 text-center py-2">Enter a valid quantity above</p>
                        )}
                    </div>
                </div>

                {/* Bottom buttons */}
                <div className="px-6 pb-6 flex gap-3">
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex-1 py-3.5 rounded-2xl border-2 border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold transition-colors text-sm"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={() =>
                            onConfirm({
                                product,
                                unitOrdered: selectedUnit,
                                quantityOrdered: quantity,
                                quantityInBase: toBaseUnit(quantity, selectedUnit),
                                unitPricePaise,
                                subtotalPaise,
                            })
                        }
                        disabled={!isQuantityValid}
                        className="flex-[2] py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-lg shadow-blue-200 hover:shadow-blue-300 transition-all disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none text-sm"
                    >
                        🛒 Add to Cart — {isQuantityValid ? formatINR(subtotalPaise) : '₹0.00'}
                    </button>
                </div>
            </div>
        </div>
    );
}

export type BaseUnit = 'g' | 'mL' | 'item';
export type DisplayUnit = 'g' | 'kg' | 'mL' | 'L' | 'item';

export const CONVERSION_TO_BASE: Record<DisplayUnit, number> = {
    g: 1,
    kg: 1000,
    mL: 1,
    L: 1000,
    item: 1,
};

export const AVAILABLE_UNITS: Record<BaseUnit, DisplayUnit[]> = {
    g: ['g', 'kg'],
    mL: ['mL', 'L'],
    item: ['item'],
};

export const UNIT_LABELS: Record<DisplayUnit, string> = {
    g: 'Grams',
    kg: 'Kilograms',
    mL: 'Millilitres',
    L: 'Litres',
    item: 'Items',
};

export const UNIT_SHORT_LABELS: Record<DisplayUnit, string> = {
    g: 'g',
    kg: 'kg',
    mL: 'mL',
    L: 'L',
    item: 'unit',
};


export function toBaseUnit(qty: number | string, unit: DisplayUnit): number {
    const safeQty = parseFloat(String(qty));
    if (isNaN(safeQty)) return 0;
    return safeQty * CONVERSION_TO_BASE[unit];
}

export function fromBaseUnit(baseQty: number | string, unit: DisplayUnit): number {
    const safeBaseQty = parseFloat(String(baseQty));
    if (isNaN(safeBaseQty)) return 0;
    return safeBaseQty / CONVERSION_TO_BASE[unit];
}

export function priceInDisplayUnit(basePricePaise: number | string, unit: DisplayUnit): number {
    const safePaise = parseFloat(String(basePricePaise));
    if (isNaN(safePaise)) return 0;
    return safePaise * CONVERSION_TO_BASE[unit];
}

export function calcSubtotal(qty: number | string, unit: DisplayUnit, basePricePaise: number | string): number {
    const safeQty = parseFloat(String(qty));
    const safePaise = parseFloat(String(basePricePaise));
    if (isNaN(safeQty) || isNaN(safePaise)) return 0;
    return Math.round(toBaseUnit(safeQty, unit) * safePaise);
}

export function formatINR(paise: number | string): string {
    const safePaise = parseFloat(String(paise));
    if (isNaN(safePaise)) return '₹0.00';
    return new Intl.NumberFormat('en-IN', {
        style: 'currency',
        currency: 'INR',
    }).format(safePaise / 100);
}

export function formatQty(qty: number | string, unit: string): string {
    const safeQty = parseFloat(String(qty));
    if (isNaN(safeQty)) return `0 ${unit}`;
    const formattedQty = unit === 'item'
        ? safeQty.toString()
        : safeQty.toFixed(3).replace(/\.?0+$/, '');

    return `${formattedQty} ${unit}`;
}

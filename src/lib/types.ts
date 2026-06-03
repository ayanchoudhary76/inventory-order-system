import { BaseUnit, DisplayUnit } from './units';

export interface User {
    id: string;
    email: string;
    name: string;
    role: 'admin' | 'seller';
    created_at: string;
}

export interface Category {
    id: string;
    name: string;
    description: string | null;
}

export interface Product {
    id: string;
    name: string;
    sku: string;
    description: string | null;
    category_id: string | null;
    category_name?: string;
    base_unit: BaseUnit;
    base_price_paise: number;
    stock_quantity_base: number;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

export interface OrderItem {
    id: string;
    order_id: string;
    product_id: string | null;
    product_name: string;
    product_sku: string;
    quantity_ordered: number;
    unit_ordered: DisplayUnit;
    quantity_in_base: number;
    base_unit: BaseUnit;
    unit_price_paise: number;
    subtotal_paise: number;
}

export interface Order {
    id: string;
    user_id: string | null;
    user_email: string;
    user_name: string;
    status: 'pending' | 'confirmed' | 'rejected' | 'fulfilled';
    total_amount_paise: number;
    notes: string | null;
    items?: OrderItem[];
    created_at: string;
    updated_at: string;
}

export interface CartItem {
    productId: string;
    productName: string;
    sku: string;
    baseUnit: BaseUnit;
    unitOrdered: DisplayUnit;
    quantityOrdered: number;
    quantityInBase: number;
    unitPricePaise: number;
    subtotalPaise: number;
}

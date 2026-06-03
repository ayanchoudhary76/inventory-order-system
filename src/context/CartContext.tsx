'use client'

import { createContext, useContext, useReducer, useEffect, useMemo, type PropsWithChildren } from 'react';
import type { Product } from '@/lib/types';
import { toBaseUnit, type DisplayUnit } from '@/lib/units';

export type CartItem = {
    cartItemId: string;
    product: Product;
    unitOrdered: DisplayUnit;
    quantityOrdered: number;
    quantityInBase: number;
    unitPricePaise: number;
    subtotalPaise: number;
};

type CartState = {
    items: CartItem[];
};

type CartAction =
    | { type: 'LOAD'; payload: CartItem[] }
    | { type: 'ADD'; payload: Omit<CartItem, 'cartItemId'> }
    | { type: 'REMOVE'; payload: string }
    | { type: 'UPDATE_QTY'; payload: { cartItemId: string; newQty: number } }
    | { type: 'CLEAR' };

const initialState: CartState = { items: [] };

function cartReducer(state: CartState, action: CartAction): CartState {
    switch (action.type) {
        case 'LOAD':
            return { items: action.payload };
        case 'ADD': {
            const existingIndex = state.items.findIndex(
                (item) => item.product.id === action.payload.product.id && item.unitOrdered === action.payload.unitOrdered,
            );

            if (existingIndex >= 0) {
                const existingItem = state.items[existingIndex];
                const updatedQuantity = existingItem.quantityOrdered + action.payload.quantityOrdered;
                const updatedItem: CartItem = {
                    ...existingItem,
                    quantityOrdered: updatedQuantity,
                    quantityInBase: toBaseUnit(updatedQuantity, existingItem.unitOrdered),
                    subtotalPaise: Math.round(updatedQuantity * existingItem.unitPricePaise),
                };

                return {
                    items: state.items.map((item, index) => (index === existingIndex ? updatedItem : item)),
                };
            }

            return {
                items: [
                    ...state.items,
                    {
                        ...action.payload,
                        cartItemId: crypto.randomUUID(),
                    },
                ],
            };
        }
        case 'REMOVE':
            return {
                items: state.items.filter((item) => item.cartItemId !== action.payload),
            };
        case 'UPDATE_QTY': {
            return {
                items: state.items.map((item) => {
                    if (item.cartItemId !== action.payload.cartItemId) {
                        return item;
                    }

                    const quantityOrdered = action.payload.newQty;
                    return {
                        ...item,
                        quantityOrdered,
                        quantityInBase: toBaseUnit(quantityOrdered, item.unitOrdered),
                        subtotalPaise: Math.round(quantityOrdered * item.unitPricePaise),
                    };
                }),
            };
        }
        case 'CLEAR':
            return { items: [] };
        default:
            return state;
    }
}

type CartContextValue = {
    items: CartItem[];
    itemCount: number;
    totalPaise: number;
    addToCart: (item: Omit<CartItem, 'cartItemId'>) => void;
    removeFromCart: (cartItemId: string) => void;
    updateQuantity: (cartItemId: string, newQty: number) => void;
    clearCart: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: PropsWithChildren) {
    const [state, dispatch] = useReducer(cartReducer, initialState);

    useEffect(() => {
        try {
            const saved = localStorage.getItem('aasa_cart');
            if (!saved) return;

            const parsed = JSON.parse(saved);
            if (Array.isArray(parsed)) {
                dispatch({ type: 'LOAD', payload: parsed as CartItem[] });
            }
        } catch {
            // Ignore invalid localStorage data.
        }
    }, []);

    useEffect(() => {
        try {
            localStorage.setItem('aasa_cart', JSON.stringify(state.items));
        } catch {
            // Ignore storage failures.
        }
    }, [state.items]);

    const itemCount = state.items.length;
    const totalPaise = useMemo(
        () => state.items.reduce((sum, item) => sum + item.subtotalPaise, 0),
        [state.items],
    );

    const value: CartContextValue = {
        items: state.items,
        itemCount,
        totalPaise,
        addToCart: (item) => dispatch({ type: 'ADD', payload: item }),
        removeFromCart: (cartItemId) => dispatch({ type: 'REMOVE', payload: cartItemId }),
        updateQuantity: (cartItemId, newQty) => dispatch({ type: 'UPDATE_QTY', payload: { cartItemId, newQty } }),
        clearCart: () => dispatch({ type: 'CLEAR' }),
    };

    return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
    const context = useContext(CartContext);
    if (!context) {
        throw new Error('useCart must be used within CartProvider');
    }
    return context;
}

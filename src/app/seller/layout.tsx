"use client";

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import { useMemo, useState } from 'react';
import { useCart } from '@/context/CartContext';

const navLinks = [
    { label: 'Products', href: '/seller/products' },
    { label: 'My Orders', href: '/seller/orders' },
];

export default function SellerLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const [mobileOpen, setMobileOpen] = useState(false);
    const { data: session } = useSession();
    const { itemCount } = useCart();
    const userName = session?.user?.name ?? session?.user?.email ?? 'User';
    const cartCount = itemCount;

    const activePath = useMemo(() => pathname || '/seller/products', [pathname]);

    return (
        <div className="min-h-screen bg-slate-50">
            <header className="bg-white border-b border-slate-200 shadow-sm sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-6 flex items-center justify-between h-16">
                    {/* Left — Logo */}
                    <Link href="/seller/products" className="flex items-center gap-2 text-lg font-bold text-slate-900">
                        <span>🧪</span>
                        <span>AasaMedChem</span>
                        <span className="text-blue-600">IMS</span>
                    </Link>

                    {/* Center — Nav links */}
                    <nav className="hidden md:flex gap-1">
                        {navLinks.map((link) => {
                            const active = activePath === link.href;
                            return (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                                        active
                                            ? 'bg-blue-50 text-blue-700'
                                            : 'text-slate-600 hover:bg-slate-100'
                                    }`}
                                >
                                    {link.label}
                                </Link>
                            );
                        })}
                    </nav>

                    {/* Right */}
                    <div className="hidden md:flex items-center gap-4">
                        <Link
                            href="/seller/cart"
                            className="relative p-2 hover:bg-slate-100 rounded-lg transition-colors"
                        >
                            <svg xmlns="http://www.w3.org/2000/svg" className="w-5 h-5 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 100 4 2 2 0 000-4z" />
                            </svg>
                            {cartCount > 0 && (
                                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs w-5 h-5 rounded-full flex items-center justify-center font-bold">
                                    {cartCount}
                                </span>
                            )}
                        </Link>
                        <div className="w-px h-6 bg-slate-200" />
                        <span className="text-sm text-slate-600">Hi, {userName}</span>
                        <button
                            type="button"
                            onClick={() => signOut({ callbackUrl: '/login' })}
                            className="text-sm text-red-500 hover:text-red-700 font-medium transition-colors"
                        >
                            Sign Out
                        </button>
                    </div>

                    {/* Mobile hamburger */}
                    <button
                        type="button"
                        className="inline-flex items-center rounded-lg border border-slate-200 bg-white p-2 text-slate-700 md:hidden"
                        onClick={() => setMobileOpen((state) => !state)}
                    >
                        <span className="text-xl">☰</span>
                        <span className="sr-only">Toggle menu</span>
                    </button>
                </div>

                {/* Mobile nav */}
                {mobileOpen ? (
                    <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
                        <div className="space-y-2">
                            {navLinks.map((link) => (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                    onClick={() => setMobileOpen(false)}
                                >
                                    {link.label}
                                </Link>
                            ))}
                            <Link
                                href="/seller/cart"
                                className="block rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                                onClick={() => setMobileOpen(false)}
                            >
                                Cart ({cartCount})
                            </Link>
                            <button
                                type="button"
                                onClick={() => {
                                    setMobileOpen(false);
                                    signOut({ callbackUrl: '/login' });
                                }}
                                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-left text-sm font-medium text-red-500 hover:bg-red-50"
                            >
                                Sign Out
                            </button>
                        </div>
                    </div>
                ) : null}
            </header>

            <main>{children}</main>
        </div>
    );
}

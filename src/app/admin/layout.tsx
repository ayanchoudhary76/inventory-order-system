'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import { useState } from 'react';

const navItems = [
    { href: '/admin', icon: '📊', label: 'Dashboard' },
    { href: '/admin/products', icon: '📦', label: 'Products' },
    { href: '/admin/inventory', icon: '🧪', label: 'Inventory' },
    { href: '/admin/orders', icon: '📋', label: 'Orders' },
];

const pageTitles: Record<string, string> = {
    '/admin': 'Dashboard',
    '/admin/products': 'Products',
    '/admin/products/new': 'New Product',
    '/admin/inventory': 'Inventory',
    '/admin/orders': 'Orders',
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    const pathname = usePathname();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const { data: session } = useSession();

    const name = session?.user?.name ?? 'Admin User';
    const initials = name
        .split(' ')
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);

    const pageTitle = pageTitles[pathname] ?? 'Admin';
    const today = new Date().toLocaleDateString('en-IN', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    });

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Mobile top bar */}
            <div className="fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between bg-slate-900 px-4 text-white md:hidden">
                <button
                    type="button"
                    onClick={() => setSidebarOpen((open) => !open)}
                    className="rounded-lg bg-slate-800 px-3 py-2 text-lg"
                >
                    ☰
                </button>
                <div className="text-lg font-semibold">AasaMedChem IMS</div>
            </div>

            {/* Backdrop */}
            {sidebarOpen ? (
                <div className="fixed inset-0 z-50 bg-black/40" onClick={() => setSidebarOpen(false)} />
            ) : null}

            {/* Sidebar */}
            <aside
                className={`fixed inset-y-0 left-0 z-50 w-64 transform bg-slate-900 transition-all duration-300 md:translate-x-0 ${
                    sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
                }`}
            >
                {/* Logo */}
                <div className="px-6 py-5 border-b border-slate-800">
                    <div className="flex items-center gap-2">
                        <span className="text-xl">🧪</span>
                        <span className="text-white font-bold text-lg">
                            AasaMedChem<span className="text-purple-400"> Admin</span>
                        </span>
                    </div>
                    <p className="text-slate-500 text-xs mt-1">Inventory Management</p>
                </div>

                {/* Nav section */}
                <div className="px-3 py-4">
                    <p className="text-slate-500 text-xs font-semibold tracking-widest px-3 mt-2 mb-3">
                        MAIN MENU
                    </p>
                    <nav className="flex flex-col gap-1">
                        {navItems.map((item) => {
                            const active = pathname === item.href;
                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setSidebarOpen(false)}
                                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors ${
                                        active
                                            ? 'bg-purple-600/20 text-purple-400 font-medium'
                                            : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                                    }`}
                                >
                                    <span className="text-base">{item.icon}</span>
                                    <span>{item.label}</span>
                                </Link>
                            );
                        })}
                    </nav>
                </div>

                {/* Bottom user section */}
                <div className="absolute bottom-0 w-full p-4 border-t border-slate-800">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-purple-600 flex items-center justify-center text-white text-xs font-bold">
                            {initials}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-white text-sm font-medium truncate">{name}</p>
                            <p className="text-slate-400 text-xs">Administrator</p>
                        </div>
                        <button
                            type="button"
                            onClick={() => signOut({ callbackUrl: '/login' })}
                            className="text-slate-400 hover:text-red-400 transition-colors text-sm"
                            title="Logout"
                        >
                            ⏻
                        </button>
                    </div>
                </div>
            </aside>

            {/* Main content */}
            <main className="min-h-screen pl-0 pt-16 md:pl-64 md:pt-0">
                {/* Top bar */}
                <div className="bg-white border-b border-slate-200 px-8 py-4 flex justify-between items-center">
                    <h1 className="text-xl font-semibold text-slate-800">{pageTitle}</h1>
                    <span className="text-sm text-slate-500 hidden sm:block">{today}</span>
                </div>
                <div className="p-6 md:p-8">{children}</div>
            </main>
        </div>
    );
}

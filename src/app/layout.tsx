import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import SessionProviderWrapper from '../components/providers/SessionProviderWrapper';
import { Toaster } from 'react-hot-toast';
import { CartProvider } from '../context/CartContext';

const geistSans = Geist({
    variable: '--font-geist-sans',
    subsets: ['latin'],
});

const geistMono = Geist_Mono({
    variable: '--font-geist-mono',
    subsets: ['latin'],
});

export const metadata: Metadata = {
    title: 'AasaMedChem IMS',
    description: 'Inventory and order management system for AasaMedChem.',
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    return (
        <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
            <body className="min-h-full flex flex-col">
                <SessionProviderWrapper>
                    <CartProvider>
                        {children}
                    </CartProvider>
                    <Toaster position="top-right" />
                </SessionProviderWrapper>
            </body>
        </html>
    );
}

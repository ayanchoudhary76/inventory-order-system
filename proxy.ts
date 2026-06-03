import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';

export const config = {
    matcher: ['/admin/:path*', '/seller/:path*', '/login'],
};

export async function proxy(request: NextRequest) {
    const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET ?? '' });
    const pathname = request.nextUrl.pathname;

    if (pathname === '/login') {
        if (token) {
            const destination = token.role === 'admin' ? '/admin' : '/seller';
            return NextResponse.redirect(new URL(destination, request.url));
        }
        return NextResponse.next();
    }

    if (pathname.startsWith('/admin')) {
        if (!token || token.role !== 'admin') {
            return NextResponse.redirect(new URL('/login', request.url));
        }
        return NextResponse.next();
    }

    if (pathname.startsWith('/seller')) {
        if (!token) {
            return NextResponse.redirect(new URL('/login', request.url));
        }
        return NextResponse.next();
    }

    return NextResponse.next();
}

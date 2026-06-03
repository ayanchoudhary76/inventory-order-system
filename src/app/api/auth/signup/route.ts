import { NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { sql } from '@/lib/db';
import crypto from 'crypto';

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const { name, email, password } = body;

        if (!name || !email || !password) {
            return NextResponse.json(
                { error: 'Name, email, and password are required' },
                { status: 400 },
            );
        }

        if (typeof name !== 'string' || name.trim().length < 2) {
            return NextResponse.json(
                { error: 'Name must be at least 2 characters' },
                { status: 400 },
            );
        }

        if (typeof email !== 'string' || !email.includes('@')) {
            return NextResponse.json(
                { error: 'Invalid email address' },
                { status: 400 },
            );
        }

        if (typeof password !== 'string' || password.length < 6) {
            return NextResponse.json(
                { error: 'Password must be at least 6 characters' },
                { status: 400 },
            );
        }

        // Check if email already exists
        const existing = await sql`
            SELECT id FROM users WHERE email = ${email.trim().toLowerCase()}
        `;

        if (existing.length > 0) {
            return NextResponse.json(
                { error: 'An account with this email already exists' },
                { status: 409 },
            );
        }

        // Hash password
        const passwordHash = await bcrypt.hash(password, 12);

        // Create user with seller role
        const id = crypto.randomUUID();
        await sql`
            INSERT INTO users (id, email, name, password_hash, role)
            VALUES (${id}, ${email.trim().toLowerCase()}, ${name.trim()}, ${passwordHash}, 'seller')
        `;

        return NextResponse.json(
            { message: 'Account created successfully' },
            { status: 201 },
        );
    } catch (error) {
        console.error('Signup error:', error);
        return NextResponse.json(
            { error: 'Internal server error' },
            { status: 500 },
        );
    }
}

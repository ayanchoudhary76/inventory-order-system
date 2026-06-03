import { NextResponse } from 'next/server';
import { getAllCategories, createCategory } from '../../../lib/api/products';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../../lib/auth';
import { z } from 'zod';

const categorySchema = z.object({
    name: z.string().min(1),
    description: z.string().optional(),
});

export async function GET() {
    const categories = await getAllCategories();
    return NextResponse.json(categories);
}

export async function POST(request: Request) {
    const session = await getServerSession(authOptions);

    if (!session || session.user.role !== 'admin') {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const data = categorySchema.parse(body);
    const category = await createCategory(data.name, data.description);

    return NextResponse.json(category, { status: 201 });
}

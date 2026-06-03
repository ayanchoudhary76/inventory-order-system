import { NextResponse } from 'next/server';
import { getProductById, updateProduct, softDeleteProduct } from '../../../../lib/api/products';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../../../lib/auth';
import { z } from 'zod';

const productUpdateSchema = z.object({
    name: z.string().min(1).optional(),
    sku: z.string().min(1).optional(),
    description: z.string().optional(),
    category_id: z.string().uuid().optional(),
    base_unit: z.enum(['g', 'mL', 'item']).optional(),
    base_price_paise: z.number().int().min(0).optional(),
    stock_quantity_base: z.number().min(0).optional(),
});

export async function GET(_: Request, context: { params: Promise<{ id: string }> }) {
    const session = await getServerSession(authOptions);
    const params = await context.params;

    if (!session) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const product = await getProductById(params.id);

    if (!product) {
        return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    return NextResponse.json(product);
}

export async function PUT(request: Request, context: { params: Promise<{ id: string }> }) {
    const session = await getServerSession(authOptions);
    const params = await context.params;

    if (!session || session.user.role !== 'admin') {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const data = productUpdateSchema.parse(body);
    const product = await updateProduct(params.id, data);

    return NextResponse.json(product);
}

export async function DELETE(_: Request, context: { params: Promise<{ id: string }> }) {
    const session = await getServerSession(authOptions);
    const params = await context.params;

    if (!session || session.user.role !== 'admin') {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await softDeleteProduct(params.id);
    return NextResponse.json({ success: true });
}

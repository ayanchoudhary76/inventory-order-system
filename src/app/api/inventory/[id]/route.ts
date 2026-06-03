import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../../../lib/auth';
import { getProductById } from '../../../../lib/api/products';
import { updateStock } from '../../../../lib/api/inventory';
import { toBaseUnit } from '../../../../lib/units';
import { z } from 'zod';

const inventoryPatchSchema = z.object({
    quantity: z.number().min(0),
    unit: z.enum(['g', 'kg', 'mL', 'L', 'item']),
    operation: z.enum(['set', 'add', 'subtract']),
});

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
    const session = await getServerSession(authOptions);
    const params = await context.params;

    if (!session || session.user.role !== 'admin') {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const data = inventoryPatchSchema.parse(body);

    const currentProduct = await getProductById(params.id);
    if (!currentProduct) {
        return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const baseQty = toBaseUnit(data.quantity, data.unit);
    let newStock = currentProduct.stock_quantity_base;

    if (data.operation === 'set') {
        newStock = baseQty;
    } else if (data.operation === 'add') {
        newStock = currentProduct.stock_quantity_base + baseQty;
    } else {
        newStock = Math.max(0, currentProduct.stock_quantity_base - baseQty);
    }

    const updatedProduct = await updateStock(params.id, newStock);
    return NextResponse.json(updatedProduct);
}

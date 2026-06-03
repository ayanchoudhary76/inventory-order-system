import { NextResponse } from 'next/server';
import { getAllProducts, createProduct } from '../../../lib/api/products';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../../lib/auth';
import { z } from 'zod';

export async function GET() {
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const products = await getAllProducts(session.user.role === 'admin');
  return NextResponse.json(products);
}

const productSchema = z.object({
  name: z.string().min(1),
  sku: z.string().min(1),
  description: z.string().optional(),
  category_id: z.string().uuid().optional(),
  base_unit: z.enum(['g', 'mL', 'item']),
  base_price_paise: z.number().int().min(0),
  stock_quantity_base: z.number().min(0),
});

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);

  if (!session || session.user.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json();
  const data = productSchema.parse(body);
  const product = await createProduct(data);

  return NextResponse.json(product, { status: 201 });
}

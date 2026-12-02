import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { deleteProduct, getProductById, upsertProduct } from '@/lib/db';

export const runtime = 'nodejs';

export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = getProductById(id);
  if (!existing) {
    return NextResponse.json({ error: 'Không tìm thấy sản phẩm.' }, { status: 404 });
  }

  try {
    const body = await req.json();
    const updated = upsertProduct({
      ...existing,
      ...body,
      id: existing.id,
      variants: Array.isArray(body.variants) ? body.variants : existing.variants,
      macros: body.macros ? { ...existing.macros, ...body.macros } : existing.macros,
    });
    return NextResponse.json({ product: updated });
  } catch {
    return NextResponse.json({ error: 'Cập nhật sản phẩm thất bại.' }, { status: 400 });
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const { id } = await context.params;
  deleteProduct(id);
  return NextResponse.json({ ok: true });
}

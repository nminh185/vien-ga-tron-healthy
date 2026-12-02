import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { updateOrderStatus } from '@/lib/db';
import type { OrderStatus, PaymentStatus } from '@/lib/types';

export const runtime = 'nodejs';

const VALID_STATUSES: OrderStatus[] = [
  'new',
  'confirmed',
  'preparing',
  'delivering',
  'completed',
  'cancelled',
];

const VALID_PAYMENT_STATUSES: PaymentStatus[] = ['unpaid', 'pending_transfer', 'paid'];

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const body = await req.json();
    const status =
      body.status && VALID_STATUSES.includes(body.status) ? (body.status as OrderStatus) : undefined;
    const paymentStatus =
      body.paymentStatus && VALID_PAYMENT_STATUSES.includes(body.paymentStatus)
        ? (body.paymentStatus as PaymentStatus)
        : undefined;
    const note = typeof body.note === 'string' ? body.note.slice(0, 500) : undefined;

    const updated = updateOrderStatus(id, { status, paymentStatus, note });
    if (!updated) {
      return NextResponse.json({ error: 'Không tìm thấy đơn hàng.' }, { status: 404 });
    }
    return NextResponse.json({ order: updated });
  } catch {
    return NextResponse.json({ error: 'Cập nhật thất bại.' }, { status: 400 });
  }
}

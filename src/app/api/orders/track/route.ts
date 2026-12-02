import { NextRequest, NextResponse } from 'next/server';
import { findOrdersByPhoneOrCode, getSettings } from '@/lib/db';
import { buildVietQrUrl } from '@/lib/promotions';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get('q')?.trim() || '';
  if (!q || q.length < 4) {
    return NextResponse.json(
      { error: 'Vui lòng nhập mã đơn hàng (vd: VGT-...) hoặc số điện thoại đặt hàng.' },
      { status: 400 }
    );
  }

  const orders = findOrdersByPhoneOrCode(q);
  const settings = getSettings();

  const enriched = orders.map((o) => ({
    ...o,
    vietQrUrl:
      o.paymentMethod === 'vietqr' && o.paymentStatus !== 'paid'
        ? buildVietQrUrl({
            bankId: settings.bankId,
            accountNo: settings.accountNo,
            accountName: settings.accountName,
            amount: o.totalAmount,
            orderCode: o.orderCode,
          })
        : null,
    bankInfo:
      o.paymentMethod === 'vietqr'
        ? {
            bankName: settings.bankName,
            accountNo: settings.accountNo,
            accountName: settings.accountName,
            transferContent: `VIENGATRON ${o.orderCode}`,
          }
        : null,
  }));

  return NextResponse.json({ orders: enriched });
}

import { NextRequest, NextResponse } from 'next/server';
import { getCoupon } from '@/lib/db';
import { formatVnd } from '@/lib/promotions';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const code = String(body.code || '').trim();
    const subtotal = Number(body.subtotal || 0);

    if (!code) {
      return NextResponse.json({ error: 'Vui lòng nhập mã ưu đãi.' }, { status: 400 });
    }

    const coupon = getCoupon(code);
    if (!coupon) {
      return NextResponse.json({ error: 'Mã ưu đãi không hợp lệ hoặc đã hết hạn.' }, { status: 404 });
    }

    if (subtotal < coupon.minOrder) {
      return NextResponse.json(
        {
          error: `Mã ${coupon.code} áp dụng cho đơn tối thiểu ${formatVnd(coupon.minOrder)}.`,
        },
        { status: 400 }
      );
    }

    const discountAmount =
      coupon.discountType === 'percent'
        ? Math.round((subtotal * coupon.discountValue) / 100)
        : Math.min(subtotal, coupon.discountValue);

    return NextResponse.json({
      coupon,
      discountAmount,
    });
  } catch {
    return NextResponse.json({ error: 'Không thể kiểm tra mã ưu đãi.' }, { status: 400 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { createOrder, getCoupon, getProductById, getSettings } from '@/lib/db';
import {
  buildVietQrUrl,
  calculateShippingFee,
  calculateWeightBonus,
  DELIVERY_SLOTS,
  HCMC_DISTRICTS,
} from '@/lib/promotions';
import type { CartItem, PaymentMethod } from '@/lib/types';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const customerName = String(body.customerName || '').trim();
    const customerPhone = String(body.customerPhone || '').trim();
    const customerEmail = String(body.customerEmail || '').trim();
    const district = String(body.district || '').trim();
    const address = String(body.address || '').trim();
    const deliveryDate = String(body.deliveryDate || '').trim();
    const deliverySlot = String(body.deliverySlot || '').trim();
    const paymentMethod: PaymentMethod = body.paymentMethod === 'vietqr' ? 'vietqr' : 'cod';
    const couponCode = String(body.couponCode || '').trim();
    const note = String(body.note || '').trim().slice(0, 500);
    const rawItems = Array.isArray(body.items) ? body.items : [];

    if (!customerName || customerName.length < 2) {
      return NextResponse.json({ error: 'Vui lòng nhập họ tên người nhận.' }, { status: 400 });
    }
    if (!/^0\d{8,10}$/.test(customerPhone.replace(/[\s.-]/g, ''))) {
      return NextResponse.json(
        { error: 'Số điện thoại không hợp lệ (ví dụ: 0938104576).' },
        { status: 400 }
      );
    }
    if (!HCMC_DISTRICTS.some((d) => d.name === district)) {
      return NextResponse.json(
        { error: 'Vui lòng chọn quận/huyện giao hàng tại TP.HCM.' },
        { status: 400 }
      );
    }
    if (!address || address.length < 6) {
      return NextResponse.json({ error: 'Vui lòng nhập địa chỉ giao hàng chi tiết.' }, { status: 400 });
    }
    if (!deliveryDate) {
      return NextResponse.json({ error: 'Vui lòng chọn ngày nhận hàng.' }, { status: 400 });
    }
    if (!DELIVERY_SLOTS.includes(deliverySlot as (typeof DELIVERY_SLOTS)[number])) {
      return NextResponse.json({ error: 'Vui lòng chọn khung giờ giao hàng.' }, { status: 400 });
    }
    if (rawItems.length === 0) {
      return NextResponse.json({ error: 'Giỏ hàng của bạn đang trống.' }, { status: 400 });
    }

    // Revalidate every item against authoritative SQLite catalog
    const verifiedItems: CartItem[] = [];
    let subtotal = 0;
    let totalWeightGrams = 0;

    for (const raw of rawItems) {
      const product = getProductById(String(raw.productId || ''));
      if (!product || !product.isActive || product.stockStatus === 'out_of_stock') {
        return NextResponse.json(
          { error: `Sản phẩm "${raw.name || raw.productId}" hiện tạm hết hàng.` },
          { status: 400 }
        );
      }
      const variant = product.variants.find((v) => v.id === String(raw.variantId || ''));
      if (!variant) {
        return NextResponse.json(
          { error: `Không tìm thấy quy cách cho sản phẩm "${product.name}".` },
          { status: 400 }
        );
      }
      const qty = Math.max(1, Math.min(50, Math.floor(Number(raw.quantity) || 1)));
      verifiedItems.push({
        productId: product.id,
        variantId: variant.id,
        name: product.name,
        variantLabel: variant.label,
        price: variant.price,
        weightGrams: variant.weightGrams,
        quantity: qty,
        imageUrl: product.imageUrl,
        category: product.category,
      });
      subtotal += variant.price * qty;
      totalWeightGrams += variant.weightGrams * qty;
    }

    const settings = getSettings();
    let appliedCouponCode: string | null = null;
    let discountAmount = 0;

    if (couponCode) {
      const coupon = getCoupon(couponCode);
      if (coupon && subtotal >= coupon.minOrder) {
        appliedCouponCode = coupon.code;
        discountAmount =
          coupon.discountType === 'percent'
            ? Math.round((subtotal * coupon.discountValue) / 100)
            : Math.min(subtotal, coupon.discountValue);
      }
    }

    const shippingFee = calculateShippingFee(district, subtotal, settings.freeShipThreshold);
    const totalAmount = Math.max(0, subtotal - discountAmount + shippingFee);
    const weightBonus = calculateWeightBonus(totalWeightGrams);

    const order = createOrder({
      customerName,
      customerPhone: customerPhone.replace(/[\s.-]/g, ''),
      customerEmail,
      district,
      address,
      deliveryDate,
      deliverySlot,
      paymentMethod,
      paymentStatus: paymentMethod === 'vietqr' ? 'pending_transfer' : 'unpaid',
      status: 'new',
      couponCode: appliedCouponCode,
      subtotal,
      discountAmount,
      shippingFee,
      totalAmount,
      totalWeightGrams,
      bonusGiftText: weightBonus.currentGift,
      note,
      items: verifiedItems,
    });

    const vietQrUrl =
      paymentMethod === 'vietqr'
        ? buildVietQrUrl({
            bankId: settings.bankId,
            accountNo: settings.accountNo,
            accountName: settings.accountName,
            amount: order.totalAmount,
            orderCode: order.orderCode,
          })
        : null;

    return NextResponse.json(
      {
        order,
        vietQrUrl,
        bankInfo:
          paymentMethod === 'vietqr'
            ? {
                bankName: settings.bankName,
                accountNo: settings.accountNo,
                accountName: settings.accountName,
                transferContent: `VIENGATRON ${order.orderCode}`,
              }
            : null,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Order creation failed:', err);
    return NextResponse.json({ error: 'Không thể tạo đơn hàng. Vui lòng thử lại.' }, { status: 500 });
  }
}

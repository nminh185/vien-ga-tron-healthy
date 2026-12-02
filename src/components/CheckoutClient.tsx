'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  CreditCard,
  Gift,
  MapPin,
  PackageSearch,
  ShoppingBag,
  Tag,
  Truck,
} from 'lucide-react';
import { useCart } from './CartContext';
import {
  calculateShippingFee,
  calculateWeightBonus,
  DELIVERY_SLOTS,
  formatVnd,
  formatWeight,
  HCMC_DISTRICTS,
} from '@/lib/promotions';
import type { OrderRecord, PaymentMethod, StoreSettings } from '@/lib/types';

interface CheckoutClientProps {
  settings: StoreSettings;
}

interface OrderConfirmation {
  order: OrderRecord;
  vietQrUrl: string | null;
  bankInfo: {
    bankName: string;
    accountNo: string;
    accountName: string;
    transferContent: string;
  } | null;
}

function getDefaultDeliveryDate(): string {
  const d = new Date();
  if (d.getHours() >= 18) d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export function CheckoutClient({ settings }: CheckoutClientProps) {
  const { items, subtotal, totalWeightGrams, clearCart, showToast } = useCart();
  const formRef = useRef<HTMLFormElement>(null);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [district, setDistrict] = useState('Quận 1');
  const [address, setAddress] = useState('');
  const [deliveryDate, setDeliveryDate] = useState(getDefaultDeliveryDate);
  const [deliverySlot, setDeliverySlot] = useState<string>(DELIVERY_SLOTS[1]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('vietqr');
  const [note, setNote] = useState('');

  // Coupon state
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    description: string;
    discountAmount: number;
  } | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<OrderConfirmation | null>(null);

  // Sync aria-invalid & aria-describedby with :user-invalid (modern-web-guidance: validate-input-after-interaction)
  useEffect(() => {
    const form = formRef.current;
    if (!form) return;

    const announcer = document.createElement('div');
    announcer.setAttribute('aria-live', 'polite');
    announcer.classList.add('visually-hidden');
    document.body.append(announcer);

    let announceTimer: ReturnType<typeof setTimeout> | undefined;
    const flagged = new WeakSet<Element>();
    const announced = new WeakSet<Element>();

    const linkError = (el: HTMLElement, shown: boolean) => {
      const errorId = el.dataset.error;
      if (!errorId) return;
      const ids = (el.getAttribute('aria-describedby') || '')
        .split(/\s+/)
        .filter((id) => id && id !== errorId);
      if (shown) ids.push(errorId);
      if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
      else el.removeAttribute('aria-describedby');
    };

    const syncAria = (target: EventTarget | null, shouldAnnounce = false) => {
      if (!(target instanceof HTMLElement)) return;
      if (!target.matches('input, select, textarea')) return;

      const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
      const invalid = supportsUserInvalid
        ? target.matches(':user-invalid')
        : target.classList.contains('user-invalid-fallback');

      if (invalid) {
        if (shouldAnnounce && !announced.has(target)) {
          const errEl = target.dataset.error ? document.getElementById(target.dataset.error) : null;
          if (errEl) {
            clearTimeout(announceTimer);
            announcer.textContent = '';
            announceTimer = setTimeout(() => {
              announcer.textContent = errEl.textContent?.trim() || '';
            }, 400);
            announced.add(target);
          }
        }
        target.setAttribute('aria-invalid', 'true');
        linkError(target, true);
        flagged.add(target);
      } else if (flagged.has(target) || target.getAttribute('aria-invalid') !== 'true') {
        target.setAttribute('aria-invalid', 'false');
        linkError(target, false);
        flagged.delete(target);
        announced.delete(target);
      }
    };

    form.querySelectorAll('input, select, textarea').forEach((el) => syncAria(el));

    const onBlur = (e: Event) => syncAria(e.target, true);
    const onInput = (e: Event) => {
      if (e.target instanceof HTMLElement && e.target.hasAttribute('aria-invalid')) {
        syncAria(e.target);
      }
    };
    const onInvalid = (e: Event) => {
      if (e.target instanceof HTMLElement) {
        announced.add(e.target);
        syncAria(e.target);
      }
    };

    form.addEventListener('blur', onBlur, true);
    form.addEventListener('input', onInput);
    form.addEventListener('invalid', onInvalid, true);

    return () => {
      clearTimeout(announceTimer);
      form.removeEventListener('blur', onBlur, true);
      form.removeEventListener('input', onInput);
      form.removeEventListener('invalid', onInvalid, true);
      announcer.remove();
    };
  }, [confirmation]);

  const shippingFee = useMemo(
    () => calculateShippingFee(district, subtotal, settings.freeShipThreshold),
    [district, subtotal, settings.freeShipThreshold]
  );

  const discountAmount = appliedCoupon?.discountAmount || 0;
  const grandTotal = Math.max(0, subtotal - discountAmount + shippingFee);
  const weightBonus = useMemo(() => calculateWeightBonus(totalWeightGrams), [totalWeightGrams]);

  const handleApplyCoupon = async (overrideCode?: string) => {
    setCouponError(null);
    const codeToTry = (overrideCode ?? couponInput).trim().toUpperCase();
    if (!codeToTry) return;
    setCouponInput(codeToTry);
    setCouponLoading(true);
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: codeToTry, subtotal }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAppliedCoupon(null);
        setCouponError(data.error || 'Mã ưu đãi không hợp lệ.');
      } else {
        setAppliedCoupon({
          code: data.coupon.code,
          description: data.coupon.description,
          discountAmount: data.discountAmount,
        });
        showToast(`Đã áp dụng mã ${data.coupon.code}!`);
      }
    } catch {
      setCouponError('Không thể kiểm tra mã ưu đãi lúc này.');
    } finally {
      setCouponLoading(false);
    }
  };

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(`Đã sao chép ${label}`);
    } catch {
      showToast('Không thể sao chép tự động, vui lòng copy thủ công.');
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitError(null);

    if (!e.currentTarget.checkValidity()) {
      e.currentTarget.reportValidity();
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          district,
          address,
          deliveryDate,
          deliverySlot,
          paymentMethod,
          couponCode: appliedCoupon?.code || '',
          note,
          items,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || 'Đặt hàng không thành công.');
        return;
      }

      setConfirmation(data);
      clearCart();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch {
      setSubmitError('Lỗi kết nối máy chủ. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--surface-soft)' }}>
      {/* Branded Wavy-Stripe Checkout Header (Sousfeed-inspired) */}
      <header className="checkout-banner">
        <div className="wrap checkout-banner-inner">
          <Link href="/" className="checkout-brand-card">
            <img
              src="/img/logo.jpg"
              alt="Viên Gà Tròn Healthy"
              style={{ width: 44, height: 44, borderRadius: '50%', border: '2px solid var(--ink)' }}
            />
            <div>
              <div className="brand-title" style={{ fontSize: '1.3rem' }}>
                Viên Gà Tròn Healthy
              </div>
              <div className="brand-sub">Thanh toán trực tuyến TP.HCM</div>
            </div>
          </Link>

          <Link href="/" className="btn btn-outline btn-sm">
            <ArrowLeft size={16} /> Quay lại menu
          </Link>
        </div>
      </header>

      <main className="wrap">
        {confirmation ? (
          /* ==================== ORDER CONFIRMATION VIEW ==================== */
          <section style={{ maxWidth: 820, margin: '36px auto 72px' }}>
            <div className="checkout-card" style={{ boxShadow: '8px 8px 0 var(--brand-blue)' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  paddingBottom: 18,
                  borderBottom: '2px solid var(--ink)',
                  marginBottom: 20,
                }}
              >
                <CheckCircle2 size={44} color="var(--success)" />
                <div>
                  <span className="section-kicker" style={{ marginBottom: 2 }}>
                    Đặt hàng thành công trên hệ thống
                  </span>
                  <h1 className="display-font" style={{ margin: 0, fontSize: '2.2rem' }}>
                    Mã đơn hàng: {confirmation.order.orderCode}
                  </h1>
                </div>
              </div>

              {confirmation.order.bonusGiftText && (
                <div
                  style={{
                    background: 'var(--cream)',
                    border: '2px solid var(--ink)',
                    padding: '12px 16px',
                    marginBottom: 18,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    fontWeight: 700,
                  }}
                >
                  <Gift size={20} color="var(--amber-deep)" />
                  <span>Quà tặng đã tự động ghi nhận: {confirmation.order.bonusGiftText}</span>
                </div>
              )}

              {/* VietQR Live Payment Box */}
              {confirmation.vietQrUrl && confirmation.bankInfo && (
                <div
                  style={{
                    background: 'var(--sky)',
                    border: '2px solid var(--brand-blue)',
                    padding: 20,
                    marginBottom: 22,
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                    gap: 20,
                    alignItems: 'center',
                  }}
                >
                  <div style={{ textAlign: 'center', background: 'var(--white)', padding: 12, border: '2px solid var(--ink)' }}>
                    <img
                      src={confirmation.vietQrUrl}
                      alt={`Mã VietQR thanh toán đơn ${confirmation.order.orderCode}`}
                      style={{ marginInline: 'auto', maxWidth: 230 }}
                    />
                    <div style={{ fontSize: '0.78rem', fontWeight: 700, marginTop: 6 }}>
                      Quét mã bằng ứng dụng ngân hàng bất kỳ
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    <div className="display-font" style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--brand-navy)' }}>
                      Thông tin chuyển khoản VietQR
                    </div>
                    <div style={{ fontSize: '0.9rem' }}>
                      <div>Ngân hàng: <strong>{confirmation.bankInfo.bankName}</strong></div>
                      <div>Chủ tài khoản: <strong>{confirmation.bankInfo.accountName}</strong></div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: 8,
                          marginTop: 4,
                        }}
                      >
                        <span>
                          Số tài khoản: <strong>{confirmation.bankInfo.accountNo}</strong>
                        </span>
                        <button
                          type="button"
                          className="variant-pill"
                          onClick={() => handleCopy(confirmation.bankInfo!.accountNo, 'số tài khoản')}
                        >
                          <Copy size={12} /> Copy
                        </button>
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: 8,
                          marginTop: 4,
                        }}
                      >
                        <span>
                          Nội dung CK: <strong>{confirmation.bankInfo.transferContent}</strong>
                        </span>
                        <button
                          type="button"
                          className="variant-pill"
                          onClick={() =>
                            handleCopy(confirmation.bankInfo!.transferContent, 'nội dung CK')
                          }
                        >
                          <Copy size={12} /> Copy
                        </button>
                      </div>
                      <div style={{ marginTop: 6 }}>
                        Số tiền:{' '}
                        <strong style={{ color: 'var(--brand-blue)', fontSize: '1.15rem' }}>
                          {formatVnd(confirmation.order.totalAmount)}
                        </strong>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="form-grid-2" style={{ marginBottom: 20 }}>
                <div style={{ border: '1.5px solid var(--border)', padding: 14 }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--ink-muted)', marginBottom: 6 }}>
                    THÔNG TIN GIAO HÀNG
                  </div>
                  <div style={{ fontWeight: 700 }}>{confirmation.order.customerName}</div>
                  <div>{confirmation.order.customerPhone}</div>
                  <div>
                    {confirmation.order.address}, {confirmation.order.district}, TP.HCM
                  </div>
                  <div style={{ marginTop: 6, color: 'var(--brand-blue)', fontWeight: 700 }}>
                    Lịch giao: {confirmation.order.deliveryDate} · {confirmation.order.deliverySlot}
                  </div>
                </div>

                <div style={{ border: '1.5px solid var(--border)', padding: 14 }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--ink-muted)', marginBottom: 6 }}>
                    TÓM TẮT THANH TOÁN
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Tạm tính ({formatWeight(confirmation.order.totalWeightGrams)})</span>
                    <span>{formatVnd(confirmation.order.subtotal)}</span>
                  </div>
                  {confirmation.order.discountAmount > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--success)' }}>
                      <span>Giảm giá ({confirmation.order.couponCode})</span>
                      <span>-{formatVnd(confirmation.order.discountAmount)}</span>
                    </div>
                  )}
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Phí giao lạnh TP.HCM</span>
                    <span>
                      {confirmation.order.shippingFee === 0
                        ? 'Miễn phí'
                        : formatVnd(confirmation.order.shippingFee)}
                    </span>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      marginTop: 8,
                      paddingTop: 8,
                      borderTop: '2px solid var(--ink)',
                      fontWeight: 800,
                      fontSize: '1.1rem',
                    }}
                  >
                    <span>Tổng thanh toán</span>
                    <span style={{ color: 'var(--brand-blue)' }}>
                      {formatVnd(confirmation.order.totalAmount)}
                    </span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
                <Link
                  href={`/tra-cuu?q=${encodeURIComponent(confirmation.order.orderCode)}`}
                  className="btn btn-primary"
                >
                  <PackageSearch size={18} /> Theo dõi trạng thái đơn
                </Link>
                <Link href="/" className="btn btn-outline">
                  Tiếp tục mua sắm
                </Link>
                <a
                  href={settings.messengerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-dark"
                >
                  Cần hỗ trợ? Nhắn Messenger
                </a>
              </div>
            </div>
          </section>
        ) : items.length === 0 ? (
          /* ==================== EMPTY CART STATE ==================== */
          <section style={{ maxWidth: 540, margin: '64px auto', textAlign: 'center' }}>
            <div className="checkout-card">
              <ShoppingBag size={48} color="var(--brand-blue)" style={{ margin: '0 auto 14px' }} />
              <h1 className="display-font" style={{ margin: '0 0 8px', fontSize: '2rem' }}>
                Giỏ hàng của bạn đang trống
              </h1>
              <p style={{ color: 'var(--ink-muted)', marginBottom: 22 }}>
                Hãy chọn những vị ức gà viên hoặc ức gà nấu chậm yêu thích trước khi tiến hành thanh
                toán nhé.
              </p>
              <Link href="/#ga-vien" className="btn btn-primary">
                Quay lại chọn món
              </Link>
            </div>
          </section>
        ) : (
          /* ==================== ONE-PAGE ON-SITE CHECKOUT ==================== */
          <form ref={formRef} onSubmit={handleSubmit} className="checkout-layout" noValidate>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
              {/* 1. Contact & Delivery Address */}
              <div className="checkout-card">
                <h2>1. Thông tin người nhận & giao lạnh TP.HCM</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div className="form-grid-2">
                    <div className="field">
                      <label htmlFor="customerName">Họ và tên người nhận *</label>
                      <span id="name-hint" className="hint">
                        Nhập đầy đủ họ tên để shipper liên hệ
                      </span>
                      <input
                        id="customerName"
                        name="customerName"
                        type="text"
                        required
                        minLength={2}
                        autoComplete="name"
                        aria-describedby="name-hint"
                        data-error="name-error"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Nguyễn Văn A"
                      />
                      <div id="name-error" className="error-msg">
                        <span role="img" aria-label="Lỗi">❌</span> Vui lòng nhập họ tên tối thiểu 2 ký tự.
                      </div>
                    </div>

                    <div className="field">
                      <label htmlFor="customerPhone">Số điện thoại *</label>
                      <span id="phone-hint" className="hint">
                        Định dạng Việt Nam (10 số, vd: 0938104576)
                      </span>
                      <input
                        id="customerPhone"
                        name="customerPhone"
                        type="tel"
                        inputMode="tel"
                        required
                        pattern="0[0-9\s.\-]{8,12}"
                        autoComplete="tel"
                        aria-describedby="phone-hint"
                        data-error="phone-error"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="0938 104 576"
                      />
                      <div id="phone-error" className="error-msg">
                        <span role="img" aria-label="Lỗi">❌</span> Nhập số điện thoại bắt đầu bằng số 0 (9–11 chữ số).
                      </div>
                    </div>
                  </div>

                  <div className="form-grid-2">
                    <div className="field">
                      <label htmlFor="district">Quận / Huyện TP.HCM *</label>
                      <span className="hint">Tự động tính phí giao lạnh theo khu vực</span>
                      <select
                        id="district"
                        name="district"
                        required
                        autoComplete="address-level2"
                        value={district}
                        onChange={(e) => setDistrict(e.target.value)}
                      >
                        {HCMC_DISTRICTS.map((d) => (
                          <option key={d.name} value={d.name}>
                            {d.name} ({formatVnd(d.fee)})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="field">
                      <label htmlFor="customerEmail">Email nhận hoá đơn (không bắt buộc)</label>
                      <span id="email-hint" className="hint">
                        Định dạng: ban@example.com
                      </span>
                      <input
                        id="customerEmail"
                        name="customerEmail"
                        type="email"
                        autoComplete="email"
                        aria-describedby="email-hint"
                        data-error="email-error"
                        value={customerEmail}
                        onChange={(e) => setCustomerEmail(e.target.value)}
                        placeholder="ban@example.com"
                      />
                      <div id="email-error" className="error-msg">
                        <span role="img" aria-label="Lỗi">❌</span> Vui lòng nhập đúng định dạng email (vd: ban@example.com).
                      </div>
                    </div>
                  </div>

                  <div className="field">
                    <label htmlFor="address">Địa chỉ nhận hàng chi tiết *</label>
                    <span id="address-hint" className="hint">
                      Số nhà, tên đường, phường, tên chung cư / toà nhà nếu có
                    </span>
                    <textarea
                      id="address"
                      name="address"
                      rows={2}
                      required
                      minLength={6}
                      autoComplete="street-address"
                      aria-describedby="address-hint"
                      data-error="address-error"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="125 Điện Biên Phủ, Phường 15 (Gửi sảnh A)"
                    />
                    <div id="address-error" className="error-msg">
                      <span role="img" aria-label="Lỗi">❌</span> Vui lòng nhập địa chỉ giao hàng chi tiết (tối thiểu 6 ký tự).
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Delivery Schedule */}
              <div className="checkout-card">
                <h2>2. Chọn ngày & khung giờ giao lạnh</h2>
                <div className="form-grid-2">
                  <div className="field">
                    <label htmlFor="deliveryDate">Ngày giao hàng *</label>
                    <input
                      id="deliveryDate"
                      name="deliveryDate"
                      type="date"
                      required
                      min={new Date().toISOString().slice(0, 10)}
                      value={deliveryDate}
                      onChange={(e) => setDeliveryDate(e.target.value)}
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="deliverySlot">Khung giờ nhận hàng *</label>
                    <select
                      id="deliverySlot"
                      name="deliverySlot"
                      required
                      value={deliverySlot}
                      onChange={(e) => setDeliverySlot(e.target.value)}
                    >
                      {DELIVERY_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="field" style={{ marginTop: 14 }}>
                  <label htmlFor="note">Ghi chú cho bếp / Chọn vị quà tặng (nếu đạt 5kg / 9kg)</label>
                  <textarea
                    id="note"
                    name="note"
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Ví dụ: Giao trước 16h, tặng mình 500g vị Lá Chanh Sả Ớt..."
                  />
                </div>
              </div>

              {/* 3. Payment Method */}
              <div className="checkout-card">
                <h2>3. Phương thức thanh toán</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <label
                    className={`payment-option ${paymentMethod === 'vietqr' ? 'selected' : ''}`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="vietqr"
                      checked={paymentMethod === 'vietqr'}
                      onChange={() => setPaymentMethod('vietqr')}
                      style={{ marginTop: 4 }}
                    />
                    <div>
                      <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <CreditCard size={17} color="var(--brand-blue)" />
                        Chuyển khoản nhanh VietQR (Tự tạo mã QR chính xác số tiền)
                      </div>
                      <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                        Hiển thị mã QR ngay sau khi bấm đặt hàng — ưu tiên lên bếp & gửi không cần
                        tiền mặt.
                      </div>
                    </div>
                  </label>

                  <label className={`payment-option ${paymentMethod === 'cod' ? 'selected' : ''}`}>
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="cod"
                      checked={paymentMethod === 'cod'}
                      onChange={() => setPaymentMethod('cod')}
                      style={{ marginTop: 4 }}
                    />
                    <div>
                      <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Truck size={17} color="var(--ink)" />
                        Thanh toán tiền mặt khi nhận hàng (COD)
                      </div>
                      <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)', marginTop: 2 }}>
                        Kiểm tra đủ số túi lạnh rồi thanh toán trực tiếp cho shipper TP.HCM.
                      </div>
                    </div>
                  </label>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: STICKY ORDER SUMMARY */}
            <aside className="checkout-card" style={{ position: 'sticky', top: 20 }}>
              <h2>Đơn hàng của bạn ({items.reduce((s, i) => s + i.quantity, 0)} món)</h2>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
                {items.map((item) => (
                  <div
                    key={`${item.productId}-${item.variantId}`}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: '56px minmax(0, 1fr) auto',
                      gap: 10,
                      alignItems: 'center',
                      paddingBottom: 10,
                      borderBottom: '1px solid var(--border)',
                    }}
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      style={{
                        width: 56,
                        height: 56,
                        objectFit: 'cover',
                        border: '1.5px solid var(--ink)',
                      }}
                    />
                    <div style={{ fontSize: '0.86rem' }}>
                      <div style={{ fontWeight: 700 }}>{item.name}</div>
                      <div style={{ color: 'var(--ink-muted)' }}>
                        {item.variantLabel} × {item.quantity}
                      </div>
                    </div>
                    <strong style={{ fontSize: '0.92rem' }}>
                      {formatVnd(item.price * item.quantity)}
                    </strong>
                  </div>
                ))}
              </div>

              {/* Weight Bonus Status */}
              <div
                style={{
                  background: weightBonus.currentGift ? 'var(--cream)' : 'var(--sky)',
                  border: '1.5px solid var(--ink)',
                  padding: '10px 12px',
                  marginBottom: 16,
                  fontSize: '0.84rem',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 8,
                }}
              >
                <Gift size={18} color="var(--amber-deep)" style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <div>
                    Tổng khối lượng: <strong>{formatWeight(totalWeightGrams)}</strong>
                  </div>
                  {weightBonus.currentGift ? (
                    <strong style={{ color: 'var(--success)' }}>{weightBonus.currentGift}</strong>
                  ) : (
                    <span style={{ color: 'var(--ink-muted)' }}>
                      Thêm {formatWeight(weightBonus.gramsToNextTier)} nữa để nhận miễn phí 500 g.
                    </span>
                  )}
                </div>
              </div>

              {/* Coupon Input */}
              <div style={{ marginBottom: 16 }}>
                <label
                  htmlFor="coupon-input"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: '0.82rem',
                    fontWeight: 700,
                    marginBottom: 6,
                  }}
                >
                  <Tag size={14} /> Mã giảm giá (thử: WELCOME10 hoặc GIAM25K)
                </label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    id="coupon-input"
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleApplyCoupon();
                      }
                    }}
                    placeholder="Nhập mã ưu đãi..."
                    style={{
                      flex: 1,
                      minWidth: 0,
                      border: '2px solid var(--ink)',
                      padding: '9px 12px',
                      fontSize: '0.9rem',
                    }}
                  />
                  <button
                    type="button"
                    className="btn btn-dark btn-sm"
                    disabled={couponLoading}
                    onClick={() => handleApplyCoupon()}
                  >
                    {couponLoading ? '...' : 'Áp dụng'}
                  </button>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                  {['WELCOME10', 'GIAM25K'].map((code) => (
                    <button
                      key={code}
                      type="button"
                      className={`variant-pill ${appliedCoupon?.code === code ? 'active' : ''}`}
                      onClick={() => handleApplyCoupon(code)}
                      style={{ fontSize: '0.74rem' }}
                    >
                      Dùng nhanh: {code}
                    </button>
                  ))}
                </div>
                {couponError && (
                  <div style={{ color: 'var(--coral)', fontSize: '0.8rem', marginTop: 5 }}>
                    {couponError}
                  </div>
                )}
                {appliedCoupon && (
                  <div
                    style={{
                      color: 'var(--success)',
                      fontSize: '0.82rem',
                      fontWeight: 700,
                      marginTop: 5,
                      display: 'flex',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span>
                      ✓ {appliedCoupon.code}: {appliedCoupon.description}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setCouponInput('');
                      }}
                      style={{
                        border: 0,
                        background: 'transparent',
                        color: 'var(--coral)',
                        cursor: 'pointer',
                        textDecoration: 'underline',
                        fontSize: '0.78rem',
                      }}
                    >
                      Bỏ mã
                    </button>
                  </div>
                )}
              </div>

              {/* Totals */}
              <div
                style={{
                  borderTop: '2px solid var(--ink)',
                  paddingTop: 14,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  fontSize: '0.92rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Tạm tính</span>
                  <strong>{formatVnd(subtotal)}</strong>
                </div>
                {discountAmount > 0 && (
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      color: 'var(--success)',
                    }}
                  >
                    <span>Giảm giá ({appliedCoupon?.code})</span>
                    <strong>-{formatVnd(discountAmount)}</strong>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <MapPin size={14} /> Giao lạnh ({district})
                  </span>
                  <strong>
                    {shippingFee === 0 ? (
                      <span style={{ color: 'var(--success)' }}>Miễn phí</span>
                    ) : (
                      formatVnd(shippingFee)
                    )}
                  </strong>
                </div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                    paddingTop: 10,
                    marginTop: 4,
                    borderTop: '1.5px dashed var(--border)',
                  }}
                >
                  <span style={{ fontWeight: 800, fontSize: '1.05rem' }}>Tổng thanh toán</span>
                  <strong
                    className="display-font"
                    style={{ fontSize: '2rem', color: 'var(--brand-blue)' }}
                  >
                    {formatVnd(grandTotal)}
                  </strong>
                </div>
              </div>

              {submitError && (
                <div
                  role="alert"
                  style={{
                    marginTop: 14,
                    padding: '10px 12px',
                    background: '#fff5f5',
                    border: '2px solid var(--coral)',
                    color: 'var(--coral)',
                    fontSize: '0.86rem',
                    fontWeight: 700,
                  }}
                >
                  {submitError}
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary btn-full"
                style={{ marginTop: 18 }}
                disabled={submitting}
              >
                {submitting
                  ? 'Đang tạo đơn hàng...'
                  : `Đặt hàng ngay — ${formatVnd(grandTotal)}`}
              </button>

              <p
                style={{
                  margin: '10px 0 0',
                  fontSize: '0.78rem',
                  color: 'var(--ink-muted)',
                  textAlign: 'center',
                }}
              >
                Đơn hàng được lưu trực tiếp trên hệ thống bếp và cập nhật trạng thái tức thì.
              </p>
            </aside>
          </form>
        )}
      </main>
    </div>
  );
}

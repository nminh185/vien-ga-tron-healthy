'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { ArrowLeft, CheckCircle2, Gift, PackageSearch, Search } from 'lucide-react';
import {
  formatVnd,
  formatWeight,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
} from '@/lib/promotions';
import type { OrderRecord } from '@/lib/types';

type TrackedOrder = OrderRecord & {
  vietQrUrl: string | null;
  bankInfo: {
    bankName: string;
    accountNo: string;
    accountName: string;
    transferContent: string;
  } | null;
};

const STEPS = [
  { key: 'new', label: 'Đơn mới' },
  { key: 'confirmed', label: 'Đã xác nhận' },
  { key: 'preparing', label: 'Đang chuẩn bị bếp' },
  { key: 'delivering', label: 'Đang giao lạnh' },
  { key: 'completed', label: 'Hoàn tất' },
];

function OrderTrackerInner() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get('q') || '';

  const [query, setQuery] = useState(initialQ);
  const [orders, setOrders] = useState<TrackedOrder[]>([]);
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runSearch = useCallback(async (q: string) => {
    const clean = q.trim();
    if (!clean) return;
    setLoading(true);
    setError(null);
    setSearched(true);
    try {
      const res = await fetch(`/api/orders/track?q=${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Không tìm thấy đơn hàng.');
        setOrders([]);
      } else {
        setOrders(data.orders || []);
      }
    } catch {
      setError('Không thể tra cứu lúc này. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialQ) {
      runSearch(initialQ);
    }
  }, [initialQ, runSearch]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runSearch(query);
  };

  return (
    <div style={{ minHeight: '100dvh', background: 'var(--surface-soft)' }}>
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
              <div className="brand-sub">Tra cứu đơn hàng trực tuyến</div>
            </div>
          </Link>

          <Link href="/" className="btn btn-outline btn-sm">
            <ArrowLeft size={16} /> Quay lại trang chủ
          </Link>
        </div>
      </header>

      <main className="wrap" style={{ paddingBlock: '36px 72px', maxWidth: 880 }}>
        <div className="checkout-card" style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <PackageSearch size={26} color="var(--brand-blue)" />
            <h1 className="display-font" style={{ margin: 0, fontSize: '2rem' }}>
              Kiểm tra tiến độ đơn hàng
            </h1>
          </div>
          <p style={{ margin: '0 0 16px', color: 'var(--ink-muted)', fontSize: '0.92rem' }}>
            Nhập <strong>Mã đơn hàng</strong> (ví dụ: <code>VGT-261202-1042</code>) hoặc{' '}
            <strong>Số điện thoại đặt hàng</strong> để xem trạng thái bếp & giao lạnh mới nhất.
          </p>

          <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nhập mã đơn VGT-... hoặc SĐT (vd: 0908123456)"
              aria-label="Mã đơn hàng hoặc số điện thoại"
              style={{
                flex: '1 1 280px',
                border: '2px solid var(--ink)',
                padding: '12px 14px',
                background: 'var(--white)',
              }}
            />
            <button type="submit" className="btn btn-primary" disabled={loading}>
              <Search size={18} /> {loading ? 'Đang tìm...' : 'Tra cứu'}
            </button>
          </form>

          {error && (
            <p style={{ color: 'var(--coral)', fontWeight: 700, marginTop: 12 }}>{error}</p>
          )}
        </div>

        {searched && !loading && orders.length === 0 && !error && (
          <div className="checkout-card" style={{ textAlign: 'center', paddingBlock: 36 }}>
            <p style={{ fontWeight: 700, marginBottom: 6 }}>
              Không tìm thấy đơn hàng khớp với “{query}”
            </p>
            <p style={{ color: 'var(--ink-muted)', fontSize: '0.9rem', margin: 0 }}>
              Kiểm tra lại mã đơn hoặc gọi hotline 093 810 4576 để được hỗ trợ ngay nhé.
            </p>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {orders.map((order) => {
            const st = ORDER_STATUS_META[order.status] || ORDER_STATUS_META.new;
            const pay = PAYMENT_STATUS_META[order.paymentStatus] || PAYMENT_STATUS_META.unpaid;
            const currentStepIdx = STEPS.findIndex((s) => s.key === order.status);

            return (
              <article key={order.id} className="checkout-card">
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12,
                    paddingBottom: 14,
                    borderBottom: '2px solid var(--ink)',
                    marginBottom: 18,
                  }}
                >
                  <div>
                    <div className="display-font" style={{ fontSize: '1.7rem', fontWeight: 800 }}>
                      {order.orderCode}
                    </div>
                    <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                      Đặt lúc {new Date(order.createdAt).toLocaleString('vi-VN')} · Giao{' '}
                      {order.deliveryDate} ({order.deliverySlot})
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <span className="status-pill" style={{ background: st.bg, color: st.color }}>
                      {st.label}
                    </span>
                    <span className="status-pill" style={{ background: pay.bg, color: pay.color }}>
                      {pay.label}
                    </span>
                  </div>
                </div>

                {/* Status Timeline */}
                {order.status !== 'cancelled' && (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
                      gap: 8,
                      marginBottom: 20,
                    }}
                  >
                    {STEPS.map((step, idx) => {
                      const done = idx <= currentStepIdx;
                      return (
                        <div
                          key={step.key}
                          style={{
                            border: '2px solid',
                            borderColor: done ? 'var(--brand-blue)' : 'var(--border)',
                            background: done ? 'var(--sky)' : 'var(--white)',
                            padding: '10px 10px',
                            fontSize: '0.8rem',
                            fontWeight: 700,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 6,
                          }}
                        >
                          <CheckCircle2
                            size={16}
                            color={done ? 'var(--brand-blue)' : 'var(--border)'}
                          />
                          <span>{step.label}</span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {order.bonusGiftText && (
                  <div
                    style={{
                      background: 'var(--cream)',
                      border: '1.5px solid var(--ink)',
                      padding: '10px 12px',
                      marginBottom: 14,
                      fontSize: '0.86rem',
                      fontWeight: 700,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                    }}
                  >
                    <Gift size={18} color="var(--amber-deep)" /> {order.bonusGiftText}
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
                  {order.items.map((item) => (
                    <div
                      key={`${item.productId}-${item.variantId}`}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '0.9rem',
                        paddingBottom: 6,
                        borderBottom: '1px solid var(--border)',
                      }}
                    >
                      <span>
                        <strong>{item.name}</strong> ({item.variantLabel}) × {item.quantity}
                      </span>
                      <strong>{formatVnd(item.price * item.quantity)}</strong>
                    </div>
                  ))}
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    justifyContent: 'space-between',
                    gap: 12,
                    fontSize: '0.9rem',
                  }}
                >
                  <div style={{ color: 'var(--ink-muted)' }}>
                    Người nhận: <strong style={{ color: 'var(--ink)' }}>{order.customerName}</strong> ·{' '}
                    {order.address}, {order.district}
                  </div>
                  <div>
                    Tổng ({formatWeight(order.totalWeightGrams)}):{' '}
                    <strong style={{ color: 'var(--brand-blue)', fontSize: '1.15rem' }}>
                      {formatVnd(order.totalAmount)}
                    </strong>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </main>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="wrap" style={{ paddingBlock: 48 }}>Đang tải...</div>}>
      <OrderTrackerInner />
    </Suspense>
  );
}

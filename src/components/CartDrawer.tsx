'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import { Gift, Minus, Plus, ShoppingBag, Trash2, Truck, X } from 'lucide-react';
import { useCart } from './CartContext';
import { calculateWeightBonus, formatVnd, formatWeight } from '@/lib/promotions';
import type { Product } from '@/lib/types';

interface CartDrawerProps {
  freeShipThreshold: number;
  upsellProducts: Product[];
}

export function CartDrawer({ freeShipThreshold, upsellProducts }: CartDrawerProps) {
  const {
    items,
    isDrawerOpen,
    closeDrawer,
    updateQty,
    removeItem,
    addItem,
    subtotal,
    totalWeightGrams,
    totalCount,
  } = useCart();

  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isDrawerOpen && !dialog.open) {
      const raf = requestAnimationFrame(() => {
        if (!dialog.open) dialog.showModal();
      });
      return () => cancelAnimationFrame(raf);
    } else if (!isDrawerOpen && dialog.open) {
      dialog.close();
    }
  }, [isDrawerOpen]);

  // Progressive enhancement fallback for light dismiss where `closedby` is unsupported (e.g. Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if ('closedBy' in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) dialog.close();
    };
    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  const weightBonus = calculateWeightBonus(totalWeightGrams);
  const shipRemaining = Math.max(0, freeShipThreshold - subtotal);
  const shipProgress = Math.min(100, Math.round((subtotal / freeShipThreshold) * 100));

  const suggestions = upsellProducts
    .filter((p) => !items.some((i) => i.productId === p.id))
    .slice(0, 2);

  return (
    <dialog
      ref={dialogRef}
      className="drawer-dialog"
      aria-labelledby="cart-drawer-title"
      closedby="any"
      onClose={closeDrawer}
    >
      <div className="dialog-head">
        <h1 id="cart-drawer-title" className="dialog-title">
          Giỏ hàng ({totalCount})
        </h1>
        <form method="dialog">
          <button
            type="button"
            className="dialog-close"
            aria-label="Đóng giỏ hàng"
            autoFocus
            onClick={() => dialogRef.current?.close()}
          >
            <X size={20} />
          </button>
        </form>
      </div>

      {/* Live Freeship + 5kg/9kg Gift Progress Bars */}
      <div className="drawer-progress">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
            <Truck size={15} color="var(--brand-blue)" />
            {shipRemaining === 0 ? (
              <strong style={{ color: 'var(--success)' }}>
                Đã đạt Freeship TP.HCM!
              </strong>
            ) : (
              <span>
                Thêm <strong>{formatVnd(shipRemaining)}</strong> để được <strong>Freeship TP.HCM</strong>
              </span>
            )}
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${shipProgress}%` }} />
          </div>
        </div>

        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
            <Gift size={15} color="var(--amber-deep)" />
            {weightBonus.currentGift ? (
              <strong style={{ color: 'var(--ink-strong)' }}>
                {weightBonus.currentGift}
                {weightBonus.nextTierLabel
                  ? ` · Thêm ${formatWeight(weightBonus.gramsToNextTier)} để ${weightBonus.nextTierLabel}`
                  : ''}
              </strong>
            ) : (
              <span>
                Tổng khối lượng: <strong>{formatWeight(totalWeightGrams)}</strong> · Thêm{' '}
                <strong>{formatWeight(weightBonus.gramsToNextTier)}</strong> để nhận{' '}
                <strong>tặng 500 g</strong>
              </span>
            )}
          </div>
          <div className="progress-track">
            <div
              className="progress-fill gift"
              style={{ width: `${weightBonus.progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      <div className="drawer-body">
        {items.length === 0 ? (
          <div style={{ textAlign: 'center', paddingBlock: 48 }}>
            <ShoppingBag size={44} color="var(--ink-muted)" style={{ margin: '0 auto 12px' }} />
            <p style={{ fontWeight: 700, marginBottom: 6 }}>Giỏ hàng của bạn đang trống</p>
            <p style={{ fontSize: '0.88rem', color: 'var(--ink-muted)', marginBottom: 20 }}>
              Chọn ngay ức gà viên mềm dai hoặc ức gà nấu chậm sous-vide đủ vị nhé!
            </p>
            <button type="button" className="btn btn-primary btn-sm" onClick={closeDrawer}>
              Khám phá menu
            </button>
          </div>
        ) : (
          <>
            {items.map((item) => (
              <div key={`${item.productId}-${item.variantId}`} className="cart-line">
                <img src={item.imageUrl} alt={item.name} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.94rem', lineHeight: 1.25 }}>
                        {item.name}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                        {item.variantLabel} · {formatVnd(item.price)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item.productId, item.variantId)}
                      aria-label={`Xóa ${item.name}`}
                      style={{
                        border: 0,
                        background: 'transparent',
                        color: 'var(--ink-muted)',
                        cursor: 'pointer',
                        padding: 4,
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginTop: 2,
                    }}
                  >
                    <div className="qty-stepper">
                      <button
                        type="button"
                        aria-label="Giảm số lượng"
                        onClick={() => updateQty(item.productId, item.variantId, -1)}
                      >
                        <Minus size={14} />
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        type="button"
                        aria-label="Tăng số lượng"
                        onClick={() => updateQty(item.productId, item.variantId, 1)}
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <strong style={{ color: 'var(--brand-blue)', fontSize: '0.98rem' }}>
                      {formatVnd(item.price * item.quantity)}
                    </strong>
                  </div>
                </div>
              </div>
            ))}

            {suggestions.length > 0 && (
              <div
                style={{
                  marginTop: 8,
                  padding: 12,
                  background: 'var(--cream)',
                  border: '1.5px dashed var(--ink)',
                }}
              >
                <div
                  style={{
                    fontSize: '0.78rem',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    marginBottom: 8,
                  }}
                >
                  Gợi ý thêm vào đơn
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {suggestions.map((p) => {
                    const v = p.variants[0];
                    return (
                      <div
                        key={p.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                          background: 'var(--white)',
                          padding: '8px 10px',
                          border: '1px solid var(--border)',
                        }}
                      >
                        <div style={{ fontSize: '0.82rem' }}>
                          <div style={{ fontWeight: 700 }}>{p.name}</div>
                          <div style={{ color: 'var(--ink-muted)' }}>
                            {v.label} · {formatVnd(v.price)}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="btn btn-dark btn-sm"
                          style={{ padding: '6px 10px', fontSize: '0.78rem' }}
                          onClick={() =>
                            addItem({
                              productId: p.id,
                              variantId: v.id,
                              name: p.name,
                              variantLabel: v.label,
                              price: v.price,
                              weightGrams: v.weightGrams,
                              imageUrl: p.imageUrl,
                              category: p.category,
                            })
                          }
                        >
                          + Thêm
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {items.length > 0 && (
        <div className="drawer-foot">
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
            <span>Tổng khối lượng</span>
            <strong>{formatWeight(totalWeightGrams)}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <span style={{ fontWeight: 700 }}>Tạm tính</span>
            <strong
              className="display-font"
              style={{ fontSize: '1.8rem', color: 'var(--brand-blue)' }}
            >
              {formatVnd(subtotal)}
            </strong>
          </div>
          <p style={{ margin: 0, fontSize: '0.78rem', color: 'var(--ink-muted)' }}>
            Phí giao lạnh TP.HCM & mã giảm giá sẽ được áp dụng ở bước thanh toán tiếp theo.
          </p>
          <Link
            href="/checkout"
            className="btn btn-primary btn-full"
            onClick={closeDrawer}
          >
            Thanh toán ngay trên web
          </Link>
        </div>
      )}
    </dialog>
  );
}

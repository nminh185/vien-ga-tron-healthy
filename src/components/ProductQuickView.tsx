'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Flame, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import type { Product } from '@/lib/types';
import { formatVnd } from '@/lib/promotions';
import { useCart } from './CartContext';

interface ProductQuickViewProps {
  product: Product | null;
  onClose: () => void;
}

export function ProductQuickView({ product, onClose }: ProductQuickViewProps) {
  const { addItem, openDrawer } = useCart();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [variantId, setVariantId] = useState<string>('');
  const [qty, setQty] = useState<number>(1);

  useEffect(() => {
    if (product) {
      setVariantId(product.variants[0]?.id || '');
      setQty(1);
    }
  }, [product]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (product && !dialog.open) {
      const raf = requestAnimationFrame(() => {
        if (!dialog.open) dialog.showModal();
      });
      return () => cancelAnimationFrame(raf);
    } else if (!product && dialog.open) {
      dialog.close();
    }
  }, [product]);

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

  const activeVariant =
    product?.variants.find((v) => v.id === variantId) || product?.variants[0];

  const handleAdd = (goCart = false) => {
    if (!product || !activeVariant) return;
    addItem(
      {
        productId: product.id,
        variantId: activeVariant.id,
        name: product.name,
        variantLabel: activeVariant.label,
        price: activeVariant.price,
        weightGrams: activeVariant.weightGrams,
        imageUrl: product.imageUrl,
        category: product.category,
      },
      qty
    );
    onClose();
    if (goCart) openDrawer();
  };

  return (
    <dialog
      ref={dialogRef}
      className="modal-dialog"
      aria-labelledby="quickview-title"
      closedby="any"
      onClose={onClose}
    >
      {product && activeVariant && (
        <>
          <div className="dialog-head" style={{ borderBottomColor: product.flavorColor }}>
            <div>
              <span
                style={{
                  fontSize: '0.74rem',
                  fontWeight: 800,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: product.flavorColor,
                }}
              >
                {product.category === 'balls'
                  ? 'Ức gà viên healthy'
                  : product.category === 'sous_vide'
                  ? 'Ức gà nấu chậm Sous-vide'
                  : 'Combo tiết kiệm'}
              </span>
              <h1 id="quickview-title" className="dialog-title">
                {product.name}
              </h1>
            </div>
            <form method="dialog">
              <button
                type="button"
                className="dialog-close"
                aria-label="Đóng chi tiết sản phẩm"
                autoFocus
                onClick={() => dialogRef.current?.close()}
              >
                <X size={20} />
              </button>
            </form>
          </div>

          <div
            style={{
              overflowY: 'auto',
              padding: 20,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: 22,
            }}
          >
            <div>
              <div style={{ border: '2px solid var(--ink)', overflow: 'hidden', marginBottom: 14 }}>
                <div style={{ height: 6, background: product.flavorColor }} />
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  style={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover' }}
                />
              </div>

              {/* Nutrition Macro Table */}
              <div
                style={{
                  border: '2px solid var(--ink)',
                  background: 'var(--cream)',
                  padding: 14,
                }}
              >
                <div
                  style={{
                    fontSize: '0.76rem',
                    fontWeight: 800,
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    marginBottom: 10,
                    display: 'flex',
                    justifyContent: 'space-between',
                  }}
                >
                  <span>Dinh dưỡng tham khảo</span>
                  <span>/ {product.macros.serving}</span>
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(4, 1fr)',
                    gap: 8,
                    textAlign: 'center',
                  }}
                >
                  {[
                    { label: 'Protein', val: `${product.macros.protein}g`, accent: true },
                    { label: 'Calo', val: `${product.macros.calories}`, accent: false },
                    { label: 'Carb', val: `${product.macros.carbs}g`, accent: false },
                    { label: 'Fat', val: `${product.macros.fat}g`, accent: false },
                  ].map((m) => (
                    <div
                      key={m.label}
                      style={{
                        background: m.accent ? 'var(--brand-blue)' : 'var(--white)',
                        color: m.accent ? 'var(--white)' : 'var(--ink-strong)',
                        border: '1.5px solid var(--ink)',
                        padding: '8px 4px',
                      }}
                    >
                      <div className="display-font" style={{ fontSize: '1.25rem', fontWeight: 800 }}>
                        {m.val}
                      </div>
                      <div style={{ fontSize: '0.72rem', fontWeight: 700 }}>{m.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <p style={{ margin: 0, fontSize: '0.94rem', color: 'var(--ink)' }}>
                {product.description}
              </p>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.84rem' }}>
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: '4px 10px',
                    background: 'var(--sky)',
                    border: '1px solid var(--sky-border)',
                    fontWeight: 700,
                  }}
                >
                  <Check size={14} color="var(--brand-blue)" /> 100% gà tươi không chất bảo quản
                </span>
                {product.spiceLevel > 0 && (
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      color: 'var(--coral)',
                      fontWeight: 700,
                    }}
                  >
                    <Flame size={14} /> Độ cay: {'🌶️'.repeat(product.spiceLevel)}
                  </span>
                )}
              </div>

              <div>
                <div style={{ fontSize: '0.8rem', fontWeight: 800, marginBottom: 6 }}>
                  CHỌN QUY CÁCH:
                </div>
                <div className="variant-row" style={{ marginBottom: 0 }}>
                  {product.variants.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      className={`variant-pill ${v.id === activeVariant.id ? 'active' : ''}`}
                      onClick={() => setVariantId(v.id)}
                    >
                      {v.label} — {formatVnd(v.price)}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ fontSize: '0.84rem', color: 'var(--ink-muted)' }}>
                <div>
                  <strong style={{ color: 'var(--ink)' }}>Thành phần:</strong> {product.ingredients}
                </div>
                <div style={{ marginTop: 6 }}>
                  <strong style={{ color: 'var(--ink)' }}>Gợi ý dùng ngon:</strong>{' '}
                  {product.pairingTips}
                </div>
              </div>

              <div
                style={{
                  marginTop: 'auto',
                  paddingTop: 12,
                  borderTop: '2px solid var(--border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                  }}
                >
                  <div>
                    <span className="price-now">{formatVnd(activeVariant.price * qty)}</span>
                    {activeVariant.compareAtPrice && (
                      <span className="price-old">
                        {formatVnd(activeVariant.compareAtPrice * qty)}
                      </span>
                    )}
                  </div>
                  <div className="qty-stepper">
                    <button
                      type="button"
                      aria-label="Giảm số lượng"
                      onClick={() => setQty((q) => Math.max(1, q - 1))}
                    >
                      <Minus size={14} />
                    </button>
                    <span>{qty}</span>
                    <button
                      type="button"
                      aria-label="Tăng số lượng"
                      onClick={() => setQty((q) => Math.min(20, q + 1))}
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={product.stockStatus === 'out_of_stock'}
                    onClick={() => handleAdd(false)}
                  >
                    <ShoppingBag size={16} /> Thêm vào giỏ
                  </button>
                  <button
                    type="button"
                    className="btn btn-dark btn-sm"
                    disabled={product.stockStatus === 'out_of_stock'}
                    onClick={() => handleAdd(true)}
                  >
                    Mua ngay
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </dialog>
  );
}

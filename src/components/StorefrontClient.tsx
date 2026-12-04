'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  Dumbbell,
  Facebook,
  Flame,
  Gift,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Snowflake,
  Sparkles,
  Star,
  Truck,
  Zap,
} from 'lucide-react';
import type { Product, StoreSettings } from '@/lib/types';
import { formatVnd } from '@/lib/promotions';
import { useCart } from './CartContext';
import { SiteHeader } from './SiteHeader';
import { CartDrawer } from './CartDrawer';
import { ProductQuickView } from './ProductQuickView';
import { ProteinQuizModal } from './ProteinQuizModal';

interface StorefrontClientProps {
  products: Product[];
  settings: StoreSettings;
}

const REVIEWS = [
  {
    name: 'Hoàng Nam · Quận 3',
    role: 'Tập gym 5 buổi/tuần',
    quote:
      'Trước giờ ăn ức gà luộc toàn bị nghẹn, chuyển qua ức gà viên tiêu đen với sous-vide thảo mộc của shop mềm mọng hẳn. Đặt combo 5kg được tặng thêm 500g ăn gần 2 tuần cực tiện.',
  },
  {
    name: 'Minh Thư · Bình Thạnh',
    role: 'Nhân viên văn phòng',
    quote:
      'Đặt trực tiếp trên web chọn giờ giao chiều tới công ty rất gọn, không phải nhắn qua lại chờ chốt đơn. Vị Lá Chanh Sả Ớt với Teriyaki hâm 2 phút lò vi sóng thơm cả phòng!',
  },
  {
    name: 'Quốc Bảo · TP. Thủ Đức',
    role: 'Eat clean giảm 6 kg',
    quote:
      'Túi sous-vide chia sẵn 150g cân sống nên tính calo, protein cực dễ. Thịt cắt ra vẫn còn nước ngọt tự nhiên, không hề bị khô bã hay mùi chất bảo quản.',
  },
];

const FAQS = [
  {
    q: 'Ức gà nấu chậm Sous-vide bên trong hơi hồng nhẹ là đã chín chưa?',
    a: 'Hoàn toàn đã chín an toàn 100%. Kỹ thuật Sous-vide nấu chân không ở nhiệt độ chuẩn 63°C trong thời gian dài giúp tiệt trùng hoàn toàn mà vẫn giữ sắc tố myoglobin tự nhiên và độ mọng nước, không làm sợi thịt bị xám khô như luộc 100°C.',
  },
  {
    q: 'Bảo quản ức gà viên và ức gà nấu chậm được bao lâu?',
    a: 'Vì 100% từ thịt gà tươi không chất bảo quản: bạn bảo quản ngăn mát (0–4°C) được 4–5 ngày, hoặc cấp đông (-18°C) được 30 ngày. Mẹo tiện nhất là mỗi tối chuyển phần ăn hôm sau từ ngăn đông xuống ngăn mát để rã đông tự nhiên.',
  },
  {
    q: 'Hâm nóng bằng cách nào ngon nhất?',
    a: 'Sản phẩm đã nấu chín sẵn. Bạn chỉ cần hâm 1,5–2 phút lò vi sóng (rạch nhẹ mép túi), hoặc 4–5 phút nồi chiên không dầu 170°C (cho gà viên xém thơm), hoặc ngâm túi nguyên vẹn vào tô nước nóng 60–70°C trong 3 phút cho ức gà sous-vide.',
  },
  {
    q: 'Ưu đãi Mua 5 kg tặng 500 g · Mua 9 kg tặng 1 kg được áp dụng thế nào?',
    a: 'Website tự động cộng dồn tổng khối lượng tất cả món trong giỏ hàng. Khi đạt mốc 5 kg hoặc 9 kg, quà tặng sẽ hiện ngay trong Giỏ hàng và đơn xác nhận. Bạn có thể ghi chú vị quà tặng mong muốn ở bước thanh toán!',
  },
  {
    q: 'Thời gian và khu vực giao hàng tại TP.HCM?',
    a: 'Shop giao lạnh tận nơi toàn TP.HCM với 3 khung giờ cố định mỗi ngày (Sáng 9h–12h, Chiều 13h30–17h, Tối 17h30–20h30). Freeship tự động cho mọi đơn từ 500.000đ.',
  },
];

function ProductCard({
  product,
  onQuickView,
}: {
  product: Product;
  onQuickView: (p: Product) => void;
}) {
  const { addItem } = useCart();
  const [selectedVariantId, setSelectedVariantId] = useState(product.variants[0]?.id || '');

  const variant =
    product.variants.find((v) => v.id === selectedVariantId) || product.variants[0];

  const isOut = product.stockStatus === 'out_of_stock';
  const isSale = Boolean(variant?.compareAtPrice && variant.compareAtPrice > variant.price);

  return (
    <article className="product-card">
      <div className="product-flavor-bar" style={{ background: product.flavorColor }} />
      <div
        className="product-media"
        onClick={() => onQuickView(product)}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onQuickView(product);
          }
        }}
        aria-label={`Xem chi tiết ${product.name}`}
      >
        <img src={product.imageUrl} alt={product.name} loading="lazy" />
        {(product.badge || isSale) && (
          <span className={`product-badge ${isSale ? 'sale' : ''}`}>
            {product.badge || 'Ưu đãi'}
          </span>
        )}
        <span className="product-protein-tag">
          <span className="protein-full">
            ~{product.macros.protein}g Protein / {product.macros.serving}
          </span>
          <span className="protein-short">~{product.macros.protein}g Protein</span>
        </span>
      </div>

      <div className="product-body">
        <h3 className="product-name">{product.name}</h3>
        <p className="product-tagline">{product.tagline}</p>

        <div className="variant-row" role="group" aria-label={`Chọn khối lượng ${product.name}`}>
          {product.variants.map((v) => (
            <button
              key={v.id}
              type="button"
              className={`variant-pill ${v.id === variant.id ? 'active' : ''}`}
              onClick={() => setSelectedVariantId(v.id)}
            >
              {v.label}
            </button>
          ))}
        </div>

        <div className="product-footer">
          <div className="price-row">
            <div>
              <span className="price-now">{formatVnd(variant.price)}</span>
              {variant.compareAtPrice && (
                <span className="price-old">{formatVnd(variant.compareAtPrice)}</span>
              )}
            </div>
            {product.spiceLevel > 0 && (
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--coral)' }}>
                {'🌶️'.repeat(product.spiceLevel)}
              </span>
            )}
          </div>

          <div className="product-actions">
            <button
              type="button"
              className="btn btn-primary btn-sm btn-full"
              disabled={isOut}
              onClick={() =>
                addItem({
                  productId: product.id,
                  variantId: variant.id,
                  name: product.name,
                  variantLabel: variant.label,
                  price: variant.price,
                  weightGrams: variant.weightGrams,
                  imageUrl: product.imageUrl,
                  category: product.category,
                })
              }
            >
              <ShoppingBag size={15} />
              {isOut ? (
                'Hết hàng'
              ) : (
                <>
                  <span className="add-label-full">Thêm vào giỏ</span>
                  <span className="add-label-short">Thêm vào giỏ</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export function StorefrontClient({ products, settings }: StorefrontClientProps) {
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [categoryTab, setCategoryTab] = useState<'all' | 'balls' | 'sous_vide' | 'combo'>('all');
  const [spiceFilter, setSpiceFilter] = useState<'all' | 'mild' | 'spicy'>('all');

  const counts = useMemo(
    () => ({
      all: products.length,
      balls: products.filter((p) => p.category === 'balls').length,
      sous_vide: products.filter((p) => p.category === 'sous_vide').length,
      combo: products.filter((p) => p.category === 'combo').length,
    }),
    [products]
  );

  const combos = useMemo(() => products.filter((p) => p.category === 'combo'), [products]);

  const filteredProducts = useMemo(
    () =>
      products.filter((p) => {
        if (categoryTab !== 'all' && p.category !== categoryTab) return false;
        if (spiceFilter === 'mild') return p.spiceLevel === 0;
        if (spiceFilter === 'spicy') return p.spiceLevel > 0;
        return true;
      }),
    [products, categoryTab, spiceFilter]
  );

  const jumpToMenuTab = (tab: 'all' | 'balls' | 'sous_vide' | 'combo') => {
    setCategoryTab(tab);
    setSpiceFilter('all');
  };

  return (
    <>
      <SiteHeader
        announcement={settings.announcement}
        facebookUrl={settings.facebookUrl}
        onSelectMenuTab={jumpToMenuTab}
      />

      <main id="top">
        {/* ==================== HERO BAND (Logo Sunburst + Editorial Food) ==================== */}
        <section className="hero-band">
          <div className="wrap hero-grid">
            <div>
              <div className="hero-eyebrow">
                <Sparkles size={14} />
                100% thịt gà tươi · Không chất bảo quản
              </div>
              <h1 className="hero-title">
                Ức gà ngon,
                <br />
                <span className="accent">đổi vị mỗi ngày.</span>
              </h1>
              <p className="hero-desc">
                Ăn eat clean không cần phải khổ hay chán ngán. Từ <strong>ức gà viên</strong> đậm
                vị đến <strong>ức gà nấu chậm Sous-vide</strong> mềm mọng — chỉ 2 phút hâm nóng là
                lên mâm, giao lạnh mỗi ngày tại TP.HCM.
              </p>

              <div className="hero-cta-row">
                <a href="#menu" className="btn btn-primary" onClick={() => jumpToMenuTab('all')}>
                  <Zap size={18} /> Chọn món ngay
                </a>
                <a href="#menu" className="btn btn-outline" onClick={() => jumpToMenuTab('combo')}>
                  Xem combo tiết kiệm
                </a>
              </div>

              <div className="hero-proof-strip">
                <span className="hero-proof-item">
                  <CheckCircle2 size={16} color="var(--brand-blue)" /> 5 vị ức gà viên
                </span>
                <span className="hero-proof-item">
                  <CheckCircle2 size={16} color="var(--brand-blue)" /> 7 vị nấu chậm 150g/túi
                </span>
                <span className="hero-proof-item">
                  <CheckCircle2 size={16} color="var(--brand-blue)" /> Freeship đơn từ{' '}
                  {formatVnd(settings.freeShipThreshold)}
                </span>
              </div>
            </div>

            <div className="hero-visual">
              <div className="hero-photo-frame">
                <img
                  src="/img/hero-spread.jpg"
                  alt="Ức gà viên và ức gà nấu chậm sous-vide thái lát mọng nước Viên Gà Tròn Healthy"
                  fetchPriority="high"
                />
                <div className="hero-macro-pill">
                  <div>
                    <strong>~31G</strong> PROTEIN / TÚI
                  </div>
                  <div style={{ width: 1, height: 22, background: 'rgba(255,255,255,0.28)' }} />
                  <div>
                    <strong>2 PHÚT</strong> HÂM ĂN LIỀN
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== SOUSFEED-INSPIRED STATEMENT BLOCK ==================== */}
        <section className="statement-band" aria-label="Cam kết chất lượng">
          <div className="statement-watermark" aria-hidden="true">
            <svg
              viewBox="0 0 240 240"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              {/* Flexed gymmer bicep silhouette */}
              <path
                d="M72 48 C84 44 98 50 100 62 C102 72 96 80 87 83 L86 92 C86 108 90 124 98 136 C106 106 136 92 162 104 C178 111 186 125 190 138 C202 142 212 152 212 168 C212 186 196 198 174 198 L74 198 C50 198 36 182 38 158 L44 86 C45 64 56 52 72 48 Z"
                fill="currentColor"
                fillOpacity="0.34"
                stroke="currentColor"
                strokeWidth="9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Clenched fist knuckle lines */}
              <path
                d="M64 68 L88 66 M68 79 L88 78"
                stroke="currentColor"
                strokeWidth="7"
                strokeLinecap="round"
              />
              {/* Bicep peak muscle contour */}
              <path
                d="M112 144 C118 122 142 114 162 126 C170 131 174 138 176 146"
                stroke="currentColor"
                strokeWidth="8"
                strokeLinecap="round"
              />
              {/* Forearm & wrist definition */}
              <path
                d="M52 154 C62 166 78 170 96 164"
                stroke="currentColor"
                strokeWidth="7"
                strokeLinecap="round"
              />
              {/* Power flex lines above bicep */}
              <path
                d="M138 78 L144 62 M162 84 L176 72 M116 84 L108 70"
                stroke="currentColor"
                strokeWidth="7"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div className="wrap">
            <div className="statement-lines">
              <span>ỨC GÀ VIÊN MỀM DAI.</span>
              <span className="highlight">SOUS-VIDE MỀM MỌNG.</span>
              <span>100% THỊT GÀ TƯƠI.</span>
              <span>KHÔNG CHẤT BẢO QUẢN.</span>
              <span className="highlight">12 HƯƠNG VỊ ĐẬM ĐÀ.</span>
              <span>~31G ĐẠM SẠCH · HÂM 2 PHÚT ĂN LIỀN.</span>
            </div>
            <div className="statement-cta">
              <a href="#menu" className="btn btn-primary" onClick={() => jumpToMenuTab('all')}>
                <Dumbbell size={18} /> Đặt ngay hôm nay
              </a>
              <Link href="/checkout" className="btn btn-dark">
                Đi tới thanh toán
              </Link>
            </div>
          </div>
        </section>

        {/* ==================== MARQUEE TICKER ==================== */}
        <div className="marquee-band" aria-hidden="true">
          <div className="marquee-track">
            {Array.from({ length: 6 }).map((_, idx) => (
              <span key={idx}>
                💪 100% THỊT GÀ TƯƠI KHÔNG CHẤT BẢO QUẢN &nbsp;·&nbsp; MUA 5 KG TẶNG 500 G &nbsp;·&nbsp; MUA 9 KG TẶNG 1 KG &nbsp;·&nbsp; GIAO LẠNH TP.HCM &nbsp;·&nbsp; MÃ WELCOME10 GIẢM 10%
              </span>
            ))}
          </div>
        </div>

        {/* ==================== UNIFIED MENU WITH CATEGORY & SPICE TABS ==================== */}
        <section className="section-block" id="menu">
          <div className="wrap">
            <div className="section-header">
              <div>
                <span className="section-kicker">100% thịt gà tươi · Nấu mới mỗi ngày</span>
                <h2 className="section-title">Thực đơn Viên Gà Tròn Healthy</h2>
                <p className="section-subtitle">
                  Chọn nhanh theo dòng món — ức gà viên mềm dai, ức gà nấu chậm Sous-vide 150 g/túi
                  hoặc combo thử đủ vị giá tốt hơn.
                </p>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                marginBottom: 24,
                paddingBottom: 16,
                borderBottom: '2px solid var(--border)',
              }}
            >
              <div className="filter-tabs" role="tablist" aria-label="Lọc theo dòng sản phẩm">
                {[
                  { id: 'all', label: `Tất cả (${counts.all})` },
                  { id: 'balls', label: `Ức gà viên (${counts.balls})` },
                  { id: 'sous_vide', label: `Nấu chậm Sous-vide (${counts.sous_vide})` },
                  { id: 'combo', label: `Combo tiết kiệm (${counts.combo})` },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={categoryTab === tab.id}
                    className={`filter-tab ${categoryTab === tab.id ? 'active' : ''}`}
                    onClick={() =>
                      setCategoryTab(tab.id as 'all' | 'balls' | 'sous_vide' | 'combo')
                    }
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="variant-row" style={{ marginBottom: 0 }} role="group" aria-label="Lọc theo độ cay">
                {[
                  { id: 'all', label: 'Mọi khẩu vị' },
                  { id: 'mild', label: 'Không cay' },
                  { id: 'spicy', label: 'Đậm vị / Cay nhẹ' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`variant-pill ${spiceFilter === opt.id ? 'active' : ''}`}
                    onClick={() => setSpiceFilter(opt.id as 'all' | 'mild' | 'spicy')}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="product-grid">
              {filteredProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  onQuickView={setQuickViewProduct}
                />
              ))}
            </div>

            <div className="bonus-banner">
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <Gift size={32} color="var(--amber)" />
                <div>
                  <div className="display-font" style={{ fontSize: '1.5rem', fontWeight: 800 }}>
                    Ưu đãi tích luỹ tự động theo khối lượng đơn hàng
                  </div>
                  <div style={{ fontSize: '0.92rem' }}>
                    <strong>Mua từ 5 kg tặng ngay 500 g</strong> ·{' '}
                    <strong>Mua từ 9 kg tặng ngay 1 kg</strong>. Hệ thống tự tính và ghi nhận ngay
                    trong giỏ hàng & hoá đơn!
                  </div>
                </div>
              </div>
              <Link href="/checkout" className="btn btn-amber btn-sm">
                Kiểm tra đơn & Thanh toán
              </Link>
            </div>
          </div>
        </section>

        {/* ==================== SOUS-VIDE STORYTELLING SPLIT (Sousfeed Deep Block) ==================== */}
        <section className="story-split" id="sous-vide">
          <div className="story-media">
            <img
              src="/img/sous-vide-hero.jpg"
              alt="Ức gà nguyên miếng nấu chậm sous-vide thái lát mọng nước"
              loading="lazy"
            />
          </div>
          <div className="story-panel">
            <span
              style={{
                fontSize: '0.78rem',
                fontWeight: 800,
                letterSpacing: '0.14em',
                textTransform: 'uppercase',
                color: 'var(--amber)',
              }}
            >
              Công nghệ nấu chậm chân không 63°C
            </span>
            <h2>Ức gà nấu chậm — Mềm mọng từng thớ thịt.</h2>
            <p>
              Thay vì luộc hay áp chảo nhiệt độ cao làm khô xác sợi cơ, ức gà nguyên miếng được hút
              chân không và nấu chậm chuẩn nhiệt độ suốt 2 giờ. Giữ trọn độ ẩm tự nhiên và ~31g
              protein sạch trong mỗi túi <strong>150 g (cân sống trước chế biến)</strong>.
            </p>
            <div className="story-points">
              <div className="story-point">
                <strong>150 g / túi</strong>
                <span>Cân sống chuẩn xác, dễ tính calo & macro</span>
              </div>
              <div className="story-point">
                <strong>7 hương vị</strong>
                <span>Từ Muối Hồng siêu sạch đến Teriyaki & Paprika</span>
              </div>
              <div className="story-point">
                <strong>Đã chín 100%</strong>
                <span>Xé túi ăn mát cùng salad hoặc hâm 90 giây</span>
              </div>
              <div className="story-point">
                <strong>0% chất bảo quản</strong>
                <span>Bếp làm mới mỗi ngày, giao lạnh TP.HCM</span>
              </div>
            </div>
            <div style={{ marginTop: 6 }}>
              <a
                href="#menu"
                className="btn btn-amber btn-sm"
                onClick={() => jumpToMenuTab('sous_vide')}
              >
                Xem ngay 7 vị Sous-vide →
              </a>
            </div>
          </div>
        </section>

        {/* ==================== WHY US & 3-WAY REHEAT GUIDE ==================== */}
        <section className="section-block bg-soft" id="cach-ham">
          <div className="wrap">
            <div className="section-header">
              <div>
                <span className="section-kicker">Tiện lợi cho người bận rộn</span>
                <h2 className="section-title">3 cách hâm nóng trong 2 phút</h2>
                <p className="section-subtitle">
                  Mọi sản phẩm đều đã làm chín sẵn và đóng túi hút chân không sạch sẽ.
                </p>
              </div>
            </div>

            <div className="props-grid" style={{ marginBottom: 42 }}>
              <div className="prop-card">
                <div className="prop-icon">
                  <Clock size={22} />
                </div>
                <h3>1. Lò vi sóng (2 phút)</h3>
                <p>
                  Rã đông ngăn mát, cắt hé mép túi rồi quay 90–120 giây ở mức trung bình cao. Nhanh
                  gọn nhất cho dân văn phòng.
                </p>
              </div>
              <div className="prop-card">
                <div className="prop-icon">
                  <Flame size={22} />
                </div>
                <h3>2. Nồi chiên không dầu (5 phút)</h3>
                <p>
                  Để 170°C trong 4–5 phút để ức gà viên vàng xém lớp vỏ bên ngoài mà bên trong vẫn
                  mềm mọng, không cần thêm dầu ăn.
                </p>
              </div>
              <div className="prop-card">
                <div className="prop-icon">
                  <Snowflake size={22} />
                </div>
                <h3>3. Ngâm nước nóng / Ăn mát</h3>
                <p>
                  Ức gà Sous-vide có thể ăn lạnh trực tiếp trên salad, hoặc ngâm nguyên túi trong tô
                  nước nóng 65°C trong 3 phút để giữ nguyên độ ẩm.
                </p>
              </div>
            </div>

            <div className="section-header">
              <div>
                <span className="section-kicker">Vì sao khách TP.HCM chọn Viên Gà Tròn</span>
                <h2 className="section-title">Sạch từ nguyên liệu — Chuẩn tới tay bạn</h2>
              </div>
            </div>

            <div className="props-grid">
              <div className="prop-card">
                <div className="prop-icon">
                  <ShieldCheck size={22} />
                </div>
                <h3>100% thịt gà tươi mỗi sáng</h3>
                <p>
                  Không pha bột độn, không hàn the, không chất bảo quản. Nấu mới theo lô nhỏ đảm bảo
                  độ tươi ngon tự nhiên.
                </p>
              </div>
              <div className="prop-card">
                <div className="prop-icon">
                  <Truck size={22} />
                </div>
                <h3>Đặt & chọn khung giờ ngay trên web</h3>
                <p>
                  Chọn quận TP.HCM, xem ngay phí giao lạnh dự kiến, thanh toán COD hoặc quét mã
                  VietQR tự động, theo dõi trạng thái đơn trực tiếp.
                </p>
              </div>
              <div className="prop-card">
                <div className="prop-icon">
                  <Zap size={22} />
                </div>
                <h3>Macro minh bạch từng món</h3>
                <p>
                  Cân sống chuẩn định lượng, bảng Protein / Calo / Carb / Fat rõ ràng giúp bạn dễ
                  dàng theo sát mục tiêu giảm mỡ hoặc tăng cơ.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ==================== CUSTOMER REVIEWS ==================== */}
        <section className="section-block">
          <div className="wrap">
            <div className="section-header">
              <div>
                <span className="section-kicker">Khách hàng tại TP.HCM nói gì</span>
                <h2 className="section-title">Đánh giá thực tế từ team Eat Clean</h2>
              </div>
            </div>
            <div className="reviews-grid">
              {REVIEWS.map((r) => (
                <article key={r.name} className="review-card">
                  <div className="review-stars" aria-label="Đánh giá 5 trên 5 sao">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} size={16} fill="currentColor" />
                    ))}
                  </div>
                  <p className="review-quote">“{r.quote}”</p>
                  <div className="review-author">
                    {r.name}
                    <span>{r.role}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ==================== FAQ ACCORDION (Native <details> per modern-web-guidance) ==================== */}
        <section className="section-block bg-soft" id="faq" aria-labelledby="faq-heading">
          <div className="wrap">
            <div className="section-header" style={{ justifyContent: 'center', textAlign: 'center' }}>
              <div>
                <span className="section-kicker">Giải đáp nhanh</span>
                <h2 id="faq-heading" className="section-title">
                  Câu hỏi thường gặp
                </h2>
              </div>
            </div>

            <div className="faq-list">
              {FAQS.map((item) => (
                <details key={item.q} className="faq-item">
                  <summary>{item.q}</summary>
                  <div className="faq-answer">{item.a}</div>
                </details>
              ))}
            </div>

            <div
              style={{
                marginTop: 32,
                textAlign: 'center',
                display: 'flex',
                justifyContent: 'center',
                flexWrap: 'wrap',
                gap: 12,
              }}
            >
              <Link href="/checkout" className="btn btn-primary">
                Đặt hàng ngay trên web
              </Link>
              <a
                href={`tel:${settings.hotline.replace(/\s+/g, '')}`}
                className="btn btn-outline"
              >
                <Phone size={17} /> Gọi {settings.hotline}
              </a>
              <a
                href={settings.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-dark"
              >
                <Facebook size={17} /> Fanpage Facebook
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* ==================== FOOTER ==================== */}
      <footer className="site-footer">
        <div className="wrap">
          <div className="footer-grid">
            <div className="footer-col">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                <img
                  src="/img/logo.jpg"
                  alt="Logo Viên Gà Tròn Healthy"
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: '50%',
                    border: '2px solid var(--amber)',
                    background: 'var(--white)',
                  }}
                />
                <div>
                  <div className="display-font" style={{ fontSize: '1.6rem', fontWeight: 800 }}>
                    Viên Gà Tròn Healthy
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--amber)', fontWeight: 700 }}>
                    100% từ thịt gà tươi không chất bảo quản
                  </div>
                </div>
              </div>
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'rgba(255,255,255,0.8)' }}>
                Bếp thực phẩm eat clean giao lạnh tận nơi tại TP.HCM. Chuyên 5 vị ức gà viên mềm dai
                và 7 vị ức gà nấu chậm Sous-vide chuẩn macro.
              </p>
            </div>

            <div className="footer-col">
              <h3>Thực đơn</h3>
              <ul>
                <li>
                  <a href="#menu" onClick={() => jumpToMenuTab('balls')}>
                    5 vị ức gà viên
                  </a>
                </li>
                <li>
                  <a href="#menu" onClick={() => jumpToMenuTab('combo')}>
                    Combo thử đủ vị
                  </a>
                </li>
                <li>
                  <a href="#menu" onClick={() => jumpToMenuTab('sous_vide')}>
                    7 vị ức gà nấu chậm
                  </a>
                </li>
                <li>
                  <a href="#cach-ham">Hướng dẫn hâm nóng</a>
                </li>
              </ul>
            </div>

            <div className="footer-col">
              <h3>Đặt hàng</h3>
              <ul>
                <li>
                  <Link href="/checkout">Thanh toán trực tuyến</Link>
                </li>
                <li>
                  <Link href="/tra-cuu">Tra cứu trạng thái đơn</Link>
                </li>
                <li>
                  <Link href="/admin">Trang quản trị (Admin)</Link>
                </li>
                <li>
                  <a href="#faq">Câu hỏi thường gặp</a>
                </li>
              </ul>
            </div>

            <div className="footer-col">
              <h3>Liên hệ TP.HCM</h3>
              <ul>
                <li>
                  <a href={`tel:${settings.hotline.replace(/\s+/g, '')}`}>
                    Hotline: {settings.hotline}
                  </a>
                </li>
                <li>
                  <a href={settings.facebookUrl} target="_blank" rel="noopener noreferrer">
                    Fanpage Facebook
                  </a>
                </li>
                <li>
                  <a href={settings.messengerUrl} target="_blank" rel="noopener noreferrer">
                    Nhắn Messenger hỗ trợ
                  </a>
                </li>
                <li>Giao hàng: 09:00 – 20:30 mỗi ngày</li>
              </ul>
            </div>
          </div>

          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} Viên Gà Tròn Healthy · TP.HCM</span>
            <span>Mã ưu đãi trải nghiệm: WELCOME10 (giảm 10%) · GIAM25K</span>
          </div>
        </div>
      </footer>

      <CartDrawer
        freeShipThreshold={settings.freeShipThreshold}
        upsellProducts={combos.length > 0 ? combos : products}
      />
      <ProductQuickView
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
      />
      <ProteinQuizModal />
    </>
  );
}

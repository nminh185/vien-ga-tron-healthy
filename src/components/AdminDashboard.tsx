'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Edit3,
  Gift,
  Lock,
  LogOut,
  Package,
  Plus,
  RefreshCw,
  Save,
  Search,
  Settings,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import {
  formatVnd,
  formatWeight,
  ORDER_STATUS_META,
  PAYMENT_STATUS_META,
} from '@/lib/promotions';
import type {
  OrderRecord,
  OrderStatus,
  PaymentStatus,
  Product,
  ProductCategory,
  ProductVariant,
  StoreSettings,
} from '@/lib/types';

interface DashboardStats {
  totalOrders: number;
  newOrders: number;
  activeOrders: number;
  completedOrders: number;
  grossRevenue: number;
  totalWeightGrams: number;
}

const IMAGE_PRESETS = [
  { label: 'Ức gà viên Tiêu Tỏi', value: '/img/balls-classic.jpg' },
  { label: 'Ức gà viên Lá Chanh / Cay', value: '/img/balls-spicy.jpg' },
  { label: 'Ức gà viên Nấm / Thảo Mộc', value: '/img/balls-herb.jpg' },
  { label: 'Ức gà nấu chậm Sous-vide', value: '/img/sous-vide-hero.jpg' },
  { label: 'Combo 5 vị Meal Prep', value: '/img/combo-mealprep.jpg' },
];

export function AdminDashboard({ initialAuthenticated }: { initialAuthenticated: boolean }) {
  const [authed, setAuthed] = useState(initialAuthenticated);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  const [tab, setTab] = useState<'orders' | 'products' | 'settings'>('orders');

  // Orders state
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingOrders, setLoadingOrders] = useState(false);

  // Products state
  const [products, setProducts] = useState<Product[]>([]);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [isCreatingProduct, setIsCreatingProduct] = useState(false);
  const productDialogRef = useRef<HTMLDialogElement>(null);

  // Settings state
  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice((prev) => (prev === msg ? null : prev)), 3000);
  };

  const fetchOrders = useCallback(async () => {
    setLoadingOrders(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      const res = await fetch(`/api/admin/orders?${params.toString()}`);
      if (res.status === 401) {
        setAuthed(false);
        return;
      }
      const data = await res.json();
      setOrders(data.orders || []);
      setStats(data.stats || null);
    } finally {
      setLoadingOrders(false);
    }
  }, [statusFilter, searchQuery]);

  const fetchProducts = useCallback(async () => {
    const res = await fetch('/api/admin/products');
    if (res.status === 401) {
      setAuthed(false);
      return;
    }
    const data = await res.json();
    setProducts(data.products || []);
  }, []);

  const fetchSettings = useCallback(async () => {
    const res = await fetch('/api/admin/settings');
    if (res.status === 401) {
      setAuthed(false);
      return;
    }
    const data = await res.json();
    setSettings(data.settings || null);
  }, []);

  useEffect(() => {
    if (!authed) return;
    fetchOrders();
    fetchProducts();
    fetchSettings();
  }, [authed, fetchOrders, fetchProducts, fetchSettings]);

  useEffect(() => {
    const dialog = productDialogRef.current;
    if (!dialog) return;
    if (editingProduct && !dialog.open) {
      const raf = requestAnimationFrame(() => {
        if (!dialog.open) dialog.showModal();
      });
      return () => cancelAnimationFrame(raf);
    } else if (!editingProduct && dialog.open) {
      dialog.close();
    }
  }, [editingProduct]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || 'Sai mật khẩu.');
      } else {
        setAuthed(true);
        setPassword('');
      }
    } catch {
      setLoginError('Không thể kết nối máy chủ.');
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' });
    setAuthed(false);
  };

  const handleOrderUpdate = async (
    orderId: string,
    updates: { status?: OrderStatus; paymentStatus?: PaymentStatus }
  ) => {
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    if (res.ok) {
      flash('Đã cập nhật trạng thái đơn hàng.');
      fetchOrders();
    }
  };

  const openNewProductModal = () => {
    setIsCreatingProduct(true);
    setEditingProduct({
      id: '',
      category: 'balls',
      name: '',
      tagline: '100% thịt gà tươi không chất bảo quản',
      description: '',
      flavorColor: '#0057FF',
      badge: 'Mới',
      imageUrl: '/img/balls-classic.jpg',
      variants: [
        { id: '300g', label: '300 g', weightGrams: 300, price: 79000 },
        { id: '500g', label: '500 g', weightGrams: 500, price: 125000 },
      ],
      macros: { serving: '100 g', calories: 140, protein: 24, carbs: 3.5, fat: 2.8 },
      ingredients: 'Ức gà tươi (90%), gia vị tự nhiên, muối hồng.',
      pairingTips: 'Hâm 2 phút lò vi sóng hoặc 5 phút nồi chiên không dầu.',
      spiceLevel: 0,
      isActive: true,
      stockStatus: 'in_stock',
      sortOrder: 30,
    });
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;

    const url = isCreatingProduct
      ? '/api/admin/products'
      : `/api/admin/products/${editingProduct.id}`;
    const method = isCreatingProduct ? 'POST' : 'PUT';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editingProduct),
    });

    if (res.ok) {
      setEditingProduct(null);
      setIsCreatingProduct(false);
      flash(isCreatingProduct ? 'Đã thêm sản phẩm mới!' : 'Đã lưu thay đổi sản phẩm!');
      fetchProducts();
    } else {
      const data = await res.json();
      flash(data.error || 'Không thể lưu sản phẩm.');
    }
  };

  const handleDeleteProduct = async (id: string, name: string) => {
    if (!confirm(`Xóa sản phẩm "${name}" khỏi danh mục?`)) return;
    const res = await fetch(`/api/admin/products/${id}`, { method: 'DELETE' });
    if (res.ok) {
      flash(`Đã xóa ${name}.`);
      fetchProducts();
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    const res = await fetch('/api/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
    });
    if (res.ok) {
      const data = await res.json();
      setSettings(data.settings);
      flash('Đã lưu cấu hình cửa hàng & VietQR!');
    }
  };

  const updateVariant = (idx: number, field: keyof ProductVariant, value: string | number) => {
    if (!editingProduct) return;
    const next = [...editingProduct.variants];
    next[idx] = { ...next[idx], [field]: value };
    setEditingProduct({ ...editingProduct, variants: next });
  };

  if (!authed) {
    return (
      <div className="admin-shell" style={{ display: 'grid', placeItems: 'center', padding: 20 }}>
        <div
          className="checkout-card"
          style={{ width: 'min(440px, 100%)', boxShadow: '8px 8px 0 var(--brand-blue)' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 }}>
            <img
              src="/img/logo.jpg"
              alt="Logo Viên Gà Tròn Healthy"
              style={{ width: 52, height: 52, borderRadius: '50%', border: '2px solid var(--ink)' }}
            />
            <div>
              <h1 className="display-font" style={{ margin: 0, fontSize: '1.8rem' }}>
                Quản trị Viên Gà Tròn
              </h1>
              <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                Hệ thống quản lý đơn hàng & thực đơn
              </div>
            </div>
          </div>

          <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="field">
              <label htmlFor="admin-password">Mật khẩu quản trị</label>
              <span className="hint">
                Mật khẩu mặc định local: <code>viengatron2026</code> (đổi qua biến môi trường{' '}
                <code>ADMIN_PASSWORD</code>)
              </span>
              <input
                id="admin-password"
                type="password"
                required
                autoFocus
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu..."
              />
            </div>

            {loginError && (
              <div style={{ color: 'var(--coral)', fontSize: '0.86rem', fontWeight: 700 }}>
                {loginError}
              </div>
            )}

            <button type="submit" className="btn btn-primary btn-full" disabled={loginLoading}>
              <Lock size={17} /> {loginLoading ? 'Đang xác thực...' : 'Đăng nhập Admin'}
            </button>

            <Link href="/" className="btn btn-outline btn-full btn-sm">
              <ArrowLeft size={16} /> Quay lại trang bán hàng
            </Link>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div
          className="wrap"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 14,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <img
              src="/img/logo.jpg"
              alt="Logo"
              style={{
                width: 42,
                height: 42,
                borderRadius: '50%',
                border: '2px solid var(--amber)',
                background: 'var(--white)',
              }}
            />
            <div>
              <div className="display-font" style={{ fontSize: '1.5rem', fontWeight: 800 }}>
                Admin · Viên Gà Tròn Healthy
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--amber)' }}>
                SQLite Database · Quản lý đơn hàng, giá bán & VietQR
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Link href="/" className="btn btn-amber btn-sm">
              <ArrowLeft size={15} /> Xem Storefront
            </Link>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleLogout}
              style={{ borderColor: 'var(--white)', color: 'var(--white)', background: 'transparent' }}
            >
              <LogOut size={15} /> Đăng xuất
            </button>
          </div>
        </div>
      </header>

      <main className="wrap" style={{ paddingBlock: '28px 64px' }}>
        {notice && (
          <div
            role="status"
            style={{
              marginBottom: 18,
              padding: '12px 16px',
              background: 'var(--cream)',
              border: '2px solid var(--ink)',
              fontWeight: 700,
              color: 'var(--ink-strong)',
            }}
          >
            {notice}
          </div>
        )}

        {/* KPI Cards */}
        {stats && (
          <div className="admin-stats">
            <div className="stat-card">
              <div className="stat-label">Doanh thu (trừ đơn huỷ)</div>
              <div className="stat-value">{formatVnd(stats.grossRevenue)}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Đơn mới chờ xác nhận</div>
              <div className="stat-value" style={{ color: 'var(--coral)' }}>
                {stats.newOrders}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Đang xử lý / giao lạnh</div>
              <div className="stat-value" style={{ color: 'var(--amber-deep)' }}>
                {stats.activeOrders}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Tổng khối lượng đã đặt</div>
              <div className="stat-value" style={{ color: 'var(--success)' }}>
                {formatWeight(stats.totalWeightGrams)}
              </div>
            </div>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className="filter-tabs" style={{ marginBottom: 20 }}>
          <button
            type="button"
            className={`filter-tab ${tab === 'orders' ? 'active' : ''}`}
            onClick={() => setTab('orders')}
          >
            <ShoppingBag size={15} style={{ marginRight: 6, verticalAlign: -2 }} />
            Đơn hàng ({orders.length})
          </button>
          <button
            type="button"
            className={`filter-tab ${tab === 'products' ? 'active' : ''}`}
            onClick={() => setTab('products')}
          >
            <Package size={15} style={{ marginRight: 6, verticalAlign: -2 }} />
            Sản phẩm & Giá ({products.length})
          </button>
          <button
            type="button"
            className={`filter-tab ${tab === 'settings' ? 'active' : ''}`}
            onClick={() => setTab('settings')}
          >
            <Settings size={15} style={{ marginRight: 6, verticalAlign: -2 }} />
            Cấu hình & VietQR
          </button>
        </div>

        {/* ==================== TAB 1: ORDERS ==================== */}
        {tab === 'orders' && (
          <section>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 10,
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 16,
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <select
                  aria-label="Lọc trạng thái đơn"
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  style={{ border: '2px solid var(--ink)', padding: '9px 12px', background: 'var(--white)' }}
                >
                  <option value="all">Tất cả trạng thái</option>
                  {Object.entries(ORDER_STATUS_META).map(([k, m]) => (
                    <option key={k} value={k}>
                      {m.label}
                    </option>
                  ))}
                </select>

                <div style={{ position: 'relative', display: 'flex', alignItems: 'center', flex: '1 1 200px', minWidth: 0 }}>
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm mã đơn, tên, SĐT, quận..."
                    style={{
                      border: '2px solid var(--ink)',
                      padding: '9px 12px',
                      width: '100%',
                      maxWidth: 280,
                      minWidth: 0,
                      background: 'var(--white)',
                    }}
                  />
                </div>

                <button type="button" className="btn btn-dark btn-sm" onClick={fetchOrders}>
                  <Search size={15} /> Lọc
                </button>
              </div>

              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={fetchOrders}
                disabled={loadingOrders}
              >
                <RefreshCw size={15} /> Làm mới
              </button>
            </div>

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Mã đơn & Lịch giao</th>
                    <th>Khách hàng (TP.HCM)</th>
                    <th>Chi tiết món & Quà tặng</th>
                    <th>Tổng tiền</th>
                    <th>Trạng thái đơn</th>
                    <th>Thanh toán</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: 32, color: 'var(--ink-muted)' }}>
                        Chưa có đơn hàng phù hợp bộ lọc.
                      </td>
                    </tr>
                  ) : (
                    orders.map((o) => {
                      const st = ORDER_STATUS_META[o.status] || ORDER_STATUS_META.new;
                      const pay = PAYMENT_STATUS_META[o.paymentStatus] || PAYMENT_STATUS_META.unpaid;
                      return (
                        <tr key={o.id}>
                          <td style={{ whiteSpace: 'nowrap' }}>
                            <strong style={{ color: 'var(--brand-blue)' }}>{o.orderCode}</strong>
                            <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 3 }}>
                              Đặt: {new Date(o.createdAt).toLocaleString('vi-VN')}
                            </div>
                            <div style={{ fontSize: '0.8rem', fontWeight: 700, marginTop: 4 }}>
                              Giao: {o.deliveryDate}
                              <br />
                              {o.deliverySlot}
                            </div>
                          </td>
                          <td>
                            <strong>{o.customerName}</strong>
                            <div>{o.customerPhone}</div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--ink-muted)', maxWidth: 220 }}>
                              {o.address}, <strong>{o.district}</strong>
                            </div>
                            {o.note && (
                              <div
                                style={{
                                  marginTop: 5,
                                  padding: '4px 8px',
                                  background: 'var(--cream)',
                                  fontSize: '0.78rem',
                                  borderLeft: '3px solid var(--amber-deep)',
                                }}
                              >
                                Ghi chú: {o.note}
                              </div>
                            )}
                          </td>
                          <td>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                              {o.items.map((item) => (
                                <div key={`${item.productId}-${item.variantId}`} style={{ fontSize: '0.82rem' }}>
                                  • <strong>{item.name}</strong> ({item.variantLabel}) × {item.quantity}
                                </div>
                              ))}
                            </div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)', marginTop: 4 }}>
                              Tổng KL: <strong>{formatWeight(o.totalWeightGrams)}</strong>
                            </div>
                            {o.bonusGiftText && (
                              <div
                                style={{
                                  marginTop: 4,
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: 4,
                                  background: 'var(--cream)',
                                  padding: '2px 8px',
                                  fontSize: '0.76rem',
                                  fontWeight: 700,
                                  border: '1px solid var(--ink)',
                                }}
                              >
                                <Gift size={13} color="var(--amber-deep)" /> {o.bonusGiftText}
                              </div>
                            )}
                          </td>
                          <td>
                            <strong style={{ fontSize: '0.96rem', color: 'var(--brand-blue)' }}>
                              {formatVnd(o.totalAmount)}
                            </strong>
                            <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
                              Ship: {o.shippingFee === 0 ? '0đ' : formatVnd(o.shippingFee)}
                              {o.discountAmount > 0 && ` · Giảm ${formatVnd(o.discountAmount)}`}
                            </div>
                            <div style={{ fontSize: '0.76rem', fontWeight: 700, marginTop: 2 }}>
                              {o.paymentMethod === 'vietqr' ? 'VietQR' : 'COD'}
                            </div>
                          </td>
                          <td>
                            <select
                              aria-label={`Trạng thái đơn ${o.orderCode}`}
                              value={o.status}
                              onChange={(e) =>
                                handleOrderUpdate(o.id, { status: e.target.value as OrderStatus })
                              }
                              style={{
                                border: '1.5px solid var(--ink)',
                                padding: '6px 8px',
                                fontSize: '0.82rem',
                                fontWeight: 700,
                                background: st.bg,
                                color: st.color,
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {Object.entries(ORDER_STATUS_META).map(([k, m]) => (
                                <option key={k} value={k}>
                                  {m.label}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <select
                              aria-label={`Thanh toán đơn ${o.orderCode}`}
                              value={o.paymentStatus}
                              onChange={(e) =>
                                handleOrderUpdate(o.id, {
                                  paymentStatus: e.target.value as PaymentStatus,
                                })
                              }
                              style={{
                                border: '1.5px solid var(--ink)',
                                padding: '6px 8px',
                                fontSize: '0.82rem',
                                fontWeight: 700,
                                background: pay.bg,
                                color: pay.color,
                                whiteSpace: 'nowrap',
                              }}
                            >
                              {Object.entries(PAYMENT_STATUS_META).map(([k, m]) => (
                                <option key={k} value={k}>
                                  {m.label}
                                </option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* ==================== TAB 2: PRODUCTS & PRICING ==================== */}
        {tab === 'products' && (
          <section>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <p style={{ margin: 0, color: 'var(--ink-muted)', fontSize: '0.9rem' }}>
                Chỉnh sửa trực tiếp tên các vị, giá từng mức khối lượng, tình trạng còn/hết hàng — cập nhật ngay lập tức trên website bán hàng.
              </p>
              <button type="button" className="btn btn-primary btn-sm" onClick={openNewProductModal}>
                <Plus size={16} /> Thêm món mới
              </button>
            </div>

            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Sản phẩm</th>
                    <th>Nhóm</th>
                    <th>Quy cách & Giá bán</th>
                    <th>Tình trạng</th>
                    <th>Thao tác</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            style={{ width: 48, height: 48, objectFit: 'cover', border: '1.5px solid var(--ink)' }}
                          />
                          <div>
                            <strong>{p.name}</strong>
                            <div style={{ fontSize: '0.78rem', color: 'var(--ink-muted)' }}>{p.tagline}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="status-pill" style={{ background: 'var(--sky)', color: 'var(--brand-navy)' }}>
                          {p.category === 'balls'
                            ? 'Ức gà viên'
                            : p.category === 'sous_vide'
                            ? 'Sous-vide'
                            : 'Combo'}
                        </span>
                      </td>
                      <td>
                        {p.variants.map((v) => (
                          <div key={v.id} style={{ fontSize: '0.82rem' }}>
                            {v.label}: <strong>{formatVnd(v.price)}</strong>
                          </div>
                        ))}
                      </td>
                      <td>
                        <span
                          className="status-pill"
                          style={{
                            background:
                              p.stockStatus === 'in_stock'
                                ? '#DCFCE7'
                                : p.stockStatus === 'low_stock'
                                ? '#FFF3D6'
                                : '#FEE2E2',
                            color:
                              p.stockStatus === 'in_stock'
                                ? '#166534'
                                : p.stockStatus === 'low_stock'
                                ? '#7C4A03'
                                : '#991B1B',
                          }}
                        >
                          {p.stockStatus === 'in_stock'
                            ? 'Còn hàng'
                            : p.stockStatus === 'low_stock'
                            ? 'Sắp hết'
                            : 'Tạm hết'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ padding: '6px 10px', fontSize: '0.78rem' }}
                            onClick={() => {
                              setIsCreatingProduct(false);
                              setEditingProduct(JSON.parse(JSON.stringify(p)));
                            }}
                          >
                            <Edit3 size={14} /> Sửa
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            style={{ padding: '6px 10px', fontSize: '0.78rem', borderColor: 'var(--coral)', color: 'var(--coral)' }}
                            onClick={() => handleDeleteProduct(p.id, p.name)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* ==================== TAB 3: SETTINGS & VIETQR ==================== */}
        {tab === 'settings' && settings && (
          <form onSubmit={handleSaveSettings} className="checkout-card" style={{ maxWidth: 740 }}>
            <h2>Cấu hình Cửa hàng & Tài khoản VietQR</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="field">
                <label htmlFor="set-announcement">Thanh thông báo trên cùng (Announcement bar)</label>
                <input
                  id="set-announcement"
                  type="text"
                  value={settings.announcement}
                  onChange={(e) => setSettings({ ...settings, announcement: e.target.value })}
                />
              </div>

              <div className="form-grid-2">
                <div className="field">
                  <label htmlFor="set-hotline">Hotline</label>
                  <input
                    id="set-hotline"
                    type="text"
                    value={settings.hotline}
                    onChange={(e) => setSettings({ ...settings, hotline: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="set-freeship">Mốc Freeship TP.HCM (VND)</label>
                  <input
                    id="set-freeship"
                    type="number"
                    min={0}
                    step={10000}
                    value={settings.freeShipThreshold}
                    onChange={(e) =>
                      setSettings({ ...settings, freeShipThreshold: Number(e.target.value) })
                    }
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div className="field">
                  <label htmlFor="set-bankId">Mã ngân hàng VietQR (VD: VCB, MB, TCB, ACB, BIDV)</label>
                  <input
                    id="set-bankId"
                    type="text"
                    value={settings.bankId}
                    onChange={(e) => setSettings({ ...settings, bankId: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="set-bankName">Tên ngân hàng hiển thị</label>
                  <input
                    id="set-bankName"
                    type="text"
                    value={settings.bankName}
                    onChange={(e) => setSettings({ ...settings, bankName: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div className="field">
                  <label htmlFor="set-accNo">Số tài khoản nhận chuyển khoản</label>
                  <input
                    id="set-accNo"
                    type="text"
                    value={settings.accountNo}
                    onChange={(e) => setSettings({ ...settings, accountNo: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="set-accName">Tên chủ tài khoản (không dấu)</label>
                  <input
                    id="set-accName"
                    type="text"
                    value={settings.accountName}
                    onChange={(e) => setSettings({ ...settings, accountName: e.target.value })}
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div className="field">
                  <label htmlFor="set-fb">Link Fanpage Facebook</label>
                  <input
                    id="set-fb"
                    type="url"
                    value={settings.facebookUrl}
                    onChange={(e) => setSettings({ ...settings, facebookUrl: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="set-msgr">Link Messenger hỗ trợ</label>
                  <input
                    id="set-msgr"
                    type="url"
                    value={settings.messengerUrl}
                    onChange={(e) => setSettings({ ...settings, messengerUrl: e.target.value })}
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-primary" style={{ alignSelf: 'flex-start', marginTop: 6 }}>
                <Save size={17} /> Lưu cấu hình
              </button>
            </div>
          </form>
        )}
      </main>

      {/* ==================== PRODUCT EDIT MODAL (<dialog>) ==================== */}
      <dialog
        ref={productDialogRef}
        className="modal-dialog"
        aria-labelledby="edit-product-title"
        closedby="any"
        onClose={() => {
          setEditingProduct(null);
          setIsCreatingProduct(false);
        }}
      >
        {editingProduct && (
          <>
            <div className="dialog-head">
              <h1 id="edit-product-title" className="dialog-title">
                {isCreatingProduct ? 'Thêm sản phẩm mới' : `Chỉnh sửa: ${editingProduct.name}`}
              </h1>
              <form method="dialog">
                <button
                  type="button"
                  className="dialog-close"
                  aria-label="Đóng"
                  autoFocus
                  onClick={() => productDialogRef.current?.close()}
                >
                  <X size={20} />
                </button>
              </form>
            </div>

            <form
              onSubmit={handleSaveProduct}
              style={{ padding: 20, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 14 }}
            >
              <div className="form-grid-2">
                <div className="field">
                  <label htmlFor="prod-name">Tên sản phẩm *</label>
                  <input
                    id="prod-name"
                    required
                    value={editingProduct.name}
                    onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  />
                </div>
                <div className="field">
                  <label htmlFor="prod-cat">Nhóm sản phẩm</label>
                  <select
                    id="prod-cat"
                    value={editingProduct.category}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        category: e.target.value as ProductCategory,
                      })
                    }
                  >
                    <option value="balls">Ức gà viên</option>
                    <option value="sous_vide">Ức gà nấu chậm Sous-vide</option>
                    <option value="combo">Combo</option>
                  </select>
                </div>
              </div>

              <div className="field">
                <label htmlFor="prod-tagline">Mô tả ngắn</label>
                <input
                  id="prod-tagline"
                  value={editingProduct.tagline}
                  onChange={(e) => setEditingProduct({ ...editingProduct, tagline: e.target.value })}
                />
              </div>

              <div className="form-grid-2">
                <div className="field">
                  <label htmlFor="prod-img">Ảnh sản phẩm</label>
                  <select
                    id="prod-img"
                    value={editingProduct.imageUrl}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, imageUrl: e.target.value })
                    }
                  >
                    {IMAGE_PRESETS.map((img) => (
                      <option key={img.value} value={img.value}>
                        {img.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="prod-stock">Tình trạng kho</label>
                  <select
                    id="prod-stock"
                    value={editingProduct.stockStatus}
                    onChange={(e) =>
                      setEditingProduct({
                        ...editingProduct,
                        stockStatus: e.target.value as Product['stockStatus'],
                      })
                    }
                  >
                    <option value="in_stock">Còn hàng</option>
                    <option value="low_stock">Sắp hết</option>
                    <option value="out_of_stock">Tạm hết hàng</option>
                  </select>
                </div>
              </div>

              {/* Variant Pricing Table */}
              <div style={{ border: '2px solid var(--ink)', padding: 12, background: 'var(--surface-soft)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <strong style={{ fontSize: '0.84rem' }}>QUY CÁCH & GIÁ BÁN</strong>
                  <button
                    type="button"
                    className="variant-pill"
                    onClick={() =>
                      setEditingProduct({
                        ...editingProduct,
                        variants: [
                          ...editingProduct.variants,
                          {
                            id: `v-${Date.now()}`,
                            label: '1 kg',
                            weightGrams: 1000,
                            price: 229000,
                          },
                        ],
                      })
                    }
                  >
                    + Thêm mức khối lượng
                  </button>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {editingProduct.variants.map((v, idx) => (
                    <div
                      key={v.id}
                      style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 110px 120px auto',
                        gap: 8,
                        alignItems: 'center',
                      }}
                    >
                      <input
                        aria-label="Nhãn quy cách"
                        value={v.label}
                        onChange={(e) => updateVariant(idx, 'label', e.target.value)}
                        style={{ border: '1.5px solid var(--ink)', padding: '6px 8px', background: 'var(--white)' }}
                        placeholder="VD: 500 g"
                      />
                      <input
                        aria-label="Khối lượng gram"
                        type="number"
                        value={v.weightGrams}
                        onChange={(e) => updateVariant(idx, 'weightGrams', Number(e.target.value))}
                        style={{ border: '1.5px solid var(--ink)', padding: '6px 8px', background: 'var(--white)' }}
                        placeholder="gram"
                      />
                      <input
                        aria-label="Giá bán VND"
                        type="number"
                        step={1000}
                        value={v.price}
                        onChange={(e) => updateVariant(idx, 'price', Number(e.target.value))}
                        style={{ border: '1.5px solid var(--ink)', padding: '6px 8px', background: 'var(--white)' }}
                        placeholder="VND"
                      />
                      {editingProduct.variants.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setEditingProduct({
                              ...editingProduct,
                              variants: editingProduct.variants.filter((_, i) => i !== idx),
                            })
                          }
                          style={{ border: 0, background: 'transparent', color: 'var(--coral)', cursor: 'pointer' }}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => setEditingProduct(null)}
                >
                  Huỷ
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  <Save size={16} /> Lưu sản phẩm
                </button>
              </div>
            </form>
          </>
        )}
      </dialog>
    </div>
  );
}

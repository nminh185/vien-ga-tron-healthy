'use client';

import React from 'react';
import Link from 'next/link';
import { Facebook, PackageSearch, ShieldCheck, ShoppingBag } from 'lucide-react';
import { useCart } from './CartContext';

interface SiteHeaderProps {
  announcement: string;
  facebookUrl: string;
  onSelectMenuTab?: (tab: 'all' | 'balls' | 'sous_vide' | 'combo') => void;
}

export function SiteHeader({ announcement, facebookUrl, onSelectMenuTab }: SiteHeaderProps) {
  const { totalCount, openDrawer } = useCart();

  const handleTabNav = (tab: 'all' | 'balls' | 'sous_vide' | 'combo') => {
    if (onSelectMenuTab) onSelectMenuTab(tab);
  };

  return (
    <>
      <div className="announcement-bar">
        <span>{announcement}</span>
        <Link href="/#menu" onClick={() => handleTabNav('combo')}>
          Xem combo ưu đãi
        </Link>
      </div>
      <header className="site-header">
        <div className="wrap header-inner">
          <Link href="/" className="brand-link">
            <img
              src="/img/logo.jpg"
              alt="Logo Viên Gà Tròn Healthy"
              className="brand-logo"
              width={52}
              height={52}
            />
            <span className="brand-text">
              <span className="brand-title">Viên Gà Tròn</span>
              <span className="brand-sub">Healthy · TP.HCM</span>
            </span>
          </Link>

          <nav className="main-nav" aria-label="Menu chính">
            <Link href="/#menu" onClick={() => handleTabNav('all')}>
              Thực đơn
            </Link>
            <Link href="/#menu" onClick={() => handleTabNav('combo')}>
              Combo
            </Link>
            <Link href="/#sous-vide">Sous-vide 63°C</Link>
            <Link href="/#cach-ham">Cách dùng</Link>
            <Link href="/#faq">Hỏi đáp</Link>
          </nav>

          <div className="header-actions">
            <a
              href={facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="icon-link"
              title="Fanpage Facebook Viên Gà Tròn Healthy"
            >
              <Facebook size={17} color="var(--brand-blue)" />
              <span>Facebook</span>
            </a>
            <Link href="/tra-cuu" className="icon-link" title="Tra cứu đơn hàng">
              <PackageSearch size={17} />
              <span>Tra cứu đơn</span>
            </Link>
            <Link href="/admin" className="icon-link" title="Quản trị đơn hàng">
              <ShieldCheck size={17} />
              <span>Admin</span>
            </Link>
            <button
              type="button"
              className="cart-trigger"
              onClick={openDrawer}
              aria-label={`Mở giỏ hàng, hiện có ${totalCount} món`}
            >
              <ShoppingBag size={18} />
              <span className="cart-trigger-label">Giỏ hàng</span>
              <span className="cart-badge">{totalCount}</span>
            </button>
          </div>
        </div>
        <nav className="mobile-quick-nav" aria-label="Điều hướng nhanh trên di động">
          <Link href="/#menu" onClick={() => handleTabNav('all')}>
            Thực đơn
          </Link>
          <Link href="/#menu" onClick={() => handleTabNav('balls')}>
            Ức gà viên
          </Link>
          <Link href="/#menu" onClick={() => handleTabNav('sous_vide')}>
            Sous-vide
          </Link>
          <Link href="/#menu" onClick={() => handleTabNav('combo')}>
            Combo
          </Link>
          <Link href="/#cach-ham">Cách dùng</Link>
          <Link href="/#faq">Hỏi đáp</Link>
        </nav>
      </header>
    </>
  );
}

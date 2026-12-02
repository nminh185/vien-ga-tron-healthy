import React from 'react';
import { getSettings, listProducts } from '@/lib/db';
import { StorefrontClient } from '@/components/StorefrontClient';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export default function HomePage() {
  const products = listProducts(false);
  const settings = getSettings();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FoodEstablishment',
    name: 'Viên Gà Tròn Healthy',
    description:
      '100% từ thịt gà tươi không chất bảo quản. Ức gà viên eat clean & ức gà nấu chậm Sous-vide giao lạnh tận nơi tại TP.HCM.',
    telephone: settings.hotline,
    servesCuisine: ['Eat Clean', 'Healthy Food', 'Sous-vide Chicken'],
    areaServed: {
      '@type': 'City',
      name: 'Thành phố Hồ Chí Minh',
    },
    sameAs: [settings.facebookUrl],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <StorefrontClient products={products} settings={settings} />
    </>
  );
}

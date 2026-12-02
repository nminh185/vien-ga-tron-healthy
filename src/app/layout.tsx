import type { Metadata } from 'next';
import { Barlow_Condensed, Be_Vietnam_Pro } from 'next/font/google';
import { CartProvider } from '@/components/CartContext';
import './globals.css';

const barlowCondensed = Barlow_Condensed({
  subsets: ['latin', 'vietnamese'],
  weight: ['600', '700', '800'],
  variable: '--font-display',
  display: 'swap',
});

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Viên Gà Tròn Healthy | Ức Gà Viên & Ức Gà Sous-vide Eat Clean TP.HCM',
  description:
    'Ăn eat clean không còn khô ngán với ức gà viên mềm dai & ức gà nấu chậm Sous-vide mềm mọng. 100% thịt gà tươi không chất bảo quản, giao lạnh mỗi ngày tại TP.HCM.',
  openGraph: {
    title: 'Viên Gà Tròn Healthy | Ức Gà Ngon, Đổi Vị Mỗi Ngày',
    description:
      'Ăn eat clean không cần phải khổ hay chán ngán. Ức gà viên & ức gà nấu chậm Sous-vide 100% gà tươi, giao lạnh tận nơi TP.HCM.',
    type: 'website',
    locale: 'vi_VN',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={`${barlowCondensed.variable} ${beVietnamPro.variable}`}>
      <body>
        <CartProvider>{children}</CartProvider>
      </body>
    </html>
  );
}

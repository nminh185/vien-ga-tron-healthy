import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { listProducts, upsertProduct } from '@/lib/db';
import type { Product } from '@/lib/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return NextResponse.json({ products: listProducts(true) });
}

export async function POST(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const name = String(body.name || '').trim();
    if (!name) {
      return NextResponse.json({ error: 'Tên sản phẩm không được để trống.' }, { status: 400 });
    }

    const slugBase =
      String(body.id || '')
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-') ||
      name
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') +
        '-' +
        Math.floor(100 + Math.random() * 900);

    const product: Product = {
      id: slugBase,
      category: ['balls', 'sous_vide', 'combo'].includes(body.category) ? body.category : 'balls',
      name,
      tagline: String(body.tagline || '').trim() || '100% thịt gà tươi không chất bảo quản',
      description: String(body.description || '').trim(),
      flavorColor: String(body.flavorColor || '#0057FF'),
      badge: body.badge ? String(body.badge).trim() : null,
      imageUrl: String(body.imageUrl || '/img/balls-classic.jpg'),
      variants:
        Array.isArray(body.variants) && body.variants.length > 0
          ? body.variants.map((v: Record<string, unknown>, idx: number) => ({
              id: String(v.id || `var-${idx + 1}`),
              label: String(v.label || '500 g'),
              weightGrams: Math.max(50, Number(v.weightGrams) || 500),
              price: Math.max(1000, Number(v.price) || 99000),
              compareAtPrice: v.compareAtPrice ? Number(v.compareAtPrice) : undefined,
            }))
          : [{ id: '500g', label: '500 g', weightGrams: 500, price: 119000 }],
      macros: {
        serving: String(body.macros?.serving || '100 g'),
        calories: Number(body.macros?.calories || 140),
        protein: Number(body.macros?.protein || 24),
        carbs: Number(body.macros?.carbs || 3.5),
        fat: Number(body.macros?.fat || 2.8),
      },
      ingredients: String(body.ingredients || 'Ức gà tươi (90%), gia vị tự nhiên, muối hồng.'),
      pairingTips: String(body.pairingTips || 'Hâm 2 phút lò vi sóng hoặc áp chảo sơ.'),
      spiceLevel: Math.max(0, Math.min(3, Number(body.spiceLevel) || 0)),
      isActive: body.isActive !== false,
      stockStatus: ['in_stock', 'low_stock', 'out_of_stock'].includes(body.stockStatus)
        ? body.stockStatus
        : 'in_stock',
      sortOrder: Number(body.sortOrder || 50),
    };

    const saved = upsertProduct(product);
    return NextResponse.json({ product: saved }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Không thể lưu sản phẩm.' }, { status: 400 });
  }
}

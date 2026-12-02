import { NextResponse } from 'next/server';
import { getSettings, listProducts } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const products = listProducts(false);
  const settings = getSettings();
  return NextResponse.json({ products, settings });
}

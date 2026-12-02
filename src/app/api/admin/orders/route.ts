import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { getDashboardStats, listOrders } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const status = req.nextUrl.searchParams.get('status') || 'all';
  const search = req.nextUrl.searchParams.get('q') || '';
  const orders = listOrders(status, search);
  const stats = getDashboardStats();
  return NextResponse.json({ orders, stats });
}

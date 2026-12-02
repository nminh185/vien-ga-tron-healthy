import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/auth';
import { getSettings, updateSettings } from '@/lib/db';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return NextResponse.json({ settings: getSettings() });
}

export async function PUT(req: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const body = await req.json();
    const settings = updateSettings({
      announcement: typeof body.announcement === 'string' ? body.announcement : undefined,
      hotline: typeof body.hotline === 'string' ? body.hotline : undefined,
      facebookUrl: typeof body.facebookUrl === 'string' ? body.facebookUrl : undefined,
      messengerUrl: typeof body.messengerUrl === 'string' ? body.messengerUrl : undefined,
      freeShipThreshold:
        body.freeShipThreshold !== undefined ? Math.max(0, Number(body.freeShipThreshold)) : undefined,
      bankId: typeof body.bankId === 'string' ? body.bankId.trim().toUpperCase() : undefined,
      bankName: typeof body.bankName === 'string' ? body.bankName.trim() : undefined,
      accountNo: typeof body.accountNo === 'string' ? body.accountNo.trim() : undefined,
      accountName: typeof body.accountName === 'string' ? body.accountName.trim().toUpperCase() : undefined,
    });
    return NextResponse.json({ settings });
  } catch {
    return NextResponse.json({ error: 'Cập nhật cấu hình thất bại.' }, { status: 400 });
  }
}

import React from 'react';
import { isAdminAuthenticated } from '@/lib/auth';
import { AdminDashboard } from '@/components/AdminDashboard';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export default async function AdminPage() {
  const authed = await isAdminAuthenticated();
  return <AdminDashboard initialAuthenticated={authed} />;
}

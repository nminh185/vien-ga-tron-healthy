import React from 'react';
import { getSettings } from '@/lib/db';
import { CheckoutClient } from '@/components/CheckoutClient';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export default function CheckoutPage() {
  const settings = getSettings();
  return <CheckoutClient settings={settings} />;
}

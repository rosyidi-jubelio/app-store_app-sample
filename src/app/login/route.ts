import { type NextRequest, NextResponse } from 'next/server';

import { config } from '@/lib/config';
import { getInstall } from '@/lib/install-store';
import { sessionCookie } from '@/lib/session';

export async function POST(request: NextRequest) {
  const form = await request.formData();
  const merchantId = String(form.get('merchant_id') ?? '').trim();
  const password = String(form.get('password') ?? '');
  const home = new URL('/', request.url);

  if (!merchantId || password !== config.manualLoginPassword) {
    home.searchParams.set('error', 'invalid_login');
    return NextResponse.redirect(home, 303);
  }

  if (!(await getInstall(merchantId))) {
    home.searchParams.set('error', 'not_installed');
    return NextResponse.redirect(home, 303);
  }

  const res = NextResponse.redirect(home, 303);
  res.headers.set('Cache-Control', 'no-store');
  res.cookies.set(sessionCookie(merchantId, 'manual'));
  return res;
}

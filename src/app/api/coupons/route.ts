import { NextResponse } from 'next/server';
import { z } from 'zod';
import { guardPublicRequest } from '@/lib/security/request-guard';
import { getSupabaseCoupons } from '@/lib/supabase/coupons';

/** Verifica un solo codice: l'elenco dei codici attivi non deve essere pubblico. */
export async function GET(request: Request) {
  const blocked = await guardPublicRequest(request, 'coupon-check', 40);
  if (blocked) return blocked;
  const code = z.string().trim().min(1).max(60).safeParse(new URL(request.url).searchParams.get('code'));
  if (!code.success) return NextResponse.json({ coupon: null });
  const coupons = await getSupabaseCoupons();
  const coupon = coupons.find((entry) => entry.active && entry.code.toUpperCase() === code.data.toUpperCase());
  return NextResponse.json({ coupon: coupon ?? null });
}

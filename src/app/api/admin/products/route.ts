import { readJsonBody } from '@/lib/security/json-body';
import { NextResponse } from 'next/server';
import { requireAdminApiSession } from '@/lib/admin/auth';
import { getSupabaseProducts } from '@/lib/supabase/catalog';
import { setAdminProductVisibility, softDeleteAdminProduct, upsertAdminProduct } from '@/lib/supabase/admin-products';
import { adminProductSchema } from '@/lib/validations/product';
import { z } from 'zod';

export async function GET() {
  try {
    const admin = await requireAdminApiSession();
    if (!admin) return unauthorized();
    const products = await getSupabaseProducts({ includeHidden: true });
    return NextResponse.json({ products });
  } catch (error) {
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdminApiSession();
    if (!admin) return unauthorized();
    const product = adminProductSchema.safeParse(await readJsonBody(request).catch(() => null));
    if (!product.success) return NextResponse.json({ error: 'Dati prodotto non validi' }, { status: 400 });
    const productId = await upsertAdminProduct(product.data);
    return NextResponse.json({ productId });
  } catch (error) {
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await requireAdminApiSession();
    if (!admin) return unauthorized();
    const parsed = z.object({ productId: z.string().uuid(), visible: z.boolean() }).safeParse(await readJsonBody(request));
    if (!parsed.success) return NextResponse.json({ error: 'Dati prodotto non validi' }, { status: 400 });
    await setAdminProductVisibility(parsed.data.productId, parsed.data.visible);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const admin = await requireAdminApiSession();
    if (!admin) return unauthorized();
    const parsed = z.object({ productId: z.string().uuid() }).safeParse(await readJsonBody(request));
    if (!parsed.success) {
      return NextResponse.json({ error: 'productId mancante' }, { status: 400 });
    }
    await softDeleteAdminProduct(parsed.data.productId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}

function getErrorMessage(error: unknown) {
  return error && typeof error === 'object' && 'message' in error ? String(error.message) : 'Errore Supabase';
}

function unauthorized() {
  return NextResponse.json({ error: 'Accesso admin richiesto' }, { status: 401 });
}

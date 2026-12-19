import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getOrderStage, orderCode, type OrderStage } from '@/lib/orders/workflow';
import { readJsonBody } from '@/lib/security/json-body';
import { guardPublicRequest } from '@/lib/security/request-guard';
import { findCustomerOrder } from '@/lib/supabase/orders';
import type { DeliveryMethod } from '@/lib/cart/store';

const trackSchema = z.object({
  email: z.string().trim().email().max(200),
  code: z.string().trim().transform((value) => value.replace(/^#/, '')).pipe(z.string().regex(/^[0-9a-f]{8}(-[0-9a-f-]{4,27})?$/i))
});

export type TrackedOrder = {
  code: string;
  stage: OrderStage;
  delivery: DeliveryMethod;
  createdAt: string;
  history: { stage: OrderStage; at: string }[];
  trackingCode?: string;
  items: { name: string; quantity: number }[];
  total: number;
};

export async function POST(request: Request) {
  const blocked = await guardPublicRequest(request, 'order-track', 15);
  if (blocked) return blocked;
  const parsed = trackSchema.safeParse(await readJsonBody(request));
  if (!parsed.success) return NextResponse.json({ error: 'Controlla il codice (8 caratteri) e l’email.' }, { status: 400 });
  try {
    const order = await findCustomerOrder(parsed.data.email, parsed.data.code);
    // Stessa risposta per email e codice sbagliati: non si deve poter scoprire chi ha comprato.
    if (!order) return NextResponse.json({ error: 'Non troviamo un ordine con questo codice e questa email.' }, { status: 404 });
    const tracked: TrackedOrder = {
      code: orderCode(order.id),
      stage: getOrderStage(order),
      delivery: order.deliveryMethod,
      createdAt: order.createdAt,
      history: order.history,
      trackingCode: order.trackingCode,
      items: order.items.map((item) => ({ name: item.productName ?? 'Prodotto', quantity: item.quantity })),
      total: order.total
    };
    return NextResponse.json({ order: tracked });
  } catch (error) {
    console.error('Order tracking failed', error);
    return NextResponse.json({ error: 'Servizio momentaneamente non disponibile. Riprova tra poco.' }, { status: 503 });
  }
}

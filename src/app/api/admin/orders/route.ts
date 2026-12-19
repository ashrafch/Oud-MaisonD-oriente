import { readJsonBody } from '@/lib/security/json-body';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { sendOrderPickupReadyEmail, sendOrderPreparingEmail, sendOrderRefundedEmail, sendOrderShippedEmail } from '@/lib/email/order-email';
import { stripe } from '@/lib/stripe/server';
import { requireAdminApiSession } from '@/lib/admin/auth';
import { decrementStockForPaidOrder, restoreStockForRefundedOrder } from '@/lib/supabase/fulfillment';
import { createSupabaseOrder, getSupabaseOrder, getSupabaseOrders, updateSupabaseOrder } from '@/lib/supabase/orders';
import { createSupabaseServiceClient } from '@/lib/supabase/server';
import { getOrderStage, settableStages, stateForStage, type SettableStage } from '@/lib/orders/workflow';
import type { DeliveryMethod } from '@/lib/cart/store';

const updateOrderSchema = z.object({
  orderId: z.string().uuid(),
  stage: z.enum(settableStages).optional(),
  markPaid: z.literal(true).optional(),
  notifyCustomer: z.boolean().default(true),
  trackingCode: z.string().trim().max(120).optional(),
  internalNotes: z.string().trim().max(1200).optional()
});

const refundActionSchema = z.object({
  orderId: z.string().uuid(),
  action: z.literal('refund'),
  /** Per contanti, bonifico o PayPal: i soldi li restituisce il negozio, qui si registra soltanto. */
  manual: z.boolean().default(false)
});

const createOrderSchema = z.object({
  action: z.literal('create'),
  customer: z.object({
    fullName: z.string().min(1),
    email: z.string().email(),
    phone: z.string().default(''),
    deliveryMethod: z.enum(['shipping', 'pickup']).default('shipping'),
    address: z.string().default(''),
    zip: z.string().default(''),
    city: z.string().default(''),
    notes: z.string().default('')
  }),
  items: z.array(z.object({
    productId: z.string().min(1),
    quantity: z.number().int().min(1)
  })).min(1),
  paymentMethod: z.enum(['manual', 'cash', 'bank_transfer']).default('manual'),
  paymentStatus: z.enum(['manual_pending', 'paid']).default('manual_pending'),
  internalNotes: z.string().optional(),
  sendEmail: z.boolean().default(true)
});

export async function GET() {
  try {
    const admin = await requireAdminApiSession();
    if (!admin) return unauthorized();
    const orders = await getSupabaseOrders();
    return NextResponse.json({ orders });
  } catch (error) {
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const admin = await requireAdminApiSession();
    if (!admin) return unauthorized();
    const payload = updateOrderSchema.safeParse(await readJsonBody(request));
    if (!payload.success) return NextResponse.json({ error: 'Dati ordine non validi' }, { status: 400 });
    const { orderId, stage, markPaid, notifyCustomer, trackingCode, internalNotes } = payload.data;

    const order = await getSupabaseOrder(orderId);
    if (!order) return NextResponse.json({ error: 'Ordine non trovato' }, { status: 404 });
    const current = getOrderStage(order);

    if ((stage || markPaid) && (current === 'cancelled' || current === 'refunded')) {
      return NextResponse.json({ error: 'Questo ordine è chiuso: per ripartire crea un nuovo ordine' }, { status: 409 });
    }
    if (stage === 'cancelled' && order.paymentStatus === 'paid') {
      return NextResponse.json({ error: 'L’ordine è già pagato: usa il rimborso, così i soldi tornano al cliente' }, { status: 409 });
    }

    const paid = markPaid || order.paymentStatus === 'paid';
    const target = stage ?? (markPaid && current === 'payment' ? 'to_prepare' : undefined);
    // Prima le scorte: se non bastano, l'ordine deve restare da confermare.
    if (current === 'payment' && target && target !== 'cancelled') await decrementStockForPaidOrder(orderId);

    await updateSupabaseOrder({
      orderId,
      ...(target ? stateForStage(target, paid, order.deliveryMethod) : {}),
      ...(markPaid ? { paymentStatus: 'paid' } : {}),
      trackingCode,
      internalNotes
    });
    if (target === 'cancelled') await restoreStockForRefundedOrder(orderId);

    const email = target && notifyCustomer ? await notifyStage(orderId, target, order.deliveryMethod) : undefined;
    return NextResponse.json({ ok: true, order: await getSupabaseOrder(orderId), email });
  } catch (error) {
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}

/** undefined quando la fase non prevede email, altrimenti se è partita davvero. */
async function notifyStage(orderId: string, stage: SettableStage, delivery: DeliveryMethod): Promise<boolean | undefined> {
  if (stage === 'preparing') return (await sendOrderPreparingEmail(orderId)).sent;
  if (stage === 'shipped') return (await sendOrderShippedEmail(orderId)).sent;
  if (stage === 'ready' && delivery === 'pickup') return (await sendOrderPickupReadyEmail(orderId)).sent;
  return undefined;
}

export async function POST(request: Request) {
  try {
    const admin = await requireAdminApiSession();
    if (!admin) return unauthorized();

    const raw = await readJsonBody(request);
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return NextResponse.json({ error: "Dati non validi" }, { status: 400 });
    const body = raw as Record<string, unknown>;

    if (body.action === 'create') {
      const parsed = createOrderSchema.safeParse(body);
      if (!parsed.success) return NextResponse.json({ error: 'Dati ordine non validi' }, { status: 400 });
      const { customer, items, paymentMethod, paymentStatus, internalNotes, sendEmail } = parsed.data;
      const paymentLabel = { manual: 'Manuale', cash: 'Contanti', bank_transfer: 'Bonifico' }[paymentMethod];
      const result = await createSupabaseOrder({
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        customer,
        subtotal: 0,
        discount: 0,
        shipping: 0,
        total: 0,
        paymentProvider: 'manual',
        paymentStatus,
        status: paymentStatus === 'paid' ? 'paid' : 'new',
        fulfillmentStatus: paymentStatus === 'paid' ? 'ready_to_prepare' : 'new',
        skipEmails: !sendEmail
      });
      if (paymentStatus === 'paid') await decrementStockForPaidOrder(result.id);
      await updateSupabaseOrder({ orderId: result.id, paymentNote: `Metodo: ${paymentLabel}`, internalNotes });
      return NextResponse.json({ ok: true, orderId: result.id });
    }

    const payload = refundActionSchema.safeParse(body);
    if (!payload.success) return NextResponse.json({ error: 'Parametri non validi' }, { status: 400 });

    const { orderId } = payload.data;
    const supabase = createSupabaseServiceClient() as any;
    if (!supabase) return NextResponse.json({ error: 'Supabase non disponibile' }, { status: 503 });

    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('id, stripe_checkout_session_id, payment_status, total_amount')
      .eq('id', orderId)
      .single();
    if (orderError || !order) return NextResponse.json({ error: 'Ordine non trovato' }, { status: 404 });
    if (order.payment_status === 'refunded') {
      return NextResponse.json({ error: 'Ordine già rimborsato' }, { status: 409 });
    }
    if (order.payment_status !== 'paid') {
      return NextResponse.json({ error: 'Solo un ordine pagato puo essere rimborsato' }, { status: 409 });
    }
    if (order.stripe_checkout_session_id) {
      if (!stripe) return NextResponse.json({ error: 'Stripe non è configurato' }, { status: 503 });
      const session = await stripe.checkout.sessions.retrieve(order.stripe_checkout_session_id as string);
      const paymentIntentId = typeof session.payment_intent === 'string' ? session.payment_intent : null;
      if (!paymentIntentId) return NextResponse.json({ error: 'Pagamento Stripe non trovato' }, { status: 409 });
      await stripe.refunds.create({ payment_intent: paymentIntentId }, { idempotencyKey: `refund:${orderId}` });
    } else if (!payload.data.manual) {
      return NextResponse.json({ error: 'Questo ordine non è stato pagato con carta: restituisci i soldi e poi registra il rimborso' }, { status: 409 });
    }

    await updateSupabaseOrder({
      orderId,
      status: 'refunded',
      paymentStatus: 'refunded',
      fulfillmentStatus: 'blocked',
      paymentNote: payload.data.manual && !order.stripe_checkout_session_id ? 'Rimborso restituito dal negozio' : 'Rimborso inviato dal pannello'
    });

    await restoreStockForRefundedOrder(orderId);
    await sendOrderRefundedEmail(orderId);

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: getErrorMessage(error) }, { status: 500 });
  }
}

function unauthorized() {
  return NextResponse.json({ error: 'Accesso admin richiesto' }, { status: 401 });
}

function getErrorMessage(error: unknown) {
  const message = error && typeof error === 'object' && 'message' in error ? String(error.message) : '';
  if (message.includes('Insufficient stock')) return 'Scorte insufficienti: aggiorna il magazzino prima di confermare';
  return message || 'Errore ordini Supabase';
}

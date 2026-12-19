import type { CartItem, CustomerDraft, DeliveryMethod } from '@/lib/cart/store';
import { formatPrice } from '@/lib/cart/store';
import { orderCode } from '@/lib/orders/workflow';
import { boutique } from '@/data/boutique';
import { createSupabaseServiceClient } from '@/lib/supabase/server';
import type { Product } from '@/types/catalog';

type OrderEmailInput = {
  orderId: string;
  customer: CustomerDraft;
  items: CartItem[];
  products: Product[];
  total: number;
  subtotal: number;
  discount: number;
  shipping: number;
};

type PaidOrderRow = {
  id: string;
  total_amount: number | string;
  internal_notes: string | null;
  customers?: {
    email: string;
    full_name: string | null;
    phone: string | null;
  } | null;
  order_items?: {
    product_name: string;
    quantity: number;
    unit_price: number | string;
  }[];
};

type StoredOrderNotes = {
  address?: string;
  city?: string;
  zip?: string;
  notes?: string;
  subtotal?: number;
  discount?: number;
  shipping?: number;
  couponCode?: string;
  paymentProvider?: string;
  paymentReference?: string;
  stripePaymentEmailSentAt?: string;
  preparingEmailSentAt?: string;
  shippedEmailSentAt?: string;
  pickupReadyEmailSentAt?: string;
  deliveryMethod?: DeliveryMethod;
  refundEmailSentAt?: string;
};

export async function sendOrderEmails(input: OrderEmailInput) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.ORDER_EMAIL_FROM || 'OUDE Maison D Oriente <ordini@oude.example>';
  const ownerEmails = getOwnerEmails();
  if (!apiKey || ownerEmails.length === 0) return { skipped: true };

  const customerHtml = renderCustomerOrderHtml(input);
  const ownerHtml = renderOwnerOrderHtml(input);
  const results = await Promise.allSettled([
    sendEmail({ apiKey, from, to: input.customer.email, subject: `Abbiamo ricevuto il tuo ordine ${input.orderId}`, html: customerHtml }),
    sendEmail({ apiKey, from, to: ownerEmails, subject: `Nuovo ordine da gestire ${input.orderId}`, html: ownerHtml })
  ]);
  results.forEach((result) => {
    if (result.status === 'rejected') console.error('Order email failed', result.reason);
  });
  return { skipped: false };
}

function getOwnerEmails() {
  const emails = [process.env.ORDER_NOTIFICATION_EMAIL]
    .flatMap((value) => value?.split(',') ?? [])
    .map((email) => email.trim())
    .filter(Boolean);
  return [...new Set(emails)];
}

async function sendEmail({
  apiKey,
  from,
  to,
  subject,
  html
}: {
  apiKey: string;
  from: string;
  to: string | string[];
  subject: string;
  html: string;
}) {
  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${apiKey}`,
      'content-type': 'application/json'
    },
    body: JSON.stringify({ from, to, subject, html })
  });
  if (!response.ok) throw new Error(`Email non inviata: ${response.status}`);
}

function renderCustomerOrderHtml(input: OrderEmailInput) {
  const rows = input.items.map((item) => {
    const product = findProduct(input.products, item.productId);
    return `<tr><td style="padding:8px 0;border-bottom:1px solid #eee;">${escapeHtml(product?.name ?? item.productId)} x ${item.quantity}</td><td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right;">${formatPrice((product?.price ?? 0) * item.quantity)}</td></tr>`;
  }).join('');

  return `
    <div style="margin:0;background:#fbf5ec;padding:28px 16px;font-family:Arial,sans-serif;color:#231b17;line-height:1.6;">
      <div style="max-width:620px;margin:0 auto;background:#fffaf2;border:1px solid #eadcc8;padding:28px;">
      <p style="margin:0 0 12px;text-transform:uppercase;letter-spacing:2px;font-size:12px;color:#741d12;font-weight:700;">OUDE Maison D Oriente</p>
      <h1 style="margin:0 0 18px;font-family:Georgia,serif;font-size:32px;line-height:1.1;">Ordine ricevuto</h1>
      <p>Ciao ${escapeHtml(input.customer.fullName)}, grazie per la tua richiesta ordine assistita.</p>
      <p><strong>Numero ordine:</strong> ${escapeHtml(input.orderId)}</p>
      <p>Il negozio verifichera disponibilita, dati di spedizione ed eventuali richieste particolari. Riceverai conferma prima della preparazione.</p>
      <h2 style="font-family:Georgia,serif;font-size:24px;">Riepilogo ordine</h2>
      <table style="width:100%;border-collapse:collapse;">${rows}</table>
      <p>Subtotale: ${formatPrice(input.subtotal)}<br/>Sconto: -${formatPrice(input.discount)}<br/>Spedizione: ${input.shipping ? formatPrice(input.shipping) : 'Gratis'}<br/><strong>Totale: ${formatPrice(input.total)}</strong></p>
      <h2 style="font-family:Georgia,serif;font-size:24px;">Consegna</h2>
      <p>${deliveryBlock(input.customer, input.customer.phone)}</p>
      ${trackingLink(input.orderId)}
      <p style="margin-top:24px;color:#6b5a52;font-size:14px;">Questa email conferma la ricezione della richiesta assistita. Per pagare subito online puoi usare il checkout con carta; per questa richiesta il negozio ti contattera per completare i passaggi necessari.</p>
      </div>
    </div>
  `;
}

function renderOwnerOrderHtml(input: OrderEmailInput) {
  const rows = input.items.map((item) => {
    const product = findProduct(input.products, item.productId);
    return `<tr><td style="padding:8px 0;border-bottom:1px solid #eee;">${escapeHtml(product?.name ?? item.productId)}</td><td style="padding:8px 0;border-bottom:1px solid #eee;text-align:center;">${item.quantity}</td><td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right;">${formatPrice((product?.price ?? 0) * item.quantity)}</td></tr>`;
  }).join('');

  return `
    <div style="font-family:Arial,sans-serif;color:#231b17;line-height:1.6;">
      <h1 style="font-family:Georgia,serif;">Nuovo ordine da gestire</h1>
      <p><strong>Numero ordine:</strong> ${escapeHtml(input.orderId)}</p>
      <p><strong>Cliente:</strong> ${escapeHtml(input.customer.fullName)}<br/>
      <strong>Email:</strong> ${escapeHtml(input.customer.email)}<br/>
      <strong>Telefono:</strong> ${escapeHtml(input.customer.phone)}</p>
      <p><strong>Consegna:</strong> ${deliveryBlock(input.customer)}</p>
      ${input.customer.notes ? `<p><strong>Note cliente:</strong><br/>${escapeHtml(input.customer.notes)}</p>` : ''}
      <h2 style="font-family:Georgia,serif;">Prodotti</h2>
      <table style="width:100%;border-collapse:collapse;">
        <thead><tr><th style="text-align:left;">Prodotto</th><th>Qta</th><th style="text-align:right;">Totale</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <p>Subtotale: ${formatPrice(input.subtotal)}<br/>Sconto: -${formatPrice(input.discount)}<br/>Spedizione: ${input.shipping ? formatPrice(input.shipping) : 'Gratis'}<br/><strong>Totale: ${formatPrice(input.total)}</strong></p>
      <div style="margin-top:20px;padding:14px;background:#fbf5ec;border:1px solid #eadcc8;">
        <strong>Azioni consigliate:</strong>
        <ol>
          <li>Verificare disponibilita prodotti.</li>
          <li>Confermare indirizzo, disponibilita e prossima azione con il cliente.</li>
          <li>Aggiornare lo stato ordine nel pannello admin.</li>
        </ol>
      </div>
    </div>
  `;
}

export async function sendStripePaymentConfirmedEmails(orderId: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.ORDER_EMAIL_FROM || 'OUDE Maison D Oriente <ordini@oude.example>';
  const ownerEmails = getOwnerEmails();
  if (!apiKey || ownerEmails.length === 0) return { skipped: true };

  const supabase = createSupabaseServiceClient() as any;
  if (!supabase) return { skipped: true };

  const { data, error } = await supabase
    .from('orders')
    .select('id,total_amount,internal_notes,customers(email,full_name,phone),order_items(product_name,quantity,unit_price)')
    .eq('id', orderId)
    .single();
  if (error || !data) throw error ?? new Error('Ordine non trovato per email pagamento');

  const order = data as PaidOrderRow;
  const notes = parseStoredOrderNotes(order.internal_notes);
  if (notes.stripePaymentEmailSentAt) return { skipped: true };

  const customerEmail = order.customers?.email;
  if (!customerEmail) return { skipped: true };

  const customerHtml = renderStripePaidCustomerHtml(order, notes);
  const ownerHtml = renderStripePaidOwnerHtml(order, notes);
  const results = await Promise.allSettled([
    sendEmail({ apiKey, from, to: customerEmail, subject: `Pagamento ricevuto - ordine ${order.id}`, html: customerHtml }),
    sendEmail({ apiKey, from, to: ownerEmails, subject: `Ordine pagato ${order.id}`, html: ownerHtml })
  ]);
  results.forEach((result) => {
    if (result.status === 'rejected') console.error('Stripe payment email failed', result.reason);
  });

  const emailSentAt = new Date().toISOString();
  await supabase
    .from('orders')
    .update({ internal_notes: JSON.stringify({ ...notes, stripePaymentEmailSentAt: emailSentAt }), updated_at: emailSentAt })
    .eq('id', order.id);

  return { skipped: false };
}

function renderStripePaidCustomerHtml(order: PaidOrderRow, notes: StoredOrderNotes) {
  const rows = (order.order_items ?? []).map((item) => (
    `<tr><td style="padding:8px 0;border-bottom:1px solid #eee;">${escapeHtml(item.product_name)} x ${item.quantity}</td><td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right;">${formatPrice(Number(item.unit_price) * item.quantity)}</td></tr>`
  )).join('');
  const customerName = order.customers?.full_name || 'cliente';
  const subtotal = notes.subtotal ?? Number(order.total_amount);
  const discount = notes.discount ?? 0;
  const shipping = notes.shipping ?? 0;

  return `
    <div style="margin:0;background:#fbf5ec;padding:28px 16px;font-family:Arial,sans-serif;color:#231b17;line-height:1.6;">
      <div style="max-width:620px;margin:0 auto;background:#fffaf2;border:1px solid #eadcc8;padding:28px;">
        <p style="margin:0 0 12px;text-transform:uppercase;letter-spacing:2px;font-size:12px;color:#741d12;font-weight:700;">OUDE Maison D Oriente</p>
        <h1 style="margin:0 0 18px;font-family:Georgia,serif;font-size:32px;line-height:1.1;">Pagamento ricevuto</h1>
        <p>Ciao ${escapeHtml(customerName)}, il pagamento del tuo ordine e stato confermato.</p>
        <p><strong>Numero ordine:</strong> ${escapeHtml(order.id)}</p>
        <p>La boutique procedera con preparazione e spedizione secondo disponibilita e tempi operativi.</p>
        <h2 style="font-family:Georgia,serif;font-size:24px;">Riepilogo ordine</h2>
        <table style="width:100%;border-collapse:collapse;">${rows}</table>
        <p>Subtotale: ${formatPrice(subtotal)}<br/>Sconto: -${formatPrice(discount)}<br/>Spedizione: ${shipping ? formatPrice(shipping) : 'Gratis'}<br/><strong>Totale pagato: ${formatPrice(Number(order.total_amount))}</strong></p>
        <h2 style="font-family:Georgia,serif;font-size:24px;">Consegna</h2>
        <p>${deliveryBlock(notes, order.customers?.phone)}</p>
        ${trackingLink(order.id)}
        <p style="margin-top:24px;color:#6b5a52;font-size:14px;">Per modifiche urgenti o assistenza rispondi a questa email indicando il numero ordine.</p>
      </div>
    </div>
  `;
}

function renderStripePaidOwnerHtml(order: PaidOrderRow, notes: StoredOrderNotes) {
  const rows = (order.order_items ?? []).map((item) => (
    `<tr><td style="padding:8px 0;border-bottom:1px solid #eee;">${escapeHtml(item.product_name)}</td><td style="padding:8px 0;border-bottom:1px solid #eee;text-align:center;">${item.quantity}</td><td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right;">${formatPrice(Number(item.unit_price) * item.quantity)}</td></tr>`
  )).join('');

  return `
    <div style="font-family:Arial,sans-serif;color:#231b17;line-height:1.6;">
      <h1 style="font-family:Georgia,serif;">Ordine pagato online</h1>
      <p><strong>Numero ordine:</strong> ${escapeHtml(order.id)}</p>
      <p><strong>Cliente:</strong> ${escapeHtml(order.customers?.full_name ?? '')}<br/>
      <strong>Email:</strong> ${escapeHtml(order.customers?.email ?? '')}<br/>
      <strong>Telefono:</strong> ${escapeHtml(order.customers?.phone ?? '')}</p>
      <p><strong>Consegna:</strong> ${deliveryBlock(notes)}</p>
      <h2 style="font-family:Georgia,serif;">Prodotti</h2>
      <table style="width:100%;border-collapse:collapse;">
        <thead><tr><th style="text-align:left;">Prodotto</th><th>Qta</th><th style="text-align:right;">Totale</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
      <p><strong>Totale pagato:</strong> ${formatPrice(Number(order.total_amount))}</p>
      <div style="margin-top:20px;padding:14px;background:#fbf5ec;border:1px solid #eadcc8;">
        <strong>Azioni consigliate:</strong>
        <ol>
          <li>Controllare disponibilita e stock residuo.</li>
          <li>Avviare preparazione ordine dal pannello admin.</li>
          <li>Aggiungere tracking quando il pacco viene spedito.</li>
        </ol>
      </div>
    </div>
  `;
}

function findProduct(products: Product[], productId: string) {
  return products.find((entry) => entry.id === productId || entry.slug === productId);
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' })[char] ?? char);
}

function parseStoredOrderNotes(value: string | null): StoredOrderNotes {
  if (!value) return {};
  try {
    return JSON.parse(value) as StoredOrderNotes;
  } catch {
    return { notes: value };
  }
}

async function fetchOrderForEmail(orderId: string) {
  const supabase = createSupabaseServiceClient() as any;
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('orders')
    .select('id, total_amount, internal_notes, tracking_code, customers(email, full_name, phone), order_items(product_name, quantity, unit_price)')
    .eq('id', orderId)
    .single();
  if (error || !data) return null;
  return data as PaidOrderRow & { tracking_code?: string | null };
}

async function markEmailSent(supabase: any, orderId: string, notes: StoredOrderNotes, flag: keyof StoredOrderNotes, timestamp: string) {
  await supabase
    .from('orders')
    .update({ internal_notes: JSON.stringify({ ...notes, [flag]: timestamp }), updated_at: timestamp })
    .eq('id', orderId);
}

export const sendOrderPreparingEmail = (orderId: string) => sendStageEmail(orderId, 'preparingEmailSentAt', 'Il tuo ordine è in preparazione', renderPreparingHtml);
export const sendOrderShippedEmail = (orderId: string) => sendStageEmail(orderId, 'shippedEmailSentAt', 'Il tuo ordine è stato spedito', renderShippedHtml);
export const sendOrderPickupReadyEmail = (orderId: string) => sendStageEmail(orderId, 'pickupReadyEmailSentAt', 'Il tuo ordine è pronto per il ritiro', renderPickupReadyHtml);

type StageOrder = PaidOrderRow & { tracking_code?: string | null };

async function sendStageEmail(
  orderId: string,
  flag: 'preparingEmailSentAt' | 'shippedEmailSentAt' | 'pickupReadyEmailSentAt',
  subject: string,
  render: (order: StageOrder, notes: StoredOrderNotes) => string
): Promise<{ sent: boolean }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.ORDER_EMAIL_FROM || 'OUDE Maison D Oriente <ordini@oude.example>';
  const supabase = createSupabaseServiceClient() as any;
  if (!apiKey || !supabase) return { sent: false };
  const order = await fetchOrderForEmail(orderId);
  if (!order?.customers?.email) return { sent: false };
  const notes = parseStoredOrderNotes(order.internal_notes);
  if (notes[flag]) return { sent: true };
  try {
    await sendEmail({ apiKey, from, to: order.customers.email, subject: `${subject} — ${orderCode(order.id)}`, html: render(order, notes) });
    await markEmailSent(supabase, orderId, notes, flag, new Date().toISOString());
    return { sent: true };
  } catch (err) {
    console.error('Order stage email failed', flag, err);
    return { sent: false };
  }
}

function trackingLink(orderId: string) {
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (!site) return '';
  return `<p style="margin-top:20px;"><a href="${site}/track?codice=${orderCode(orderId)}" style="display:inline-block;background:#741d12;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:700;">Segui il tuo ordine</a><br/><span style="color:#6b5a52;font-size:13px;">Codice ordine ${orderCode(orderId)}</span></p>`;
}

function deliveryBlock(notes: { deliveryMethod?: DeliveryMethod; address?: string; zip?: string; city?: string }, phone?: string | null) {
  const contact = phone ? `<br/>Telefono: ${escapeHtml(phone)}` : '';
  return notes.deliveryMethod === 'pickup'
    ? `Ritiro in boutique: ${escapeHtml(boutique.address)}${contact}`
    : `${escapeHtml(notes.address ?? '')}, ${escapeHtml(notes.zip ?? '')} ${escapeHtml(notes.city ?? '')}${contact}`;
}

export async function sendOrderRefundedEmail(orderId: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.ORDER_EMAIL_FROM || 'OUDE Maison D Oriente <ordini@oude.example>';
  const ownerEmails = getOwnerEmails();
  if (!apiKey) return { skipped: true };

  const supabase = createSupabaseServiceClient() as any;
  if (!supabase) return { skipped: true };

  const order = await fetchOrderForEmail(orderId);
  if (!order || !order.customers?.email) return { skipped: true };

  const notes = parseStoredOrderNotes(order.internal_notes);
  if (notes.refundEmailSentAt) return { skipped: true };

  const customerHtml = renderRefundedCustomerHtml(order, notes);
  const ownerHtml = renderRefundedOwnerHtml(order);
  const sends: Promise<void>[] = [
    sendEmail({ apiKey, from, to: order.customers.email, subject: `Rimborso elaborato — ordine ${order.id}`, html: customerHtml })
  ];
  if (ownerEmails.length) {
    sends.push(sendEmail({ apiKey, from, to: ownerEmails, subject: `Ordine rimborsato ${order.id}`, html: ownerHtml }));
  }
  await Promise.allSettled(sends);
  const sentAt = new Date().toISOString();
  await markEmailSent(supabase, orderId, notes, 'refundEmailSentAt', sentAt);
  return { skipped: false };
}

function renderPreparingHtml(order: PaidOrderRow, notes: StoredOrderNotes) {
  const customerName = order.customers?.full_name || 'cliente';
  const rows = (order.order_items ?? []).map((item) => (
    `<tr><td style="padding:8px 0;border-bottom:1px solid #eee;">${escapeHtml(item.product_name)} x ${item.quantity}</td><td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right;">${formatPrice(Number(item.unit_price) * item.quantity)}</td></tr>`
  )).join('');
  return `
    <div style="margin:0;background:#fbf5ec;padding:28px 16px;font-family:Arial,sans-serif;color:#231b17;line-height:1.6;">
      <div style="max-width:620px;margin:0 auto;background:#fffaf2;border:1px solid #eadcc8;padding:28px;">
        <p style="margin:0 0 12px;text-transform:uppercase;letter-spacing:2px;font-size:12px;color:#741d12;font-weight:700;">OUDE Maison D Oriente</p>
        <h1 style="margin:0 0 18px;font-family:Georgia,serif;font-size:32px;line-height:1.1;">Il tuo ordine è in preparazione</h1>
        <p>Ciao ${escapeHtml(customerName)}, la boutique ha avviato la preparazione del tuo ordine.</p>
        <p><strong>Numero ordine:</strong> ${escapeHtml(order.id)}</p>
        <h2 style="font-family:Georgia,serif;font-size:22px;">Riepilogo</h2>
        <table style="width:100%;border-collapse:collapse;">${rows}</table>
        <p style="margin-top:16px;">Spedizione: ${notes.shipping ? formatPrice(notes.shipping) : 'Gratis'}<br/><strong>Totale: ${formatPrice(Number(order.total_amount))}</strong></p>
        ${trackingLink(order.id)}
        <p style="margin-top:24px;color:#6b5a52;font-size:14px;">${notes.deliveryMethod === 'pickup' ? 'Riceverai un\'altra email quando potrai passare a ritirarlo.' : 'Riceverai un\'altra email quando il pacco sarà spedito.'}</p>
      </div>
    </div>
  `;
}

function renderShippedHtml(order: StageOrder, notes: StoredOrderNotes) {
  const trackingCode = order.tracking_code;
  const customerName = order.customers?.full_name || 'cliente';
  const trackingBlock = trackingCode
    ? `<p style="margin-top:16px;padding:14px;background:#fbf5ec;border:1px solid #eadcc8;"><strong>Codice di tracciamento:</strong><br/>${escapeHtml(trackingCode)}</p>`
    : '';
  return `
    <div style="margin:0;background:#fbf5ec;padding:28px 16px;font-family:Arial,sans-serif;color:#231b17;line-height:1.6;">
      <div style="max-width:620px;margin:0 auto;background:#fffaf2;border:1px solid #eadcc8;padding:28px;">
        <p style="margin:0 0 12px;text-transform:uppercase;letter-spacing:2px;font-size:12px;color:#741d12;font-weight:700;">OUDE Maison D Oriente</p>
        <h1 style="margin:0 0 18px;font-family:Georgia,serif;font-size:32px;line-height:1.1;">Il tuo ordine è in arrivo</h1>
        <p>Ciao ${escapeHtml(customerName)}, il tuo ordine è stato spedito.</p>
        <p><strong>Numero ordine:</strong> ${escapeHtml(order.id)}</p>
        <p><strong>Indirizzo di consegna:</strong><br/>${escapeHtml(notes.address ?? '')}, ${escapeHtml(notes.zip ?? '')} ${escapeHtml(notes.city ?? '')}</p>
        ${trackingBlock}
        ${trackingLink(order.id)}
        <p style="margin-top:24px;color:#6b5a52;font-size:14px;">Per assistenza sulla spedizione rispondi a questa email indicando il numero ordine.</p>
      </div>
    </div>
  `;
}

function renderPickupReadyHtml(order: PaidOrderRow) {
  return `
    <div style="margin:0;background:#fbf5ec;padding:28px 16px;font-family:Arial,sans-serif;color:#231b17;line-height:1.6;">
      <div style="max-width:620px;margin:0 auto;background:#fffaf2;border:1px solid #eadcc8;padding:28px;">
        <p style="margin:0 0 12px;text-transform:uppercase;letter-spacing:2px;font-size:12px;color:#741d12;font-weight:700;">OUDE Maison D Oriente</p>
        <h1 style="margin:0 0 18px;font-family:Georgia,serif;font-size:32px;line-height:1.1;">Pronto per il ritiro</h1>
        <p>Ciao ${escapeHtml(order.customers?.full_name || 'cliente')}, il tuo ordine ti aspetta in boutique.</p>
        <p><strong>Codice ordine:</strong> ${orderCode(order.id)}</p>
        <p style="padding:14px;background:#fbf5ec;border:1px solid #eadcc8;"><strong>Dove:</strong> ${escapeHtml(boutique.address)}</p>
        ${trackingLink(order.id)}
      </div>
    </div>
  `;
}

function renderRefundedCustomerHtml(order: PaidOrderRow, notes: StoredOrderNotes) {
  const customerName = order.customers?.full_name || 'cliente';
  const rows = (order.order_items ?? []).map((item) => (
    `<tr><td style="padding:8px 0;border-bottom:1px solid #eee;">${escapeHtml(item.product_name)} x ${item.quantity}</td><td style="padding:8px 0;border-bottom:1px solid #eee;text-align:right;">${formatPrice(Number(item.unit_price) * item.quantity)}</td></tr>`
  )).join('');
  return `
    <div style="margin:0;background:#fbf5ec;padding:28px 16px;font-family:Arial,sans-serif;color:#231b17;line-height:1.6;">
      <div style="max-width:620px;margin:0 auto;background:#fffaf2;border:1px solid #eadcc8;padding:28px;">
        <p style="margin:0 0 12px;text-transform:uppercase;letter-spacing:2px;font-size:12px;color:#741d12;font-weight:700;">OUDE Maison D Oriente</p>
        <h1 style="margin:0 0 18px;font-family:Georgia,serif;font-size:32px;line-height:1.1;">Rimborso elaborato</h1>
        <p>Ciao ${escapeHtml(customerName)}, il rimborso per il tuo ordine è stato elaborato.</p>
        <p><strong>Numero ordine:</strong> ${escapeHtml(order.id)}</p>
        <h2 style="font-family:Georgia,serif;font-size:22px;">Riepilogo ordine rimborsato</h2>
        <table style="width:100%;border-collapse:collapse;">${rows}</table>
        <p style="margin-top:16px;"><strong>Totale rimborsato: ${formatPrice(Number(order.total_amount))}</strong></p>
        <p style="margin-top:24px;color:#6b5a52;font-size:14px;">I tempi di accredito dipendono dal metodo di pagamento (di solito 3-5 giorni lavorativi). Per assistenza rispondi a questa email indicando il numero ordine.</p>
      </div>
    </div>
  `;
}

function renderRefundedOwnerHtml(order: PaidOrderRow) {
  return `
    <div style="font-family:Arial,sans-serif;color:#231b17;line-height:1.6;">
      <h1 style="font-family:Georgia,serif;">Ordine rimborsato</h1>
      <p><strong>Numero ordine:</strong> ${escapeHtml(order.id)}</p>
      <p><strong>Cliente:</strong> ${escapeHtml(order.customers?.full_name ?? '')}<br/>
      <strong>Email:</strong> ${escapeHtml(order.customers?.email ?? '')}</p>
      <p><strong>Totale rimborsato:</strong> ${formatPrice(Number(order.total_amount))}</p>
      <p>Lo stock è stato ripristinato automaticamente. Controlla il pannello admin per i dettagli.</p>
    </div>
  `;
}

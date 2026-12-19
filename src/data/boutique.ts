const whatsapp = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER?.replace(/\D/g, '');

export const boutique = {
  address: 'Via Farini 26/D, 40124 Bologna',
  mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Via+Farini+26%2FD+40124+Bologna',
  /** Senza un numero reale configurato i pulsanti WhatsApp non compaiono. */
  whatsapp: whatsapp && whatsapp !== '393331234567' ? whatsapp : undefined
};

export const whatsappUrl = (text: string) =>
  boutique.whatsapp ? `https://wa.me/${boutique.whatsapp}?text=${encodeURIComponent(text)}` : undefined;

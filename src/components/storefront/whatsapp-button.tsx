import { MessageCircle } from 'lucide-react';

export function WhatsAppButton() {
  const number = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '393331234567';
  return (
    <a aria-label="Contatta su WhatsApp" className="bottom-5 right-5 z-40 btn btn-gold !fixed !h-14 !w-14 !p-0" href={`https://wa.me/${number}`}>
      <MessageCircle size={24} />
    </a>
  );
}

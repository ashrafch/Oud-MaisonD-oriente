import { MessageCircle } from 'lucide-react';
import { whatsappUrl } from '@/data/boutique';

export function WhatsAppButton() {
  const url = whatsappUrl('Ciao! Vorrei un consiglio su un profumo.');
  if (!url) return null;
  return (
    <a aria-label="Scrivici su WhatsApp" title="Scrivici su WhatsApp" target="_blank" rel="noreferrer" className="whatsapp-btn btn btn-gold bottom-5 right-5 z-40 !fixed !h-14 !w-14 !p-0" href={url}>
      <MessageCircle size={24} aria-hidden="true" />
    </a>
  );
}

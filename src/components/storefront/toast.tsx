'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { createPortal } from 'react-dom';
import { CheckCircle2, Info, X, AlertTriangle } from 'lucide-react';
import { useCartStore } from '@/lib/cart/store';

export function Toast() {
  const toast = useCartStore((state) => state.toast);
  const dismissToast = useCartStore((state) => state.dismissToast);
  const box = useRef<HTMLDivElement>(null);

  const [host, setHost] = useState<Element | null>(null);

  // Con una finestra di dialogo aperta il resto della pagina non risponde: l'avviso va messo lì dentro.
  // Si sceglie dopo il disegno, perché spesso è la stessa azione a chiudere la finestra; se si chiude dopo, l'avviso torna nella pagina.
  useEffect(() => {
    if (!toast) { setHost(null); return; }
    const dialog = document.querySelector('dialog[open]');
    setHost(dialog ?? document.body);
    if (!dialog) return;
    const leave = () => setHost(document.body);
    dialog.addEventListener('close', leave);
    return () => dialog.removeEventListener('close', leave);
  }, [toast]);

  useEffect(() => {
    const element = box.current;
    if (element?.isConnected && element.showPopover && !element.matches(':popover-open')) element.showPopover();
  }, [toast, host]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(dismissToast, 4500);
    return () => window.clearTimeout(timer);
  }, [dismissToast, toast]);

  const Icon = toast?.tone === 'warning' ? AlertTriangle : toast?.tone === 'info' ? Info : CheckCircle2;

  return (
    <>
      {/* La zona letta ad alta voce deve esistere prima del testo, altrimenti il cambiamento passa in silenzio. */}
      <p role="status" className="sr-only">{toast ? [toast.title, toast.description].filter(Boolean).join('. ') : ''}</p>
      {toast && host ? createPortal(
        <div key={toast.id} ref={box} popover="manual" className="surface inset-x-0 bottom-auto top-4 mx-auto my-0 w-[calc(100%-32px)] max-w-sm p-4 text-ink shadow-soft">
          <div className="flex gap-3">
            <Icon className="mt-0.5 shrink-0 text-oud" size={20} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{toast.title}</p>
              {toast.description ? <p className="mt-1 text-sm text-ink/70">{toast.description}</p> : null}
              {toast.link ? <Link href={toast.link.href} onClick={dismissToast} className="mt-0.5 inline-flex min-h-11 items-center text-sm font-semibold text-oud underline underline-offset-4">{toast.link.label}</Link> : null}
            </div>
            <button type="button" aria-label="Chiudi notifica" className="icon-btn" onClick={dismissToast}><X size={16} /></button>
          </div>
        </div>,
        host
      ) : null}
    </>
  );
}

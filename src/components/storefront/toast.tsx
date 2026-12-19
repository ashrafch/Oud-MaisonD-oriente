'use client';

import { useEffect, useRef } from 'react';
import { CheckCircle2, Info, X, AlertTriangle } from 'lucide-react';
import { useCartStore } from '@/lib/cart/store';

export function Toast() {
  const toast = useCartStore((state) => state.toast);
  const dismissToast = useCartStore((state) => state.dismissToast);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!toast) return;
    // Nel livello superiore, altrimenti una finestra di dialogo aperta lo coprirebbe.
    if (box.current?.showPopover && !box.current.matches(':popover-open')) box.current.showPopover();
    const timer = window.setTimeout(dismissToast, 4500);
    return () => window.clearTimeout(timer);
  }, [dismissToast, toast]);

  if (!toast) return null;
  const Icon = toast.tone === 'warning' ? AlertTriangle : toast.tone === 'info' ? Info : CheckCircle2;

  return (
    <div key={toast.id} ref={box} popover="manual" role="status" className="surface inset-x-0 bottom-auto top-4 mx-auto my-0 w-[calc(100%-32px)] max-w-sm p-4 text-ink shadow-soft">
      <div className="flex gap-3">
        <Icon className="mt-0.5 shrink-0 text-oud" size={20} />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{toast.title}</p>
          {toast.description ? <p className="mt-1 text-sm text-ink/60">{toast.description}</p> : null}
        </div>
        <button aria-label="Chiudi notifica" className="icon-btn" onClick={dismissToast}>
          <X size={16} />
        </button>
      </div>
    </div>
  );
}

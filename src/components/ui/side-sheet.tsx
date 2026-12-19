'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

type SideSheetProps = {
  open: boolean;
  title: string;
  onClose: () => void;
  side?: 'left' | 'right';
  footer?: ReactNode;
  children: ReactNode;
};

/** Pannello laterale nativo: tastiera, Esc e messa a fuoco li gestisce il browser. */
export function SideSheet({ open, title, onClose, side = 'right', footer, children }: SideSheetProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (open && !dialog.current?.open) dialog.current?.showModal();
    if (!open && dialog.current?.open) dialog.current.close();
  }, [open]);

  return (
    <dialog
      ref={dialog}
      aria-label={title}
      className={cn('sheet', side === 'left' ? 'sheet-left' : 'sheet-right')}
      onClose={onClose}
      onClick={(event) => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b border-ink/10 py-3 pl-5 pr-3">
          <h2 className="font-serif text-2xl">{title}</h2>
          <button type="button" aria-label="Chiudi" className="icon-btn" onClick={() => dialog.current?.close()}><X size={20} /></button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain p-5">{children}</div>
        {footer ? <div className="border-t border-ink/10 bg-[#fffdf9] p-5">{footer}</div> : null}
      </div>
    </dialog>
  );
}

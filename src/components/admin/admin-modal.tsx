'use client';

import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

type AdminModalProps = {
  title: string;
  description?: string;
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  size?: 'md' | 'lg' | 'xl';
};

const sizes = { md: 'max-w-xl', lg: 'max-w-3xl', xl: 'max-w-5xl' };

export function AdminModal({ title, description, isOpen, onClose, children, size = 'lg' }: AdminModalProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!isOpen || !element) return;
    element.showModal();
    document.body.style.overflow = 'hidden';
    return () => { element.close(); document.body.style.overflow = ''; };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <dialog
      ref={dialog}
      aria-label={title}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      className={`m-auto max-h-[94dvh] w-[calc(100%-16px)] overflow-hidden rounded-[20px] border border-ink/10 bg-cream p-0 text-ink shadow-soft backdrop:bg-ink/55 sm:w-[calc(100%-32px)] ${sizes[size]}`}
    >
      <div className="flex max-h-[94dvh] flex-col">
        <div className="flex items-start justify-between gap-4 border-b border-ink/10 bg-white px-5 py-4">
          <div>
            <h2 className="font-semibold text-xl">{title}</h2>
            {description ? <p className="mt-1 text-sm leading-6 text-ink/70">{description}</p> : null}
          </div>
          <button type="button" aria-label="Chiudi" className="icon-btn" onClick={onClose}><X size={20} /></button>
        </div>
        <div className="overflow-y-auto overscroll-contain p-4 sm:p-5">{children}</div>
      </div>
    </dialog>
  );
}

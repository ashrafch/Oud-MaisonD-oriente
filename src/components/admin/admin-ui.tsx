'use client';

import { AlertTriangle, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

export function AdminHeading({ title, detail, children }: { title: string; detail?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        <h1 className="font-serif text-4xl leading-tight sm:text-5xl">{title}</h1>
        {detail ? <p className="mt-2 max-w-2xl text-sm leading-6 text-ink/70">{detail}</p> : null}
      </div>
      {children ? <div className="flex flex-wrap gap-2">{children}</div> : null}
    </div>
  );
}

export function LoadError({ what, message, onRetry }: { what: string; message?: string; onRetry: () => void }) {
  return (
    <div role="alert" className="mt-6 flex flex-col gap-3 rounded-2xl border border-oud/30 bg-oud/5 p-4 sm:flex-row sm:items-center sm:justify-between">
      <p className="flex items-start gap-2 text-sm"><AlertTriangle size={18} className="mt-0.5 shrink-0 text-oud" /><span><strong>{what}</strong>{message ? <><br />{message}</> : null}</span></p>
      <button type="button" className="btn btn-outline" onClick={onRetry}><RefreshCw size={16} /> Riprova</button>
    </div>
  );
}

export function EmptyState({ title, detail }: { title: string; detail?: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-ink/20 bg-white p-10 text-center">
      <p className="font-semibold text-lg">{title}</p>
      {detail ? <p className="mt-2 text-sm text-ink/70">{detail}</p> : null}
    </div>
  );
}

export function FilterTabs<T extends string>({ label, tabs, value, onChange }: { label: string; tabs: { id: T; label: string; count?: number }[]; value: T; onChange: (value: T) => void }) {
  return (
    <div role="group" aria-label={label} className="-mx-1 flex gap-2 overflow-x-auto px-1 py-1 [scrollbar-width:none]">
      {tabs.map((tab) => (
        <button key={tab.id} type="button" aria-pressed={value === tab.id} onClick={() => onChange(tab.id)} className="chip shrink-0">
          {tab.label}
          {tab.count !== undefined ? <span className={cn('ml-1.5 tabular-nums', value === tab.id ? 'opacity-80' : 'text-ink/60')}>{tab.count}</span> : null}
        </button>
      ))}
    </div>
  );
}

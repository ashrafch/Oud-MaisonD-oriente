'use client';

import { useCallback, useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { AdminModal } from '@/components/admin/admin-modal';
import { formatPrice, useCartStore } from '@/lib/cart/store';
import type { Coupon } from '@/lib/supabase/coupons';
import { AdminHeading, EmptyState, LoadError } from './admin-ui';

const emptyCoupon: Coupon = { code: '', type: 'percent', value: 10, active: true };

export function CouponManager() {
  const notify = useCartStore((state) => state.notify);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [draft, setDraft] = useState<Coupon>();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const isExisting = Boolean(draft?.id);

  const reload = useCallback(async () => {
    try {
      const response = await fetch('/api/admin/coupons', { cache: 'no-store' });
      if (!response.ok) throw new Error();
      setCoupons(((await response.json()) as { coupons: Coupon[] }).coupons);
      setError(false);
    } catch {
      setError(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => { void reload(); }, [reload]);

  const send = async (method: 'POST' | 'DELETE', body: object, done: string) => {
    setIsSaving(true);
    try {
      const response = await fetch('/api/admin/coupons', { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
      if (!response.ok) throw new Error(((await response.json()) as { error?: string }).error);
      await reload();
      setDraft(undefined);
      notify({ title: done, tone: 'success' });
    } catch (cause) {
      notify({ title: 'Non salvato', description: cause instanceof Error && cause.message ? cause.message : 'Controlla la connessione e riprova.', tone: 'warning' });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section>
      <AdminHeading title="Codici sconto" detail="Il cliente scrive il codice nel carrello. Spegnilo quando la promozione finisce: potrai riaccenderlo.">
        <button type="button" className="btn btn-primary" onClick={() => setDraft(emptyCoupon)}><Plus size={17} /> Nuovo codice</button>
      </AdminHeading>
      {error ? <LoadError what="Codici sconto non caricati" onRetry={() => void reload()} /> : null}
      <div className="mt-6 grid gap-3">
        {isLoading ? <div className="h-24 animate-pulse rounded-[20px] bg-ink/5" /> : null}
        {coupons.map((coupon) => (
          <article key={coupon.code} className="surface flex flex-wrap items-center gap-x-5 gap-y-3 p-5">
            <div className="min-w-0 flex-1">
              <h2 className="break-all text-lg font-bold">{coupon.code}</h2>
              <p className="text-sm text-ink/70">{coupon.type === 'percent' ? `${coupon.value}% di sconto` : `${formatPrice(coupon.value)} di sconto`}</p>
            </div>
            <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold"><input type="checkbox" className="h-5 w-5 accent-oud" checked={coupon.active} disabled={isSaving} onChange={(event) => void send('POST', { code: coupon.code, type: coupon.type, value: coupon.value, active: event.target.checked }, event.target.checked ? `${coupon.code} è attivo` : `${coupon.code} è spento`)} /> {coupon.active ? 'Attivo' : 'Spento'}</label>
            <div className="flex">
              <button type="button" className="icon-btn" aria-label={`Modifica ${coupon.code}`} title="Modifica" onClick={() => setDraft(coupon)}><Pencil size={17} /></button>
              <button type="button" className="icon-btn" aria-label={`Elimina ${coupon.code}`} title="Elimina" disabled={isSaving} onClick={() => { if (window.confirm(`Eliminare il codice ${coupon.code}?`)) void send('DELETE', { code: coupon.code }, 'Codice eliminato'); }}><Trash2 size={17} /></button>
            </div>
          </article>
        ))}
        {!isLoading && !error && !coupons.length ? <EmptyState title="Nessun codice sconto" detail="Creane uno per una promozione o per un cliente affezionato." /> : null}
      </div>

      <AdminModal isOpen={Boolean(draft)} title={isExisting ? `Modifica ${draft?.code}` : 'Nuovo codice sconto'} size="md" onClose={() => setDraft(undefined)}>
        {draft ? (
          <form className="grid gap-5" onSubmit={(event) => { event.preventDefault(); void send('POST', { code: draft.code.trim().toUpperCase(), type: draft.type, value: draft.value, active: draft.active }, 'Codice salvato'); }}>
            {isExisting ? null : (
              <label className="grid gap-1.5 text-sm font-semibold">Codice
                <input className="field font-normal uppercase" required pattern="[A-Za-z0-9_\-]+" title="Solo lettere, numeri e trattini" value={draft.code} onChange={(event) => setDraft({ ...draft, code: event.target.value })} />
                <span className="font-normal text-ink/70">Solo lettere, numeri e trattini.</span>
              </label>
            )}
            <fieldset><legend className="mb-2 text-sm font-semibold">Tipo di sconto</legend><div className="flex gap-2">
              {([['percent', 'Percentuale'], ['fixed', 'Importo in euro']] as const).map(([type, label]) => <label key={type} className="chip"><input type="radio" name="coupon-type" className="sr-only" checked={draft.type === type} onChange={() => setDraft({ ...draft, type })} />{label}</label>)}
            </div></fieldset>
            <label className="grid gap-1.5 text-sm font-semibold">{draft.type === 'percent' ? 'Sconto (%)' : 'Sconto (€)'}<input className="field font-normal" type="number" required min={0.01} step="any" max={draft.type === 'percent' ? 100 : undefined} value={draft.value || ''} onChange={(event) => setDraft({ ...draft, value: Number(event.target.value) })} /></label>
            <button type="submit" className="btn btn-primary" disabled={isSaving}>{isSaving ? 'Salvataggio…' : 'Salva'}</button>
          </form>
        ) : null}
      </AdminModal>
    </section>
  );
}

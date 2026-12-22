'use client';

import { useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { AdminHeading } from '@/components/admin/admin-ui';
import { formatPrice, useCartStore } from '@/lib/cart/store';
import { invalidateShippingCache } from '@/lib/cart/use-shipping-config';

type ShippingConfig = { baseCost: number; freeThreshold: number };
const DEFAULTS: ShippingConfig = { baseCost: 6.9, freeThreshold: 79 };

function describeRule({ baseCost, freeThreshold }: ShippingConfig): string {
  if (baseCost === 0) return 'La spedizione è sempre gratuita.';
  if (freeThreshold === 0) return `Ogni spedizione costa ${formatPrice(baseCost)}.`;
  return `Sotto ${formatPrice(freeThreshold)} la spedizione costa ${formatPrice(baseCost)}. Da ${formatPrice(freeThreshold)} in su è gratuita.`;
}

export function ShippingSettings() {
  const notify = useCartStore((state) => state.notify);
  const [config, setConfig] = useState<ShippingConfig>(DEFAULTS);
  const [draft, setDraft] = useState<ShippingConfig>(DEFAULTS);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [migrationNeeded, setMigrationNeeded] = useState(false);

  useEffect(() => {
    fetch('/api/settings/shipping')
      .then((r) => (r.ok ? (r.json() as Promise<ShippingConfig>) : null))
      .then((data) => {
        if (data && typeof data.baseCost === 'number') {
          setConfig(data);
          setDraft(data);
        }
      })
      .catch(() => {})
      .finally(() => setIsLoading(false));
  }, []);

  const isDirty = draft.baseCost !== config.baseCost || draft.freeThreshold !== config.freeThreshold;

  const handleSave = async () => {
    setIsSaving(true);
    setSaveError(null);
    setMigrationNeeded(false);
    try {
      const response = await fetch('/api/settings/shipping', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(draft)
      });
      const payload = await response.json() as { ok?: boolean; error?: string };
      if (!response.ok) {
        if (payload.error?.includes('site_settings')) setMigrationNeeded(true);
        else setSaveError(payload.error ?? 'Salvataggio fallito');
        return;
      }
      setConfig(draft);
      invalidateShippingCache();
      notify({ title: 'Tariffe spedizione aggiornate', description: describeRule(draft), tone: 'success' });
    } catch {
      setSaveError('Errore di rete. Riprova.');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <div className="h-64 animate-pulse rounded-[20px] bg-ink/5" />;

  return (
    <section className="grid max-w-3xl grid-cols-[minmax(0,1fr)] gap-6">
      <AdminHeading title="Spedizione" detail="Vale per i nuovi ordini, appena salvi. Il ritiro in boutique è sempre gratuito." />

      {migrationNeeded ? (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4">
          <div className="flex items-start gap-3">
            <AlertCircle size={18} className="mt-0.5 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold text-amber-800">Migration Supabase richiesta</p>
              <p className="mt-1 text-sm text-amber-700">La tabella <code className="rounded bg-amber-100 px-1">site_settings</code> non esiste ancora. Esegui questo SQL nel pannello Supabase (SQL Editor) e poi riprova:</p>
              <pre className="mt-3 overflow-x-auto rounded bg-amber-100 p-3 text-xs text-amber-900">{`CREATE TABLE IF NOT EXISTS site_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Lettura pubblica" ON site_settings
  FOR SELECT USING (true);

INSERT INTO site_settings (key, value) VALUES
  ('shipping', '{"baseCost": 6.90, "freeThreshold": 79}'::jsonb)
ON CONFLICT (key) DO NOTHING;`}</pre>
            </div>
          </div>
        </div>
      ) : null}

      {saveError ? <p role="alert" className="flex items-center gap-2 rounded-2xl border border-oud/30 bg-oud/5 px-4 py-3 text-sm"><AlertCircle size={17} className="shrink-0 text-oud" /> {saveError}</p> : null}

      <form className="surface p-5 sm:p-7" onSubmit={(event) => { event.preventDefault(); void handleSave(); }}>
        <div className="grid gap-5 sm:grid-cols-2">
          <AmountField label="Costo della spedizione (€)" hint="Scrivi 0 per non farla mai pagare." max={999} value={draft.baseCost} onChange={(baseCost) => setDraft((current) => ({ ...current, baseCost }))} />
          <AmountField label="Gratuita a partire da (€)" hint="Scrivi 0 per farla pagare sempre." max={9999} value={draft.freeThreshold} disabled={draft.baseCost === 0} onChange={(freeThreshold) => setDraft((current) => ({ ...current, freeThreshold }))} />
        </div>
        <div className="mt-6 rounded-2xl bg-oud/5 p-4" role="status">
          <p className="text-sm text-ink/70">{isDirty ? 'Dopo il salvataggio' : 'In vigore adesso'}</p>
          <p className="mt-1 font-semibold text-base leading-snug">{describeRule({ baseCost: draft.baseCost || 0, freeThreshold: draft.freeThreshold || 0 })}</p>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="submit" className="btn btn-primary" disabled={isSaving || !isDirty}>{isSaving ? 'Salvo…' : 'Salva'}</button>
          {isDirty ? <button type="button" className="btn btn-outline" onClick={() => setDraft(config)}>Annulla modifiche</button> : null}
        </div>
      </form>
    </section>
  );
}

type AmountFieldProps = { label: string; hint: string; max: number; value: number; disabled?: boolean; onChange: (value: number) => void };

function AmountField({ label, hint, max, value, disabled, onChange }: AmountFieldProps) {
  return (
    <label className="grid content-start gap-1.5 text-sm font-semibold">
      {label}
      <input className="field font-normal disabled:opacity-50" type="number" inputMode="decimal" min={0} max={max} step="any" required disabled={disabled} value={Number.isNaN(value) ? '' : value} onChange={(event) => onChange(event.target.valueAsNumber)} />
      <span className="text-xs font-normal text-ink/70">{hint}</span>
    </label>
  );
}

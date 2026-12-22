'use client';

import { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, Pencil, Plus } from 'lucide-react';
import { AdminModal } from '@/components/admin/admin-modal';
import { AdminHeading, EmptyState } from '@/components/admin/admin-ui';
import { cn } from '@/lib/utils/cn';
import { useCartStore } from '@/lib/cart/store';
import type { AdminCategory } from '@/lib/supabase/admin-taxonomy';

const emptyCategory: AdminCategory = { name: '', slug: '', description: '', isVisible: true, sortOrder: 0 };

function slugify(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

export function CategoryManager() {
  const notify = useCartStore((state) => state.notify);
  const [categories, setCategories] = useState<AdminCategory[]>([]);
  const [draft, setDraft] = useState<AdminCategory>(emptyCategory);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const editing = Boolean(draft.id);

  const loadCategories = useCallback(async () => {
    try {
      const response = await fetch('/api/admin/categories', { cache: 'no-store' });
      if (!response.ok) throw new Error('Categorie non disponibili');
      const payload = await response.json() as { categories: AdminCategory[] };
      setCategories(payload.categories);
    } catch {
      notify({ title: 'Categorie non caricate', description: 'Ricarica la pagina o rifai l’accesso.', tone: 'warning' });
    } finally {
      setIsLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  const openCreate = () => {
    setDraft(emptyCategory);
    setIsModalOpen(true);
  };

  const openEdit = (category: AdminCategory) => {
    setDraft(category);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setDraft(emptyCategory);
    setIsModalOpen(false);
  };

  const persistCategory = async (category: AdminCategory) => {
    if (!category.name || !category.slug) {
      notify({ title: 'Scrivi il nome della categoria', tone: 'warning' });
      return false;
    }
    const response = await fetch('/api/admin/categories', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(category)
    });
    if (!response.ok) {
      notify({ title: 'Categoria non salvata', tone: 'warning' });
      return false;
    }
    await loadCategories();
    return true;
  };

  const save = async () => {
    const saved = await persistCategory(draft);
    if (!saved) return;
    notify({ title: draft.id ? 'Categoria aggiornata' : 'Categoria creata', tone: 'success' });
    closeModal();
  };

  const toggleVisibility = async (category: AdminCategory) => {
    const saved = await persistCategory({ ...category, isVisible: !category.isVisible });
    if (!saved) return;
    notify({ title: category.isVisible ? 'Categoria nascosta' : 'Categoria resa visibile', tone: 'info' });
  };

  return (
    <section>
      <AdminHeading title="Categorie" detail="Sono le voci del menu e i filtri del catalogo. Se ne nascondi una, i suoi prodotti restano in vendita.">
        <button type="button" className="btn btn-primary" onClick={openCreate}><Plus size={17} /> Nuova categoria</button>
      </AdminHeading>

      <div className="mt-6 grid gap-3">
        {isLoading ? [0, 1, 2].map((item) => <div key={item} className="h-20 animate-pulse rounded-[20px] bg-ink/5" />) : null}
        {!isLoading && !categories.length ? <EmptyState title="Nessuna categoria" detail="Creane una per raggruppare i prodotti nel negozio." /> : null}
        {categories.map((category) => (
          <article key={category.slug} className="surface flex items-center gap-3 px-5 py-4">
            <div className={cn('min-w-0 flex-1', !category.isVisible && 'opacity-60')}>
              <h2 className="font-semibold text-lg leading-tight">{category.name}</h2>
              {category.description || !category.isVisible ? <p className="mt-1 text-sm text-ink/70">{[category.isVisible ? '' : 'Nascosta', category.description].filter(Boolean).join(' · ')}</p> : null}
            </div>
            <button type="button" className="icon-btn" aria-label={`${category.isVisible ? 'Nascondi' : 'Mostra'} ${category.name}`} title={category.isVisible ? 'Visibile: tocca per nascondere' : 'Nascosta: tocca per mostrare'} onClick={() => void toggleVisibility(category)}>
              {category.isVisible ? <Eye size={19} /> : <EyeOff size={19} />}
            </button>
            <button type="button" className="icon-btn" aria-label={`Modifica ${category.name}`} title="Modifica" onClick={() => openEdit(category)}><Pencil size={18} /></button>
          </article>
        ))}
      </div>

      <AdminModal isOpen={isModalOpen} onClose={closeModal} title={editing ? 'Modifica categoria' : 'Nuova categoria'}>
        <form className="grid gap-4" onSubmit={(event) => { event.preventDefault(); void save(); }}>
          {/* L'indirizzo segue il nome solo alla creazione: cambiarlo dopo romperebbe i link già condivisi. */}
          <Field label="Nome" required value={draft.name} onChange={(value) => setDraft((current) => ({ ...current, name: value, slug: editing ? current.slug : slugify(value) }))} />
          <Field label="Descrizione" hint="Compare in cima alla pagina della categoria." value={draft.description} onChange={(value) => setDraft((current) => ({ ...current, description: value }))} />
          <Field label="Posizione" hint="0 è la prima nel menu." type="number" value={String(draft.sortOrder)} onChange={(value) => setDraft((current) => ({ ...current, sortOrder: Number(value) }))} />
          <label className="surface flex min-h-12 cursor-pointer items-center gap-3 px-4 text-sm font-semibold">
            <input type="checkbox" className="h-5 w-5 accent-oud" checked={draft.isVisible} onChange={(event) => setDraft((current) => ({ ...current, isVisible: event.target.checked }))} />
            Visibile nel negozio
          </label>
          <button type="submit" className="btn btn-primary">Salva la categoria</button>
        </form>
      </AdminModal>
    </section>
  );
}

type FieldProps = { label: string; value: string; onChange: (value: string) => void; type?: string; hint?: string; required?: boolean };

function Field({ label, value, onChange, type = 'text', hint, required }: FieldProps) {
  return (
    <label className="grid gap-1.5 text-sm font-semibold">
      {label}
      <input className="field font-normal" type={type} min={type === 'number' ? 0 : undefined} required={required} value={value} onChange={(event) => onChange(event.target.value)} />
      {hint ? <span className="text-xs font-normal text-ink/70">{hint}</span> : null}
    </label>
  );
}

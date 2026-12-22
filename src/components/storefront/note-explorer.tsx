'use client';

import { useState, type CSSProperties } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { formatPrice } from '@/lib/cart/store';
import { ingredientSrc, type IngredientId } from '@/lib/scent/ingredients';

export type ExplorerNote = {
  id: string;
  label: string;
  arabic: string;
  ingredient: IngredientId;
  count: number;
  picks: { slug: string; name: string; image: string; price: number }[];
};

export function NoteExplorer({ notes }: { notes: ExplorerNote[] }) {
  const [activeId, setActiveId] = useState(notes[0]?.id);
  const active = notes.find((note) => note.id === activeId) ?? notes[0];
  if (!active) return null;

  return (
    <section className="notes-stage night" aria-labelledby="note-titolo">
      <div className="container grid gap-x-12 gap-y-6 py-16 lg:grid-cols-[1.05fr_1fr] lg:py-28">
        <div className="lg:row-span-2 lg:self-center">
          <h2 id="note-titolo" className="font-serif text-4xl leading-[1.05] sm:text-6xl">Parti da una nota</h2>
          <p className="mt-4 max-w-md leading-7 text-soft">Ogni profumo nasce da pochi ingredienti. Scegli quello che ami e ti mostriamo chi lo porta.</p>
          <div className="notes-list mt-8 hidden font-serif lg:flex" role="group" aria-label="Note">
            <NoteButtons notes={notes} activeId={active.id} onSelect={setActiveId} />
          </div>
        </div>

        <div className="notes-scene" style={{ '--letters': Math.max(3, active.arabic.length) } as CSSProperties}>
          <div className="notes-arabic arabic" lang="ar" dir="rtl" aria-hidden="true"><span key={active.id} className="notes-swap">{active.arabic}</span></div>
          <div key={active.id} className="notes-swap self-end justify-self-end">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ingredientSrc(active.ingredient)} alt="" width={320} height={320} loading="lazy" className="notes-fruit notes-float" />
          </div>
        </div>

        <div className="notes-list flex font-serif lg:hidden" role="group" aria-label="Note">
          <NoteButtons notes={notes} activeId={active.id} onSelect={setActiveId} />
        </div>

        <div aria-live="polite">
          <div key={active.id} className="step-in">
            <ul className="grid grid-cols-3 gap-3">
              {active.picks.map((pick) => (
                <li key={pick.slug}>
                  <Link href={`/products/${pick.slug}`} prefetch={false} className="focus-ring group block">
                    <span className="relative block aspect-square overflow-hidden rounded-2xl bg-panel"><Image src={pick.image} alt="" fill sizes="(min-width:1024px) 180px, 30vw" className="object-cover transition-transform duration-700 group-hover:scale-105" /></span>
                    <span className="mt-2 block text-sm font-semibold leading-snug">{pick.name}</span>
                    <span className="block text-sm text-soft">{formatPrice(pick.price)}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <Link href={`/products?nota=${active.id}`} className="boutique-text-link mt-4">{active.count} profumi con {active.label.toLowerCase()} <ArrowRight size={17} aria-hidden="true" /></Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function NoteButtons({ notes, activeId, onSelect }: { notes: ExplorerNote[]; activeId: string; onSelect: (id: string) => void }) {
  return notes.map((note) => (
    <button
      key={note.id}
      type="button"
      aria-pressed={note.id === activeId}
      className="focus-ring"
      onPointerEnter={(event) => { if (event.pointerType === 'mouse') onSelect(note.id); }}
      onClick={() => onSelect(note.id)}
    >
      {note.label}
    </button>
  ));
}

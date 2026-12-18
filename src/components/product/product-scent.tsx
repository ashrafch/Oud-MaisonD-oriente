'use client';

import { useRef, useState, type ReactNode } from 'react';
import Image from 'next/image';
import { BottleTurntable } from '@/components/storefront/bottle-turntable';
import { NotePyramid, type NoteFocus } from '@/components/storefront/note-pyramid';
import { ScentBurst } from '@/components/storefront/scent-burst';
import { hasTurntable } from '@/lib/scent/hero';
import { scentNotes } from '@/lib/scent/ingredients';
import type { Product } from '@/types/catalog';

/** Palco della scheda prodotto: le note scelte a destra muovono gli ingredienti a sinistra. */
export function ProductScent({ product, children }: { product: Product; children: ReactNode }) {
  const [focus, setFocus] = useState<NoteFocus>(null);
  const pointer = useRef<number | null>(null);
  const notes = scentNotes(product.notes);
  const turntable = hasTurntable(product.slug);

  return (
    <div className="grid gap-8 lg:grid-cols-[0.95fr_1fr] lg:gap-12">
      <div
        className="product-stage"
        onPointerMove={event => {
          const box = event.currentTarget.getBoundingClientRect();
          pointer.current = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
        }}
        onPointerLeave={() => { pointer.current = null; }}
      >
        <ScentBurst notes={notes} focus={focus} plane="back" />
        {turntable
          ? <div className="product-stage-bottle"><BottleTurntable slug={product.slug} name={product.name} active priority pointer={pointer} /></div>
          : <div className="product-stage-photo"><Image src={product.image} alt={product.name} fill priority sizes="(min-width:1024px) 340px, 64vw" className="object-cover" unoptimized={product.image.startsWith('data:')} /></div>}
        <ScentBurst notes={notes} focus={focus} plane="front" className="z-20" />
      </div>
      <div>
        {children}
        {notes.length ? (
          <div className="mt-8">
            <h2 className="font-serif text-3xl">Note olfattive</h2>
            <NotePyramid notes={notes} onFocus={setFocus} className="mt-4" />
          </div>
        ) : null}
      </div>
    </div>
  );
}

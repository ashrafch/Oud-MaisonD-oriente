'use client';

import { useState } from 'react';
import type { NoteFocus } from '@/components/storefront/note-pyramid';
import { ingredientSrc, uniqueIngredients, type NoteLayer, type ScentNote } from '@/lib/scent/ingredients';

const moments: { id: NoteLayer; when: string; layer: string }[] = [
  { id: 'top', when: 'Appena spruzzato', layer: 'Note di testa' },
  { id: 'heart', when: 'Dopo mezz’ora', layer: 'Note di cuore' },
  { id: 'base', when: 'Ore dopo, sulla pelle', layer: 'Note di fondo' }
];

type ScentMomentsProps = {
  notes: ScentNote[];
  /** I profumi per la casa non cambiano sulla pelle: restano solo i nomi delle note. */
  onSkin: boolean;
  onFocus: (focus: NoteFocus) => void;
};

export function ScentMoments({ notes, onSkin, onFocus }: ScentMomentsProps) {
  const [pinned, setPinned] = useState<NoteLayer | null>(null);
  const focusOf = (layer: NoteLayer | null): NoteFocus => (layer ? uniqueIngredients(notes.filter((note) => note.layer === layer)) : null);

  return (
    <div role="group" aria-label="Note olfattive" onMouseLeave={() => onFocus(focusOf(pinned))}>
      {moments.map(({ id, when, layer }) => {
        const mine = notes.filter((note) => note.layer === id);
        if (!mine.length) return null;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={pinned === id}
            className="moment focus-ring"
            onMouseEnter={() => onFocus(focusOf(id))}
            onClick={() => { const next = pinned === id ? null : id; setPinned(next); onFocus(focusOf(next)); }}
          >
            <span className="text-sm text-accent">{onSkin ? when : layer}</span>
            <span className="moment-fruits" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {uniqueIngredients(mine).slice(0, 3).map((ingredient) => <img key={ingredient} src={ingredientSrc(ingredient)} alt="" width={320} height={320} loading="lazy" />)}
            </span>
            <span className="font-serif text-2xl leading-tight">{mine.map((note) => note.name).join(', ')}</span>
          </button>
        );
      })}
      {onSkin ? <p className="mt-3 text-sm text-soft">Tempi indicativi: cambiano con la pelle, il clima e la quantità.</p> : null}
    </div>
  );
}

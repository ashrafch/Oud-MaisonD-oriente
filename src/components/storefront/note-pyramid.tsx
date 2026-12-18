'use client';

import { useState } from 'react';
import type { IngredientId, NoteLayer, ScentNote } from '@/lib/scent/ingredients';
import { cn } from '@/lib/utils/cn';

export type NoteFocus = IngredientId[] | null;

const layers: { id: NoteLayer; label: string }[] = [
  { id: 'top', label: 'Testa' },
  { id: 'heart', label: 'Cuore' },
  { id: 'base', label: 'Fondo' }
];

type NotePyramidProps = {
  notes: ScentNote[];
  onFocus: (focus: NoteFocus) => void;
  tone?: 'dark' | 'light';
  className?: string;
};

export function NotePyramid({ notes, onFocus, tone = 'light', className }: NotePyramidProps) {
  const [pinned, setPinned] = useState<NoteLayer | null>(null);
  const focusOf = (layer: NoteLayer | null): NoteFocus =>
    layer ? notes.flatMap(note => (note.layer === layer && note.ingredient ? [note.ingredient] : [])) : null;

  return (
    <div role="group" aria-label="Note olfattive" className={cn('note-pyramid', className)} data-tone={tone} onMouseLeave={() => onFocus(focusOf(pinned))}>
      {layers.map(({ id, label }) => {
        const names = notes.filter(note => note.layer === id).map(note => note.name);
        if (!names.length) return null;
        return (
          <button
            key={id}
            type="button"
            aria-pressed={pinned === id}
            className="note-row focus-ring"
            onMouseEnter={() => onFocus(focusOf(id))}
            onClick={() => {
              const next = pinned === id ? null : id;
              setPinned(next);
              onFocus(focusOf(next));
            }}
          >
            <span className="note-row-label">{label}</span>
            <span>{names.join(', ')}</span>
          </button>
        );
      })}
    </div>
  );
}

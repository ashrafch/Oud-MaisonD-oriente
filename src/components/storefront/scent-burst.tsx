import type { CSSProperties } from 'react';
import { ingredientSrc, uniqueIngredients, type IngredientId, type ScentNote } from '@/lib/scent/ingredients';
import { cn } from '@/lib/utils/cn';

type Slot = { x: number; y: number; size: number; turn: number; depth: number; back?: boolean };

// Posizioni in percentuale del palco, centrate sul flacone. Il centro resta libero
// per non coprire mai l'etichetta.
const slots: Slot[] = [
  { x: -36, y: -22, size: 25, turn: -14, depth: 0.8 },
  { x: 37, y: -12, size: 24, turn: 16, depth: 1 },
  { x: -39, y: 7, size: 26, turn: 10, depth: 1.15 },
  { x: 35, y: 17, size: 27, turn: -12, depth: 1.3 },
  { x: -23, y: -40, size: 17, turn: 22, depth: 0.35, back: true },
  { x: 25, y: -38, size: 18, turn: -20, depth: 0.4, back: true },
  { x: -24, y: 39, size: 19, turn: -8, depth: 1.4 },
  { x: 20, y: 42, size: 17, turn: 18, depth: 1.2 },
  { x: -46, y: -3, size: 13, turn: 30, depth: 0.25, back: true },
  { x: 47, y: 6, size: 13, turn: -28, depth: 0.2, back: true }
];

function fillSlots(ids: IngredientId[]): IngredientId[] {
  if (!ids.length) return [];
  return slots.map((_, index) => ids[index % ids.length]);
}

type ScentBurstProps = {
  notes: ScentNote[];
  /** Nota o livello in evidenza: gli altri ingredienti arretrano. */
  focus?: IngredientId[] | null;
  plane: 'back' | 'front';
  className?: string;
};

export function ScentBurst({ notes, focus, plane, className }: ScentBurstProps) {
  const items = fillSlots(uniqueIngredients(notes).slice(0, slots.length));
  return (
    <div aria-hidden="true" className={cn('scent-burst', className)}>
      {items.map((id, index) => {
        const slot = slots[index];
        if (Boolean(slot.back) !== (plane === 'back')) return null;
        const state = !focus?.length ? 'idle' : focus.includes(id) ? 'near' : 'far';
        const style = {
          '--x': slot.x,
          '--y': slot.y,
          '--size': slot.size,
          '--turn': `${slot.turn}deg`,
          '--depth': slot.depth
        } as CSSProperties;
        return (
          <span key={`${id}-${index}`} className="scent-bit" data-state={state} style={style}>
            {/* Sprite già ottimizzati e minuscoli: next/image aggiungerebbe solo una richiesta. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={ingredientSrc(id)} alt="" width={320} height={320} decoding="async" draggable={false} />
          </span>
        );
      })}
    </div>
  );
}

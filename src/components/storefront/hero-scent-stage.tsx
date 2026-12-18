'use client';

import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import Link from 'next/link';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { BottleTurntable } from '@/components/storefront/bottle-turntable';
import { NotePyramid, type NoteFocus } from '@/components/storefront/note-pyramid';
import { ScentBurst } from '@/components/storefront/scent-burst';
import { formatPrice } from '@/lib/cart/store';
import type { HeroScent } from '@/lib/scent/hero';

const SWIPE_THRESHOLD = 48;

// Distanza circolare dal flacone attivo: -1 a sinistra, 0 al centro, 1 a destra.
function ringOffset(index: number, active: number, count: number) {
  const raw = (index - active + count) % count;
  return raw > count / 2 ? raw - count : raw;
}

export function HeroScentStage({ scents }: { scents: HeroScent[] }) {
  const [active, setActive] = useState(0);
  const [focus, setFocus] = useState<NoteFocus>(null);
  const [drag, setDrag] = useState(0);
  const pointer = useRef<number | null>(null);
  const dragStart = useRef<number | null>(null);
  const swiped = useRef(false);
  const scent = scents[active];
  if (!scent) return null;

  const go = (index: number) => {
    setActive((index + scents.length) % scents.length);
    setFocus(null);
  };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    dragStart.current = event.clientX;
    swiped.current = false;
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    if (event.pointerType === 'mouse') pointer.current = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width));
    if (dragStart.current === null) return;
    const distance = event.clientX - dragStart.current;
    // La cattura parte solo a trascinamento iniziato, altrimenti ruberebbe i click ai link.
    if (Math.abs(distance) > 8 && !swiped.current) {
      swiped.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (swiped.current) setDrag(distance);
  };
  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (dragStart.current === null) return;
    const distance = event.clientX - dragStart.current;
    dragStart.current = null;
    setDrag(0);
    if (swiped.current && Math.abs(distance) > SWIPE_THRESHOLD) go(active + (distance < 0 ? 1 : -1));
  };
  const cancelDrag = () => { dragStart.current = null; setDrag(0); };
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'ArrowRight') { event.preventDefault(); go(active + 1); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); go(active - 1); }
  };

  return (
    <section className="hero-stage" aria-roledescription="carosello" aria-label="Profumi in primo piano" onKeyDown={onKeyDown} style={{ '--mood': scent.mood } as CSSProperties}>
      <div
        className="hero-ring"
        data-dragging={drag !== 0}
        style={{ '--drag': `${drag}px` } as CSSProperties}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={cancelDrag}
        onPointerLeave={() => { pointer.current = null; }}
      >
        <div className="hero-glow" aria-hidden="true" />
        <ScentBurst key={`back-${scent.slug}`} notes={scent.notes} focus={focus} plane="back" />
        {scents.map((entry, index) => {
          const offset = ringOffset(index, active, scents.length);
          const current = offset === 0;
          const bottle = <BottleTurntable slug={entry.slug} name={current ? entry.name : ''} active={current} priority={index === 0} pointer={pointer} />;
          return (
            <div key={entry.slug} className="hero-slot" data-current={current} data-hidden={Math.abs(offset) > 1} style={{ '--offset': offset } as CSSProperties}>
              {current
                ? <Link href={`/products/${entry.slug}`} aria-label={`Scopri ${entry.name}`} draggable={false} className="focus-ring block" onClick={event => { if (swiped.current) event.preventDefault(); }}>{bottle}</Link>
                : <button type="button" tabIndex={-1} aria-hidden="true" className="block w-full" onClick={() => { if (!swiped.current) go(index); }}>{bottle}</button>}
            </div>
          );
        })}
        <ScentBurst key={`front-${scent.slug}`} notes={scent.notes} focus={focus} plane="front" className="z-20" />
      </div>

      <div className="hero-info">
        <div aria-live="polite" aria-atomic="true">
          <p className="text-xs text-saffron">{scent.family} · {scent.brand}</p>
          <h2 className="mt-1 font-serif text-4xl leading-none text-cream sm:text-5xl">{scent.name}</h2>
          <p className="mt-4 line-clamp-3 max-w-sm text-sm leading-6 text-cream/75">{scent.shortDescription}</p>
        </div>
        <NotePyramid key={scent.slug} notes={scent.notes} onFocus={setFocus} tone="dark" className="mt-5" />
        <div className="mt-6 flex items-center justify-between gap-4">
          <Link href={`/products/${scent.slug}`} className="focus-ring inline-flex min-h-11 items-center gap-3 text-sm font-semibold text-saffron transition-colors hover:text-cream">
            {formatPrice(scent.price)} · Scopri <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
          {scents.length > 1 ? (
            <div className="flex items-center gap-1">
              <button type="button" aria-label="Profumo precedente" onClick={() => go(active - 1)} className="hero-arrow focus-ring"><ChevronLeft size={20} aria-hidden="true" /></button>
              <span className="min-w-10 text-center text-xs tabular-nums text-cream/70">{active + 1} / {scents.length}</span>
              <button type="button" aria-label="Profumo successivo" onClick={() => go(active + 1)} className="hero-arrow focus-ring"><ChevronRight size={20} aria-hidden="true" /></button>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}

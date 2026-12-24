'use client';

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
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
  scent: string;
  glow: string;
  count: number;
  companions: { id: string; label: string; count: number }[];
  picks: { slug: string; name: string; image: string; price: number }[];
};

type Drag = { last: number; turn: number; moved: boolean; speed: number; at: number };

const wrap = (value: number, size: number) => ((value % size) + size) % size;
/** Un punto sul cerchio interno del quadrante, nelle unità del disegno. */
const rimPoint = (degrees: number) => {
  const radians = (degrees * Math.PI) / 180;
  return `${(500 + 286 * Math.cos(radians)).toFixed(1)} ${(500 + 286 * Math.sin(radians)).toFixed(1)}`;
};

export function NoteExplorer({ notes }: { notes: ExplorerNote[] }) {
  const step = 360 / Math.max(1, notes.length);
  const dial = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const [view, setView] = useState({ index: 0, previous: -1, turn: 0, from: 0 });

  /** L'angolo di adesso, anche a metà rotazione, contato nello stesso giro di quello d'arrivo. */
  const liveTurn = () => {
    const ring = dial.current?.querySelector('.astro-ring');
    if (!ring || !dial.current) return 0;
    const { a, b } = new DOMMatrixReadOnly(getComputedStyle(ring).transform);
    const target = parseFloat(dial.current.style.getPropertyValue('--turn')) || 0;
    const now = (Math.atan2(b, a) * 180) / Math.PI - (window.matchMedia('(min-width: 1024px)').matches ? 0 : 90);
    return target + wrap(now - target + 180, 360) - 180;
  };

  const settle = (index: number, turn: number) => {
    const from = index * step + liveTurn();
    // React non riscrive un valore uguale al precedente: dopo un trascinamento va rimesso a mano.
    dial.current?.style.setProperty('--turn', `${turn}deg`);
    setView((current) => (current.index === index ? { ...current, turn } : { index, previous: current.index, turn, from }));
  };

  const select = (index: number) => {
    const now = liveTurn();
    const target = -index * step;
    settle(index, target + Math.round((now - target) / 360) * 360);
  };

  useEffect(() => {
    const element = dial.current;
    if (!element || window.matchMedia('(prefers-reduced-motion: reduce)').matches || element.getBoundingClientRect().top < window.innerHeight) return;
    element.dataset.dragging = '';
    element.style.setProperty('--turn', '-75deg');
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      delete element.dataset.dragging;
      element.style.setProperty('--turn', '0deg');
    }, { threshold: 0.35 });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const angleOf = (event: PointerEvent) => {
    const box = event.currentTarget.getBoundingClientRect();
    return (Math.atan2(event.clientY - box.top - box.height / 2, event.clientX - box.left - box.width / 2) * 180) / Math.PI;
  };
  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button === 0) drag.current = { last: angleOf(event), turn: liveTurn(), moved: false, speed: 0, at: event.timeStamp };
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    if (!state) return;
    const angle = angleOf(event);
    const delta = wrap(angle - state.last + 180, 360) - 180;
    if (!state.moved && Math.abs(delta) < 3) return;
    if (!state.moved) {
      state.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.dataset.dragging = '';
    }
    state.speed = 0.7 * (delta / Math.max(1, event.timeStamp - state.at)) + 0.3 * state.speed;
    state.turn += delta;
    state.last = angle;
    state.at = event.timeStamp;
    event.currentTarget.style.setProperty('--turn', `${state.turn}deg`);
  };
  const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    if (!state?.moved) { drag.current = null; return; }
    delete event.currentTarget.dataset.dragging;
    // Chi lancia il quadrante lo vede proseguire e fermarsi sulla nota più vicina.
    const stop = Math.round(-(state.turn + Math.max(-150, Math.min(150, state.speed * 220))) / step);
    settle(wrap(stop, notes.length), -stop * step);
    window.setTimeout(() => { drag.current = null; }, 0);
  };
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const move = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!move) return;
    event.preventDefault();
    const next = wrap(view.index + move, notes.length);
    select(next);
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role=radio]')[next]?.focus({ preventScroll: true });
  };

  const active = notes[view.index];
  if (!active) return null;
  const companionAt = active.companions.map(({ id }) => notes.findIndex((note) => note.id === id)).filter((index) => index >= 0);

  return (
    <section className="astro night" aria-labelledby="note-titolo">
      {[view.previous, view.index].filter((index) => notes[index]).map((index) => <div key={notes[index].id} aria-hidden="true" className="astro-glow" data-in={index === view.index ? '' : undefined} data-out={index === view.index ? undefined : ''} style={{ '--glow': notes[index].glow } as CSSProperties} />)}
      <div className="container astro-grid py-16 lg:py-24">
        <div data-reveal>
          <h2 id="note-titolo" className="font-serif text-4xl leading-[1.05] sm:text-6xl">Parti da una nota</h2>
          <p className="mt-4 max-w-md leading-7 text-soft">Gira il quadrante e scegli l’ingrediente che ami: ti mostriamo chi lo porta e con cosa si sposa.</p>
        </div>

        <div
          ref={dial}
          role="radiogroup"
          aria-label="Scegli una nota"
          className="astro-dial"
          style={{ '--turn': `${view.turn}deg` } as CSSProperties}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerEnd}
          onPointerCancel={onPointerEnd}
          onClickCapture={(event) => { if (drag.current?.moved) { event.preventDefault(); event.stopPropagation(); } }}
          onDragStart={(event) => event.preventDefault()}
          onKeyDown={onKeyDown}
        >
          <div className="astro-ring">
            <svg className="astro-face" viewBox="0 0 1000 1000" aria-hidden="true">
              <circle className="rim" cx="500" cy="500" r="492" strokeWidth="1.6" />
              <circle className="ticks" cx="500" cy="500" r="482" strokeWidth="10" pathLength={notes.length * 60} strokeDasharray="1 9" />
              <circle className="rim" cx="500" cy="500" r="286" strokeWidth="1.6" />
              <g key={active.id} transform={`rotate(${view.index * step} 500 500)`}>
                {companionAt.map((index, order) => (
                  <path key={index} className="thread" pathLength={1} strokeWidth={3.4 - order} strokeOpacity={0.85 - order * 0.18} d={`M${rimPoint(0)} Q500 500 ${rimPoint((index - view.index) * step)}`} />
                ))}
              </g>
            </svg>

            {notes.map((note, index) => (
              <div key={note.id} className="astro-spot" style={{ '--angle': `${index * step}deg` } as CSSProperties}>
                <button
                  type="button"
                  role="radio"
                  aria-checked={index === view.index}
                  tabIndex={index === view.index ? 0 : -1}
                  data-near={companionAt.includes(index) || undefined}
                  className="astro-note"
                  onClick={() => select(index)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <span><img src={ingredientSrc(note.ingredient)} alt="" width={64} height={64} loading="lazy" draggable={false} /></span>
                  <span>{note.label}</span>
                </button>
              </div>
            ))}
          </div>

          <div className="astro-heart" aria-hidden="true">
            {[view.previous, view.index].filter((index) => notes[index]).map((index) => (
              <div key={notes[index].id} data-in={index === view.index ? '' : undefined} data-out={index === view.index ? undefined : ''} style={{ '--from': `calc(var(--home) + ${view.from}deg)` } as CSSProperties}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={ingredientSrc(notes[index].ingredient)} alt="" width={320} height={320} loading="lazy" draggable={false} />
              </div>
            ))}
          </div>
          <span className="astro-pointer" aria-hidden="true" />
        </div>

        <div>
          <p className="sr-only" role="status">{active.label}: {active.count} profumi</p>
          <div key={active.id} className="astro-body">
            <div className="flex items-baseline justify-between gap-6 border-b border-line pb-4">
              <div>
                <h3 className="font-serif text-4xl leading-none text-accent sm:text-5xl">{active.label}</h3>
                <p className="mt-3 text-soft">{active.scent}</p>
              </div>
              <span lang="ar" dir="rtl" aria-hidden="true" className="arabic shrink-0 text-4xl !leading-none text-accent sm:text-5xl">{active.arabic}</span>
            </div>
            <ul className="mt-6 grid grid-cols-3 gap-3 sm:gap-4" style={{ '--i': 1 } as CSSProperties}>
              {active.picks.map((pick, index) => (
                <li key={pick.slug} style={{ '--i': index } as CSSProperties}>
                  <Link href={`/products/${pick.slug}`} prefetch={false} className="focus-ring block rounded-2xl">
                    <span className="astro-pick"><Image src={pick.image} alt="" fill sizes="(min-width:1024px) 180px, 31vw" /></span>
                    <span className="mt-3 block min-h-[3.75rem] text-sm">
                      <span className="line-clamp-2 font-semibold leading-snug">{pick.name}</span>
                      <span className="mt-0.5 block text-soft">{formatPrice(pick.price)}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3" style={{ '--i': 2 } as CSSProperties}>
              <Link href={`/products?nota=${active.id}`} className="boutique-text-link">{active.count} profumi con {active.label.toLowerCase()} <ArrowRight size={17} aria-hidden="true" /></Link>
              {active.companions.length ? (
                <p className="flex flex-wrap items-center gap-x-1 text-sm text-soft">
                  Si sposa con
                  {active.companions.map((note) => <Link key={note.id} href={`/products?nota=${active.id}&nota=${note.id}`} aria-label={`${note.count} profumi con ${active.label.toLowerCase()} e ${note.label.toLowerCase()}`} className="focus-ring inline-flex min-h-11 items-center px-1.5 font-semibold text-fg underline decoration-[var(--accent)] decoration-1 underline-offset-4 hover:text-accent">{note.label}</Link>)}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

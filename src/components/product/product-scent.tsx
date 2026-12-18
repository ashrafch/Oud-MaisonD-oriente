'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import Image from 'next/image';
import { BottleTurntable } from '@/components/storefront/bottle-turntable';
import { NotePyramid, type NoteFocus } from '@/components/storefront/note-pyramid';
import { ScentBurst } from '@/components/storefront/scent-burst';
import { createAtmosphere, hexToRgb } from '@/lib/scent/atmosphere';
import type { BottleRenderer } from '@/lib/scent/bottle-renderer';
import { BurstMotion } from '@/lib/scent/burst-motion';
import { hasTurntable, scentMood } from '@/lib/scent/hero';
import { scentNotes } from '@/lib/scent/ingredients';
import type { Product } from '@/types/catalog';

/** Palco della scheda prodotto: le note scelte a destra muovono gli ingredienti a sinistra. */
export function ProductScent({ product, children }: { product: Product; children: ReactNode }) {
  const [focus, setFocus] = useState<NoteFocus>(null);
  const stage = useRef<HTMLDivElement>(null);
  const smoke = useRef<HTMLCanvasElement>(null);
  const bottle = useRef<BottleRenderer | null>(null);
  const pointer = useRef<[number, number] | null>(null);
  const notes = scentNotes(product.notes);
  const turntable = hasTurntable(product.slug);
  const mood = scentMood(product.slug);
  const onRenderer = useCallback((_: string, renderer: BottleRenderer | null) => { bottle.current = renderer; }, []);

  useEffect(() => {
    const element = stage.current;
    if (!element || !smoke.current) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const atmosphere = createAtmosphere(smoke.current);
    if (atmosphere) smoke.current.dataset.live = 'true';
    const burst = new BurstMotion();
    if (!still) { burst.collect(element); bottle.current?.load(); }
    const tint = hexToRgb(mood);
    const look: [number, number] = [0, 0];
    let request = 0, last = performance.now(), elapsed = 0, turn = 0, onScreen = true;

    const frame = (now: number) => {
      const delta = Math.min(0.04, Math.max(0.001, (now - last) / 1000));
      last = now;
      elapsed += delta;
      const wanted = pointer.current ?? [0, 0];
      const follow = 1 - Math.exp(-delta * 3.6);
      look[0] += (wanted[0] - look[0]) * follow;
      look[1] += (wanted[1] - look[1]) * follow;
      const angle = pointer.current ? (look[0] + 1) / 2 : (1 - Math.cos(elapsed / 2.4)) / 2;
      turn += ((still ? 0 : angle) - turn) * follow;
      bottle.current?.draw(turn, 0, still ? -1 : elapsed < 2 ? -0.4 + elapsed * 0.9 : pointer.current ? 0.5 + look[0] * 0.75 : ((elapsed / 7) % 1) * 4 - 1);
      if (!still) burst.step({ delta, time: elapsed, spread: elapsed > 0.25 ? 1 : 0, push: 0, pointer: [look[0] * 0.6, look[1] * 0.6] });
      atmosphere?.render({ time: still ? 12 : elapsed + 8, light: 1.15, sprayAge: still ? 99 : Math.max(0, elapsed - 0.25), flow: 0, push: 0, pointer: look, mood: tint }, delta);
      if (!still && onScreen) request = requestAnimationFrame(frame);
    };
    const wake = () => {
      cancelAnimationFrame(request);
      request = requestAnimationFrame(now => { last = now; frame(now); });
    };
    const resize = new ResizeObserver(() => {
      atmosphere?.resize(element.clientWidth, element.clientHeight);
      burst.resize(element.clientWidth, element.clientHeight);
      wake();
    });
    resize.observe(element);
    const visibility = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) wake(); else cancelAnimationFrame(request);
    });
    visibility.observe(element);
    if (still) element.addEventListener('load', wake, true);
    return () => {
      cancelAnimationFrame(request);
      element.removeEventListener('load', wake, true);
      resize.disconnect();
      visibility.disconnect();
      atmosphere?.dispose();
    };
  }, [product.slug, mood]);

  return (
    <div className="grid gap-8 lg:grid-cols-[0.95fr_1fr] lg:gap-12">
      <div
        ref={stage}
        className="product-stage"
        onPointerMove={event => {
          if (event.pointerType !== 'mouse') return;
          const box = event.currentTarget.getBoundingClientRect();
          pointer.current = [((event.clientX - box.left) / box.width) * 2 - 1, ((event.clientY - box.top) / box.height) * 2 - 1];
        }}
        onPointerLeave={() => { pointer.current = null; }}
      >
        <canvas ref={smoke} aria-hidden="true" className="cine-smoke" />
        <ScentBurst notes={notes} focus={focus} plane="back" />
        {turntable
          ? <div className="product-stage-bottle"><BottleTurntable slug={product.slug} name={product.name} priority onRenderer={onRenderer} /></div>
          : <div className="product-stage-photo"><Image src={product.image} alt={product.name} fill priority sizes="(min-width:1024px) 560px, 100vw" className="object-cover" unoptimized={product.image.startsWith('data:')} /></div>}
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

'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import Image from 'next/image';
import { SprayCan } from 'lucide-react';
import { BottleTurntable } from '@/components/storefront/bottle-turntable';
import { ScentMoments } from '@/components/product/scent-moments';
import type { NoteFocus } from '@/components/storefront/note-pyramid';
import { ScentBurst } from '@/components/storefront/scent-burst';
import { createAtmosphere, hexToRgb } from '@/lib/scent/atmosphere';
import type { BottleRenderer } from '@/lib/scent/bottle-renderer';
import { BurstMotion } from '@/lib/scent/burst-motion';
import { bottleNozzle, hasTurntable, scentMood } from '@/lib/scent/hero';
import { SprayMist } from '@/lib/scent/spray-mist';
import { scentNotes } from '@/lib/scent/ingredients';
import type { Product } from '@/types/catalog';

/** Palco della scheda prodotto: le note scelte a destra muovono gli ingredienti a sinistra. */
export function ProductScent({ product, children }: { product: Product; children: ReactNode }) {
  const [focus, setFocus] = useState<NoteFocus>(null);
  const stage = useRef<HTMLDivElement>(null);
  const smoke = useRef<HTMLCanvasElement>(null);
  const mist = useRef<HTMLCanvasElement>(null);
  const pressed = useRef(false);
  const bottle = useRef<BottleRenderer | null>(null);
  const pointer = useRef<[number, number] | null>(null);
  const notes = scentNotes(product.notes);
  const onSkin = !product.categories.includes('casa');
  const turntable = hasTurntable(product.slug);
  const mood = scentMood(product.slug);
  const onRenderer = useCallback((_: string, renderer: BottleRenderer | null) => { bottle.current = renderer; }, []);

  useEffect(() => {
    const element = stage.current;
    if (!element || !smoke.current) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const atmosphere = createAtmosphere(smoke.current);
    if (atmosphere) smoke.current.dataset.live = 'true';
    const jet = !still && mist.current ? new SprayMist(mist.current) : null;
    const burst = new BurstMotion();
    if (!still) { burst.collect(element); bottle.current?.play(); }
    const tint = hexToRgb(mood);
    const look: [number, number] = [0, 0];
    let request = 0, last = performance.now(), elapsed = 0, spray = 99, opened = false, onScreen = true;

    const frame = (now: number) => {
      const delta = Math.min(0.04, Math.max(0.001, (now - last) / 1000));
      last = now;
      elapsed += delta;
      const wanted = pointer.current ?? [0, 0];
      const follow = 1 - Math.exp(-delta * 3.6);
      look[0] += (wanted[0] - look[0]) * follow;
      look[1] += (wanted[1] - look[1]) * follow;
      bottle.current?.draw(0, still ? -1 : elapsed < 2 ? -0.4 + elapsed * 0.9 : (((elapsed - 2) / 9) % 1) * 5 - 3.5);
      spray += delta;
      if (!opened && elapsed > 0.35) { opened = true; pressed.current = true; }
      if (pressed.current) { pressed.current = false; spray = 0; jet?.fire(tint); }
      if (jet?.jetting) {
        const box = element.querySelector('.product-stage-bottle')?.getBoundingClientRect();
        const [nx, ny] = bottleNozzle(product.slug) ?? [0, 0];
        const origin = element.getBoundingClientRect();
        // Nelle foto il vaporizzatore non è in un punto noto: il getto entra dall'angolo, fuori campo.
        jet.step(delta, elapsed, box
          ? { x: box.left - origin.left + box.width * nx, y: box.top - origin.top + box.height * ny, angle: -0.3, scale: box.height }
          : { x: 0, y: origin.height, angle: -0.85, scale: origin.height * 1.25 });
      } else jet?.step(delta, elapsed, null);
      if (!still) burst.step({ delta, time: elapsed, spread: (elapsed > 0.5 ? 1 : 0) + (opened && spray < 0.3 ? 0.18 : 0), push: 0, pointer: [look[0] * 0.6, look[1] * 0.6] });
      atmosphere?.render({ time: still ? 12 : elapsed + 8, light: 1.15, sprayAge: still ? 99 : spray, flow: 0, push: 0, pointer: look, mood: tint }, delta);
      if (!still && onScreen) request = requestAnimationFrame(frame);
    };
    const wake = () => {
      cancelAnimationFrame(request);
      request = requestAnimationFrame(now => { last = now; frame(now); });
    };
    const resize = new ResizeObserver(() => {
      atmosphere?.resize(element.clientWidth, element.clientHeight);
      jet?.resize(element.clientWidth, element.clientHeight);
      burst.resize(element.clientWidth, element.clientHeight);
      wake();
    });
    resize.observe(element);
    const visibility = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) { if (!still) bottle.current?.play(); wake(); return; }
      cancelAnimationFrame(request);
      bottle.current?.pause();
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
        <canvas ref={mist} aria-hidden="true" className="cine-mist" />
        <button type="button" onClick={() => { pressed.current = true; }} className="spray-btn focus-ring !absolute bottom-4 right-4 z-30"><SprayCan size={18} aria-hidden="true" /> Spruzza</button>
      </div>
      <div>
        {children}
        {notes.length ? (
          <section className="mt-12" aria-labelledby="note-olfattive">
            <h2 id="note-olfattive" className="mb-5 font-serif text-3xl sm:text-4xl">{onSkin ? 'Come cambia con te' : 'Note olfattive'}</h2>
            <ScentMoments notes={notes} onSkin={onSkin} onFocus={setFocus} />
          </section>
        ) : null}
      </div>
    </div>
  );
}

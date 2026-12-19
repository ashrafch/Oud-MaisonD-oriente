'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, ChevronLeft, ChevronRight, SprayCan } from 'lucide-react';
import { BottleTurntable } from '@/components/storefront/bottle-turntable';
import { NotePyramid, type NoteFocus } from '@/components/storefront/note-pyramid';
import { ScentBurst } from '@/components/storefront/scent-burst';
import { formatPrice } from '@/lib/cart/store';
import { createAtmosphere, hexToRgb } from '@/lib/scent/atmosphere';
import type { BottleRenderer } from '@/lib/scent/bottle-renderer';
import { BurstMotion } from '@/lib/scent/burst-motion';
import { bottleNozzle, type HeroScent } from '@/lib/scent/hero';
import { SprayMist } from '@/lib/scent/spray-mist';

const mod = (value: number, count: number) => ((value % count) + count) % count;
const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));
const ease = (value: number) => { const t = clamp(value); return t * t * (3 - 2 * t); };
const approach = (delta: number, speed: number) => 1 - Math.exp(-delta * speed);

// Distanza circolare e continua dal centro: -1 a sinistra, 0 al centro, 1 a destra.
function ringOffset(index: number, position: number, count: number) {
  const raw = mod(index - position, count);
  return raw > count / 2 ? raw - count : raw;
}

function slotStyle(offset: number): CSSProperties {
  const near = clamp(Math.abs(offset), 0, 2);
  const angle = clamp(offset, -2, 2) * 0.82;
  return {
    transform: `translate3d(${(-50 + Math.sin(angle) * 176).toFixed(2)}%,0,${((Math.cos(angle) - 1) * 620).toFixed(1)}px) rotateY(${(offset * -34).toFixed(2)}deg)`,
    opacity: Number((near < 1 ? 1 : Math.max(0, 1 - (near - 1) * 1.9)).toFixed(3)),
    zIndex: 10 - Math.round(near * 4),
    visibility: near > 1.55 ? 'hidden' : 'visible'
  };
}

export function HeroScentStage({ scents, children }: { scents: HeroScent[]; children: ReactNode }) {
  const count = scents.length;
  const [active, setActive] = useState(0);
  const [focus, setFocus] = useState<NoteFocus>(null);
  // Posizione di partenza, già nell'HTML; in seguito la aggiorna solo il ciclo di animazione.
  const [startStyles] = useState(() => scents.map((_, index) => slotStyle(ringOffset(index, 0, count))));
  const stage = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLParagraphElement>(null);
  const smoke = useRef<HTMLCanvasElement>(null);
  const mist = useRef<HTMLCanvasElement>(null);
  const slots = useRef<(HTMLDivElement | null)[]>([]);
  const renderers = useRef(new Map<string, BottleRenderer>());
  const burst = useRef<BurstMotion | null>(null);
  const kick = useRef<() => void>(() => undefined);
  const shown = useRef(0);
  // Stato della scena fuori da React, altrimenti ogni fotogramma ridisegnerebbe il componente.
  const scene = useRef({ position: 0, velocity: 0, target: 0, spray: 99, press: 99, loaded: false, pointer: null as [number, number] | null });
  const drag = useRef<{ x: number; from: number; lastX: number; lastAt: number; speed: number } | null>(null);
  const swiped = useRef(false);

  const onRenderer = useCallback((slug: string, renderer: BottleRenderer | null) => {
    if (renderer) renderers.current.set(slug, renderer);
    else renderers.current.delete(slug);
  }, []);

  useLayoutEffect(() => {
    if (!ring.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    burst.current ??= new BurstMotion();
    burst.current.collect(ring.current);
  }, [active]);

  useEffect(() => {
    const stageElement = stage.current, ringElement = ring.current;
    if (!count || !stageElement || !ringElement) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const saveData = Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
    const atmosphere = smoke.current ? createAtmosphere(smoke.current) : null;
    const jet = !still && mist.current ? new SprayMist(mist.current) : null;
    if (atmosphere && smoke.current) smoke.current.dataset.live = 'true';
    const moods = scents.map(scent => hexToRgb(scent.mood));
    const mood: [number, number, number] = [...moods[0]];
    const look: [number, number] = [0, 0];
    const opened = performance.now();
    let request = 0, last = opened, litAt = 0, onScreen = true, push = 0, settled = 0, sprayed = false;
    let wide = 1, scrollSpan = 1;

    const frame = (now: number) => {
      const delta = Math.min(0.04, Math.max(0.001, (now - last) / 1000));
      last = now;
      const time = now / 1000;
      const state = scene.current;

      if (still) state.position = state.target;
      else if (drag.current) {
        state.position += (state.target - state.position) * approach(delta, 22);
        state.velocity = 0;
      } else {
        // Molla quasi critica: conserva l'inerzia del gesto e si può interrompere in ogni momento.
        state.velocity += ((state.target - state.position) * 46 - state.velocity * 12.2) * delta;
        state.position += state.velocity * delta;
      }

      const nearest = mod(Math.round(state.position), count);
      if (nearest !== shown.current) {
        shown.current = nearest;
        state.loaded = true;
        setActive(nearest);
        setFocus(null);
      }
      state.spray += delta;
      state.press += delta;

      const pointer = state.pointer ?? [0, 0];
      look[0] += (pointer[0] - look[0]) * approach(delta, 3.2);
      look[1] += (pointer[1] - look[1]) * approach(delta, 3.2);
      const scrolled = still ? 0 : clamp(-stageElement.getBoundingClientRect().top / scrollSpan);
      push += (ease(scrolled) - push) * approach(delta, 9);

      // Apertura: palco al buio, poi una luce attraversa il vetro e il profumo si sprigiona.
      if (!litAt && (renderers.current.get(scents[0].slug)?.visible || now - opened > 1400)) litAt = now;
      const intro = still ? 9 : litAt ? (now - litAt) / 1000 : 0;
      const lit = ease((intro - 0.1) / 1.7);
      if (!sprayed && intro > 1.05) { sprayed = true; state.loaded = true; }

      scents.forEach((entry, index) => {
        const slot = slots.current[index];
        const renderer = renderers.current.get(entry.slug);
        if (!slot) return;
        const offset = ringOffset(index, state.position, count);
        const away = Math.abs(offset);
        const style = slotStyle(offset);
        slot.style.transform = String(style.transform);
        slot.style.opacity = String(style.opacity);
        slot.style.zIndex = String(style.zIndex);
        slot.style.visibility = String(style.visibility);
        if (!renderer) return;
        // La luce attraversa il vetro da sola, all'apertura e poi ogni nove secondi.
        const sheen = still ? -1 : intro < 2.4 ? -0.4 + intro * 0.8 : (((intro - 2.4) / 9) % 1) * 5 - 3.5;
        if (index !== nearest || away > 0.5) renderer.pause();
        if (away < 1.55) renderer.draw(clamp(1 - lit + Math.min(1, away) * 0.7), sheen);
        if (away > 2.2) renderer.release();
      });

      // Si scarica la rotazione solo del flacone su cui ci si ferma davvero.
      settled = Math.abs(state.target - state.position) < 0.04 ? settled + delta : 0;
      if (settled > 0.18 && !still && !saveData) renderers.current.get(scents[nearest].slug)?.play();

      const slide = state.position - Math.round(state.position);
      // Si spruzza quando il flacone è quasi fermo al centro: il getto deve uscire da lì, non da metà corsa.
      if (state.loaded && sprayed && Math.abs(slide) < 0.12 && Math.abs(state.target - state.position) < 0.12) {
        state.loaded = false;
        state.spray = 0;
        state.press = 0;
        jet?.fire(moods[nearest]);
      }
      if (!still) {
        burst.current?.step({ delta, time, spread: sprayed ? clamp(1.12 - Math.abs(slide) * 3.2) + (state.spray < 0.3 ? 0.18 : 0) : 0, push, pointer: look });
        // Scorrendo la scena arretra e si spegne: non deve mai ingombrare i contenuti che seguono.
        const zoom = 1.1 - ease(intro / 2.8) * 0.1 - push * 0.12;
        ringElement.style.transform = `translate3d(0,${(push * 14).toFixed(2)}%,0) scale(${zoom.toFixed(4)})`;
        ringElement.style.opacity = (1 - push * 0.75).toFixed(3);
        if (word.current) {
          word.current.style.transform = `translate3d(${(look[0] * 22 - slide * wide * 0.5).toFixed(2)}px,${(push * 70).toFixed(1)}px,0)`;
          word.current.style.opacity = (clamp(1 - Math.abs(slide) * 2.4) * lit * (1 - push)).toFixed(3);
        }
        stageElement.style.setProperty('--push', push.toFixed(3));

        const bottle = slots.current[nearest];
        // Il flacone cede appena sotto il dito, come quando si preme davvero il vaporizzatore.
        if (bottle) bottle.style.translate = state.press < 0.5 ? `0 ${(Math.sin(Math.min(1, state.press / 0.42) * Math.PI) * 9).toFixed(1)}px` : '';
        let nozzle = null;
        if (jet?.jetting && bottle) {
          const box = bottle.getBoundingClientRect();
          const origin = stageElement.getBoundingClientRect();
          const [nx, ny] = bottleNozzle(scents[nearest].slug) ?? [0.72, 0.1];
          nozzle = { x: box.left - origin.left + box.width * nx, y: box.top - origin.top + box.height * ny, angle: -0.3, scale: box.height };
        }
        jet?.step(delta, time, nozzle);
      }

      const tint = moods[nearest];
      for (let channel = 0; channel < 3; channel++) mood[channel] += (tint[channel] - mood[channel]) * (still ? 1 : approach(delta, 2.6));
      atmosphere?.render({ time: still ? 12 : time % 3600, light: still ? 1 : 0.06 + lit * 0.94, sprayAge: still ? 99 : state.spray, flow: state.position, push, pointer: look, mood }, delta);
      if (!still && onScreen) request = requestAnimationFrame(frame);
    };

    const wake = () => {
      cancelAnimationFrame(request);
      request = requestAnimationFrame(now => { last = now; frame(now); });
    };
    // Con animazioni ridotte non c'è un ciclo continuo: si ridisegna solo quando cambia qualcosa.
    kick.current = () => { if (still) wake(); };

    const resize = new ResizeObserver(() => {
      const { clientWidth: width, clientHeight: height } = stageElement;
      wide = width;
      scrollSpan = height * 0.9;
      atmosphere?.resize(width, height);
      jet?.resize(width, height);
      const field = ringElement.querySelector<HTMLElement>('.scent-burst');
      if (field) burst.current?.resize(field.clientWidth, field.clientHeight);
      wake();
    });
    resize.observe(stageElement);
    const visibility = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) { wake(); return; }
      cancelAnimationFrame(request);
      renderers.current.forEach(renderer => renderer.pause());
    });
    visibility.observe(stageElement);
    if (still) ringElement.addEventListener('load', wake, true);
    return () => {
      cancelAnimationFrame(request);
      ringElement.removeEventListener('load', wake, true);
      resize.disconnect();
      visibility.disconnect();
      atmosphere?.dispose();
    };
  }, [scents, count]);

  const scent = scents[active];
  if (!scent) {
    return (
      <div className="container pb-8 pt-44">
        {children}
        <div className="relative mt-8 aspect-[16/9] overflow-hidden rounded bg-cream"><Image src="/brand/botanical-identity.jpg" alt="Il mondo botanico di OUDÉ" fill priority className="object-cover" /></div>
      </div>
    );
  }

  const spray = () => { scene.current.loaded = true; };
  const step = (by: number) => { scene.current.target = Math.round(scene.current.target) + by; kick.current(); };

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    drag.current = { x: event.clientX, from: scene.current.position, lastX: event.clientX, lastAt: event.timeStamp, speed: 0 };
    swiped.current = false;
  };
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const grab = drag.current;
    if (!grab) return;
    const distance = event.clientX - grab.x;
    // La cattura parte solo a trascinamento iniziato, altrimenti ruberebbe i click ai link.
    if (Math.abs(distance) > 8 && !swiped.current) {
      swiped.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
    }
    if (!swiped.current) return;
    const elapsed = Math.max(1, event.timeStamp - grab.lastAt);
    grab.speed = grab.speed * 0.6 + ((event.clientX - grab.lastX) / elapsed) * 0.4;
    grab.lastX = event.clientX;
    grab.lastAt = event.timeStamp;
    scene.current.target = grab.from - distance / Math.min(520, window.innerWidth * 0.75);
    kick.current();
  };
  const endDrag = () => {
    const grab = drag.current;
    if (!grab) return;
    drag.current = null;
    if (swiped.current) {
      const origin = Math.round(grab.from);
      scene.current.target = clamp(Math.round(scene.current.target - grab.speed * 0.42), origin - 2, origin + 2);
      scene.current.velocity = clamp(-grab.speed * 2.2, -5, 5);
    } else scene.current.target = Math.round(scene.current.target);
    kick.current();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === 'ArrowRight') { event.preventDefault(); step(1); }
    if (event.key === 'ArrowLeft') { event.preventDefault(); step(-1); }
  };
  const onLook = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return;
    const box = event.currentTarget.getBoundingClientRect();
    scene.current.pointer = [((event.clientX - box.left) / box.width) * 2 - 1, ((event.clientY - box.top) / box.height) * 2 - 1];
  };

  return (
    <div className="cine">
      <div ref={stage} className="cine-stage" onPointerMove={onLook} onPointerLeave={() => { scene.current.pointer = null; }}>
        <canvas ref={smoke} aria-hidden="true" className="cine-smoke" />
        <canvas ref={mist} aria-hidden="true" className="cine-mist" />
        <div className="container cine-top">{children}</div>

        <div className="cine-carousel" role="group" aria-roledescription="carosello" aria-label="Profumi in primo piano" onKeyDown={onKeyDown}>
          <p ref={word} aria-hidden="true" className="cine-word">
            <span key={scent.slug}>{[...scent.family].map((letter, index) => <span key={index} style={{ animationDelay: `${index * 45}ms` }}>{letter}</span>)}</span>
          </p>
          <div className="cine-lens" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={endDrag} onPointerCancel={endDrag}>
            <div ref={ring} className="cine-ring">
              <ScentBurst key={`back-${scent.slug}`} notes={scent.notes} focus={focus} plane="back" />
              {scents.map((entry, index) => {
                const current = index === active;
                return (
                  <div key={entry.slug} ref={element => { slots.current[index] = element; }} className="cine-slot" style={startStyles[index]}>
                    <Link
                      href={`/products/${entry.slug}`}
                      prefetch={false}
                      aria-label={`Scopri ${entry.name}`}
                      aria-hidden={!current}
                      tabIndex={current ? undefined : -1}
                      draggable={false}
                      className="focus-ring block"
                      onClick={event => {
                        if (swiped.current) { event.preventDefault(); return; }
                        if (current) return;
                        event.preventDefault();
                        step(Math.round(ringOffset(index, scene.current.target, count)));
                      }}
                    >
                      <BottleTurntable slug={entry.slug} name={entry.name} priority={index === 0} onRenderer={onRenderer} />
                    </Link>
                  </div>
                );
              })}
              <ScentBurst key={`front-${scent.slug}`} notes={scent.notes} focus={focus} plane="front" className="z-20" />
            </div>
          </div>

          <div className="container cine-info">
            <div aria-live="polite" aria-atomic="true">
              <div key={scent.slug} className="cine-title">
                <p className="text-sm text-saffron">{scent.brand}</p>
                <h2 className="mt-1 font-serif text-4xl leading-none text-cream lg:text-5xl">{scent.name}</h2>
                <p className="mt-3 line-clamp-3 max-w-sm text-sm leading-6 text-cream/75">{scent.shortDescription}</p>
                <Link href={`/products/${scent.slug}`} className="focus-ring mt-3 inline-flex min-h-11 items-center gap-3 text-sm font-semibold text-saffron transition-colors hover:text-cream">
                  {formatPrice(scent.price)} · Scopri <ArrowUpRight size={18} aria-hidden="true" />
                </Link>
              </div>
            </div>
            <div className="cine-controls">
              <div className="flex items-center gap-3">
                {count > 1 ? <button type="button" aria-label="Profumo precedente" onClick={() => step(-1)} className="hero-arrow focus-ring"><ChevronLeft size={20} aria-hidden="true" /></button> : null}
                <button type="button" onClick={spray} className="spray-btn focus-ring"><SprayCan size={18} aria-hidden="true" /> Spruzza</button>
                {count > 1 ? <button type="button" aria-label="Profumo successivo" onClick={() => step(1)} className="hero-arrow focus-ring"><ChevronRight size={20} aria-hidden="true" /></button> : null}
              </div>
              {count > 1 ? (
                <div className="cine-steps">
                  <span className="sr-only">Profumo {active + 1} di {count}</span>
                  {Array.from({ length: count }, (_, index) => <span key={index} aria-hidden="true" data-active={index === active || undefined} />)}
                </div>
              ) : null}
            </div>
            <NotePyramid key={`notes-${scent.slug}`} notes={scent.notes} onFocus={setFocus} tone="dark" className="cine-notes" />
          </div>
        </div>
        <div className="cine-bars" aria-hidden="true" />
      </div>
    </div>
  );
}

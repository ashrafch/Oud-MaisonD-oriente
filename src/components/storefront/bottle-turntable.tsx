'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { bottlePoster, bottleSheet, HERO_FRAME_COUNT } from '@/lib/scent/hero';

const COLS = 6;
const ROWS = HERO_FRAME_COUNT / COLS;

type BottleTurntableProps = {
  slug: string;
  name: string;
  active: boolean;
  priority?: boolean;
  /** 0–1 dalla posizione del puntatore; null = rotazione lenta automatica. */
  pointer: React.RefObject<number | null>;
};

export function BottleTurntable({ slug, name, active, priority = false, pointer }: BottleTurntableProps) {
  const frame = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

  // Il foglio dei fotogrammi si scarica solo quando il flacone è protagonista.
  useEffect(() => {
    if (!active || ready || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let live = true;
    const sheet = new window.Image();
    sheet.src = bottleSheet(slug);
    sheet.decode().then(() => { if (live) setReady(true); }).catch(() => undefined);
    return () => { live = false; };
  }, [active, ready, slug]);

  useEffect(() => {
    const element = frame.current;
    if (!active || !ready || !element) return;
    let request = 0;
    let turn = 0;
    let shown = -1;
    const start = performance.now();
    const draw = (now: number) => {
      const idle = (1 - Math.cos((now - start) / 2600)) / 2;
      turn += ((pointer.current ?? idle) - turn) * 0.09;
      const index = Math.round(turn * (HERO_FRAME_COUNT - 1));
      if (index !== shown) {
        shown = index;
        element.style.backgroundPosition = `${((index % COLS) / (COLS - 1)) * 100}% ${(Math.floor(index / COLS) / (ROWS - 1)) * 100}%`;
      }
      request = requestAnimationFrame(draw);
    };
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(request);
      if (entry.isIntersecting) request = requestAnimationFrame(draw);
    });
    observer.observe(element);
    return () => { observer.disconnect(); cancelAnimationFrame(request); };
  }, [active, ready, pointer]);

  const turning = active && ready;
  return (
    <div className="bottle">
      <Image src={bottlePoster(slug)} alt={name} fill priority={priority} sizes="(min-width:1024px) 340px, 60vw" draggable={false} className={turning ? 'invisible' : ''} />
      {turning ? <div ref={frame} aria-hidden="true" className="bottle-frames" style={{ backgroundImage: `url(${bottleSheet(slug)})`, backgroundSize: `${COLS * 100}% ${ROWS * 100}%` }} /> : null}
    </div>
  );
}

'use client';

import { useEffect, useRef } from 'react';
import Image from 'next/image';
import { BottleRenderer } from '@/lib/scent/bottle-renderer';
import { bottlePoster } from '@/lib/scent/hero';

type BottleTurntableProps = {
  slug: string;
  name: string;
  priority?: boolean;
  /** Consegna il disegnatore al palco, che ha l'unico ciclo di animazione. */
  onRenderer: (slug: string, renderer: BottleRenderer | null) => void;
};

export function BottleTurntable({ slug, name, priority = false, onRenderer }: BottleTurntableProps) {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const mirror = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const poster = root.current?.querySelector('img');
    if (!canvas.current || !mirror.current || !poster) return;
    const renderer = new BottleRenderer(slug, canvas.current, mirror.current, poster);
    onRenderer(slug, renderer);
    return () => { renderer.release(); onRenderer(slug, null); };
  }, [slug, onRenderer]);

  return (
    <div ref={root} className="bottle">
      <canvas ref={mirror} aria-hidden="true" className="bottle-mirror" />
      <Image src={bottlePoster(slug)} alt={name} fill priority={priority} sizes="(min-width:1024px) 400px, 60vw" draggable={false} />
      <canvas ref={canvas} aria-hidden="true" className="bottle-frames" />
    </div>
  );
}

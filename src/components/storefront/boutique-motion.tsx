'use client';

import { useEffect, useRef, type ReactNode } from 'react';

export function BoutiqueMotion({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
    const animations = new Map<Element, Animation>();
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        animations.get(entry.target)?.play();
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08 });
    root.current?.querySelectorAll('[data-reveal]').forEach(element => {
      // Ciò che si vede già resta com'è: farlo sparire per poi riapparire sarebbe un lampo.
      if (element.getBoundingClientRect().top < window.innerHeight) return;
      const animation = element.animate([
        { opacity: 0, transform: 'translateY(18px)' },
        { opacity: 1, transform: 'translateY(0)' }
      ], { duration: 650, easing: 'cubic-bezier(.2,.65,.3,1)', fill: 'backwards' });
      animation.pause();
      animations.set(element, animation);
      observer.observe(element);
    });
    return () => { observer.disconnect(); animations.forEach(animation => animation.cancel()); };
  }, []);
  return <div ref={root}>{children}</div>;
}

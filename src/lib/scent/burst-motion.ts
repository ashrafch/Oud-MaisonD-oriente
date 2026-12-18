// Moto degli ingredienti: ognuno insegue la propria posizione con un ritardo diverso,
// così escono dal vaporizzatore e vi rientrano in modo organico e interrompibile.

type Bit = { element: HTMLElement; x: number; y: number; depth: number; turn: number; lag: number; phase: number; spread: number };

export type BurstFrame = {
  delta: number;
  time: number;
  /** 0 = dentro il flacone, 1 = in posizione. */
  spread: number;
  /** Camera che attraversa gli ingredienti, 0–1. */
  push: number;
  pointer: [number, number];
};

export class BurstMotion {
  private bits: Bit[] = [];
  private width = 0;
  private height = 0;

  collect(root: HTMLElement) {
    this.bits = [...root.querySelectorAll<HTMLElement>('.scent-bit')].map((element, index) => {
      const read = (name: string) => parseFloat(element.style.getPropertyValue(name)) || 0;
      return { element, x: read('--x') / 100, y: read('--y') / 100, depth: read('--depth'), turn: read('--turn'), lag: 3.4 + ((index * 7) % 5) * 0.75, phase: index * 1.9, spread: 0 };
    });
    root.querySelectorAll<HTMLElement>('.scent-burst').forEach(burst => { burst.dataset.live = 'true'; });
  }

  resize(width: number, height: number) { this.width = width; this.height = height; }

  step({ delta, time, spread, push, pointer }: BurstFrame) {
    for (const bit of this.bits) {
      bit.spread += (spread - bit.spread) * (1 - Math.exp(-delta * bit.lag * (spread < bit.spread ? 3.2 : 1)));
      const out = bit.spread;
      const swirl = (1 - out) * 1.5 * (bit.x < 0 ? 1 : -1);
      const fly = 1 + push * (0.5 + bit.depth * 1.3);
      const px = bit.x * this.width * out * fly;
      const py = bit.y * this.height * out * fly - (1 - out) * this.height * 0.26;
      const x = px * Math.cos(swirl) - py * Math.sin(swirl) * 0.35 + pointer[0] * -46 * bit.depth;
      const y = py + px * Math.sin(swirl) * 0.2 + pointer[1] * 26 * bit.depth + Math.sin(time * 0.75 + bit.phase) * 9 * bit.depth;
      const turn = bit.turn + (1 - out) * 220 * Math.sign(bit.x || 1) + Math.sin(time * 0.5 + bit.phase) * 7;
      const scale = (0.06 + 0.94 * out) * (1 + push * bit.depth * 0.9);
      bit.element.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,0) rotate(${turn.toFixed(2)}deg) scale(${scale.toFixed(3)})`;
      bit.element.style.opacity = String(Math.min(1, Math.max(0, out * 2.4 - 0.2)) * (1 - push * 0.85));
    }
  }
}

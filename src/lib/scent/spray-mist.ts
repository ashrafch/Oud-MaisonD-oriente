import type { Rgb } from './atmosphere';

type Drop = { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; puff: boolean; turn: number };

export type Nozzle = {
  x: number;
  y: number;
  /** Direzione del getto in radianti: 0 verso destra, negativa verso l'alto. */
  angle: number;
  /** Altezza del flacone in pixel: il getto è sempre in proporzione. */
  scale: number;
};

const JET = 0.34;
const DROPS = 420;
const PUFFS = 40;
const random = (from: number, to: number) => from + Math.random() * (to - from);

/** Lo spruzzo: goccioline veloci che frenano nell'aria e lasciano una nuvola che sale e si dissolve. */
export class SprayMist {
  private drops: Drop[] = [];
  private jet = JET;
  private emitted = [0, 0];
  private ratio = 1;
  private sprite = document.createElement('canvas');
  private context: CanvasRenderingContext2D | null;
  private color = '';

  constructor(private canvas: HTMLCanvasElement) {
    this.context = canvas.getContext('2d');
    this.sprite.width = this.sprite.height = 128;
  }

  get jetting() { return this.jet < JET; }

  resize(width: number, height: number) {
    this.ratio = width > 900 ? 1 : Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(width * this.ratio);
    this.canvas.height = Math.round(height * this.ratio);
  }

  fire(mood: Rgb) {
    this.jet = 0;
    this.emitted = [0, 0];
    const [red, green, blue] = mood.map(channel => Math.round((channel * 0.35 + 0.65) * 255));
    this.color = `rgb(${red},${green},${blue})`;
    const paint = this.sprite.getContext('2d');
    if (!paint) return;
    paint.clearRect(0, 0, 128, 128);
    const glow = paint.createRadialGradient(64, 64, 0, 64, 64, 64);
    glow.addColorStop(0, `rgba(${red},${green},${blue},.5)`);
    glow.addColorStop(0.4, `rgba(${red},${green},${blue},.2)`);
    glow.addColorStop(1, `rgba(${red},${green},${blue},0)`);
    paint.fillStyle = glow;
    paint.fillRect(0, 0, 128, 128);
  }

  private emit(nozzle: Nozzle, puff: boolean) {
    // La media di due valori casuali addensa il getto al centro del cono.
    const angle = nozzle.angle + (Math.random() + Math.random() - 1) * (puff ? 0.55 : 0.46);
    const speed = nozzle.scale * (puff ? random(0.25, 2.6) : random(1.2, 4.6));
    this.drops.push({
      x: nozzle.x, y: nozzle.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, age: 0, puff,
      life: puff ? random(1.5, 3) : random(0.5, 1.7), size: puff ? nozzle.scale * random(0.18, 0.5) : random(0.5, 1.5), turn: random(0, 6.28)
    });
  }

  step(delta: number, time: number, nozzle: Nozzle | null) {
    const { context, canvas, drops } = this;
    if (!context) return;
    if (this.jet < JET && nozzle) {
      this.jet = Math.min(JET, this.jet + delta);
      const progress = this.jet / JET;
      for (; this.emitted[0] < DROPS * progress; this.emitted[0]++) this.emit(nozzle, false);
      for (; this.emitted[1] < PUFFS * progress; this.emitted[1]++) this.emit(nozzle, true);
    }
    if (!drops.length) return;

    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    context.globalCompositeOperation = 'lighter';
    context.strokeStyle = this.color;
    context.lineCap = 'round';

    this.drops = drops.filter(drop => {
      drop.age += delta;
      if (drop.age >= drop.life) return false;
      const drag = Math.exp(-delta * (drop.puff ? 3.1 : 4.4));
      drop.vx = drop.vx * drag + Math.sin(time * 1.3 + drop.turn) * 9 * delta;
      drop.vy = drop.vy * drag + (drop.puff ? -16 : 26) * delta;
      drop.x += drop.vx * delta;
      drop.y += drop.vy * delta;
      const left = 1 - drop.age / drop.life;
      if (drop.puff) {
        const size = drop.size * (0.3 + 1.5 * (1 - Math.exp(-drop.age * 2.4)));
        context.globalAlpha = 0.13 * left * left * Math.min(1, drop.age * 14);
        context.drawImage(this.sprite, drop.x - size / 2, drop.y - size / 2, size, size);
      } else {
        // La scia corta segue la velocità: è la sfocatura di movimento della goccia.
        context.globalAlpha = 0.6 * left;
        context.lineWidth = drop.size;
        context.beginPath();
        context.moveTo(drop.x, drop.y);
        context.lineTo(drop.x - drop.vx * 0.014 - 0.1, drop.y - drop.vy * 0.014);
        context.stroke();
      }
      return true;
    });
    if (!this.drops.length) { context.setTransform(1, 0, 0, 1, 0, 0); context.clearRect(0, 0, canvas.width, canvas.height); }
  }
}

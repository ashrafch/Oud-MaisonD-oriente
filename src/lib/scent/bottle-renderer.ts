import { bottleSheet, HERO_FRAME_COUNT } from './hero';

const COLS = 9;
const CELL = { width: 480, height: 800 };

/** Disegna un flacone e il suo riflesso, fondendo i fotogrammi vicini così la rotazione non scatta. */
export class BottleRenderer {
  private sheet: ImageBitmap | null = null;
  private request: AbortController | null = null;
  private drawn = '';
  private readonly context: CanvasRenderingContext2D | null;
  private readonly mirrorContext: CanvasRenderingContext2D | null;

  constructor(
    private readonly slug: string,
    private readonly canvas: HTMLCanvasElement,
    private readonly mirror: HTMLCanvasElement,
    private readonly poster: HTMLImageElement
  ) {
    canvas.width = CELL.width;
    canvas.height = CELL.height;
    // Piccolissimo di proposito: ingrandito risulta sfocato, senza un filtro CSS da ricalcolare a ogni fotogramma.
    mirror.width = CELL.width / 8;
    mirror.height = CELL.height / 8;
    this.context = canvas.getContext('2d');
    this.mirrorContext = mirror.getContext('2d');
  }

  get visible() { return Boolean(this.sheet) || (this.poster.complete && this.poster.naturalWidth > 0); }

  load() {
    if (this.sheet || this.request) return;
    const request = new AbortController();
    this.request = request;
    // createImageBitmap decodifica fuori dal thread principale: nessuno scatto a caricamento finito.
    fetch(bottleSheet(this.slug), { signal: request.signal })
      .then(response => { if (!response.ok) throw new Error(String(response.status)); return response.blob(); })
      .then(createImageBitmap)
      .then(sheet => {
        if (request.signal.aborted) { sheet.close(); return; }
        this.sheet = sheet;
        this.drawn = '';
      })
      // Senza rotazione resta la foto del flacone, che è già visibile.
      .catch(() => undefined);
  }

  release() {
    this.request?.abort();
    this.request = null;
    this.sheet?.close();
    this.sheet = null;
    this.drawn = '';
  }

  /** turn 0–1, shade 0 = in luce / 1 = silhouette, sheen = posizione del riflesso che attraversa il vetro. */
  draw(turn: number, shade: number, sheen: number) {
    const { context, mirrorContext, canvas, mirror } = this;
    if (!context || !mirrorContext || !this.visible) return;
    const position = Math.min(1, Math.max(0, turn)) * (HERO_FRAME_COUNT - 1);
    const key = `${this.sheet ? position.toFixed(2) : 'poster'}|${shade.toFixed(2)}|${sheen.toFixed(2)}`;
    if (key === this.drawn) return;
    this.drawn = key;

    const { width, height } = canvas;
    context.globalCompositeOperation = 'source-over';
    context.globalAlpha = 1;
    context.clearRect(0, 0, width, height);
    if (this.sheet) {
      const first = Math.floor(position);
      // Dissolvenza breve: una lunga sdoppierebbe le scritte sull'etichetta.
      const blend = Math.min(1, Math.max(0, (position - first - 0.36) / 0.28));
      this.cell(context, this.sheet, first);
      if (blend > 0 && first < HERO_FRAME_COUNT - 1) {
        context.globalAlpha = blend;
        this.cell(context, this.sheet, first + 1);
        context.globalAlpha = 1;
      }
    } else {
      context.drawImage(this.poster, 0, 0, width, height);
    }

    // Luce e ombra solo sui pixel del flacone.
    context.globalCompositeOperation = 'source-atop';
    const x = sheen * width;
    const light = context.createLinearGradient(x - 110, 0, x + 110, 70);
    light.addColorStop(0, 'rgba(255,240,214,0)');
    light.addColorStop(0.5, 'rgba(255,240,214,.2)');
    light.addColorStop(1, 'rgba(255,240,214,0)');
    context.fillStyle = light;
    context.fillRect(0, 0, width, height);
    if (shade > 0.01) {
      context.fillStyle = `rgba(16,4,3,${shade})`;
      context.fillRect(0, 0, width, height);
    }

    mirrorContext.setTransform(1, 0, 0, -1, 0, mirror.height);
    mirrorContext.clearRect(0, 0, mirror.width, mirror.height);
    mirrorContext.drawImage(canvas, 0, 0, mirror.width, mirror.height);
    canvas.dataset.live = 'true';
  }

  private cell(context: CanvasRenderingContext2D, sheet: ImageBitmap, index: number) {
    context.drawImage(sheet, (index % COLS) * CELL.width, Math.floor(index / COLS) * CELL.height, CELL.width, CELL.height, 0, 0, CELL.width, CELL.height);
  }
}

import { bottleTurn } from './hero';

const CELL = { width: 480, height: 800 };
const FADE = 0.6;

const VERTEX = 'attribute vec2 p;varying vec2 uv;void main(){uv=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
// Metà alta del video = colore, metà bassa = trasparenza.
const FRAGMENT = `precision mediump float;varying vec2 uv;uniform sampler2D frame;
void main(){float a=smoothstep(.04,.96,texture2D(frame,vec2(uv.x,.5+uv.y*.5)).r);gl_FragColor=vec4(texture2D(frame,vec2(uv.x,uv.y*.5)).rgb*a,a);}`;

type Cutout = (video: HTMLVideoElement) => HTMLCanvasElement | null;
let sharedCutout: Cutout | null | undefined;

// Un solo contesto WebGL per tutti i flaconi: i browser ne concedono pochi.
function createCutout(): Cutout | null {
  const canvas = document.createElement('canvas');
  canvas.width = CELL.width;
  canvas.height = CELL.height;
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const) gl.texParameteri(gl.TEXTURE_2D, name, value);
  return video => {
    if (gl.isContextLost()) return null;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return canvas;
  };
}

/** Disegna un flacone e il suo riflesso. La rotazione è un video continuo che scorre da solo. */
export class BottleRenderer {
  private video: HTMLVideoElement | null = null;
  private running = false;
  private mixed = 0;
  private last = 0;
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

  get visible() { return this.poster.complete && this.poster.naturalWidth > 0; }

  play() {
    if (this.running) return;
    this.running = true;
    if (!this.video) {
      const video = document.createElement('video');
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.preload = 'auto';
      video.src = bottleTurn(this.slug);
      this.video = video;
    }
    // Se il browser nega l'avvio (risparmio energetico) resta la foto del flacone.
    this.video.play().catch(() => undefined);
  }

  pause() {
    if (!this.running) return;
    this.running = false;
    this.video?.pause();
  }

  release() {
    this.pause();
    if (this.video) { this.video.removeAttribute('src'); this.video.load(); }
    this.video = null;
    this.mixed = 0;
    this.drawn = '';
  }

  /** shade 0 = in luce / 1 = silhouette, sheen = posizione del riflesso che attraversa il vetro. */
  draw(shade: number, sheen: number) {
    const { context, mirrorContext, canvas, mirror, video } = this;
    if (!context || !mirrorContext || !this.visible) return;
    const now = performance.now();
    const turning = video && video.readyState >= 2 && (video.currentTime > 0 || this.mixed > 0);
    if (turning) this.mixed = Math.min(1, this.mixed + Math.min(0.05, (now - this.last) / 1000) / FADE);
    this.last = now;
    const key = `${turning ? `${video.currentTime}|${this.mixed}` : 'poster'}|${shade.toFixed(2)}|${sheen.toFixed(3)}`;
    if (key === this.drawn) return;
    this.drawn = key;

    const { width, height } = canvas;
    sharedCutout ??= turning ? createCutout() : undefined;
    const frame = turning && sharedCutout ? sharedCutout(video) : null;
    context.globalCompositeOperation = 'source-over';
    context.globalAlpha = 1;
    context.clearRect(0, 0, width, height);
    if (!frame || this.mixed < 1) context.drawImage(this.poster, 0, 0, width, height);
    if (frame) {
      context.globalAlpha = this.mixed;
      context.drawImage(frame, 0, 0);
      context.globalAlpha = 1;
    }

    // Luce e ombra solo sui pixel del flacone.
    context.globalCompositeOperation = 'source-atop';
    const x = sheen * width;
    const light = context.createLinearGradient(x - 130, 0, x + 130, 80);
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
}

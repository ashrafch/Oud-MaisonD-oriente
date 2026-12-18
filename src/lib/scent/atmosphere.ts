// Luce volumetrica, fumo e pulviscolo in un solo shader a tutto schermo.
// Gira a risoluzione ridotta: è tutto sfocato per natura, quindi la differenza non si vede.

export type Rgb = [number, number, number];

export type AtmosphereFrame = {
  time: number;
  /** 0 = palco al buio, 1 = luci accese. */
  light: number;
  /** Secondi dall'ultimo spruzzo. */
  sprayAge: number;
  /** Scorrimento laterale accumulato dal carosello. */
  flow: number;
  /** Uscita dalla scena con lo scorrimento, 0–1. */
  push: number;
  pointer: [number, number];
  mood: Rgb;
};

export type Atmosphere = {
  resize: (width: number, height: number) => void;
  render: (frame: AtmosphereFrame, delta: number) => void;
  dispose: () => void;
};

const VERTEX = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';

const FRAGMENT = `
precision highp float;
uniform vec2 uRes;
uniform float uTime, uLight, uSpray, uFlow, uPush;
uniform vec2 uPointer;
uniform vec3 uMood;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p){
  float v = 0., a = .5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= .5; }
  return v;
}
float dust(vec2 uv, float scale, float speed, float seed){
  vec2 p = uv * scale + vec2(uFlow * scale * .16, -uTime * speed) + seed;
  vec2 cell = floor(p), f = fract(p) - .5;
  float r = hash(cell + seed);
  vec2 at = (vec2(hash(cell + 3.1), hash(cell + 7.7)) - .5) * .6;
  float size = mix(.03, .11, hash(cell + 1.3));
  float blink = .45 + .55 * sin(uTime * (.5 + r) + r * 40.);
  return step(.72, r) * smoothstep(size, size * .25, length(f - at)) * blink;
}
void main(){
  vec2 uv = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  vec2 view = uv + uPointer * .025;
  vec3 warm = mix(uMood, vec3(1., .86, .66), .35);

  vec3 col = mix(vec3(.05, .014, .012), uMood * .2 + vec3(.085, .016, .01), smoothstep(1.05, .0, length(view * vec2(.72, 1.) - vec2(0., .06))));

  vec2 d = view - vec2(-.5, .82);
  float angle = atan(d.x, -d.y) - .56 - uPointer.x * .07;
  float shafts = .62 + .38 * noise(vec2(angle * 26., uTime * .16));
  float beam = exp(-angle * angle * 17.) * shafts * smoothstep(1.7, .1, length(d));
  vec2 d2 = view - vec2(.72, .7);
  float angle2 = atan(d2.x, -d2.y) + .78;
  float beam2 = exp(-angle2 * angle2 * 30.) * smoothstep(1.5, .1, length(d2)) * .45;

  vec2 s = view * vec2(1.5, 2.1) + vec2(uFlow * .42, -uTime * .045);
  float warp = fbm(s * .9 + vec2(uTime * .03, 0.));
  float n = fbm(s + 1.5 * warp + vec2(0., uTime * .02));
  float low = smoothstep(.22, -.5, view.y);
  float smoke = smoothstep(.42, .95, n) * (.28 + low * .95);

  vec2 nozzle = view - vec2(0., .2);
  float reach = length(nozzle * vec2(.8, 1.));
  float front = 1. - exp(-uSpray * 1.5);
  float spray = exp(-pow((reach - front * .95) * 3.4, 2.)) * exp(-uSpray * 1.15) * smoothstep(.25, .8, n + .12);
  float core = exp(-reach * 5.) * exp(-uSpray * 3.2);

  float floorY = view.y + .37;
  float pool = exp(-(view.x * view.x * 3.4 + floorY * floorY * 46.));

  col += warm * beam * (.34 + smoke * .75);
  col += uMood * beam2 * .5;
  col += mix(uMood, warm, n) * smoke * .3;
  col += warm * (spray * .6 + core * .4);
  col += warm * pool * .42;
  col += warm * (dust(view, 5., .05, 2.) * .22 + dust(view, 10., .09, 9.) * .34 + dust(view, 19., .12, 17.) * .4) * (.25 + beam * 1.6);

  col *= uLight * (1. - uPush * .55);
  col *= 1. - smoothstep(.45, 1.25, length(uv * vec2(.72, 1.))) * .75;
  col = 1. - exp(-col * 1.35);
  col += (hash(gl_FragCoord.xy + fract(uTime) * 61.) - .5) * .022;
  gl_FragColor = vec4(col, 1.);
}`;

const UNIFORMS = ['uRes', 'uTime', 'uLight', 'uSpray', 'uFlow', 'uPush', 'uPointer', 'uMood'] as const;

export function hexToRgb(hex: string): Rgb {
  const value = parseInt(hex.slice(1), 16);
  return [(value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255];
}

/** Restituisce null senza WebGL: resta visibile lo sfondo CSS del palco. */
export function createAtmosphere(canvas: HTMLCanvasElement): Atmosphere | null {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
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
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error('Atmosfera non disponibile:', gl.getProgramInfoLog(program));
    return null;
  }
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
  const at = Object.fromEntries(UNIFORMS.map(name => [name, gl.getUniformLocation(program, name)])) as Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;

  let size = { width: 1, height: 1 };
  let quality = 0.6;
  let average = 1 / 60;
  let sampled = 0;
  const apply = () => {
    canvas.width = Math.max(1, Math.round(size.width * quality));
    canvas.height = Math.max(1, Math.round(size.height * quality));
    gl.viewport(0, 0, canvas.width, canvas.height);
  };

  return {
    resize(width, height) { size = { width, height }; apply(); },
    render(frame, delta) {
      // Se il dispositivo non regge i 50 fps si abbassa la risoluzione del fumo, mai la fluidità.
      average += (delta - average) * 0.05;
      if (++sampled > 60 && average > 1 / 50 && quality > 0.25) { quality *= 0.75; sampled = 0; apply(); }
      gl.uniform2f(at.uRes, canvas.width, canvas.height);
      gl.uniform1f(at.uTime, frame.time);
      gl.uniform1f(at.uLight, frame.light);
      gl.uniform1f(at.uSpray, frame.sprayAge);
      gl.uniform1f(at.uFlow, frame.flow);
      gl.uniform1f(at.uPush, frame.push);
      gl.uniform2f(at.uPointer, frame.pointer[0], frame.pointer[1]);
      gl.uniform3f(at.uMood, ...frame.mood);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() { gl.deleteBuffer(buffer); gl.deleteProgram(program); }
  };
}

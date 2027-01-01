import { useEffect, useRef } from "react";

// Full-viewport black textured background, rendered with one WebGL fragment
// shader on a fixed canvas behind the page. Monochrome by design (see
// AGENTS.md): a near-black → dim grey → near-black color list, mapped across a
// slowly drifting ribbon, with a still surface texture on top. The shape moves;
// the texture never flickers. Falls back to the plain CSS background if WebGL
// is unavailable, and renders a single still frame under reduced motion.

export type Surface = "clean" | "grain" | "dither" | "smoke" | "silk";

const SURFACES: Surface[] = ["clean", "grain", "dither", "smoke", "silk"];
const DEFAULT_SURFACE: Surface = "grain";

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;

uniform vec2 uRes;      // viewport size in device pixels
uniform vec2 uOffset;   // this canvas's bottom-left corner within the viewport
uniform float uTime;    // seconds
uniform float uDpr;     // device pixels per CSS pixel (after render scale)
uniform float uSurface; // 0 clean, 1 grain, 2 dither, 3 smoke, 4 silk

const float TAU = 6.28318530718;

// Color list, as grey levels (0-255 sRGB): near black -> charcoal -> near black.
// Interpolated in perceptual lightness (OKLab L for greys), not raw RGB.
float stopL(int i) {
  // Black on black: the brightest point is a deep charcoal, never grey.
  float v = 8.0;
  if (i == 1) v = 10.0;
  if (i == 2) v = 13.0;
  if (i == 3) v = 17.0;
  if (i == 4) v = 22.0;
  if (i == 5) v = 8.0;
  float lin = pow(v / 255.0, 2.2);
  return pow(lin, 1.0 / 3.0); // OKLab L of a grey
}

float palL(float pos) {
  float f = clamp(pos, 0.0, 1.0) * 5.0;
  float i = floor(min(f, 4.999));
  float a = stopL(int(i));
  float b = stopL(int(i) + 1);
  return mix(a, b, f - i);
}

vec3 fromL(float L) {
  float lin = L * L * L;
  float s = pow(max(lin, 0.0), 1.0 / 2.2);
  return vec3(s);
}

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  // Quintic fade: smooth first and second derivatives, so no lattice creases.
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

// 4 layers, each less than half as strong as the one before.
float fbm(vec2 p) {
  float s = 0.0;
  float amp = 0.5;
  // Rotate each layer so the noise grid never lines up into visible squares.
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    s += amp * vnoise(p);
    p = rot * p * 2.03 + vec2(17.3, 9.1);
    amp *= 0.45;
  }
  return s;
}

float bayer2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }
float bayer8(vec2 a) { return bayer4(0.5 * a) * 0.25 + bayer2(a); }

// Only the two broadest layers of fbm, scaled to the same average. Used to bend
// space: with no fine detail in the bend, the clouds flow instead of boiling.
float broad(vec2 p) {
  vec2 p2 = mat2(0.8, 0.6, -0.6, 0.8) * p * 2.03 + vec2(17.3, 9.1);
  return 0.6 * vnoise(p) + 0.27 * vnoise(p2);
}

// Ribbon centre line: one big wave plus one smaller, faster wave.
// One big wave passes in ~16s.
float centre(float x, float t) {
  float ph = t * TAU / 16.0;
  return -0.12
    + 0.13 * sin(x * 1.5 + ph)
    + 0.035 * sin(x * 4.2 - ph * 1.7 + 1.3);
}

// The shape, as one number per point: its place in the color list.
// p is in units of viewport height, origin at the centre.
float shapePos(vec2 p, float t, float yOffset) {
  float w = 0.2; // half of ~40% of the screen height
  float d = (p.y - centre(p.x, t) - yOffset) / w;
  return clamp(d * 0.5 + 0.5, 0.0, 1.0);
}

// The smoke field as a 0-255 grey. The form comes from depth rather than
// brightness: deep black pockets, charcoal cloud bodies, and a lit edge on top
// of each lump (light from above), so it never reads as a grey haze.
// jitter shifts the cloud density per pixel (used by the grain surface).
float smokeGrey(vec2 p, float t, float jitter) {
  float lump = broad(vec2(p.x * 2.0, t * 0.04));
  // A current that curls as it drifts, so paths bend rather than slide straight.
  vec2 q = p * 2.2 + vec2(t * 0.13, 0.0);
  q += 0.32 * vec2(sin(p.y * 2.1 + t * 0.31), cos(p.x * 1.8 - t * 0.26));
  vec2 w = vec2(
    broad(q * 0.9 + vec2(0.0, t * 0.16)),
    broad(q * 0.9 + vec2(5.2 - t * 0.13, 1.3))
  );
  vec2 qw = q + 1.9 * w;
  float dens = fbm(qw) + jitter;
  // The page scrolls through the field, so repeat the ribbon every two
  // viewport heights (the wrap falls where the band is already zero).
  float py = mod(p.y + 1.0, 2.0) - 1.0;
  float band = 1.0 - abs(py - centre(p.x, t) * 0.6 - (lump - 0.5) * 0.3) / 0.6;
  band = clamp(band, 0.0, 1.0);
  float cloud = smoothstep(0.34, 0.62, dens) * (0.5 + 0.5 * band);
  float dUp = fbm(qw + vec2(0.0, 0.05)) + jitter;
  float lit = clamp((dens - dUp) * 7.0 + 0.45, 0.0, 1.0);
  float wisp = (broad(qw * 7.0 + 7.0) - 0.5) * 9.0 * cloud;
  return mix(3.0, 24.0, cloud) + cloud * lit * lit * 40.0 + wisp;
}

float greyToL(float g) {
  return pow(pow(max(g, 0.0) / 255.0, 2.2), 1.0 / 3.0);
}

void main() {
  vec2 frag = gl_FragCoord.xy + uOffset;
  vec2 p = (frag - 0.5 * uRes) / uRes.y;
  float t = uTime;
  float L;

  if (uSurface > 3.5) {
    // Silk: wide waves bent by smooth noise, treated as height, lit from above.
    float warp = fbm(p * 1.4 + vec2(t * 0.015, 0.0));
    float base = shapePos(p, t, 0.0);
    float e = 1.5 / uRes.y;
    float h0 = sin((p.y - centre(p.x, t)) * 9.0 + p.x * 1.5 + warp * 5.0);
    float h1 = sin((p.y + e - centre(p.x, t)) * 9.0 + p.x * 1.5 + warp * 5.0);
    float slope = (h1 - h0) / e;
    float light = clamp(0.5 + slope * 0.006, 0.0, 1.0);
    float pos = base + h0 * 0.05;
    L = palL(pos);
    L *= mix(0.82, 1.18, light);
    L += smoothstep(0.55, 1.0, light) * 0.035; // faint grey shine, carries into the black
  } else if (uSurface > 2.5) {
    // Smoke: one soft cloud, kept dark (see smokeGrey).
    L = greyToL(smokeGrey(p, t, 0.0));
  } else if (uSurface > 1.5) {
    // Dither: 4.5px cells, each one solid color from the list (8x8 Bayer).
    float cell = 4.5 * uDpr;
    vec2 c = floor(frag / cell);
    vec2 cp = ((c + 0.5) * cell - 0.5 * uRes) / uRes.y;
    float f = shapePos(cp, t, 0.0) * 5.0;
    float i = floor(min(f, 4.999));
    float pick = (f - i) > bayer8(c) ? i + 1.0 : i;
    L = stopL(int(pick));
  } else if (uSurface > 0.5) {
    // Grain: the same smoke, but fine static 1.5px noise shifts each pixel's
    // place in the cloud, so the shading scatters into speckle instead of a
    // smooth blend. Never a grey noise layer on top; it never flickers.
    vec2 gc = floor(frag / (1.5 * uDpr));
    float n = hash(gc) - 0.5;
    L = greyToL(smokeGrey(p, t, n * 0.16));
  } else {
    // Clean: no visible texture.
    L = palL(shapePos(p, t, 0.0));
  }

  // Faint static grain everywhere so the black itself reads as textured and
  // the dark parts never band into stripes.
  vec2 g2 = floor(frag / (1.0 * uDpr));
  float base = uSurface > 0.5 && uSurface < 1.5 ? 0.012 : 0.006;
  L += (hash(g2 + 17.0) - 0.5) * base;

  gl_FragColor = vec4(fromL(L), 1.0);
}
`;

function surfaceFromUrl(): Surface {
  try {
    const v = new URLSearchParams(window.location.search).get("bg");
    if (v && (SURFACES as string[]).includes(v)) return v as Surface;
  } catch {
    // ignore
  }
  return DEFAULT_SURFACE;
}

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(s);
    gl.deleteShader(s);
    throw new Error(log ?? "shader compile failed");
  }
  return s;
}

// region picks what the canvas covers. "page" is the fixed full-viewport
// background. "inset" fills its positioned parent (the nav) and draws exactly
// the pixels the page background has at that spot, on the same clock, so it
// hides content scrolling underneath without any visible seam.
export default function TexturedBackground({
  surface,
  region = "page",
}: {
  surface?: Surface;
  region?: "page" | "inset";
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", {
      antialias: false,
      alpha: false,
      powerPreference: "low-power",
      preserveDrawingBuffer: false,
    });
    if (!gl) return; // CSS background stays as the fallback

    const kind = surface ?? surfaceFromUrl();
    const surfaceIndex = SURFACES.indexOf(kind);
    // Smooth surfaces don't need full-resolution pixels; grain and dither do.
    const renderScale = kind === "smoke" || kind === "silk" ? 0.5 : 1;

    let program: WebGLProgram;
    try {
      program = gl.createProgram()!;
      gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT));
      gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program) ?? "link failed");
      }
    } catch (err) {
      console.warn("[TexturedBackground] disabled:", err);
      canvas.style.opacity = "0";
      return;
    }
    gl.useProgram(program);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    const aPos = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, "uRes");
    const uOffset = gl.getUniformLocation(program, "uOffset");
    const uTime = gl.getUniformLocation(program, "uTime");
    const uDpr = gl.getUniformLocation(program, "uDpr");
    const uSurface = gl.getUniformLocation(program, "uSurface");
    gl.uniform1f(uSurface, surfaceIndex);

    // Reduced motion gets the same drift, slowed down, not a still frame.
    const speed = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 0.75
      : 1;

    let dpr = 1;
    let baseX = 0;
    let baseY = 0;
    // The field is pinned to the document, not the viewport: scrolling moves
    // it with the content. Every canvas reads the same scrollY, so the nav and
    // menu canvases still match the page canvas pixel for pixel.
    const setOffset = () => {
      gl.uniform2f(uOffset, baseX, baseY - Math.round(window.scrollY * dpr));
    };
    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2) * renderScale;
      const vw = Math.round(window.innerWidth * dpr);
      const vh = Math.round(window.innerHeight * dpr);
      const r = canvas.getBoundingClientRect();
      const w = Math.max(1, Math.round(r.width * dpr));
      const h = Math.max(1, Math.round(r.height * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(uRes, vw, vh);
      // WebGL's origin is bottom-left; round so grain cells line up exactly.
      baseX = Math.round(r.left * dpr);
      baseY = vh - Math.round(r.bottom * dpr);
      setOffset();
      gl.uniform1f(uDpr, dpr);
    };

    const draw = (now: number) => {
      // Absolute clock, not time since mount. Every canvas gets the same
      // timestamp within a frame, so page and nav always show the same instant.
      gl.uniform1f(uTime, (now / 1000) * speed);
      setOffset();
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    resize();
    draw(performance.now());
    canvas.style.opacity = "1";

    let raf = 0;
    // If the GPU drops the context, hide the canvas so the plain CSS black
    // shows instead of a blank (white) surface.
    const onLost = (e: Event) => {
      e.preventDefault();
      cancelAnimationFrame(raf);
      canvas.style.opacity = "0";
    };
    canvas.addEventListener("webglcontextlost", onLost);
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      draw(now);
    };
    raf = requestAnimationFrame(loop);

    const onResize = () => {
      resize();
      draw(performance.now());
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.style.opacity = "0";
      // Free GL resources but keep the context: a canvas only ever has one, so
      // losing it would break a remount (e.g. React StrictMode in dev).
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
    };
  }, [surface, region]);

  return (
    <canvas
      ref={canvasRef}
      className={region === "page" ? "textured-bg" : "textured-bg textured-bg--inset"}
      aria-hidden="true"
    />
  );
}

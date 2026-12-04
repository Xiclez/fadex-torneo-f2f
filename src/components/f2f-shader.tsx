"use client";

import { useEffect, useRef } from "react";

/**
 * Fondo del hero: dos "decks" de ondas espejeadas que chocan en una costura central (cara a cara).
 * WebGL puro (sin three.js): un solo fragment shader. Pausa fuera de pantalla / pestaña oculta,
 * dpr ≤ 1.5, y con prefers-reduced-motion dibuja un solo cuadro. Sin WebGL queda el degradado CSS.
 */

const FRAG = /* glsl */ `
precision mediump float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uPointer;

const vec3 PURPLE = vec3(0.541, 0.169, 1.0);
const vec3 CYAN = vec3(0.0, 0.831, 1.0);
const vec3 MAGENTA = vec3(1.0, 0.0, 0.902);

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  float side = sign(uv.x);
  float x = abs(uv.x);
  float t = uTime;
  // El centro "late": pulso tipo kick a 124 BPM.
  float beat = pow(1.0 - fract(t * 124.0 / 60.0), 6.0);
  vec3 col = vec3(0.0);

  for (int i = 0; i < 7; i++) {
    float fi = float(i);
    float y0 = (fi - 3.0) * 0.085 + uPointer.y * 0.03;
    // cada lado tiene su propia fase: dos DJs, dos ritmos que se encuentran al centro
    float ph = fi * 1.7 + side * 1.3;
    float env = smoothstep(1.25, 0.05, x) * smoothstep(0.0, 0.22, x); // las dos ondas se funden en la costura
    float amp = (0.022 + 0.03 * beat * (1.0 - x)) * env;
    float w = sin(x * 12.0 - t * (1.1 + fi * 0.13) + ph) * amp
            + sin(x * 33.0 + t * 2.3 + ph * 2.0) * amp * 0.35;
    float d = abs(uv.y - y0 - w);
    float line = 0.0016 / (d + 0.0016) * smoothstep(1.4, 0.15, x);
    vec3 c = mix(PURPLE, CYAN, fi / 6.0);
    if (i == 3) c = mix(c, MAGENTA, 0.35);
    col += c * line * 0.55;
  }

  // costura central (el "F2F")
  float seam = exp(-x * 38.0) * (0.22 + 0.5 * beat);
  col += mix(PURPLE, CYAN, 0.5 + 0.5 * sin(t * 0.7)) * seam;

  // halo púrpura muy bajo + viñeta
  col += PURPLE * 0.09 * exp(-dot(uv, uv) * 2.2);
  col *= smoothstep(1.6, 0.25, length(uv * vec2(0.8, 1.2)));

  gl_FragColor = vec4(col, 1.0);
}`;

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

export function F2FShader({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(prog, "uRes");
    const uTime = gl.getUniformLocation(prog, "uTime");
    const uPointer = gl.getUniformLocation(prog, "uPointer");

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 768 ? 1 : 1.5);
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

    const resize = () => {
      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
    };
    resize();
    const ro = new ResizeObserver(() => {
      resize();
      if (reduced) draw(8);
    });
    ro.observe(canvas);

    const draw = (time: number) => {
      pointer.x += (pointer.tx - pointer.x) * 0.05;
      pointer.y += (pointer.ty - pointer.y) * 0.05;
      gl.uniform1f(uTime, time);
      gl.uniform2f(uPointer, pointer.x, pointer.y);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    let raf = 0;
    let visible = true;
    const start = performance.now();
    const loop = () => {
      draw((performance.now() - start) / 1000);
      raf = requestAnimationFrame(loop);
    };
    const play = () => {
      if (!raf && visible && !document.hidden && !reduced) raf = requestAnimationFrame(loop);
    };
    const pause = () => {
      cancelAnimationFrame(raf);
      raf = 0;
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) play();
      else pause();
    });
    io.observe(canvas);
    const onVis = () => (document.hidden ? pause() : play());
    document.addEventListener("visibilitychange", onVis);
    const onMove = (e: PointerEvent) => {
      pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
      pointer.ty = -(e.clientY / window.innerHeight - 0.5) * 2;
    };
    window.addEventListener("pointermove", onMove, { passive: true });

    if (reduced) draw(8);
    else play();
    canvas.dataset.ready = "1";

    return () => {
      pause();
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className={`opacity-0 transition-opacity duration-1000 data-[ready=1]:opacity-100 ${className}`} />;
}

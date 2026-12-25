'use client';

import { useEffect, useRef } from 'react';

const VERT = `attribute vec2 a;void main(){gl_Position=vec4(a,0.0,1.0);}`;

/* FBM + domain warping: the sand material for the hero, lit from the top-left. */
const FRAG = `
precision mediump float;
uniform vec2 u_res;
uniform float u_time;
uniform float u_intensity;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

float noise(vec2 p){
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm(vec2 p){
  float v = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 5; i++) {
    v += amp * noise(p);
    p *= 2.02;
    amp *= 0.5;
  }
  return v;
}

void main(){
  vec2 uv = gl_FragCoord.xy / u_res.xy;
  vec2 p = uv * vec2(2.6, 1.7);

  // domain warping
  float w1 = fbm(p + vec2(u_time * 0.012, 0.0));
  float w2 = fbm(p + vec2(4.2, 1.7) - u_time * 0.009);
  vec2 warped = p + vec2(w1, w2) * 1.35;
  float grain = fbm(warped * 2.4);
  float turbulence = fbm(warped + grain * 1.1);

  // palette: deep navy base, electric blue, royal violet, a pink edge
  vec3 deep   = vec3(0.055, 0.086, 0.271);
  vec3 blue   = vec3(0.141, 0.294, 0.878);
  vec3 violet = vec3(0.463, 0.337, 0.851);
  vec3 pink   = vec3(0.898, 0.627, 0.776);

  float band = clamp(uv.x * 0.55 + (1.0 - uv.y) * 0.45, 0.0, 1.0);
  vec3 col = mix(deep, blue, smoothstep(0.05, 0.72, band));
  col = mix(col, violet, smoothstep(0.45, 0.95, band + turbulence * 0.28));
  col = mix(col, pink, smoothstep(0.86, 1.0, uv.x * 0.7 + turbulence * 0.34) * 0.55);

  // directional light from the top-left plus fine grain
  float light = smoothstep(1.15, -0.25, uv.x * 0.7 + uv.y * 0.9);
  col += (turbulence - 0.5) * 0.22;
  col *= 0.82 + light * 0.42;
  col = mix(col, vec3(0.031, 0.031, 0.051), 0.28 + (1.0 - light) * 0.24);

  gl_FragColor = vec4(col, u_intensity);
}`;

export function SandCanvas({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let raf = 0;
    let disposed = false;
    let start = 0;

    const boot = () => {
      if (disposed) return;
      // a hidden canvas needs no GPU context: in Christmas mode the sand grain
      // is painted in CSS, so nothing here should ask for WebGL at all
      let xmas = false;
      try {
        xmas = localStorage.getItem('kewex:xmas') === '1';
      } catch {
        /* ignore */
      }
      if (xmas || document.documentElement.hasAttribute('data-xmas')) return;
      if (getComputedStyle(canvas).display === 'none') return;
      const gl = canvas.getContext('webgl', { antialias: false, alpha: true, powerPreference: 'low-power' });
      if (!gl) return;

      const compile = (type: number, src: string) => {
        const shader = gl.createShader(type);
        if (!shader) return null;
        gl.shaderSource(shader, src);
        gl.compileShader(shader);
        return gl.getShaderParameter(shader, gl.COMPILE_STATUS) ? shader : null;
      };

      const vs = compile(gl.VERTEX_SHADER, VERT);
      const fs = compile(gl.FRAGMENT_SHADER, FRAG);
      if (!vs || !fs) return;
      const program = gl.createProgram();
      if (!program) return;
      gl.attachShader(program, vs);
      gl.attachShader(program, fs);
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
      gl.useProgram(program);

      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(program, 'a');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

      const uRes = gl.getUniformLocation(program, 'u_res');
      const uTime = gl.getUniformLocation(program, 'u_time');
      const uIntensity = gl.getUniformLocation(program, 'u_intensity');

      const dpr = Math.min(window.devicePixelRatio || 1, 1.15);
      const resize = () => {
        const rect = canvas.getBoundingClientRect();
        canvas.width = Math.max(1, Math.round(rect.width * dpr));
        canvas.height = Math.max(1, Math.round(rect.height * dpr));
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(uRes, canvas.width, canvas.height);
      };
      resize();
      const onResize = () => resize();
      window.addEventListener('resize', onResize);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.uniform1f(uIntensity, 0.92);

      const draw = (t: number) => {
        gl.uniform1f(uTime, t);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };

      draw(0);
      if (reduce) {
        // one static frame only
        return () => {
          window.removeEventListener('resize', onResize);
        };
      }

      // 30fps is invisible on a slow drifting grain and halves the cost of a
      // full-screen fragment shader on a weak phone
      let lastDraw = 0;
      const loop = (now: number) => {
        if (!start) start = now;
        if (now - lastDraw >= 32) {
          lastDraw = now;
          draw((now - start) / 1000);
        }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);

      const onVisibility = () => {
        if (document.hidden) {
          cancelAnimationFrame(raf);
        } else {
          raf = requestAnimationFrame(loop);
        }
      };
      document.addEventListener('visibilitychange', onVisibility);

      return () => {
        document.removeEventListener('visibilitychange', onVisibility);
        window.removeEventListener('resize', onResize);
        cancelAnimationFrame(raf);
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      };
    };

    // never compete with the first paint
    let cleanup: (() => void) | undefined;
    const idle = window.requestIdleCallback
      ? window.requestIdleCallback(() => {
          cleanup = boot();
        }, { timeout: 1500 })
      : window.setTimeout(() => {
          cleanup = boot();
        }, 350);

    return () => {
      disposed = true;
      if (window.cancelIdleCallback && typeof idle === 'number') window.cancelIdleCallback(idle);
      cleanup?.();
    };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className={className} />;
}

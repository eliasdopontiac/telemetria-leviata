import React, { useEffect, useRef } from 'react';

const VERT = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

// Shader escuro de superfície d'água naval com ondulação reativa ao cursor
const FRAG = `
precision mediump float;
varying vec2 v_uv;
uniform vec2 u_res;
uniform vec2 u_mouse;
uniform float u_time;
uniform float u_strength;

float waveField(vec2 p, float t) {
  float w = 0.0;
  w += sin(p.x * 2.4 + t * 0.55) * 0.45;
  w += sin(p.y * 3.1 - t * 0.42 + p.x * 1.1) * 0.35;
  w += sin((p.x - p.y) * 4.7 + t * 0.7) * 0.16;
  w += sin(length(p * 1.7) * 3.2 - t * 0.6) * 0.14;
  return w;
}

void main() {
  vec2 aspect = vec2(u_res.x / max(u_res.y, 1.0), 1.0);
  vec2 p = (v_uv - 0.5) * aspect * 2.0;
  vec2 m = (u_mouse - 0.5) * aspect * 2.0;

  float d = length(p - m);
  float ripple = sin(d * 18.0 - u_time * 3.6) * exp(-d * 2.4) * u_strength;

  float eps = 0.015;
  float h = waveField(p, u_time) + ripple;
  float hx = waveField(p + vec2(eps, 0.0), u_time) + sin(length(p + vec2(eps, 0.0) - m) * 18.0 - u_time * 3.6) * exp(-length(p + vec2(eps, 0.0) - m) * 2.4) * u_strength;
  float hy = waveField(p + vec2(0.0, eps), u_time) + sin(length(p + vec2(0.0, eps) - m) * 18.0 - u_time * 3.6) * exp(-length(p + vec2(0.0, eps) - m) * 2.4) * u_strength;

  vec3 n = normalize(vec3((h - hx) * 1.6, (h - hy) * 1.6, 1.0));
  vec3 lightBlue = normalize(vec3(0.45, 0.65, 0.6));
  vec3 lightWarm = normalize(vec3(-0.75, 0.25, 0.55));
  vec3 viewDir = vec3(0.0, 0.0, 1.0);

  float specBlue = pow(max(dot(reflect(-lightBlue, n), viewDir), 0.0), 18.0);
  float specWarm = pow(max(dot(reflect(-lightWarm, n), viewDir), 0.0), 26.0);
  float diff = clamp(dot(n, lightBlue) * 0.5 + 0.5, 0.0, 1.0);

  vec3 base = vec3(0.016, 0.043, 0.102);  // #040b1a
  vec3 royal = vec3(0.008, 0.306, 0.843); // #024ed7
  vec3 sky = vec3(0.247, 0.690, 0.996);   // #3fb0fe
  vec3 amber = vec3(1.0, 0.404, 0.020);   // #ff6705

  // Concentra o reflexo d'água no lado direito/superior para manter o texto à esquerda limpo
  float maskRight = smoothstep(-0.65, 1.05, p.x * 0.75 + p.y * 0.35);
  float fadeBottom = smoothstep(0.0, 0.35, v_uv.y);

  vec3 col = base;
  col += royal * (diff * 0.42 + specBlue * 0.78) * maskRight;
  col += sky * (specBlue * 0.36) * maskRight;
  col += amber * (specWarm * 0.28) * maskRight;
  col += mix(royal, sky, 0.35) * exp(-d * 2.5) * 0.26 * u_strength;
  col = mix(base, col, fadeBottom);

  gl_FragColor = vec4(col, 1.0);
}
`;

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
}

export function WaterCanvas() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return;

    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, 'u_res');
    const uMouse = gl.getUniformLocation(prog, 'u_mouse');
    const uTime = gl.getUniformLocation(prog, 'u_time');
    const uStrength = gl.getUniformLocation(prog, 'u_strength');

    const target = { x: 0.72, y: 0.56, strength: 0.25 };
    const cur = { x: 0.72, y: 0.56, strength: 0.25 };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.floor(canvas.clientWidth * dpr);
      const h = Math.floor(canvas.clientHeight * dpr);
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };
    resize();

    const onMove = (e) => {
      const rect = canvas.getBoundingClientRect();
      target.x = (e.clientX - rect.left) / Math.max(rect.width, 1);
      target.y = 1.0 - (e.clientY - rect.top) / Math.max(rect.height, 1);
      target.strength = 0.85;
    };
    const onLeave = () => {
      target.strength = 0.2;
    };

    window.addEventListener('resize', resize);
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);

    let rafId;
    const start = performance.now();
    const render = (now) => {
      cur.x += (target.x - cur.x) * 0.06;
      cur.y += (target.y - cur.y) * 0.06;
      cur.strength += (target.strength - cur.strength) * 0.04;
      target.strength = Math.max(0.18, target.strength * 0.992);

      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform2f(uMouse, cur.x, cur.y);
      gl.uniform1f(uTime, (now - start) * 0.001);
      gl.uniform1f(uStrength, cur.strength);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      rafId = requestAnimationFrame(render);
    };
    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}

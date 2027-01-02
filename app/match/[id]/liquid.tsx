"use client";
import { useEffect, useRef } from "react";

const SHAPE = "#version 300 es\nin vec2 at; void main() { gl_Position = vec4(at, 0., 1.); }";
/** A drop of mercury: its edge wobbles and bands of light flow over it. The middle stays bright, so the dark icon is always easy to read. */
const METAL = `#version 300 es
precision highp float;
uniform float time, stir, done, size;
out vec4 color;
float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float band(float s) { return mix(.1, 1., smoothstep(.12, .78, .5 + .5 * sin(s))); }
void main() {
  vec2 p = (gl_FragCoord.xy / size * 2. - 1.) * 1.19;
  float angle = atan(p.y, p.x), wave = .018 + .03 * stir;
  float edge = .96 + wave * (sin(angle * 3. + time * 1.3) + .7 * sin(angle * 5. - time * 1.9) - .6);
  float r = length(p) / edge, z = sqrt(max(0., 1. - r * r));
  vec2 bend = p / (.45 + z);
  float flow = noise(bend * 1.5 + vec2(time * .35, -time * .5)) + .5 * noise(bend * 3.1 - time * .4);
  float s = bend.y * 2.6 + bend.x * 1.5 + flow * (4.2 + stir * 1.6) + time * .5;
  vec3 metal = vec3(band(s - .1), band(s), band(s + .13)) * vec3(.96, .98, 1.);
  float calm = 1. - smoothstep(.5, .84, r);
  metal = mix(metal, vec3(.8, .84, .9) + .16 * metal, calm * .9);
  metal += .55 * smoothstep(.3, 0., length(p - vec2(-.42, .52)));
  metal = mix(metal, vec3(.9, .94, 1.), .6 * smoothstep(.9, 1., r));
  metal = mix(metal, metal * vec3(.3, 1., .68), done);
  float shape = 1. - smoothstep(1. - 3. / size, 1. + 1.5 / size, r);
  color = vec4(min(metal, 1.) * shape, shape);
}`;

/** The surface of the download button. It flows slowly, faster when pointed at, and turns green when the download starts. Without WebGL the CSS chrome shows. */
export function Liquid() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = canvas.current, button = c?.parentElement;
    const gl = c?.getContext("webgl2", { alpha: true, antialias: false, powerPreference: "low-power" });
    if (!c || !button || !gl) return;
    const program = gl.createProgram();
    for (const [type, text] of [[gl.VERTEX_SHADER, SHAPE], [gl.FRAGMENT_SHADER, METAL]] as const) {
      const shader = gl.createShader(type);
      if (!shader) return;
      gl.shaderSource(shader, text); gl.compileShader(shader); gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, "at");
    gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    const [time, stir, done, size] = ["time", "stir", "done", "size"].map((name) => gl.getUniformLocation(program, name));
    c.width = c.height = Math.round(52 * Math.min(3, devicePixelRatio || 1));
    gl.viewport(0, 0, c.width, c.height); gl.uniform1f(size, c.width);

    const still = matchMedia("(prefers-reduced-motion: reduce)");
    let next = 0, last = 0, clock = 4, energy = 0, green = 0;
    const draw = (now: number) => {
      next = requestAnimationFrame(draw);
      // About 30 pictures a second are enough, and none while the remote is hidden.
      if (now - last < 30 || c.checkVisibility?.({ opacityProperty: true }) === false) return;
      const step = Math.min(.1, (now - last) / 1000), saved = button.dataset.saved === "true";
      last = now;
      const ease = (from: number, to: number) => still.matches ? to : from + (to - from) * Math.min(1, step * 5);
      energy = ease(energy, still.matches ? 0 : saved ? 1.4 : button.matches(":hover, :focus-visible") ? 1 : 0);
      green = ease(green, saved ? 1 : 0);
      if (!still.matches) clock += step * (.55 + energy * 1.5);
      gl.uniform1f(time, clock); gl.uniform1f(stir, energy); gl.uniform1f(done, green);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const lost = () => { cancelAnimationFrame(next); delete button.dataset.liquid; };
    c.addEventListener("webglcontextlost", lost);
    button.dataset.liquid = "true";
    next = requestAnimationFrame(draw);
    return () => { lost(); c.removeEventListener("webglcontextlost", lost); };
  }, []);
  return <canvas ref={canvas} aria-hidden="true" />;
}

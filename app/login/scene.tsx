"use client";
import { useEffect, useRef, useState } from "react";
import { LANDING, LOOP, STILL, pose, type Judoka } from "./throw";

const GI = {
  white: { near: "#ffffff", far: "#d9dde6", line: "#b9c0cd" },
  blue: { near: "#1f57b0", far: "#153f84", line: "#123670" },
};
const SKIN = "#7a4327";

const start = (d: string) => d.slice(1, d.indexOf("L")).split(" ");

function Fighter({ j, gi, part }: { j: Judoka; gi: keyof typeof GI; part: "back" | "front" }) {
  const c = GI[gi];
  const Limb = ({ d, end, w, far }: { d: string; end: [number, number]; w: number; far?: boolean }) => (
    <>
      <circle cx={end[0]} cy={end[1]} r={w * 0.4} fill={SKIN} />
      <circle cx={start(d)[0]} cy={start(d)[1]} r={w / 2} fill={far ? c.far : c.near} />
      <path d={d} stroke={far ? c.far : c.near} strokeWidth={w} fill="none" strokeDasharray={w > 28 ? "119 40" : "88 40"} strokeLinejoin="round" />
    </>
  );
  if (part === "front") return <Limb d={j.arms[0]} end={j.hands[0]} w={25} />;
  return (
    <g>
      <Limb d={j.arms[1]} end={j.hands[1]} w={25} far />
      <Limb d={j.legs[1]} end={j.feet[1]} w={33} far />
      <Limb d={j.legs[0]} end={j.feet[0]} w={33} />
      <path d={j.neck} stroke={SKIN} strokeWidth="17" />
      <circle cx={j.hair[0]} cy={j.hair[1]} r="22" fill="#1d1411" />
      <circle cx={j.head[0]} cy={j.head[1]} r="19" fill={SKIN} />
      <path d={j.torso} fill={c.near} stroke={c.near} strokeWidth="22" strokeLinejoin="round" />
      <path d={j.collar} stroke={c.line} strokeWidth="6" fill="none" />
      <path d={j.belt} stroke="#14161b" strokeWidth="9" fill="none" />
    </g>
  );
}

// Belts are a repeating wave, so sliding one by a full wavelength loops without a jump.
const wave = (y: number, a: number) => `M-1200 ${y}` + Array.from({ length: 8 }, (_, i) => `q150 ${i % 2 ? a : -a} 300 0 t300 0`).join("").replace(/q150 (-?\d+)/g, `q150 ${-a}`);
const BELTS = [
  { y: 130, a: 90, color: "#f7c52b", stitch: "#d79f0c", time: 38 },
  { y: 300, a: 120, color: "#ffffff", stitch: "#dcd3cd", time: 52 },
  { y: 480, a: 80, color: "#17191f", stitch: "#3b404b", time: 30 },
];

export function Scene() {
  const [time, setTime] = useState(STILL);
  const [playing, setPlaying] = useState(false);
  const clock = useRef(0);

  useEffect(() => setPlaying(!matchMedia("(prefers-reduced-motion: reduce)").matches), []);
  useEffect(() => {
    if (!playing) return;
    let frame = 0, last = performance.now();
    const step = (now: number) => {
      clock.current = (clock.current + Math.min(now - last, 100) / 1000) % LOOP;
      last = now;
      setTime(clock.current);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  const { white, blue } = pose(time);
  const opacity = Math.max(0, Math.min(1, time / 0.35, (LOOP - time) / 0.4));
  const hit = time - LANDING;
  return (
    <>
      <div className={playing ? "scene playing" : "scene"} aria-hidden="true">
        <svg className="belts" viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid slice">
          {BELTS.map((b) => (
            <g key={b.y} style={{ animationDuration: `${b.time}s` }} fill="none">
              <path d={wave(b.y + 12, b.a)} stroke="#7d1f08" strokeOpacity=".28" strokeWidth="46" />
              <path d={wave(b.y, b.a)} stroke={b.color} strokeWidth="46" />
              {[34, 20, 6].map((w) => (
                <g key={w}><path d={wave(b.y, b.a)} stroke={b.stitch} strokeWidth={w} /><path d={wave(b.y, b.a)} stroke={b.color} strokeWidth={w - 2.5} /></g>
              ))}
            </g>
          ))}
        </svg>
        <svg className="floor" viewBox="0 0 1200 300" preserveAspectRatio="none">
          <path d="M0 0H1200V300H0Z" fill="#f5bf22" />
          <path d="M0 60H1200M0 176H1200" stroke="#a87400" strokeOpacity=".5" strokeWidth="2" />
          {[-9, -7, -5, -3, -1, 1, 3, 5, 7, 9].map((i) => (
            <path key={i} d={`M${600 + i * 80} 0L${600 + i * 230} 300`} stroke="#a87400" strokeOpacity=".5" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          ))}
        </svg>
        <svg className="fighters" viewBox="-400 -390 620 430">
          <g opacity={opacity}>
            <ellipse cx={(white.feet[0][0] + white.feet[1][0]) / 2} cy="8" rx="78" ry="11" fill="#7a5200" opacity=".35" />
            <ellipse cx={blue.head[0] / 2 + blue.feet[0][0] / 2} cy="8" rx="96" ry="11" fill="#7a5200" opacity=".3" />
            {hit > 0 && hit < 0.7 && [0, 0.14].map((d) => hit > d && (
              <ellipse key={d} cx="-190" cy="6" rx={90 + (hit - d) * 230} ry={12 + (hit - d) * 34} fill="none" stroke="#fff" strokeWidth="5" opacity={Math.max(0, 0.9 - (hit - d) * 1.6)} />
            ))}
            <Fighter j={blue} gi="blue" part="back" />
            <Fighter j={white} gi="white" part="back" />
            <Fighter j={blue} gi="blue" part="front" />
            <Fighter j={white} gi="white" part="front" />
          </g>
        </svg>
      </div>
      <button type="button" className="motion" onClick={() => setPlaying(!playing)}>{playing ? "Pause motion" : "Play motion"}</button>
    </>
  );
}

// Two judoka in a looping shoulder throw. Each is a small skeleton: keyframes place the hips, lean and
// feet, and the elbows and knees are solved from those, so limbs keep their length and grips stay closed.
type P = [number, number];
type Key = { t: number; white: number[]; blue: number[] };
export type Judoka = { head: P; hair: P; neck: string; torso: string; legs: string[]; arms: string[]; belt: string; hands: P[]; feet: P[]; collar: string };

// white: hip x, hip y, lean, foot 1 x, y, foot 2 x, y, facing (1 right, -1 left)
// blue:  hip x, hip y, lean, foot 1 and 2 in the body's own frame, grip (1 holding, 0 arms free)
const KEYS: Key[] = [
  { t: 0,    white: [-74, -122, 10, -112, 0, -42, 0, 1],   blue: [84, -122, -10, 26, 124, -34, 121, 1] },
  { t: 0.9,  white: [-50, -120, 12, -84, 0, -20, 0, 1],    blue: [108, -122, -6, 32, 123, -32, 121, 1] },
  { t: 1.7,  white: [-78, -121, 8, -112, 0, -46, 0, 1],    blue: [78, -122, -13, 24, 125, -38, 121, 1] },
  { t: 2.2,  white: [-10, -108, -8, -34, 0, 34, 0, -1],    blue: [74, -126, -22, 48, 116, 8, 126, 1] },
  { t: 2.55, white: [8, -98, -40, -38, 0, 40, 0, -1],      blue: [52, -168, -58, 30, 122, -8, 120, 1] },
  { t: 2.85, white: [14, -112, -62, -38, 0, 42, 0, -1],    blue: [-28, -226, -118, 34, 118, -22, 116, 1] },
  { t: 3.1,  white: [14, -114, -70, -38, 0, 42, 0, -1],    blue: [-150, -196, -190, 26, 118, -34, 104, 1] },
  { t: 3.35, white: [12, -112, -66, -38, 0, 42, 0, -1],    blue: [-236, -30, -268, 4, 122, -58, 84, 1] },
  { t: 4.1,  white: [12, -116, -52, -38, 0, 42, 0, -1],    blue: [-236, -28, -270, 0, 124, -62, 80, 1] },
  { t: 4.8,  white: [10, -124, -6, -34, 0, 40, 0, -1],     blue: [-236, -28, -270, 0, 124, -54, 90, 0] },
];
export const LOOP = 5.6;
export const LANDING = 3.33;
export const STILL = 2.8;

const TORSO = 104;
const add = (a: P, b: P): P => [a[0] + b[0], a[1] + b[1]];
const turn = ([x, y]: P, deg: number): P => {
  const r = (deg * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r);
  return [x * c - y * s, x * s + y * c];
};
const f = ([x, y]: P) => `${x.toFixed(1)} ${y.toFixed(1)}`;

/** Joint and end of a two-part limb reaching for `to`, bending to the given side. */
function limb(from: P, to: P, part: number, side: number): [P, P] {
  let dx = to[0] - from[0], dy = to[1] - from[1];
  const d = Math.hypot(dx, dy) || 1, reach = Math.min(d, part * 2 - 0.5);
  dx /= d; dy /= d;
  const out = Math.sqrt(part * part - (reach / 2) ** 2) * side;
  return [[from[0] + (dx * reach) / 2 - dy * out, from[1] + (dy * reach) / 2 + dx * out], [from[0] + dx * reach, from[1] + dy * reach]];
}

function at(t: number) {
  const i = Math.max(0, KEYS.findLastIndex((k) => k.t <= t));
  const a = KEYS[i], b = KEYS[Math.min(i + 1, KEYS.length - 1)];
  const p = Math.max(0, KEYS[i - 1] ? i - 1 : i), n = Math.min(i + 2, KEYS.length - 1);
  const u = b.t > a.t ? Math.min(1, (t - a.t) / (b.t - a.t)) : 0;
  // Cubic through the keys, so the throw accelerates instead of stepping from pose to pose.
  const mix = (who: "white" | "blue") => a[who].map((v, j) => {
    const w = b[who][j], span = b.t - a.t || 1;
    const m0 = ((w - KEYS[p][who][j]) / (b.t - KEYS[p].t || 1)) * span, m1 = ((KEYS[n][who][j] - v) / (KEYS[n].t - a.t || 1)) * span;
    const slope = (m: number) => ((w - v) * m <= 0 ? 0 : Math.sign(m) * Math.min(Math.abs(m), 3 * Math.abs(w - v)));
    const u2 = u * u, u3 = u2 * u;
    return (2 * u3 - 3 * u2 + 1) * v + (u3 - 2 * u2 + u) * slope(m0) + (3 * u2 - 2 * u3) * w + (u3 - u2) * slope(m1);
  });
  return { white: mix("white"), blue: mix("blue") };
}

function build(hip: P, lean: number, feet: P[], hands: P[], facing: number): Judoka {
  const body = (x: number, y: number) => add(hip, turn([x, -y], lean));
  const shoulder = body(0, TORSO - 10);
  const legs = feet.map((to) => limb(hip, to, 64, -facing));
  const arms = hands.map((to) => limb(shoulder, to, 48, facing));
  const waist = body(0, 20), knot = body(facing * 21, 19);
  return {
    head: body(facing * 7, TORSO + 25),
    hair: body(facing * 1, TORSO + 30),
    neck: `M${f(body(0, TORSO - 6))}L${f(body(facing * 3, TORSO + 20))}`,
    torso: `M${f(body(-13, 4))}L${f(body(13, 4))}L${f(body(17, TORSO - 14))}L${f(body(-17, TORSO - 14))}Z`,
    legs: legs.map(([k, e]) => `M${f(hip)}L${f(k)}L${f(e)}`),
    arms: arms.map(([k, e]) => `M${f(shoulder)}L${f(k)}L${f(e)}`),
    belt: `M${f(body(-25, 20))}L${f(waist)}L${f(body(25, 20))}M${f(knot)}l${facing * 5} 26M${f(knot)}l${facing * -5} 24`,
    collar: `M${f(body(facing * 4, TORSO))}L${f(body(facing * 20, 44))}`,
    hands: arms.map(([, e]) => e),
    feet: legs.map(([, e]) => e),
  };
}

export function pose(t: number) {
  const { white: w, blue: b } = at(Math.min(t, KEYS[KEYS.length - 1].t));
  const wHip: P = [w[0], w[1]], bHip: P = [b[0], b[1]];
  const wBody = (x: number, y: number) => add(wHip, turn([x, -y], w[2]));
  const bBody = (x: number, y: number) => add(bHip, turn([x, -y], b[2]));
  const free = 1 - b[7];
  const blend = (p: P, q: P): P => [p[0] * b[7] + q[0] * free, p[1] * b[7] + q[1] * free];
  return {
    white: build(wHip, w[2], [[w[3], w[4]], [w[5], w[6]]],
      [blend(bBody(-18, 84), wBody(-26, 22)), blend(bBody(-14, 58), wBody(16, 18))], w[7] >= 0 ? 1 : -1),
    blue: build(bHip, b[2], [add(bHip, turn([b[3], b[4]], b[2])), add(bHip, turn([b[5], b[6]], b[2]))],
      [blend(wBody(12, 86), [bHip[0] + 60, -14]), blend(wBody(8, 60), [bHip[0] + 40, -12])], -1),
  };
}

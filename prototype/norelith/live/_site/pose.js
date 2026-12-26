// The machine's own cycle: release, lift 20 mm, turn 180, lower, clamp, hold. The next cycle turns back, so the leads in the hollow shaft never wind up.
const T = { release: .4, lift: .4, turn: 1.8, lower: .4, clamp: .4, hold: 1.6 };
export const CYCLE = Object.values(T).reduce((a, b) => a + b, 0);
const ease = x => x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
export function pose(t) {
  const n = Math.floor(t / CYCLE); let u = t - n * CYCLE;
  const back = n % 2, out = { lift: 0, angle: back ? 180 : 0, clamp: 0, phase: 'hold' };
  const quint = x => x * x * x * (10 + x * (6 * x - 15));      // the jerk-limited turn of the Motion chart
  const step = (k, f) => { if (u < T[k]) { f((k === 'turn' ? quint : ease)(u / T[k])); out.phase = k; return true } u -= T[k]; f(1); return false };
  step('release', e => out.clamp = 4 * e) ||
  step('lift', e => out.lift = 20 * e) ||
  step('turn', e => out.angle = back ? 180 - 180 * e : 180 * e) ||
  step('lower', e => out.lift = 20 * (1 - e)) ||
  step('clamp', e => out.clamp = 4 * (1 - e)) || step('hold', () => {});
  if (out.phase === 'hold') { out.lift = 0; out.clamp = 0; out.angle = back ? 0 : 180 }
  return out;
}


// Hover groups of the machine, in each node's own mm (nodes: static 0, clamp_l 1, clamp_r 2, lift 3, rotor 4).
// 1 hub and bearing, 2 exchange arm, 3 holders, 4 drive and lift, 5 stations, 6 base plate. The same rule runs
// in JS (on the point the pointer hits) and in the shaders (to colour the whole group).
export const NODES = ['static', 'clamp_l', 'clamp_r', 'lift', 'rotor', 'flex'];
// the cables between frame and stage: node flex stretches about FLEX[0], where they are clipped down; its length at rest is FLEX[1]
export const FLEX = [31, 86];
export const flex = lift => { const k = 1 + lift / FLEX[1]; return [k, FLEX[0] * (1 - k)] };
export const GROUP = ['', 'hub', 'arm', 'holders', 'drive', 'stations', 'base'];
// where each group's callout points, in a node's own mm: a fixed place on the part, so the leader never jumps
export const ANCHOR = [null, ['lift', [0, -44, 149]], ['rotor', [-150, -20, 212]], ['rotor', [-140, -48, 47]], ['lift', [0, -89, 149]], ['static', [138, -58, 34]], ['static', [-200, -150, 15]]];   // base: on the plate's top, clear of the stations and feet
export function group(n, x, y, z) {
  const ax = Math.abs(x), ay = Math.abs(y);
  if (n === 4) return ax >= 88 && z < 241 ? 3 : 2;
  if (n === 3) return ax < 45 && ay < 45 && z >= 129 ? 1 : 4;
  if (n === 1 || n === 2) return 5;
  if (n === 5) return 4;
  if (z < 15.5 || ax > 240) return 6;
  if (ax >= 80 || ay >= 58) return 5;
  return z >= 87 ? 4 : 1;
}
export const GROUP_GLSL = `int grp(int n, vec3 p){ float ax = abs(p.x), ay = abs(p.y);
  if (n == 4) return ax >= 88. && p.z < 241. ? 3 : 2;
  if (n == 3) return ax < 45. && ay < 45. && p.z >= 129. ? 1 : 4;
  if (n == 1 || n == 2) return 5;
  if (n == 5) return 4;
  if (p.z < 15.5 || ax > 240.) return 6;
  if (ax >= 80. || ay >= 58.) return 5;
  return p.z >= 87. ? 4 : 1; }`;
// the highlight: the theme's accent, read from the page
export const accent = () => { const h = getComputedStyle(document.documentElement).getPropertyValue('--th-accent').trim() || '#1740D8'; const v = h.length === 4 ? h.slice(1).split('').map(c => c + c).join('') : h.slice(1, 7); return [0, 2, 4].map(i => parseInt(v.slice(i, i + 2), 16) / 255) };

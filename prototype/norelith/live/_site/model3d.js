// Cases 05 to 08: one small WebGL2 renderer for the .nrl models (made by cad/web_cases.py).
// The camera is the render's own, so the live model starts exactly on the still picture.
// mountModel(el, name, { rect, ctl, dpr }):  rect = where the still sits inside el, in el's own px.
// ctl is shared with the controls: { t, len, play, yaw, pitch, dirty }.
import { accent } from './pose.js';   // flat in _site, next to this file
const HAS_BOARD = { pcb: 1, flow: 1 };   // models with a textured board (cad/web_cases.py writes <name>-board.webp)
const ease = x => (x = Math.max(0, Math.min(1, x)), x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const seg = (t, a, b) => ease((t - a) / (b - a));
const mix = (a, b, k) => a + (b - a) * k;
// clock -> place in the movement: [[clock, place], ...]. Flat stretches are the steps, where the callouts can be read.
const keys = K => t => { let i = 1; while (i < K.length - 1 && K[i][0] < t) i++; const [a, b] = [K[i - 1], K[i]]; return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0] || 1))) };
const PCB = keys([[0, 0], [1.6, 0], [2.8, 1], [4.6, 1], [7, 3.4], [8.8, 3.4], [9.9, 4.5], [13.4, 4.5], [15.6, 0], [16.2, 0]]);
const FLOW = keys([[0, 0], [1.8, 0], [3.7, 1.8], [5.5, 1.8], [6.9, 3.1], [8.5, 3.1], [9.7, 4.4], [11, 4.4], [21, 4.4], [23.4, 0], [24, 0]]);
// the beam of the flow meter in the pipe's middle plane: 62 degrees in the steel wall, 24 degrees in the water (see cad/cases.py, SHOE)
const BEAM = [[-30.6, 0, 30], [-23, 0, 26], [0, 0, -26], [23, 0, 26], [30.6, 0, 30]];

// what moves in each model: t in seconds -> { node: [x, y, z mm, turn about x in rad, turn about z in rad] }, pan = mm along x to keep the result centred
const ACTS = {
  pcb: { len: 16.2, steps: [[0, 1.6, 'Taken apart'], [2.8, 4.6, 'Board on its spacers'], [7, 8.8, 'Cord and lid'], [9.9, 13.4, 'Closed and sealed']], act(t) {
    const s = PCB(t);
    const up = seg(s, 1, 1.8), over = seg(s, 1.6, 2.7), down = seg(s, 2.6, 3.4), scr = seg(s, 3.4, 4.5), x = -74 * over;
    return { board: [0, 0, -23 * seg(s, 0, 1)], gasket: [x, 0, 18 * up - 5 * down], lid: [x, 0, 20 * up - 17 * down], screws: [x, 0, 20 * up - 17 * down - 8.5 * scr], bung: [8 * seg(s, 3.5, 4.4), 0, 0], pan: 37 * over };
  } },
  flow: { len: 24, steps: [[0, 1.8, 'Taken apart'], [3.7, 5.5, 'Cells and board'], [6.9, 8.5, 'Seal and lid'], [9.7, 11, 'Four screws'], [13.6, 20.2, 'Measuring']], act(t) {
    const s = FLOW(t);
    const meet = seg(s, 0, .8), drop = seg(s, .8, 1.8), lid = seg(s, 1.9, 3.1), scr = seg(s, 3.1, 4.4), wet = seg(t, 11, 12) * (1 - seg(t, 20.2, 21)), run = seg(t, 11.6, 13.4) * (1 - seg(t, 20, 20.8));
    return { cells: [0, 0, 26 * meet - 45 * drop], board: [0, 0, -45 * drop], gasket: [0, 0, 8 * seg(s, 1.8, 2.1) - 95 * lid], lid: [0, 0, -95 * lid], digits: wet > 0 && run < 1 ? null : [0, 0, -95 * lid], screws: [0, 0, -117 * scr], wet, flow: run };
  } },
  exo: { len: 7.8, steps: [[0, 2.4, 'The frame'], [2.6, 5, 'Worn, walking'], [5.2, 7.6, 'Assist at each hip']], act(t) {   // three strides, the two hips half a stride apart
    const a = p => (6 + 22 * Math.cos(2 * Math.PI * p) + 3 * Math.cos(4 * Math.PI * p)) * Math.PI / 180;
    // knee: a small bend after heel strike, the big one in swing (normal gait, degrees)
    const k = p => (p = ((p % 1) + 1) % 1, (5 + 55 * Math.exp(-(((p - .72) / .1) ** 2)) + 15 * Math.exp(-(((p - .15) / .07) ** 2))) * Math.PI / 180);
    const u = t / 2.6, wear = seg(t, 2.6, 3.1) * (1 - seg(t, 7.5, 7.8)), assist = seg(t, 5.2, 5.6) * (1 - seg(t, 7.4, 7.8));
    // the loop starts and ends standing straight, as the still picture: the stride grows in before the wearer steps in, and settles at the end
    const g = seg(t, 1.6, 2.6) * (1 - seg(t, 7.1, 7.8)), A = p => a(p) * g, Kn = p => k(p) * g;
    return { right: [0, 0, 0, A(u)], left: [0, 0, 0, A(u + .5)], gait: { r: [A(u), Kn(u), A(u + .5)], l: [A(u + .5), Kn(u + .5), A(u)], u }, wear, assist };   // not "body": that is a node
  } },
  // Case 10: the five steps of one cycle, one after another so each can be read (on the machine they share one dwell)
  station: { len: 12, steps: [[0, 1.4, 'Load a housing'], [1.6, 2.4, 'Index 90°', 2], [2.6, 4.6, 'Press the bearing', 3.6], [4.8, 8, 'Leak test', 6.4], [8.2, 10.6, 'Mark and read', 9.4]], act(t) {
    const turn = seg(t, 1.6, 2.4) * Math.PI / 2;                                           // the cam indexer: 90° in 0.6 s, modified sine
    const ram = -108 * seg(t, 2.6, 3.2) * (1 - seg(t, 4, 4.6));
    const plate = -170 * seg(t, 4.8, 5.6) * (1 - seg(t, 7.2, 8));
    const mark = -180 * seg(t, 8.2, 8.9) * (1 - seg(t, 9.9, 10.6));
    return { dial: [0, 0, 0, 0, turn], ram: [0, 0, ram], leakplate: [0, 0, plate], heads: [0, 0, plate], marker: [0, 0, mark] };
  } },
  rig: { len: 11, steps: [[0, .6, 'Home'], [1.2, 2.5, 'Scan', 1.85], [3.3, 4.6, 'Next cup'], [5, 6, 'Fill', 5.5], [6.6, 7.9, 'Check', 7.25]], act(t) {                                   // cup under the camera, scan, on to the dispenser, next cup, home
    const K = [[0, 0], [.6, 0], [1.2, 20], [2.5, 20], [3.3, 120], [6, 120], [6.6, 220], [7.9, 220], [9.6, 0], [11, 0]];
    let i = 1; while (i < K.length - 1 && K[i][0] < t) i++;
    const x = mix(K[i - 1][1], K[i][1], seg(t, K[i - 1][0], K[i][0]));
    const scan = [[1.3, 2.4], [3.4, 4.5], [6.7, 7.8]].find(([a, b]) => t > a && t < b), pour = t > 5.1 && t < 5.9;
    return { tray: [x, 0, 0], beam: scan ? (t - scan[0]) / (scan[1] - scan[0]) : -1, pour, fill: seg(t, 5.1, 5.9) * (1 - seg(t, 9.6, 10.4)), x };
  } },
};

// ---- Case 07: the wearer, a shaded figure inside the frame, and the assist each hip gives ----------------------
// mm, x to the wearer's right, y forward, z up; the hip joints are at z = 0, x = +-112 (where the frame's hip axes are)
// Every shape is a grid of rings, so each point's normal comes from its neighbours and the figure is lit smoothly.
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l] };
const spin = (d, n, t) => [add([0, 0, 0], d, Math.cos(t)).map((v, i) => v + n[i] * Math.sin(t)), add([0, 0, 0], n, Math.cos(t)).map((v, i) => v - d[i] * Math.sin(t))];   // turn d toward n, both stay square
// a ring: superellipse (e > 2 is boxier) around c in the plane of U and V
const hoop = (c, U, V, rx, ry, n, e = 2) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * 2 * Math.PI, co = Math.cos(a), si = Math.sin(a), p = 2 / e;
  return add(add(c, U, rx * Math.sign(co) * Math.abs(co) ** p), V, ry * Math.sign(si) * Math.abs(si) ** p) });
function sheet(out, R) {   // rings -> triangles with smooth normals (x y z nx ny nz)
  const J = R.length, M = R[0].length - 1, mid = R[J >> 1], cm = mid.slice(0, M).reduce((s, p) => add(s, p, 1 / M), [0, 0, 0]);
  const N = R.map((r, j) => r.map((p, i) => { const du = sub(r[(i + 1) % M], r[(i + M - 1) % M]), dv = sub(R[Math.min(J - 1, j + 1)][i], R[Math.max(0, j - 1)][i]); return crs(du, dv) }));
  const sg = Math.sign(dt(N[J >> 1][0], sub(mid[0], cm))) || 1;
  for (let j = 0; j < J; j++) for (let i = 0; i <= M; i++) { let n = N[j][i]; if (Math.hypot(...n) < 1e-6) { const k = j ? j - 1 : 1, c = R[k].slice(0, M).reduce((s, p) => add(s, p, 1 / M), [0, 0, 0]); n = sub(R[j][i], c) } else n = n.map(v => v * sg); N[j][i] = unit(n) }
  for (let j = 0; j < J - 1; j++) for (let i = 0; i < M; i++) for (const [a, b] of [[j, i], [j + 1, i], [j, i + 1], [j, i + 1], [j + 1, i], [j + 1, i + 1]]) out.push(...R[a][b], ...N[a][b]);
}
// a limb between a and b: s = [t, rx, ry, shift along V] samples, round ends; side points along U
function limb(out, a, b, side, s, n = 14, e = 2) {
  const w = unit(sub(b, a)), L = Math.hypot(...sub(b, a)), U = unit(sub(side, w.map(v => v * dt(side, w)))), V = crs(w, U), R = [];
  const cap = (k, dir) => { const [t, rx, ry, dv] = s[k], c = add(add(a, w, t * L), V, dv), r = Math.min(rx, ry);
    for (const q of dir < 0 ? [1, .92, .7, .38] : [.38, .7, .92, 1]) { const f = Math.sqrt(1 - q * q); R.push(hoop(add(c, w, dir * q * r), U, V, rx * f, ry * f, n, e)) } };
  cap(0, -1); for (const [t, rx, ry, dv] of s) R.push(hoop(add(add(a, w, t * L), V, dv), U, V, rx, ry, n, e)); cap(s.length - 1, 1);
  sheet(out, R);
}
const egg = (out, c, U, V, W, a, b, h, n = 16) => sheet(out, [-1, -.92, -.75, -.45, -.12, .22, .55, .8, .94, 1].map(q => hoop(add(c, W, h * q), U, V, a * Math.sqrt(1 - q * q), b * Math.sqrt(1 - q * q), n)));
const X = [1, 0, 0], Yv = [0, 1, 0], Zv = [0, 0, 1];
// the hand hangs relaxed: palm to the thigh, fingers a little curled, the thumb in front
function hand(out, sx, W0, d) {
  const F = unit(sub(Yv, d.map(v => v * d[1]))), P = unit(crs(d, F)).map(v => v * (dt(crs(d, F), X) * sx > 0 ? -1 : 1));   // F forward across the palm, P out of the palm toward the body
  limb(out, W0, add(W0, d, 96), P, [[0, 17, 29, 0], [.35, 20, 39, 0], [.75, 18, 43, 1], [1, 15, 41, 0]], 14);
  egg(out, add(add(add(W0, d, 40), F, 24), P, 10), P, F, d, 15, 18, 30, 12);   // the ball of the thumb
  const fingers = [[27, 2, 9.4, [44, 26, 22], 7, [.22, .4, .22]], [9, 6, 9.9, [48, 30, 24], 1, [.28, .48, .26]], [-9, 2, 9.4, [45, 28, 23], -4, [.32, .52, .3]], [-26, -9, 8.4, [36, 22, 20], -10, [.38, .58, .32]]];
  for (const [off, ax, r, len, spread, curl] of fingers) {
    let p = add(add(W0, d, 88 + ax), F, off), [dd, nn] = spin(d, F, spread * Math.PI / 180), n2 = P;
    nn = n2; dd = unit(sub(dd, nn.map(v => v * dt(dd, nn))));
    len.forEach((l, i) => { [dd, nn] = spin(dd, nn, curl[i]); const q = add(p, dd, l), r0 = r * (1 - i * .09), r1 = r * (1 - (i + 1) * .09);
      limb(out, p, q, F, [[0, r0, r0 * .92, 0], [1, r1, r1 * .9, 0]], 9); p = q });
  }
  let p = add(add(add(W0, d, 22), F, 30), P, 6), dd = unit(add(add(d.map(v => v * .7), F, .5), P, .35)), nn = unit(sub(P, dd.map(v => v * dt(P, dd))));
  [[42, 12.5], [32, 11], [26, 10]].forEach(([l, r], i) => { if (i) [dd, nn] = spin(dd, nn, .28); const q = add(p, dd, l); limb(out, p, q, crs(dd, nn), [[0, r, r * .9, 0], [1, r * .88, r * .8, 0]], 9); p = q });
}
let BODY = null;   // the parts that never move: torso, neck, head
function wearer(g) {
  const out = [];
  if (!BODY) {
    const b = [];
    const T = [[-118, 40, 34, -4], [-100, 116, 80, -8], [-60, 162, 104, -14], [0, 174, 108, -16], [70, 164, 100, -8], [150, 144, 94, 0], [225, 136, 96, 6], [300, 146, 106, 10], [370, 154, 112, 8], [430, 152, 102, 0], [468, 150, 84, -6], [498, 112, 64, -6], [516, 62, 54, -2]];   // a 1.75 m adult: chest 310 wide, waist 275, hips 350
    sheet(b, [hoop([0, -4, -124], X, Yv, 1, 1, 28), ...T.map(([z, rx, ry, cy]) => hoop([0, cy, z], X, Yv, rx, ry, 28, 2.5)), hoop([0, -2, 522], X, Yv, 30, 26, 28)]);
    for (const sx of [1, -1]) egg(b, [sx * 74, -62, -36], X, Yv, Zv, 84, 66, 96);   // seat
    limb(b, [0, -4, 498], [0, 12, 612], X, [[0, 56, 54, 0], [.6, 50, 50, 0], [1, 48, 48, 0]], 16);
    egg(b, [0, 6, 706], X, Yv, Zv, 76, 92, 104, 20); egg(b, [0, 30, 650], X, Yv, Zv, 62, 70, 62, 18);   // skull, jaw
    egg(b, [0, 98, 676], X, Yv, Zv, 12, 13, 22, 10); for (const sx of [1, -1]) egg(b, [sx * 78, 2, 690], X, Yv, Zv, 10, 20, 30, 10);   // nose, ears
    BODY = b;
  }
  const leg = (sx, [a, k]) => {
    const H = [sx * 112, 0, 0], K = [sx * 128, 430 * Math.sin(a), -430 * Math.cos(a)], b = a - k, A = [sx * 132, K[1] + 420 * Math.sin(b), K[2] - 420 * Math.cos(b)], f = Math.max(-.35, Math.min(.5, b * .55));
    limb(out, H, K, X, [[0, 86, 86, 0], [.25, 77, 79, -2], [.5, 68, 70, 0], [.75, 58, 60, 2], [1, 52, 54, 2]], 18);   // never wider than the thigh cuffs allow
    limb(out, K, A, X, [[0, 50, 52, 0], [.25, 49, 54, -6], [.5, 43, 46, -4], [.8, 33, 34, 0], [1, 30, 31, 0]], 18);
    const fd = [0, Math.cos(f), Math.sin(f)], up = [0, -Math.sin(f), Math.cos(f)], heel = add(add(A, fd, -44), up, -30);
    limb(out, heel, add(heel, fd, 250), X, [[0, 34, 38, 4], [.3, 43, 40, 0], [.62, 48, 30, -10], [.88, 44, 20, -20], [1, 36, 16, -22]], 16, 2.4);
  };
  const arm = (sx, a) => {
    const w = -.55 * (a - .1), S = [sx * 200, -10, 440], E = [sx * 228, S[1] + 285 * Math.sin(w), S[2] - 285 * Math.cos(w)], v = w + .22, Wr = [sx * 238, E[1] + 250 * Math.sin(v), E[2] - 250 * Math.cos(v)];
    egg(out, add(S, [sx * 4, 0, 6]), X, Yv, Zv, 54, 58, 60, 16);   // shoulder
    limb(out, S, E, X, [[0, 47, 46, 0], [.35, 44, 45, 2], [.7, 39, 40, 0], [1, 35, 35, 0]], 16);
    limb(out, E, Wr, X, [[0, 36, 40, 0], [.25, 38, 44, 2], [.6, 30, 34, 0], [1, 19, 27, 0]], 16);
    hand(out, sx, Wr, unit(sub(Wr, E)));
  };
  leg(1, g.r); leg(-1, g.l); arm(1, g.r[0]); arm(-1, g.l[0]);
  const a = new Float32Array(BODY.length + out.length); a.set(BODY); a.set(out, BODY.length); return a;
}
// torque each hip gives over its stride (0..1): extension after heel strike, a smaller push into swing
const torque = p => (p = ((p % 1) + 1) % 1, [Math.exp(-(((p - .14) / .11) ** 2)), .65 * Math.exp(-(((p - .58) / .09) ** 2))]);

const HEAD = '#version 300 es\nprecision highp float;precision highp int;\n';
const VS = HEAD + `layout(location=0) in vec4 p; layout(location=1) in vec4 n; layout(location=2) in vec2 uv;
uniform mat4 M; uniform mat3 N; uniform vec3 mid; uniform float q; uniform vec4 P[96]; out vec3 vN; out vec2 vU; flat out vec4 vC; flat out vec4 vK; flat out float vG;
void main(){ int i = int(p.w) * 2; vC = P[i]; vK = P[i + 1]; vN = N * n.xyz; vU = uv; vG = floor(n.w * 127. + .5); gl_Position = M * vec4(mid + p.xyz * q, 1.); }`;
const FS = HEAD + `in vec3 vN; in vec2 vU; flat in vec4 vC; flat in vec4 vK; flat in float vG; uniform sampler2D T; uniform float board, al, hot, xray, hollow, tiers, REL[32]; uniform vec3 hl; out vec4 o;
void main(){ vec3 n = normalize(vN); if (n.z < 0.) n = -n;
  if (hollow > .5 && xray < .5 && board < .5) { bool h = hot > .5 && abs(vG - hot) < .5; o = vec4(h ? mix(vec3(1.), hl, .18) : vec3(1.), 1.) * al; return; }   // Settings > Graphics > Line drawings: white faces, the edges do the drawing
  vec3 base = vC.rgb; float ka = vC.a, kd = vK.x, ks = vK.y, pw = vK.z;
  if (hollow > .5 && xray < .5) { o = vec4(texture(T, vU).rgb, 1.) * al; return; }   // the board's own drawing, unlit
  if (board > .5) { base = texture(T, vU).rgb; ka = .30; kd = .75; ks = .35; pw = 40.; }
  bool me = hot > .5 && abs(vG - hot) < .5;
  if (xray > .5) { if (!me) discard; o = vec4(hl, 1.) * (tiers > .5 ? .05 : .38); return; }   // the hidden part of the hot group, seen through
  if (tiers > .5) { if (hot > .5 && !me) base = mix(vec3(.95), base, .16 + .5 * REL[int(vG)]); }   // Case 10 is in colour: the part keeps its own, the rest fades
  else if (me) { base = mix(base, hl, .82); ka = .42; kd = .62; ks = .2; pw = 20.; }
  else if (hot > .5) { float l = dot(base, vec3(.3, .59, .11)); base = mix(base, vec3(.5 + .4 * l), .78); }   // the rest steps back to grey
  vec3 L[3] = vec3[3](normalize(vec3(-.8,1.6,1.)), normalize(vec3(1.5,.4,1.)), normalize(vec3(.2,1.,-1.))); float I[3] = float[3](tiers > .5 ? .896 : .8,.35,.25);
  float d = 0., s = 0.; for (int i = 0; i < 3; i++) { d += I[i] * max(dot(n, L[i]), 0.); s += I[i] * pow(max(reflect(-L[i], n).z, 0.), pw); }
  vec3 lit = base * (ka + kd * d) + vec3(ks * s); if (tiers > .5 && hot > .5 && !me) lit = mix(lit, vec3(1.), .5 - .4 * REL[int(vG)]);
  o = vec4(lit, 1.) * al; }`;
const LS = HEAD + 'uniform vec4 C; out vec4 o; void main(){ o = vec4(C.rgb * C.a, C.a); }';
// the edges of a line drawing: ink, or the accent on an accent part (its palette entry is marked in the spare 8th slot)
const ES = HEAD + 'flat in vec4 vK; uniform vec4 C; uniform vec3 acc; out vec4 o; void main(){ vec3 c = vK.w > .5 ? acc : C.rgb; o = vec4(c * C.a, C.a); }';
// the outline of a line drawing: the back faces, grown by `w` pixels along their normals, so round shapes get their side lines from any angle
const OV = HEAD + `layout(location=0) in vec4 p; layout(location=1) in vec4 n; uniform mat4 M; uniform vec3 mid; uniform float q, w; uniform vec2 res; uniform vec4 P[96]; flat out vec4 vK;
void main(){ vK = P[int(p.w) * 2 + 1]; gl_Position = M * vec4(mid + p.xyz * q, 1.); vec2 d = (M * vec4(n.xyz, 0.)).xy * res; float l = length(d); if (l > 0.) gl_Position.xy += d / l * w * 2. / res * gl_Position.w; }`;
const PS = HEAD + 'flat in float vG; uniform float nid; out vec4 o; void main(){ float z = clamp(gl_FragCoord.z, 0., .9999) * 255.; o = vec4(vG / 255., nid / 255., floor(z) / 255., fract(z)); }';   // group, node, and how deep the point is
// shapes made here (the wearer, the assist): float mm, flat colour
const BV = HEAD + 'layout(location=0) in vec3 p; uniform mat4 M; void main(){ gl_Position = M * vec4(p, 1.); }';
// the wearer: lit like the parts, one even see-through layer
const WV = HEAD + 'layout(location=0) in vec3 p; layout(location=1) in vec3 n; uniform mat4 M; uniform mat3 N; out vec3 vN; void main(){ vN = N * n; gl_Position = M * vec4(p, 1.); }';
// Case 10: lines that explain the machine. Each edge knows its hover group, its tier (0 stand, 1 welded frame, 2 tooling, 3 nest, 4 glass)
// and whether its hidden part may show. Three depth pictures (tooling; + frame; + everything) say, at every pixel of a line, what is in front of it.
// Drawn as quads, so a line has a real width. Round parts (kind 1) get their two side lines for the view of the moment.
const XV = HEAD + `layout(location=0) in vec4 a; layout(location=1) in vec4 b; layout(location=2) in vec4 c;
uniform mat4 M; uniform vec3 mid, eye; uniform vec2 res; uniform float q, kind, sgn, wide; flat out float vT, vH, vG; flat out vec2 vN; out float vA;
void main(){ vec3 A = kind > .5 ? a.xyz : mid + a.xyz * q, B = kind > .5 ? b.xyz : mid + b.xyz * q; float w = a.w + .5; vH = step(256., w); w = mod(w, 256.); vT = floor(w / 32.); vG = floor(mod(w, 32.));
  gl_Position = vec4(2., 2., 2., 1.); vA = 0.; vN = vec2(0.);
  if (kind > .5) { vec3 n = cross(normalize(B - A), eye); float l = length(n); if (l < .05) return; n *= sgn / l; if (dot(n, c.xyz) < c.w) return; A += n * b.w; B += n * b.w; }
  vec4 P = M * vec4(A, 1.), Q = M * vec4(B, 1.); vec2 d = (Q.xy - P.xy) * res * .5; float L = length(d); if (L < .02) return; d /= L; vN = vec2(-d.y, d.x);
  float e = gl_VertexID < 1 || gl_VertexID == 3 || gl_VertexID == 4 ? 0. : 1., o = gl_VertexID == 0 || gl_VertexID == 1 || gl_VertexID == 3 ? 1. : -1.;
  vec4 p = mix(P, Q, e); vA = o * (wide * .5 + 1.); p.xy += (vN * vA + d * (e * 2. - 1.) * .35) * 2. / res; gl_Position = p; }`;
// The products (cad/kit/live.py): the outline of any shape, from any angle. One instance per triangle: where its three normals change from facing the
// eye to facing away, the outline crosses it. The two crossing points make one piece of line, drawn like the edges above.
const XS = HEAD + `layout(location=0) in vec4 a; layout(location=1) in vec4 b; layout(location=2) in vec4 c; layout(location=3) in vec4 na; layout(location=4) in vec4 nb; layout(location=5) in vec4 nc;
uniform mat4 M; uniform vec3 mid, eye; uniform vec2 res; uniform float q, wide, lift; uniform vec4 P[96]; flat out float vT, vH, vG; flat out vec2 vN; out float vA;
void main(){ gl_Position = vec4(2., 2., 2., 1.); vA = 0.; vN = vec2(0.); vT = P[int(a.w) * 2 + 1].w; vH = vT < .5 ? 1. : 0.; vG = floor(na.w * 127. + .5);
  float x = dot(na.xyz, eye), y = dot(nb.xyz, eye), z = dot(nc.xyz, eye); bool X = x > 0., Y = y > 0., Z = z > 0.; if (X == Y && Y == Z) return;
  vec3 A, B; if (X != Y && Y != Z) { A = mix(a.xyz, b.xyz, x / (x - y)); B = mix(b.xyz, c.xyz, y / (y - z)); } else if (X != Y) { A = mix(a.xyz, b.xyz, x / (x - y)); B = mix(a.xyz, c.xyz, x / (x - z)); } else { A = mix(b.xyz, c.xyz, y / (y - z)); B = mix(a.xyz, c.xyz, x / (x - z)); }
  vec4 U = M * vec4(mid + A * q, 1.), Q = M * vec4(mid + B * q, 1.); vec2 d = (Q.xy - U.xy) * res * .5; float L = length(d); if (L < .02) return; d /= L; vN = vec2(-d.y, d.x);
  float e = gl_VertexID < 1 || gl_VertexID == 3 || gl_VertexID == 4 ? 0. : 1., o = gl_VertexID == 0 || gl_VertexID == 1 || gl_VertexID == 3 ? 1. : -1.;
  vec4 p = mix(U, Q, e); vA = o * (wide * .5 + 1.); p.xy += (vN * vA + d * (e * 2. - 1.) * .35) * 2. / res; p.z -= lift; gl_Position = p; }`;   // lift: the surface turns away right here, so the line stands a hair in front of it
const XF = HEAD + `flat in float vT, vH, vG; flat in vec2 vN; in float vA; uniform sampler2D D0, D1, D2; uniform vec2 res; uniform float mm, px, u, full, hot, bi, od, sp, REL[32]; uniform vec3 ink, acc; out vec4 o;
float at(sampler2D D, float s){ return texture(D, (gl_FragCoord.xy + vN * (s - vA)) / res).r; }
bool sees(sampler2D D, float z){ return z < max(at(D, 0.), max(at(D, sp), at(D, -sp))); }
void main(){ float bias = (bi + 1.1 * px) * mm, z = gl_FragCoord.z - bias, w = 1., al = 0.; vec3 c = ink; int g = int(vG); bool me = hot > .5 && g == int(hot);
  bool all_ = sees(D2, z); float rel = hot > .5 ? REL[g] : 1.;
  if (full > .5) {   // full renders: visible edges only, the outline a little stronger, as cad/case_render.py
    if (!all_) discard; float far = max(at(D2, 1.6), at(D2, -1.6)); bool out_ = far - gl_FragCoord.z > 14. * mm;
    al = vT > 3.5 ? .3 : out_ ? .82 : .5; w = out_ ? 1.9 : 1.2; if (me) { c = acc; al = 1.; w = out_ ? 3.4 : 1.4; } else al *= mix(.22, 1., rel);
  } else {
    bool tool = vT > 1.5 && vT < 3.5, nest = tool && vT > 2.5; if (nest) c = acc;
    if (vT > 3.5) al = .18;
    else if (tool) { bool m = sees(D0, z), b = m && sees(D1, z); float far = max(at(D0, 1.6), at(D0, -1.6)); bool out_ = far - gl_FragCoord.z > od * mm;
      if (!m) { if (vH < .5) discard; al = nest ? .4 : .28; w = .8; } else if (!b) { al = .5; w = 1.1; } else { al = nest || out_ ? 1. : .92; w = nest ? 1.9 : out_ ? 2.2 : 1.25; } }
    else if (all_) { al = vT > .5 ? .52 : .40; w = vT > .5 ? 1.2 : 1.; }
    else { if (vH < .5) discard; al = .12; w = .8; }
    if (me) { bool v = tool ? sees(D1, z) : all_; if (!v && vH < .5) discard; c = acc; al = v ? 1. : .5; w = v ? 2.4 : 1.; } else if (hot > .5) { al *= mix(.3, .8, rel); if (nest) c = mix(ink, acc, rel); }
  }
  w *= u; al *= min(1., w); w = max(w, 1.); al *= clamp(w * .5 + .5 - abs(vA), 0., 1.); if (al < .004) discard; o = vec4(c * al, al); }`;
// depth of the parts of some tiers only (the tier is the palette entry's 8th number)
const DV = HEAD + `layout(location=0) in vec4 p; uniform mat4 M; uniform vec3 mid; uniform float q, lo, hi; uniform vec4 P[96]; void main(){ float t = P[int(p.w) * 2 + 1].w; gl_Position = t < lo || t > hi ? vec4(2., 2., 2., 1.) : M * vec4(mid + p.xyz * q, 1.); }`;
const DF = HEAD + 'out vec4 o; void main(){ o = vec4(1.); }';
const WF = HEAD + `in vec3 vN; uniform vec4 C; out vec4 o;
void main(){ vec3 n = normalize(vN); if (n.z < 0.) n = -n;
  vec3 L[3] = vec3[3](normalize(vec3(-.8,1.6,1.)), normalize(vec3(1.5,.4,1.)), normalize(vec3(.2,1.,-1.))); float I[3] = float[3](.8,.35,.25);
  float d = 0., s = 0.; for (int i = 0; i < 3; i++) { d += I[i] * max(dot(n, L[i]), 0.); s += I[i] * pow(max(reflect(-L[i], n).z, 0.), 24.); }
  vec3 c = C.rgb * (.42 + .62 * d) + vec3(.06 * s); float a = C.a * (.82 + .18 * (1. - n.z)); o = vec4(c * a, a); }`;

// 4x4 matrices are column-major arrays
const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o };
const move = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
const turnX = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]) };
// a node's place: [x, y, z mm, turn about x, turn about z] (the turn about z is about the model's own z axis: Case 10's dial)
const place = v => { if (v.length === 16) return v; const [x, y, z, a, b] = v; let T = move(x, y, z); if (a) T = mul(T, turnX(a)); if (b) T = mul(T, turnZ(b)); return T };
const turnZ = a => { const c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]) };

const zoomed = (e, b, Z, W, H) => { const z = Z?.z || 1; for (let i = 0; i < 16; i++) e[i] = b[i]; if (z === 1 || !W || !H) return e;   // the zoom of hero.js: a scale about the page, after the projection (Z.ox, Z.oy in px)
  const tx = z - 1 + 2 * Z.ox / W, ty = 1 - z - 2 * Z.oy / H; for (let c = 0; c < 4; c++) { const w = b[c * 4 + 3]; e[c * 4] = z * b[c * 4] + tx * w; e[c * 4 + 1] = z * b[c * 4 + 1] + ty * w } return e };
// The products: the movement comes with the model (doc.live, one place per picture of the series), the steps and the speed from the page.
// It plays there and back, or round (loop), with a rest at each end, exactly like the picture series.
function posed(doc, H, home) {
  const U = doc.live.sub || 1, N = (doc.live.n - 1) / U + 1, fps = H.fps || 12, go = (N - 1) / fps, r0 = H.rest ?? 1, back = !H.loop && H.back !== false, len = H.loop ? N / fps + (H.rest ?? 0) : r0 + go + r0 + (back ? go : 0);
  const W = doc.live.time, even = n => { if (!W) return n; const v = n / (N - 1); let i = 1; while (i < W.length - 1 && W[i] < v) i++; return (i - 1 + (v - W[i - 1]) / (W[i] - W[i - 1])) / U }, when = n => W ? W[Math.round(n * U)] * (N - 1) : n;   // time: the movement at an even pace where the pictures are not evenly spaced
  const at = t => H.loop ? Math.min(N - 1, t * fps) : t < r0 ? 0 : t < r0 + go ? (t - r0) * fps : t < 2 * r0 + go ? N - 1 : (len - t) * fps, C = doc.nodes.map(home);
  const steps = (H.steps || []).map(([f, w]) => { const t = H.loop ? f / fps : f ? r0 + when(Math.min(f, N - 1)) / fps : 0; return [t, t, w, t + .001] });
  const turn = ([x, y, z, w], [a, b, c]) => { const p = 2 * (y * c - z * b), q = 2 * (z * a - x * c), r = 2 * (x * b - y * a); return [a + w * p + y * r - z * q, b + w * q + z * p - x * r, c + w * r + x * q - y * p] };
  return { len, steps, act(t) { const u = Math.max(0, Math.min(N - 1, even(at(t)))) * U, i = Math.floor(u + 1e-6), f = Math.max(0, u - i), j = Math.min((N - 1) * U, i + 1), s = {};
    doc.live.moves.forEach((m, k) => { if (!m) return; const a = m[i], b = m[j]; if (a.length > 7) { s[doc.nodes[k].name] = new Float32Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1]); return }   // waiting outside the picture
      // between two places a part turns about its own middle, and its middle goes straight. A part that jumps (the next pencil) is not flown across the picture
      const c = C[k], A = turn(a, c).map((v, n) => v + a[4 + n]), E = turn(b, c).map((v, n) => v + b[4 + n]), g = b.length > 7 || Math.hypot(E[0] - A[0], E[1] - A[1], E[2] - A[2]) > doc.size * .5 ? 0 : f;
      const d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], o = Math.acos(Math.min(1, Math.abs(d))), S = Math.sin(o), ka = o < 1e-3 ? 1 - g : Math.sin((1 - g) * o) / S, kb = (o < 1e-3 ? g : Math.sin(g * o) / S) * (d < 0 ? -1 : 1), v = [0, 1, 2, 3].map(n => a[n] * ka + b[n] * kb), l = Math.hypot(...v), Q = v.map(n => n / l), [x, y, z, w] = Q, r = turn(Q, c), T = [0, 1, 2].map(n => A[n] + (E[n] - A[n]) * g - r[n]);
      s[doc.nodes[k].name] = new Float32Array([1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0, 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0, 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0, ...T, 1]) }); return s } };
}
export async function mountModel(el, name, { rect, ctl, dpr = 2, onProgress, hollow = false, path = {} } = {}) {
  const at = f => new URL(f, import.meta.url).href, ACT = ACTS[name];
  const tex = HAS_BOARD[name] ? Object.assign(new Image(), { fetchPriority: 'low', src: at(name + (hollow ? '-board-lines.webp' : '-board.webp')) }) : null;   // a line drawing gets the board as a drawing too (cad/board_lines.py)   // the board picture comes alongside the model, not after it
  const res = await fetch(at(name + '.nrl.gz'), { priority: 'low' }); if (!res.ok) throw new Error(name + '.nrl ' + res.status);   // low: anything the page asks for meanwhile goes first
  const buf = await unpack(res); onProgress?.(+res.headers.get('content-length') || buf.byteLength);
  const jl = new DataView(buf).getUint32(0, true), doc = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, jl))), B = 4 + jl, A = ACT || posed(doc, path, d => { const o = d.nv ? d.pos : d.seg, P = new Int16Array(buf, B + o, (d.nv || d.ns) * 4), lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9]; for (let i = 0; i < P.length; i += 4) for (let j = 0; j < 3; j++) { lo[j] = Math.min(lo[j], P[i + j]); hi[j] = Math.max(hi[j], P[i + j]) } return lo.map((v, j) => doc.mid[j] + (v + hi[j]) / 2 * doc.half / 32000) }), SIL = !!doc.sil; ctl.len = A.len;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true, stencil: true, powerPreference: 'low-power' }); if (!gl) throw new Error('no WebGL2');
  const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o) } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return new Proxy({}, { get: (c, k) => k === 'id' ? p : c[k] ??= gl.getUniformLocation(p, k) }) };
  const solid = prog(VS, FS), line = prog(VS, LS), edge = prog(VS, ES), rim = prog(OV, ES), pickP = prog(VS, PS), flat = prog(BV, LS), fig = prog(WV, WF);
  const TIERS = SIL || doc.nodes.some(d => d.nc), xs = SIL && prog(XS, XF), xe = TIERS && prog(XV, XF), xd = TIERS && prog(DV, DF);   // Case 10: lines in tiers
  const vbo = (data, loc, size, type, norm = false) => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, type, norm, 0, 0) };
  const mesh = d => { const v = gl.createVertexArray(); gl.bindVertexArray(v); vbo(new Int16Array(buf, B + d.pos, d.nv * 4), 0, 4, gl.SHORT); vbo(new Int8Array(buf, B + d.nor, d.nv * 4), 1, 4, gl.BYTE, true);
    if (d.uv !== undefined) d.uv16 ? vbo(new Uint16Array(buf, B + d.uv, d.nv * 2), 2, 2, gl.UNSIGNED_SHORT, true) : vbo(new Float32Array(buf, B + d.uv, d.nv * 2), 2, 2, gl.FLOAT);
    const i = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, d.i16 ? new Uint16Array(buf, B + d.idx, d.ni) : new Uint32Array(buf, B + d.idx, d.ni), gl.STATIC_DRAW); gl.bindVertexArray(null); return { v, n: d.ni, t: d.i16 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_INT } };   // slim_nrl.py: 16-bit indices and texture coordinates where they fit
  // the blob starts on a 4-byte boundary because the header is padded
  const nodes = doc.nodes.map(d => { const o = { name: d.name.replace('_glass', ''), glass: d.name.endsWith('_glass'), tri: d.ni ? mesh(d) : null, board: d.board ? mesh(d.board) : null, has: d.has };
    if (d.ns) { const v = gl.createVertexArray(); gl.bindVertexArray(v); vbo(new Int16Array(buf, B + d.seg, d.ns * 4), 0, 4, gl.SHORT); gl.bindVertexArray(null); o.seg = { v, n: d.ns } }
    if (TIERS) {   // one instance per line: both ends side by side
      const inst = (data, size, type, step) => { const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
        for (let i = 0; i < size; i++) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, 4, type, false, step * size, step * i); gl.vertexAttribDivisor(i, 1) } gl.bindVertexArray(null); return v };
      if (d.ns) o.ed = { v: inst(new Int16Array(buf, B + d.seg, d.ns * 4), 2, gl.SHORT, 8), n: d.ns / 2 };
      if (SIL && d.ni) {   // every triangle that is part of a curve, with its three normals
        const P = new Int16Array(buf, B + d.pos, d.nv * 4), Nn = new Int8Array(buf, B + d.nor, d.nv * 4), T = d.i16 ? new Uint16Array(buf, B + d.idx, d.ni) : new Uint32Array(buf, B + d.idx, d.ni), keep = [];
        for (let i = 0; i < d.ni; i += 3) { const [a, b, c] = [T[i] * 4, T[i + 1] * 4, T[i + 2] * 4]; if ([b, c].some(k => Math.abs(Nn[a] - Nn[k]) + Math.abs(Nn[a + 1] - Nn[k + 1]) + Math.abs(Nn[a + 2] - Nn[k + 2]) > 5)) keep.push(a, b, c) }
        const n = keep.length / 3, D = new ArrayBuffer(n * 36), p = new Int16Array(D), q8 = new Int8Array(D); keep.forEach((v, i) => { const r = (i / 3 | 0) * 36, k = i % 3; for (let j = 0; j < 4; j++) { p[r / 2 + k * 4 + j] = P[v + j]; q8[r + 24 + k * 4 + j] = Nn[v + j] } });
        const v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, D, gl.STATIC_DRAW);
        for (let i = 0; i < 6; i++) { gl.enableVertexAttribArray(i); i < 3 ? gl.vertexAttribPointer(i, 4, gl.SHORT, false, 36, i * 8) : gl.vertexAttribPointer(i, 4, gl.BYTE, true, 36, 24 + (i - 3) * 4); gl.vertexAttribDivisor(i, 1) } gl.bindVertexArray(null); if (n) o.sil = { v, n } }
      if (d.nc) o.cy = { v: inst(new Float32Array(buf, B + d.cyl, d.nc * 12), 3, gl.FLOAT, 16), n: d.nc };
    } return o });
  const pal = new Float32Array(96 * 4); doc.palette.forEach(([r, g, b, a, d, s, p], i) => pal.set([r, g, b, a, d, s, p, TIERS ? doc.palette[i][8] : 0], i * 8));
  // theme: in "North star" the brand red parts turn to its blue, keeping their lightness (as star_images.py does for the pictures)
  const RED = doc.palette.map(([r, g, b], i) => [i, r, g, b]).filter(([, r, g, b]) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b), s = mx ? (mx - mn) / mx : 0; let h = mx === r ? ((g - b) / (mx - mn || 1)) * 60 : 999; h = (h + 360) % 360; return s > .45 && mx > .2 && Math.min(Math.abs(h - 5), 360 - Math.abs(h - 5)) < 16 });
  // colours that are not parts come from the theme (site.css, Figma "Theme"): the accent, the water, the wearer
  const css = (v, d) => { const h = getComputedStyle(document.documentElement).getPropertyValue(v).trim(); return /^#[0-9a-f]{6}$/i.test(h) ? [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255) : d };
  let beam, WATER, SKIN;
  // the coloured models wear their client's colour, as the pictures do (cad/colab/batch/brand/make.py); line drawings keep the site's accent
  const CLIENT = hollow ? null : { pcb: [217, 162, 27], flow: [14, 140, 140], exo: [154, 39, 67], rig: [208, 138, 20], station: [194, 48, 42] }[name];
  const tint = () => { const star = document.documentElement.dataset.theme === 'star'; beam = css('--th-accent', [.88, .19, .12]);
    const w = css('--th-water', [.10, .45, .86]); WATER = [w.map(v => v + (1 - v) * .35), w]; SKIN = css('--th-figure', [.55, .55, .56]);
    for (const [i, r, g, b] of RED) { if (CLIENT) { pal.set(CLIENT.map(v => v / 255), i * 8); continue } if (!star) { pal.set([r, g, b], i * 8); continue } const v = Math.max(r, g, b) * .966, s = (Math.max(r, g, b) - Math.min(r, g, b)) / Math.max(r, g, b);   // hue 227°, as #1740D8
      const f = 227 / 60 - 3; pal.set([v * (1 - s), v * (1 - s * f), v], i * 8) } };
  for (const [i] of RED) pal[i * 8 + 7] = 1;   // accent parts: their edges take the accent in a line drawing
  tint(); addEventListener('nrl', e => { if (e.detail.key === 'theme') { tint(); frame() } });
  if (doc.nodes.some(n => n.board)) {
    const im = tex || Object.assign(new Image(), { src: at(name + (hollow ? '-board-lines.webp' : '-board.webp')) }); await im.decode();
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.SRGB8_ALPHA8 && gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const x = gl.getExtension('EXT_texture_filter_anisotropic'); if (x) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  }
  // scan light and fill stream for Case 08, rewritten each frame
  const fxV = gl.createVertexArray(), fxB = gl.createBuffer(); gl.bindVertexArray(fxV); gl.bindBuffer(gl.ARRAY_BUFFER, fxB); gl.bufferData(gl.ARRAY_BUFFER, 2400 * 8, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.SHORT, false, 0, 0); gl.bindVertexArray(null);
  const q = doc.half / 32000, C = doc.cam, fx = pts => new Int16Array(pts.flatMap(p => [...p.map((v, i) => (v - doc.mid[i]) / q), 0]));
  el.append(canvas);

  // water: long streaks at fixed places in the bore, slower near the wall as in a real pipe (1/7 power law)
  const DROPS = Array.from({ length: 64 }, (_, i) => { const r = 24.5 * Math.sqrt((i + .5) / 64), a = i * 2.39996; return { y: r * Math.cos(a), z: r * Math.sin(a), v: (1 - r / 26) ** (1 / 7), x: (i * 97) % 280, l: 14 + (i * 7) % 13 } });
  const RING = Array.from({ length: 37 }, (_, i) => [25.6 * Math.cos(i * Math.PI / 18), 25.6 * Math.sin(i * Math.PI / 18)]);
  let W = 0, H = 0, where = null, HOT = 0, HL = accent(), want = null, got = 0, deepAt = null, pickBuf = null;
  const bV = gl.createVertexArray(), bB = gl.createBuffer(); gl.bindVertexArray(bV); gl.bindBuffer(gl.ARRAY_BUFFER, bB); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  const wV = gl.createVertexArray(), wB = gl.createBuffer(); gl.bindVertexArray(wV); gl.bindBuffer(gl.ARRAY_BUFFER, wB); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12); gl.bindVertexArray(null);
  // the pick buffer: each part group drawn in its own number, read under the pointer
  const fbo = () => { const w = canvas.width, h = canvas.height; if (pickBuf?.w === w && pickBuf?.h === h) return pickBuf.f;
    if (pickBuf) { gl.deleteFramebuffer(pickBuf.f); gl.deleteTexture(pickBuf.t); gl.deleteRenderbuffer(pickBuf.d) }
    const f = gl.createFramebuffer(), tx = gl.createTexture(), d = gl.createRenderbuffer(); gl.bindTexture(gl.TEXTURE_2D, tx); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
    gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tx, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
    pickBuf = { w, h, f, t: tx, d }; return f };
  // Case 10: which other groups stay readable when one is hot (the rest of its station), and the three depth pictures
  const REL = new Float32Array(32); let deep = null;
  const relate = () => { REL.fill(0); const G = doc.groups || [], h = G[HOT - 1]; G.forEach((g, i) => REL[i + 1] = i + 1 === HOT ? 1 : h?.st && g.st === h.st ? .5 : 0) };
  const depths = () => { const w = canvas.width, h = canvas.height; if (deep?.w === w && deep?.h === h) return deep; deep?.f.forEach((f, i) => { gl.deleteFramebuffer(f); gl.deleteTexture(deep.t[i]) });
    deep = { w, h, f: [], t: [] }; for (let i = 0; i < 3; i++) { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, w, h);
      for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); deep.f.push(f); deep.t.push(t) }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); return deep };
  function tiered(s, each, k, D) {
    const LAY = !SIL || doc.tiers, d = depths(), w = d.w, h = d.h; gl.disable(gl.BLEND); gl.disable(gl.POLYGON_OFFSET_FILL); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.depthFunc(gl.LESS); gl.viewport(0, 0, w, h);
    (!LAY ? [[-1, 9]] : [[1.5, 3.5], [.5, 1.5], [-1, .5]]).forEach(([lo, hi], i) => { gl.bindFramebuffer(gl.FRAMEBUFFER, d.f[i]); gl.clear(gl.DEPTH_BUFFER_BIT);
      if (i) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, d.f[i - 1]); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.FRAMEBUFFER, d.f[i]) }
      gl.useProgram(xd.id); gl.uniform1f(xd.lo, lo); gl.uniform1f(xd.hi, hi); each(xd, n => { if (n.tri && !n.glass && !(n.has && !n.has.some(v => v >= lo && v <= hi))) { gl.bindVertexArray(n.tri.v); gl.drawElements(gl.TRIANGLES, n.tri.n, n.tri.t, 0) } }) });
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    const dp = w / W, z = ctl.zoom?.z || 1, u = Math.max(SIL ? rect.w / 1422 : k, .46) * dp * Math.min(1.5, z);   // widths are those of the drawing (1422 mm wide), never thinner than on the desktop page
    d.t.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t) }); gl.activeTexture(gl.TEXTURE0);
    for (const xe_ of SIL ? [xs, xe] : [xe]) { const xe = xe_; gl.useProgram(xe.id); for (const i of [0, 1, 2]) gl.uniform1i(xe['D' + i], LAY ? i : 0); gl.uniform1f(xe.bi, SIL ? doc.half * .0012 : .5); gl.uniform1f(xe.od, SIL ? doc.size * .035 : 45); gl.uniform1f(xe.sp, xe === xs ? 1.9 * dp * Math.max(1, z * .8) : 1.3);   // an outline sits up to half a pixel inside the edge of its facets
    gl.uniform2f(xe.res, w, h); gl.uniform1f(xe.mm, .5 / D); gl.uniform1f(xe.px, 1 / (k * z * dp)); gl.uniform1f(xe.u, u); gl.uniform1f(xe.wide, Math.max(1, 3.4 * u)); gl.uniform1f(xe.full, hollow ? 0 : 1);
    gl.uniform1f(xe.hot, HOT); gl.uniform1fv(xe.REL, REL); gl.uniform3f(xe.ink, .04, .06, .11); gl.uniform3fv(xe.acc, HL); }
    if (SIL) { gl.useProgram(xs.id); gl.uniform1f(xs.lift, doc.size * .002 / D) }
    if (SIL) each(xs, (n, m) => { if (!n.sil) return; const e = [m[2], m[6], m[10]], l = Math.hypot(...e); gl.uniform3f(xs.eye, e[0] / l, e[1] / l, e[2] / l); gl.bindVertexArray(n.sil.v); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, n.sil.n) });
    each(xe, (n, m) => { const e = [m[2], m[6], m[10]], l = Math.hypot(...e); gl.uniform3f(xe.eye, e[0] / l, e[1] / l, e[2] / l);
      if (n.ed) { gl.uniform1f(xe.kind, 0); gl.bindVertexArray(n.ed.v); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, n.ed.n) }
      if (n.cy) { gl.uniform1f(xe.kind, 1); gl.bindVertexArray(n.cy.v); for (const g of [-1, 1]) { gl.uniform1f(xe.sgn, g); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, n.cy.n) } } });
    d.t.forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, null) }); gl.activeTexture(gl.TEXTURE0); gl.enable(gl.DEPTH_TEST);
  }
  function frame() {
    const s = A.act(ctl.t), [fxX, fxY, fw, fh] = C.frame, r = rect, k = r.w / fw, D = doc.half * 4, m = doc.mid, pan = s.pan || 0;
    // world -> turned about the model's middle -> view axes -> the still's frame -> clip space
    const R = mul(move(m[0] - pan, m[1], m[2]), mul(turnZ(ctl.yaw || 0), move(pan - m[0], -m[1], -m[2]))), V = new Float32Array(16);
    const cp = Math.cos(ctl.pitch || 0), sp = Math.sin(ctl.pitch || 0), Y = C.y.map((v, i) => v * cp - C.z[i] * sp), Z = C.z.map((v, i) => v * cp + C.y[i] * sp);
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mo = m.map((v, i) => v - C.o[i]);
    const sx = 2 * k / W, sy = 2 * k / H, offU = dot(mo, C.x) + pan * C.x[0], offV = dot(mo, C.y) + pan * C.y[0];
    for (let i = 0; i < 3; i++) { V[i * 4] = C.x[i] * sx; V[i * 4 + 1] = Y[i] * sy; V[i * 4 + 2] = -Z[i] / D }
    V[12] = 2 * r.x / W - 1 + (offU - fxX) * sx - dot(m, C.x) * sx; V[13] = 1 - 2 * r.y / H + (offV + fxY) * sy - dot(m, Y) * sy; V[14] = dot(m, Z) / D; V[15] = 1;
    if (SIL && (ctl.yaw || ctl.pitch)) {   // the products: turned, a model taken apart may be wider than the picture; it steps back and to the side just enough
      const T = mul(V, R), xs_ = [], ys = []; for (const p of doc.hull) { xs_.push(T[0] * p[0] + T[4] * p[1] + T[8] * p[2] + T[12]); ys.push(T[1] * p[0] + T[5] * p[1] + T[9] * p[2] + T[13]) }
      const e = ease((Math.abs(ctl.yaw || 0) + Math.abs(ctl.pitch || 0)) * 1.6), x0 = Math.min(...xs_), x1 = Math.max(...xs_), y0 = Math.min(...ys), y1 = Math.max(...ys), lo = -1 + 2 * 72 / H, hi = .95, g = .95;
      const S = mix(1, Math.min(1, 2 * g / (x1 - x0), (hi - lo) / (y1 - y0)), e), hold = (a, b, l, h) => a * S < l ? l - a * S : b * S > h ? h - b * S : 0, tx = hold(x0, x1, -g, g) * e, ty = hold(y0, y1, lo, hi) * e;
      for (let i = 0; i < 4; i++) { V[i * 4] *= S; V[i * 4 + 1] *= S } V[12] += tx; V[13] += ty }
    zoomed(V, V.slice(), ctl.zoom, W, H); const VR = mul(V, R); where = { VR, s, R };
    if (want) { const [px, py] = want; want = null; gl.bindFramebuffer(gl.FRAMEBUFFER, fbo()); gl.viewport(0, 0, canvas.width, canvas.height);
      // its own state, set before the clear: the last frame ends with depth writes off (so a clear would leave the old depth
      // and nothing would pass), and can end on depthFunc GREATER (the x-ray pass)
      gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.colorMask(true, true, true, true); gl.disable(gl.BLEND); gl.depthMask(true); gl.disable(gl.STENCIL_TEST); gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const T0 = n => place(s[n.name] || [0, 0, 0]);
      gl.useProgram(pickP.id); gl.uniform3fv(pickP.mid, m); gl.uniform1f(pickP.q, q); gl.uniform4fv(pickP.P, pal);
      for (const n of nodes) { if (s[n.name] === null || n.glass) continue; gl.uniformMatrix4fv(pickP.M, false, mul(VR, T0(n))); gl.uniform1f(pickP.nid, nodes.indexOf(n)); for (const b of [n.tri, n.board]) if (b) { gl.bindVertexArray(b.v); gl.drawElements(gl.TRIANGLES, b.n, b.t, 0) } }
      const px1 = new Uint8Array(4), d = canvas.width / W; gl.readPixels(Math.round(px * d), Math.round(canvas.height - py * d), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px1); got = px1[0]; deepAt = [px1[1], (px1[2] + px1[3] / 255) / 255]; gl.bindFramebuffer(gl.FRAMEBUFFER, null) }
    // depth writes on before the clear: a frame drawn twice before the page shows it must start from an empty depth buffer
    gl.viewport(0, 0, canvas.width, canvas.height); gl.depthMask(true); gl.clearColor(0, 0, 0, 0); gl.clearStencil(0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1); gl.disable(gl.BLEND); gl.depthMask(true);
    const each = (p, fn) => { gl.useProgram(p.id); gl.uniform3fv(p.mid, m); gl.uniform1f(p.q, q); gl.uniform4fv(p.P, pal);
      for (const n of nodes) { const sv = s[n.name]; if (sv === null) continue; const T = place(sv?.length ? sv : [0, 0, 0]), w = mul(R, T), nm = new Float32Array(9);
        const mv = mul(VR, T); gl.uniformMatrix4fv(p.M, false, mv);
        for (let c = 0; c < 3; c++) { const v = [w[c * 4], w[c * 4 + 1], w[c * 4 + 2]]; nm[c * 3] = dot(v, C.x); nm[c * 3 + 1] = dot(v, Y); nm[c * 3 + 2] = dot(v, Z) }
        if (p === solid) gl.uniformMatrix3fv(p.N, false, nm); fn(n, mv) } };
    const glass = s.wet || 0, pipe = n => n.name === 'pipe';
    gl.useProgram(solid.id); gl.uniform1f(solid.al, 1); gl.uniform1f(solid.xray, 0); gl.uniform1f(solid.hollow, hollow ? 1 : 0); gl.uniform1f(solid.hot, HOT); gl.uniform3fv(solid.hl, HL); gl.uniform1f(solid.tiers, TIERS ? 1 : 0); if (TIERS) { relate(); gl.uniform1fv(solid.REL, REL) }
    each(solid, n => { if (n.glass || glass && pipe(n)) return; if (n.tri) { gl.uniform1f(solid.board, 0); gl.bindVertexArray(n.tri.v); gl.drawElements(gl.TRIANGLES, n.tri.n, n.tri.t, 0) } if (n.board) { gl.uniform1f(solid.board, 1); gl.bindVertexArray(n.board.v); gl.drawElements(gl.TRIANGLES, n.board.n, n.board.t, 0) } });
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    if (TIERS && !hollow) { gl.uniform1f(solid.al, .16); each(solid, n => { if (n.glass) { gl.bindVertexArray(n.tri.v); gl.drawElements(gl.TRIANGLES, n.tri.n, n.tri.t, 0) } }); gl.uniform1f(solid.al, 1) }   // polycarbonate
    if (HOT && !(TIERS && hollow)) {   // where other parts cover the hot one, it still shows, lighter
      gl.depthFunc(gl.GREATER); gl.uniform1f(solid.xray, 1);
      each(solid, n => { if (n.glass) return; for (const b of [n.tri, n.board]) if (b) { gl.uniform1f(solid.board, 0); gl.bindVertexArray(b.v); gl.drawElements(gl.TRIANGLES, b.n, b.t, 0) } });
      gl.uniform1f(solid.xray, 0); gl.depthFunc(gl.LESS);
    }
    const draw = (pts, c, mode = gl.TRIANGLES) => { gl.bindVertexArray(fxV); gl.bindBuffer(gl.ARRAY_BUFFER, fxB); gl.bufferSubData(gl.ARRAY_BUFFER, 0, fx(pts)); gl.useProgram(line.id); gl.uniform3fv(line.mid, m); gl.uniform1f(line.q, q); gl.uniformMatrix4fv(line.M, false, VR); gl.uniform4f(line.C, ...c); gl.drawArrays(mode, 0, pts.length) };
    if (glass) {
      const go = (ctl.clock || 0) * 46, quad = (a, b, w) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], u = dot(d, C.x), v = dot(d, Y), L = Math.hypot(u, v) || 1, n = C.x.map((e, i) => (e * -v + Y[i] * u) / L * w), p = (q, k) => q.map((e, i) => e + n[i] * k); return [p(a, 1), p(a, -1), p(b, 1), p(b, 1), p(a, -1), p(b, -1)] };
      const wall = []; for (let i = 0; i < 36; i++) { const [a, b] = [RING[i], RING[i + 1]]; wall.push([-139, ...a], [139, ...a], [-139, ...b], [-139, ...b], [139, ...a], [139, ...b]) }
      draw(wall, [...WATER[0], .2 * glass]);
      draw(RING.slice(0, 36).flatMap((a, i) => [[-139, 0, 0], [-139, ...a], [-139, ...RING[i + 1]]]), [...WATER[0], .36 * glass]);
      draw(DROPS.flatMap(d => { const x = (d.x + go * d.v * (.25 + .75 * s.flow)) % 280 - 140, e = Math.min(139, x + d.l * (.3 + .7 * s.flow)); return quad([Math.max(-139, x), d.y, d.z], [e, d.y, d.z], .42) }), [...WATER[1], .8 * glass]);
      const len = BEAM.slice(1).map((b, i) => Math.hypot(b[0] - BEAM[i][0], b[2] - BEAM[i][2])), all = len.reduce((a, b) => a + b);
      const on = k => { let d = Math.max(0, Math.min(1, k)) * all, i = 0; while (i < len.length - 1 && d > len[i]) d -= len[i++]; return BEAM[i].map((v, j) => v + (BEAM[i + 1][j] - v) * d / len[i]) };
      gl.disable(gl.DEPTH_TEST);                                    // the beam is drawn over the glass, so it can always be followed
      draw(BEAM.slice(1).flatMap((b, i) => quad(BEAM[i], b, .7)), [...beam, .55 * glass]);
      // a pulse with the flow, then one against it
      const u = (ctl.clock || 0) / .9, back = Math.floor(u) % 2, h = u % 1 * 1.3 - .15, P = [];
      for (let i = 0; i < 8; i++) { const a = h - i * .022, b = a - .016; if (b > 0 && a < 1) P.push(...quad(on(back ? 1 - a : a), on(back ? 1 - b : b), 3.6 - i * .4)) }
      if (P.length) draw(P, [...beam, glass]);
      gl.enable(gl.DEPTH_TEST);
      gl.useProgram(solid.id); gl.uniform1f(solid.al, 1 - .8 * glass); each(solid, n => { if (!pipe(n)) return; gl.uniform1f(solid.board, 0); gl.bindVertexArray(n.tri.v); gl.drawElements(gl.TRIANGLES, n.tri.n, n.tri.t, 0) });
    }
    if (TIERS) tiered(s, each, k, D);
    else if (hollow) {   // as cad/lines.py draws: visible edges in ink, hidden ones thin and light behind the faces
      const ink = [.04, .06, .11];
      gl.enable(gl.CULL_FACE); gl.cullFace(gl.FRONT); each(rim, n => { if (!n.tri || pipe(n)) return; gl.uniform2f(rim.res, gl.drawingBufferWidth, gl.drawingBufferHeight); gl.uniform1f(rim.w, Math.max(1, gl.drawingBufferWidth / Math.max(1, gl.canvas.clientWidth))); gl.uniform3fv(rim.acc, HL); gl.uniform4f(rim.C, ...ink, 1); gl.bindVertexArray(n.tri.v); gl.drawElements(gl.TRIANGLES, n.tri.n, n.tri.t, 0) }); gl.disable(gl.CULL_FACE);
      gl.useProgram(edge.id); gl.uniform3fv(edge.acc, HL);
      gl.depthFunc(gl.GREATER); each(edge, n => { if (n.seg) { gl.uniform4f(edge.C, ...ink, .16); gl.bindVertexArray(n.seg.v); gl.drawArrays(gl.LINES, 0, n.seg.n) } });
      gl.depthFunc(gl.LEQUAL); each(edge, n => { if (n.seg) { gl.uniform4f(edge.C, ...ink, .92); gl.bindVertexArray(n.seg.v); gl.drawArrays(gl.LINES, 0, n.seg.n) } }); gl.depthFunc(gl.LESS);
      if (name === 'flow' && s.pipe !== null) {   // a cylinder has no edges along its length: draw its two outlines for this view (DN50, OD 60, x -140..140)
        const yw = ctl.yaw || 0, dy = -Math.sin(yw) * Z[0] + Math.cos(yw) * Z[1], dz = Z[2], L = Math.hypot(dy, dz) || 1, ny = -dz / L * 30, nz = dy / L * 30;
        gl.depthFunc(gl.LEQUAL); draw([[-140, ny, nz], [140, ny, nz], [-140, -ny, -nz], [140, -ny, -nz]], [...ink.map(v => v * .92), .92], gl.LINES); gl.depthFunc(gl.LESS);
      }
    } else each(line, n => { if (n.seg) { gl.uniform4f(line.C, .1, .1, .1, .42); gl.bindVertexArray(n.seg.v); gl.drawArrays(gl.LINES, 0, n.seg.n) } });
    if (s.beam >= 0) { const x = 120 + mix(-42, 42, s.beam), e = Math.min(1, 6 * Math.min(s.beam, 1 - s.beam)); draw([[120, 0, 346], [x, -42, 121], [x, 42, 121]], [...beam, .34 * e]); draw([[x, -42, 121], [x, 42, 121]], [...beam, e], gl.LINES) }
    // shapes made here are float mm: the int16 path above wraps past about 300 mm from the middle (the cup at the dispenser is 362 mm out)
    const F = (pts, c, n) => { gl.bindVertexArray(bV); gl.bindBuffer(gl.ARRAY_BUFFER, bB); gl.bufferData(gl.ARRAY_BUFFER, pts, gl.DYNAMIC_DRAW); gl.useProgram(flat.id); gl.uniformMatrix4fv(flat.M, false, VR); gl.uniform4f(flat.C, ...c); gl.drawArrays(gl.TRIANGLES, 0, n ?? pts.length / 3) };
    if (s.fill > 0) { const c = [100 + s.x, 0, 100 + 12 * Math.min(1, s.fill * 1.4)], o = a => [c[0] + 42 * Math.cos(a), 42 * Math.sin(a), c[2]], D = []; for (let i = 0; i < 36; i++) D.push(...c, ...o(i * Math.PI / 18), ...o((i + 1) * Math.PI / 18)); F(new Float32Array(D), [...WATER[1], .95]) }
    if (s.pour) { const lo = 100 + 12 * Math.min(1, (s.fill || 0) * 1.4); F(new Float32Array([217, 0, 160, 223, 0, 160, 219.5, 0, lo, 219.5, 0, lo, 223, 0, 160, 221.5, 0, lo]), [...WATER[1], .95]) }
    if (s.wear > 0 || s.assist > 0) {
      const g = s.gait;
      if (s.wear > 0) {   // one even layer: each pixel of the wearer is drawn once, behind the frame where the frame is in front
        const pts = wearer(g), nm = new Float32Array(9), n = pts.length / 6;
        for (let c = 0; c < 3; c++) { const v = [R[c * 4], R[c * 4 + 1], R[c * 4 + 2]]; nm[c * 3] = dot(v, C.x); nm[c * 3 + 1] = dot(v, Y); nm[c * 3 + 2] = dot(v, Z) }
        gl.bindVertexArray(wV); gl.bindBuffer(gl.ARRAY_BUFFER, wB); gl.bufferData(gl.ARRAY_BUFFER, pts, gl.DYNAMIC_DRAW);
        gl.useProgram(fig.id); gl.uniformMatrix4fv(fig.M, false, VR); gl.uniformMatrix3fv(fig.N, false, nm); gl.uniform4f(fig.C, ...SKIN, (hollow ? .14 : .5) * s.wear);   // in a line drawing the wearer is a pale ghost behind the frame's lines
        // first its nearest surface into the depth buffer, then that surface alone, lit, once per pixel
        gl.colorMask(false, false, false, false); gl.depthMask(true); gl.drawArrays(gl.TRIANGLES, 0, n);
        gl.colorMask(true, true, true, true); gl.depthMask(false); gl.depthFunc(gl.LEQUAL);
        gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.drawArrays(gl.TRIANGLES, 0, n);
        gl.disable(gl.STENCIL_TEST); gl.depthFunc(gl.LESS);
      }
      if (s.assist > 0) {   // an arc at each actuator: how far it reaches is how hard it pushes, the way it points is the way it turns the hip
        gl.disable(gl.DEPTH_TEST); const P = [];
        for (const [sx, side] of [[1, g.r], [-1, g.l]]) {
          const [ext, flex] = torque(sx > 0 ? g.u : g.u + .5), k = Math.max(ext, flex), dir = ext > flex ? -1 : 1, a0 = side[0], a1 = a0 + dir * k * 1.5, n = 24; if (k < .12) continue;   // no sliver when the hip is not pushed
          const pt = (a, rr) => [sx * 214, rr * Math.sin(a), -rr * Math.cos(a)];
          for (let i = 0; i < n; i++) { const u = a0 + (a1 - a0) * i / n, v = a0 + (a1 - a0) * (i + 1) / n; P.push(...pt(u, 118), ...pt(u, 140), ...pt(v, 118), ...pt(v, 118), ...pt(u, 140), ...pt(v, 140)) }
          if (k > .08) { const e = a1 + dir * .28; P.push(...pt(a1, 104), ...pt(a1, 154), ...pt(e, 129)) }
        }
        F(new Float32Array(P), [...HL, .95 * s.assist]); gl.enable(gl.DEPTH_TEST);
      }
    }
    gl.bindVertexArray(null);
  }
  // el.clientWidth is in design px; the box on screen says how many real pixels that is
  function size() { W = el.clientWidth; H = el.clientHeight; const b = el.getBoundingClientRect(); if (!W || !b.width) return; const d = Math.min(dpr, devicePixelRatio || 1) * b.width / W; canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); frame() }
  new ResizeObserver(size).observe(el); size();
  canvas.addEventListener('webglcontextlost', e => e.preventDefault());
  // a point on a part -> px in el, wherever the part is now
  const project = (node, p) => { if (!where) return null; const M = mul(where.VR, place(where.s[node] || [0, 0, 0]));   // place() also turns Case 10's dial
    return [0, 1].map(i => M[i] * p[0] + M[4 + i] * p[1] + M[8 + i] * p[2] + M[12 + i]).map((c, i) => i ? (1 - c) / 2 * H : (c + 1) / 2 * W) };
  const G = doc.groups || [];
  let spotOf = null; const view = () => [ctl.t, ctl.yaw, ctl.pitch, ctl.zoom?.z, ctl.zoom?.ox, ctl.zoom?.oy, W].join();
  // the point of a node that lies under a point of the picture, at the group's own depth (the middle of its box is deep enough: the view is parallel, so only the picture place counts)
  const under = (node, x, y) => { const M = mul(where.VR, place(where.s[node] || [0, 0, 0])), g = (doc.groups || []).find(g => g.node === node && g.at), c = [2 * x / W - 1, 1 - 2 * y / H], p = g.at.slice(), s = project(node, p);
    const X = [M[0], M[4], M[8]], Y = [M[1], M[5], M[9]], du = c[0] - (2 * s[0] / W - 1), dv = c[1] - (1 - 2 * s[1] / H); return p.map((v, i) => v + X[i] * du / dt(X, X) + Y[i] * dv / dt(Y, Y)) };
  // the part group under a point of el (px), and the place on it nearest that point
  const pick = (x, y) => { want = [x, y]; frame(); const g = G[got - 1]; if (!g) return null;
    if (SIL) {   // the products: the leader ends on the very point under the pointer, on the part that shows there
      const node = nodes[deepAt[0]].name, M = mul(where.VR, place(where.s[node] || [0, 0, 0])), c = [2 * x / W - 1 - M[12], 1 - 2 * y / H - M[13], 2 * deepAt[1] - 1 - M[14]], r = [0, 1, 2].map(i => [M[i], M[4 + i], M[8 + i]]);   // three equations, square axes
      return { g: got, key: g.k, node, p: [0, 1, 2].map(j => r.reduce((s, a, i) => s + a[j] * c[i] / dt(a, a), 0)) } }
    if (TIERS) {   // the leader ends on a part you can see: a listed point only if its own group shows there, else the very point under the pointer
      if (spotOf?.g === got && spotOf.key === view()) return { g: got, key: g.k, node: g.node, p: spotOf.p };
      const own = got, dp = canvas.width / W, px1 = new Uint8Array(4), hits = g.pts.map(p => [p, project(g.node, p)]).map(([p, s]) => [p, s, Math.hypot(s[0] - x, s[1] - y)]).sort((a, b) => a[2] - b[2]).slice(0, 10);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo()); let p = null;
      for (const [q_, s, d] of hits) { if (d > 90) break; gl.readPixels(Math.round(s[0] * dp), Math.round(canvas.height - s[1] * dp), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px1); if (px1[0] === own) { p = q_; break } }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      if (!p) p = under(g.node, x, y); spotOf = { g: got, key: view(), p }; return { g: got, key: g.k, node: g.node, p } }
    let best = null, bd = 1e9; for (const p of g.pts) { const s = project(g.node, p); const d = s && Math.hypot(s[0] - x, s[1] - y); if (s && d < bd) { bd = d; best = p } }
    return { g: got, key: g.k, node: g.node, p: best } };
  // which cells of the picture the model covers (el px, 12 px cells), read from the frame just drawn: callouts.js keeps its words off them
  const cover = (cell = 12) => { frame();
    const cw = canvas.width, ch = canvas.height, px = new Uint8Array(cw * ch * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, cw, ch, gl.RGBA, gl.UNSIGNED_BYTE, px);
    const Wd = canvas.clientWidth || cw, Hd = canvas.clientHeight || ch, k = cw / Wd, gw = Math.ceil(Wd / cell), gh = Math.ceil(Hd / cell), g = new Uint8Array(gw * gh);
    for (let y = 0; y < ch; y += 2) for (let x = 0; x < cw; x += 2) { const i = (y * cw + x) * 4;
      if (px[i + 3] > 24) g[Math.min(gh - 1, ((ch - 1 - y) / k / cell) | 0) * gw + Math.min(gw - 1, (x / k / cell) | 0)] = 1 }
    return { cell, gw, gh, g } };
  return { draw: frame, project, pick, cover, hot(g) { HOT = g; HL = accent(); frame() }, steps: A.steps, get state() { return where?.s || {} }, stop() { gl.getExtension('WEBGL_lose_context')?.loseContext(); canvas.remove() } };
}

const unpack=async r=>{const b=await r.arrayBuffer(),h=new Uint8Array(b,0,2);return h[0]===31&&h[1]===139?new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():b};

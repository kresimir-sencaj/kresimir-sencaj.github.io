// Every chart in the case studies plays like the motion chart: the data draws itself behind a playhead and a readout gives the true value.
// Desktop: the head loops; point at the chart (or use the arrow keys) to read any position.
// Phone: the full-width chart sits in a sideways scroller. It plays once, sliding by itself, then the swipe is the playhead.
import { icon, still, seen } from './parts.js';
export { still, seen };
const NS = 'http://www.w3.org/2000/svg';
export const $$ = (s, r) => [...r.querySelectorAll(s)];
export const mk = (t, a = {}) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); return e };
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const fix = (v, n = 1) => { const s = Math.abs(v).toFixed(n); return (+s === 0 ? '' : v < 0 ? '−' : '+') + s };

// ---- reading the drawings -----------------------------------------------------------------------
export function pts(d) {                                             // M L H V, absolute
  const o = []; let x = 0, y = 0;
  for (const [, c, a] of d.matchAll(/([MLHV])([^A-Za-z]*)/g)) {
    const n = (a.match(/-?[\d.]+/g) || []).map(Number);
    if (c === 'H') for (const v of n) o.push([x = v, y]);
    else if (c === 'V') for (const v of n) o.push([x, y = v]);
    else for (let i = 0; i < n.length; i += 2) o.push([x = n[i], y = n[i + 1]]);
  }
  return o;
}
const at = P => x => { let i = 1; while (i < P.length - 1 && P[i][0] < x) i++; const [a, b] = [P[i - 1], P[i]], k = b[0] === a[0] ? 1 : clamp((x - a[0]) / (b[0] - a[0])); return a[1] + (b[1] - a[1]) * k };
const starts = (svg, s) => $$('path', svg).find(p => p.getAttribute('d').startsWith(s));
const text = (svg, s) => $$('tspan', svg).find(t => t.textContent.trim().startsWith(s));
// leaves of the drawing with their boxes (defs and clips left out)
export function leaves(svg) {
  const o = [], of = (c, m) => { const k = c.transform?.baseVal.consolidate()?.matrix; return k ? m.multiply(k) : m };
  const walk = (n, m) => {
    for (const c of n.children) {
      if (/^(defs|clipPath|mask|style|title)$/.test(c.tagName)) continue; const k = of(c, m);
      if (c.tagName === 'g' && c.children.length && !c.hasAttribute('filter')) { walk(c, k); continue }
      const b = c.getBBox(), x = [b.x, b.x + b.width].flatMap(x => [b.y, b.y + b.height].map(y => [k.a * x + k.c * y + k.e, k.b * x + k.d * y + k.f])), X = x.map(p => p[0]), Y = x.map(p => p[1]);
      o.push([c, { x: Math.min(...X), y: Math.min(...Y), width: Math.max(...X) - Math.min(...X), height: Math.max(...Y) - Math.min(...Y) }]);
    }
  };
  walk(svg, svg.createSVGMatrix()); return o;
}
const card = (svg, x, y, tall = 0) => leaves(svg).filter(([c, b]) => c.tagName === 'rect' && b.width > 300 && b.height > tall && b.width < 1580 && b.x <= x && b.x + b.width >= x && b.y <= y && b.y + b.height >= y).map(i => i[1]).sort((a, b) => a.width * a.height - b.width * b.height)[0];

// make room in a phone section: everything from y down moves by dy
export function shift(box, y, dy) {
  const svg = box.querySelector(':scope>svg'); if (!dy) return;
  $$('g[clip-path]', svg).forEach(g => g.removeAttribute('clip-path'));
  const H = svg.viewBox.baseVal.height;
  for (const [c, b] of leaves(svg)) {
    if (c.tagName === 'rect' && b.width >= 389 && b.height > H * .9) { c.setAttribute('height', H + dy); continue }
    if (b.y < y - 1) continue;
    const w = mk('g', { transform: `translate(0,${dy})` }); c.before(w); w.append(c);
  }
  svg.setAttribute('viewBox', `0 0 390 ${H + dy}`); svg.removeAttribute('height');
}
export const drop = (svg, x, y, w, h) => leaves(svg).forEach(([c, b]) => { const cx = b.x + b.width / 2, cy = b.y + b.height / 2; if (cx >= x - 2 && cx <= x + w + 2 && cy >= y - 2 && cy <= y + h + 2 && b.height < svg.viewBox.baseVal.height * .9) c.remove() });

// ---- the bar: play, readout, and on the phone how far along the chart you are ----------------------
export function bar(phone) {
  const b = document.createElement('div'); b.className = 'cx' + (phone ? ' ph' : '');
  b.innerHTML = `<button type="button" aria-label="Pause">${icon(true)}</button><output></output>${phone ? '<em>Swipe <span>→</span></em><i></i>' : ''}`;
  const [btn, out] = b.children;
  return { el: b, btn, out, play(on) { btn.innerHTML = icon(on); btn.setAttribute('aria-label', on ? 'Pause' : 'Play') } };
}
function scroller(box, src, label) {
  const d = document.createElement('div'); d.className = 'cs'; d.innerHTML = src; d.tabIndex = 0; d.setAttribute('role', 'region'); d.setAttribute('aria-label', label + ', swipe sideways');
  box.append(d); return d;
}

// ---- the charts ----------------------------------------------------------------------------------
// x: pixel range of the playhead, dur: seconds, trace: paths drawn up to the head, dots: what the head touches
const PLOT = { y: 446, x: [112, 924], head: [296, 596] };
const scatter = (first, total, read) => ({ ...PLOT, dur: 7, hold: 1.4, make(svg) {
  const p = starts(svg, first), P = [...p.getAttribute('d').matchAll(/M([\d.]+) ([\d.]+)H([\d.]+)/g)].map(m => [(+m[1] + +m[3]) / 2, +m[2]]).sort((a, b) => a[0] - b[0]);
  const near = x => P.reduce((a, b) => Math.abs(b[0] - x) < Math.abs(a[0] - x) ? b : a);
  return { trace: [p], dots: [near], bad: x => Math.abs(446 - near(x)[1]) > 100, read(x) { const q = near(x); return read((q[0] - 112) / 812 * total, (446 - q[1]) / 100) } };
} });
const CHARTS = {
  'c04/Timeline': { label: 'Project timeline, eleven weeks', y: 400, x: [228, 1508], dur: 9, hold: 1.6, head: [300, 580], crop: [212, 1340], bar: [72, 576], make(svg) {
    const bars = leaves(svg).filter(([c, b]) => c.tagName === 'rect' && Math.abs(b.height - 28) < .5 && c.getAttribute('rx') === '2').map(([c, b]) => ({ c, b }));
    const NAME = ['DISCOVER', 'CONCEPT', 'DESIGN', 'PROTOTYPE', 'TEST', 'HANDOVER'];
    bars.forEach((r, i) => { r.c.setAttribute('fill', '#EBEBEB'); r.f = mk('rect', { x: r.b.x, y: r.b.y, width: 0, height: 28, rx: 2, fill: '#1740D8' }); r.c.after(r.f); r.n = NAME[i] });
    return { trace: [],
      phone() { $$('text', svg).filter(t => /^0[1-6] /.test(t.textContent.trim())).forEach((t, i) => { const s = t.querySelector('tspan'); s.setAttribute('x', bars[i].b.x + 10); s.textContent = t.textContent.trim().slice(2).trim(); svg.append(t) }) },
      move(x) { bars.forEach(r => { const w = clamp((x - r.b.x) / r.b.width); r.f.setAttribute('width', r.b.width * w); r.f.setAttribute('fill', w < 1 ? '#1740D8' : '#C9C9C9') }) },
      read(x) { const w = Math.min(11, 1 + Math.floor((x - 228) / 116.364)), on = bars.filter(r => x > r.b.x && x < r.b.x + r.b.width).map(r => r.n); return `W${String(w).padStart(2, '0')}   ·   ${x >= 1506 ? 'HANDED OVER' : on.join(' + ') || 'START'}` } };
  } },
  'c04/Motion': { label: 'Motion profile, angle and speed', y: 600, x: [145, 989], dur: 3.6, hold: 1.2, head: [325, 701], make(svg) {
    const a = starts(svg, 'M145 515H147'), v = starts(svg, 'M145 685H147'), A = at(pts(a.getAttribute('d'))), V = at(pts(v.getAttribute('d')));
    starts(svg, 'M238.777 325')?.remove(); $$('circle[cy="515"],circle[cy="685"]', svg).forEach(c => c.remove()); text(svg, 'T =')?.parentNode.remove();
    const L = {}; $$('tspan', svg).forEach(t => { const w = t.textContent.split(' ')[0]; if (['CLAMP', 'LIFT', 'ROTATE', 'LOWER', 'RELEASE'].includes(w)) L[w] = t.parentNode });
    const ph = t => t < .4 ? 'RELEASE' : t < .8 ? 'LIFT' : t < 2.6 ? 'ROTATE' : t < 3 ? 'LOWER' : 'CLAMP', T = x => (x - 145) / 844 * 3.6;
    return { trace: [a, v], dots: [x => [x, A(x)], x => [x, V(x), 1]], move(x) { for (const k in L) L[k].setAttribute('fill', k === ph(T(x)) ? '#1740D8' : '#9A9A9A') },
      read: x => `T = ${T(x).toFixed(1)} S   ·   ${Math.round((515 - A(x)) / 170 * 180)}°   ·   ${ph(T(x))}` };
  } },
  'c04/Testing': { label: 'Station error over 2,000 exchanges', ...scatter('M118.6 453.63', 2000, (n, e) => `EXCHANGE ${Math.max(1, Math.round(n)).toLocaleString('en')}   ·   ${fix(e * .1, 2)} MM`) },
  'c05/Testing': { label: 'Sleep current, 100 boards', ...scatter('M114.66 398.164', 100, (n, e) => `BOARD ${Math.max(1, Math.round(n + .5))}   ·   ${(18 + e * 6).toFixed(1)} µA${Math.abs(e) > 1 ? ', OUTSIDE THE WINDOW' : ''}`) },
  'c06/Power': { ...PLOT, label: 'Supply current over 20 seconds', dur: 10, hold: 1.2, make(svg) {
    const p = starts(svg, 'M112 557.088'), Y = at(pts(p.getAttribute('d')));
    return { trace: [p], dots: [x => [x, Y(x)]], read(x) { const mA = 10 ** (2 - (Y(x) - 346) / 50); return `T = ${((x - 112) / 40.6).toFixed(1)} S   ·   ${mA < 1 ? Math.round(mA * 1000) + ' µA' : mA.toFixed(mA < 10 ? 1 : 0) + ' mA'}` } };
  } },
  'c06/Updates': { ...PLOT, y: 474, head: [324, 624], label: 'Firmware rollout by day', dur: 8, hold: 1.6, make(svg) {
    const p = starts(svg, 'M112 624L170 621'), Y = at(pts(p.getAttribute('d')));
    const rows = ['Canary', 'Early', 'Half', 'Fleet'].map(t => text(svg, t)?.parentNode);
    return { trace: [p], dots: [x => [x, Y(x)]], move(x) { const s = x < 228 ? 0 : x < 402 ? 1 : x < 634 ? 2 : 3; rows.forEach((r, i) => r?.setAttribute('fill', i === s ? '#1740D8' : '#1A1A1A')) },
      read: x => `DAY ${((x - 112) / 58).toFixed(1)}   ·   ${(Math.round((624 - Y(x)) / 300 * 400) * 10).toLocaleString('en')} METERS` };
  } },
  'c07/Assist': { ...PLOT, label: 'Hip torque over one step', dur: 4.8, hold: .6, make(svg) {
    const m = starts(svg, 'M112 497.78'), a = starts(svg, 'M112 476.331'), Y = at(pts(a.getAttribute('d')));
    return { trace: [m, a], dots: [x => [x, Y(x), 1]], read: x => `${Math.round((x - 112) / 8.12)}% OF THE STEP   ·   ASSIST ${fix((446.5 - Y(x)) / 10)} N·M` };
  } },
  'c07/Path': { bare: true, label: 'Where the project sat, four stages', view: [48, 196, 1504, 232], x: [88, 1512], cap: 1037.33, dur: 3.6, hold: 4, head: null, bar: [1552, 196, 1], make(svg) {
    const X = [88, 562.667, 1037.33, 1511], N = ['FEASIBILITY STUDY', 'PROOF OF CONCEPT', 'PROTOTYPE, THIS PROJECT', 'PILOT BUILD, NEXT'], n = x => Math.max(1, X.filter(v => x >= v - 4).length);
    return { trace: [starts(svg, 'M88 292H1037')], dots: [x => [x, 292, 1]], read: x => `STAGE ${n(x)} OF 4   ·   ${N[n(x) - 1]}` };
  } },
  'c08/Scan': { label: 'Section through cup 17 and its height map', own: true, dur: 6, hold: .8, make(svg) {
    // the phone has its own layout, so everything is measured off the drawing itself
    const P = $$('path', svg).filter(p => p.getAttribute('d').length > 900), red = P.find(p => p.getAttribute('stroke') === '#1740D8'), raw = P.find(p => p.getAttribute('stroke') === '#9A9A9A');
    const Y = at(pts(red.getAttribute('d'))), bb = red.getBBox(), num = s => +$$('tspan', svg).find(t => t.textContent.trim() === s).getAttribute('y');
    const L = leaves(svg).filter(([c]) => c.tagName === 'path');
    const axis = L.filter(([c, b]) => /^M[\d.]+ [\d.]+V[\d.]+H[\d.]+$/.test(c.getAttribute('d')) && Math.abs(b.x - bb.x) < 4 && b.height > 100)[0][1];
    const ring = L.filter(([c, b]) => c.getAttribute('d').includes('C') && Math.abs(b.width - b.height) < 3 && b.width > 150)[0][1];
    const y0 = axis.y + axis.height, mm = y => 30 + (y0 - y) * 20 / (num('30') - num('50')), cx = x => ring.x + (x - bb.x) / bb.width * ring.width, mid = ring.y + ring.height / 2;
    return { x: [bb.x, bb.x + bb.width], head: [axis.y, y0], area: [axis.x, axis.y, axis.width, axis.height], trace: [raw, red].filter(Boolean), dots: [x => [x, Y(x), 1], x => [cx(x), mid, 1]], extra: { y: [ring.y, ring.y + ring.height], x: cx },
      read: x => `${fix((x - bb.x) / bb.width * 84 - 42, 0)} MM ACROSS   ·   ${mm(Y(x)).toFixed(1)} MM HIGH` };
  } },
  'c08/Accuracy': { label: 'Volume error for 48 cups', y: 500, x: [134, 896], dur: 8, hold: 1.4, head: [350, 590], make(svg) {
    const u = starts(svg, 'M138 510V'), c = starts(svg, 'M143 510V'), V = p => [...p.getAttribute('d').matchAll(/ 510V([\d.]+)/g)].map(m => (510 - m[1]) / 53.3), U = V(u), K = V(c), i = x => clamp(Math.round((x - 140.5) / 16), 0, 47);
    return { trace: [u, c], read: x => `CUP ${i(x) + 1}   ·   ${fix(U[i(x)])}%  →  ${fix(K[i(x)])}%` };
  } },
  'c09/Speed': { label: 'One reading from scan to screen, in real time', y: 446, x: [122, 922], dur: 4, hold: 1.4, head: [326, 566], make(svg) {
    const boxes = $$('path', svg).filter(p => /^M[\d.]+ (356|486)H[\d.]+V(400|530)H/.test(p.getAttribute('d'))), t = s => $$('text', svg).filter(e => e.textContent.trim().startsWith(s));
    const a = t('3.49 S')[0], b = t('1.08 S')[0];
    return { trace: [...boxes, ...t('SCAN 0.80'), ...t('WAIT FOR')], move(x) { const s = (x - 122) / 200; b.style.opacity = s >= 1.08 ? 1 : 0; a.style.opacity = s >= 3.49 ? 1 : 0 },
      read(x) { const s = (x - 122) / 200; return `T = ${s.toFixed(2)} S   ·   ${s < .8 ? 'SCANNING' : s < 1.08 ? 'ON ITS WAY' : s < 3.49 ? 'RELEASE 1.0 DONE' : 'BOTH DONE'}` } };
  } },
};
export const hasChart = (id, name) => !!CHARTS[`${id}/${name}`];

let uid = 0;
export async function chart(box, id, name, phone, get, file) {
  const D = CHARTS[`${id}/${name}`], wide = phone && !D.own, B = bar(wide);
  let svg = box.querySelector(':scope>svg'), scr = null, view;
  if (wide) {
    // the squeezed phone drawing makes way for the full-width one
    const own = leaves(svg), H0 = svg.viewBox.baseVal.height;
    let slot = own.filter(([c, b]) => c.tagName === 'rect' && b.width > 340 && b.width < 360 && b.height > 100).map(i => i[1]).sort((a, b) => a.y - b.y)[0];
    if (D.view) { const y = Math.min(...own.filter(([, b]) => b.y > 224).map(i => i[1].y)); slot = { x: 0, y, width: 390, height: H0 - 60 - y } }
    scr = scroller(box, await get(file), D.label); svg = scr.firstElementChild;
    const c = D.view ? { x: D.view[0], y: D.view[1], width: D.view[2], height: D.view[3] } : card(svg, D.x[0] + 5, D.y, 300); view = { x: c.x, y: c.y, width: c.width, height: c.height };
    leaves(svg).forEach(([e, b]) => { if (b.x + b.width < c.x - 1 || b.x > c.x + c.width + 1 || b.y + b.height < c.y - 1 || b.y > c.y + c.height + 1 || b.width > 1590) e.remove() });
    if (D.crop) [view.x, view.width] = D.crop;
    $$('text', svg).filter(t => t.textContent.trim().startsWith('FIG.')).forEach(t => t.parentNode.removeChild(t));
    const H = Math.round(view.height), y = slot.y;
    drop(box.querySelector(':scope>svg'), slot.x, slot.y, slot.width, slot.height); shift(box, slot.y + slot.height - 2, H + 52 - slot.height);
    svg.setAttribute('viewBox', `${view.x} ${view.y} ${view.width} ${view.height}`); svg.setAttribute('width', view.width); svg.setAttribute('height', H);
    scr.style.cssText = `top:${y}px;height:${H}px`; B.el.style.cssText = `left:20px;width:350px;top:${y + H}px`;
  }
  const m = D.make(svg), [X0, X1] = m.x || D.x, HY = m.head || D.head, cap = D.cap || X1;
  if (phone) m.phone?.();
  if (phone && D.own) { const t = text(svg, 'ISOLINES'); t?.parentNode.parentNode.removeChild(t.parentNode) }   // the readout sits here
  // trace: a pale copy stays, the drawn one is cut at the head
  const cid = 'cx' + ++uid, cp = mk('clipPath', { id: cid }), cut = mk('rect', { x: X0 - 8, y: -50, width: 0, height: 4000 }); cp.append(cut); svg.prepend(cp);
  for (const p of m.trace) { const g = p.cloneNode(true); g.style.opacity = .2; p.before(g); const w = mk('g', { 'clip-path': `url(#${cid})` }); p.before(w); w.append(p) }
  const hd = mk('g', { class: 'hd' }), dash = { stroke: '#1A1A1A', 'stroke-dasharray': '3 3' }; svg.append(hd);
  const line = HY && mk('path', dash), second = m.extra && mk('path', dash), dots = (m.dots || []).map(() => mk('circle', { r: 4.5, fill: '#fff', 'stroke-width': 2 }));
  hd.append(...[line, second, ...dots].filter(Boolean));
  const tag = !wide && m.dots?.length ? document.createElement('div') : null; if (tag) { tag.className = 'tag'; tag.innerHTML = '<b></b>'; box.append(tag) }
  const label = on => { if (!tag) return; tag.classList.toggle('on', on); if (!on) return; const x = Math.min(cap, X0 + k * (X1 - X0)), [a, b] = m.dots[0](x), w = phone ? 390 : 1600; tag.style.transform = `translate(${a}px,${b}px)`; tag.className = 'tag on' + (a > X0 + (X1 - X0) * .62 || a > w - 190 ? ' lf' : '') + (m.bad?.(x) ? ' bad' : ''); tag.firstChild.textContent = m.read(x).replace(/ {3}· {3}/g, '\n') };

  let k = 0, t = 0, playing = !still, vis = false, held = false, raf = 0, last = 0, want = 0;
  const len = D.dur * (wide ? 1.5 : 1);
  const set = (v, swiped) => {
    k = clamp(v); const X = X0 + k * (X1 - X0), x = Math.min(cap, X); cut.setAttribute('width', x - X0 + 8 + (k === 1 ? 20 : 0));
    line?.setAttribute('d', `M${x} ${HY[0]}V${HY[1]}`); second?.setAttribute('d', `M${m.extra.x(x)} ${m.extra.y[0]}V${m.extra.y[1]}`);
    (m.dots || []).forEach((f, i) => { const [a, b, red] = f(x); dots[i].setAttribute('cx', a); dots[i].setAttribute('cy', b); dots[i].setAttribute('stroke', red ? '#1740D8' : '#0A0A0A') });
    m.move?.(x); B.out.textContent = m.read(X); B.el.style.setProperty('--k', k);
    if (scr && !swiped) { scr.scrollLeft = k * (scr.scrollWidth - scr.clientWidth); want = scr.scrollLeft }
  };
  const loop = now => {
    raf = 0; if (!vis || !playing || held) return; t += last ? Math.min(.1, (now - last) / 1000) : 0; last = now;
    if (t > len + D.hold) t = 0;
    set(t / len); if (wide && k >= 1) return play(false); raf = requestAnimationFrame(loop);
  };
  const kick = () => { if (vis && playing && !held && !raf) { last = 0; raf = requestAnimationFrame(loop) } };
  const play = on => { playing = on; B.play(on); if (on) { held = false; if (k >= 1) k = 0; t = k * len; kick() } };
  B.btn.onclick = () => play(!playing); B.play(playing); if (!D.bare) box.append(B.el);   // bare: the animation alone, no play button or readout
  if (scr) {
    for (const e of ['touchstart', 'wheel', 'mousedown', 'keydown']) scr.addEventListener(e, () => { if (playing) play(false) }, { passive: true });
    scr.addEventListener('scroll', () => { if (playing || Math.abs(scr.scrollLeft - want) < 1.5) return; want = -9; B.el.classList.add('used'); set(scr.scrollLeft / (scr.scrollWidth - scr.clientWidth), true) }, { passive: true });
    // a tap moves the head to that place
    scr.addEventListener('click', e => { const r = svg.getBoundingClientRect(); B.el.classList.add('used'); set((view.x + (e.clientX - r.left) / r.width * view.width - X0) / (X1 - X0)) });
  } else {
    const a = m.area || (D.view ? [X0, 262, X1 - X0, 60] : [X0, HY[0], X1 - X0, HY[1] - HY[0]]);
    const r = document.createElement('input'); r.type = 'range'; r.min = 0; r.max = 1000; r.className = 'cr-hit'; r.setAttribute('aria-label', D.label); r.style.cssText = `left:${a[0]}px;top:${a[1]}px;width:${a[2]}px;height:${a[3]}px`; box.append(r);
    const to = e => { const b = r.getBoundingClientRect(); held = true; set((a[0] + (e.clientX - b.left) / b.width * a[2] - X0) / (X1 - X0)); label(true) };
    r.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) to(e) }); r.addEventListener('pointerdown', to);
    r.addEventListener('keydown', e => { const s = { ArrowRight: .02, ArrowUp: .02, ArrowLeft: -.02, ArrowDown: -.02 }[e.key]; if (s) { e.preventDefault(); held = true; set(k + s); label(true); r.value = k * 1000; r.setAttribute('aria-valuetext', B.out.textContent) } });
    const back = () => setTimeout(() => { label(false); held = false; t = k * len; kick() }, 600); r.addEventListener('pointerleave', back); r.addEventListener('blur', back);
    // readout: top right of the chart's card, or where the drawing leaves room
    if (D.bar) B.el.style.cssText = D.bar[2] ? `right:${1600 - D.bar[0]}px;top:${D.bar[1]}px` : `left:${D.bar[0]}px;top:${D.bar[1]}px;flex-direction:row`;
    else { const v = card(svg, a[0] + 5, a[1] + 5); B.el.style.cssText = phone ? `left:30px;top:${v.y + v.height - 46}px;flex-direction:row` : `right:${1600 - v.x - v.width + 12}px;top:${v.y + (D.up || 12)}px` }
  }
  set(0); if (still) { set(id === 'c04' && name === 'Motion' ? .111 : 1); if (scr) scr.scrollLeft = 0 }
  seen(scr || B.el, on => { vis = on; kick() }, scr ? .5 : .1);
}

// ---- small pieces: comparison bars, before-and-after lines, small traces ------------------------------
export function small(box, phone) {
  const svg = box.querySelector(':scope>svg'); if (!svg) return;
  if (phone) inside(svg); if (still) return;
  const go = [];
  for (const [c, b] of leaves(svg)) {
    if (c.closest('.hd,g[clip-path^="url(#cx"]') || c.style.opacity) continue;
    const d = c.getAttribute('d') || '', st = c.getAttribute('stroke');
    if (c.tagName === 'rect' && b.height >= 4 && b.height <= 8.1 && b.width > 2 && b.width <= 340 && /#1A1A1A|#1740D8/.test(c.getAttribute('fill'))) {
      c.style.cssText = `transform-box:fill-box;transform-origin:left;transform:scaleX(0);transition:transform 1.1s cubic-bezier(.3,0,.1,1) ${.3 + go.length * .12}s`; go.push(() => c.style.transform = 'none');
    } else if (c.tagName === 'path' && ((/^M[\d.]+ [\d.]+H[\d.]+$/.test(d) && (c.getAttribute('stroke-width') === '1.5' || st === '#9A9A9A') && b.width > 8) || (d.length > 600 && b.height < 110 && b.width > 250 && /^(#1740D8|#9A9A9A|#1A1A1A)$/.test(st) && !/M.+M/.test(d)))) {
      const L = c.getTotalLength(); c.style.cssText = `stroke-dasharray:${L};stroke-dashoffset:${L};transition:stroke-dashoffset 1.4s cubic-bezier(.4,0,.2,1) ${.4 + go.length * .15}s`; go.push(() => c.style.strokeDashoffset = 0);
    }
  }
  if (go.length) { const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); go.forEach(f => f()) } }, { threshold: .3 }); io.observe(box) }
}

// phone cards are narrower than the drawing they came from: lines that run past the card shrink together, so their ratio stays true
function inside(svg) {
  const L = leaves(svg), over = L.filter(([c, b]) => c.tagName === 'path' && b.x > 24 && b.x < 80 && b.x + b.width > 352);
  for (const [, o] of over) {
    const f = L.find(([c, b]) => c.tagName === 'rect' && b.width > 340 && b.width < 360 && b.y < o.y && b.y + b.height > o.y); if (!f) continue;
    const k = (f[1].x + f[1].width - 24 - o.x) / o.width; if (k >= 1) continue;
    for (const [c, b] of L) if (c.tagName === 'path' && !c.dataset.k && Math.abs(b.x - o.x) < 2 && Math.abs(b.y + b.height / 2 - o.y - o.height / 2) < 90 && b.y > f[1].y) { c.dataset.k = k; const x = c.getBBox().x, w = mk('g', { transform: `translate(${x * (1 - k)},0) scale(${k},1)` }); c.before(w); w.append(c) }
  }
}

// a row of choices
export function chips(list, on, fn, label) {
  const d = document.createElement('div'); d.className = 'chs'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', label);
  d.innerHTML = list.map(t => `<button type="button">${t}</button>`).join(''); const b = [...d.children];
  const mark = i => b.forEach((e, j) => { e.setAttribute('aria-pressed', i === j); if (i === j && d.scrollWidth > d.clientWidth) d.scrollTo({ left: e.offsetLeft - 20, behavior: still ? 'auto' : 'smooth' }) });
  b.forEach((e, i) => e.onclick = () => { mark(i); fn(i) }); mark(on); return { el: d, mark };
}

// ---- Case 06, state diagram: choose what happens and follow it through the states ------------------------
const ST = { S1: [158.5, 324.5], S2: [479.5, 324.5], S3: [800.5, 324.5], S4: [1121.5, 324.5], S5: [1442.5, 324.5], S6: [479.5, 544.5], S7: [1121.5, 544.5], S8: [1442.5, 544.5] };
const top = x => ({ to: 'S1', p: [[x, 372], [x, 426.5], [158.5, 426.5], [158.5, 372]] }), low = x => ({ to: 'S1', p: [[x, 592], [x, 656.5], [88.5, 656.5], [88.5, 372]] });
const hop = (...s) => s.slice(1).map((b, i) => ({ to: b, p: b === 'S8' ? [[1442.5, 372], [1442.5, 496]] : b === 'S7' ? [[1332, 544.5], [1231, 544.5]] : [[ST[s[i]][0] + 110, 324.5], [ST[b][0] - 110, 324.5]] }));
const RUNS = [
  ['A normal reading', [...hop('S1', 'S2', 'S3'), top(800.5)]],
  ['Send the day', [...hop('S1', 'S2', 'S3', 'S4'), top(1121.5)]],
  ['Update works', [...hop('S1', 'S2', 'S3', 'S4', 'S5', 'S8'), low(1442.5)]],
  ['Update fails', [...hop('S1', 'S2', 'S3', 'S4', 'S5', 'S8', 'S7'), low(1121.5)]],
  ['Power dips', [{ to: 'S6', p: [[158, 544.5], [369, 544.5]] }, low(479.5)]],
];
const SAY = { S1: 'SLEEP, 6 µA', S2: 'MEASURE, 3 MS', S3: 'LOG TO FLASH', S4: 'SEND, ABOUT 4 S', S5: 'NEW IMAGE TO SLOT B', S6: 'SAFE MODE, LOGGING ONLY', S7: 'ROLL BACK TO SLOT A', S8: 'REBOOT, SELF-TEST' };
export async function states(box, phone, get, file) {
  let svg = box.querySelector(':scope>svg'), scr = null; const B = bar(phone), V = [40, 266, 1520, 420];
  if (phone) {
    const old = svg, H0 = svg.viewBox.baseVal.height, y = Math.min(...leaves(svg).filter(([, b]) => b.y > 250).map(i => i[1].y));
    scr = scroller(box, await get(file), 'State diagram'); svg = scr.firstElementChild;
    leaves(svg).forEach(([e, b]) => { if (b.y < V[1] || b.width > 1590) e.remove() });
    const k = .86, h = Math.round(V[3] * k); svg.setAttribute('viewBox', V.join(' ')); svg.setAttribute('width', V[2] * k); svg.setAttribute('height', h);
    drop(old, 0, y, 390, H0); shift(box, H0, y + 60 + h + 52 + 60 - H0);
    scr.style.cssText = `top:${y + 60}px;height:${h}px`; B.el.style.cssText = `left:20px;width:350px;top:${y + 60 + h}px`;
  } else { B.el.style.cssText = 'right:48px;top:706px'; text(svg, 'FIG. 03')?.parentNode.remove() }
  const boxes = {}; for (const s in ST) boxes[s] = leaves(svg).filter(([c, b]) => c.tagName === 'rect' && c.getAttribute('stroke') && Math.abs(b.x + b.width / 2 - ST[s][0]) < 3 && Math.abs(b.y + b.height / 2 - ST[s][1]) < 3).map(i => i[0]);
  const trail = mk('path', { stroke: '#1740D8', 'stroke-width': 2, fill: 'none' }), dot = mk('circle', { r: 6, fill: '#1740D8' }); svg.append(trail, dot);
  let run = 0, i = 0, t = 0, playing = !still, vis = false, raf = 0, last = 0, cur = 'S1', auto = true;
  const light = s => { cur = s; for (const k in boxes) boxes[k].forEach(r => { r.setAttribute('stroke', k === s ? '#1740D8' : '#E0E0E0'); r.setAttribute('stroke-width', k === s ? 2 : 1) }); B.out.textContent = SAY[s] };
  const WAIT = .9, lens = p => p.slice(1).map((q, j) => Math.hypot(q[0] - p[j][0], q[1] - p[j][1]));
  const pan = x => { if (!scr) return; const max = scr.scrollWidth - scr.clientWidth, g = clamp((x - V[0]) / V[2] * scr.scrollWidth - scr.clientWidth / 2, 0, max); scr.scrollLeft += (g - scr.scrollLeft) * .08; B.el.style.setProperty('--k', scr.scrollLeft / max) };
  const step = dt => {
    const leg = RUNS[run][1][i], L = lens(leg.p), sum = L.reduce((a, b) => a + b), D = clamp(sum / 620, .35, 1.7); t += dt;
    const e = clamp((t - WAIT) / D); let d = (e < .5 ? 2 * e * e : 1 - (-2 * e + 2) ** 2 / 2) * sum, j = 0; while (j < L.length - 1 && d > L[j]) d -= L[j++];
    const a = leg.p[j], b = leg.p[j + 1], f = L[j] ? d / L[j] : 1, x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f, on = t > WAIT;
    dot.style.opacity = on ? 1 : 0; dot.setAttribute('cx', x); dot.setAttribute('cy', y); trail.setAttribute('d', on ? 'M' + [...leg.p.slice(0, j + 1), [x, y]].map(q => q.join(' ')).join('L') : 'M0 0'); pan(on ? x : ST[cur][0]);
    if (e >= 1) { light(leg.to); t = 0; trail.setAttribute('d', 'M0 0'); dot.style.opacity = 0; if (++i >= RUNS[run][1].length) { i = 0; t = -1; if (auto) { run = (run + 1) % RUNS.length; C.mark(run) } } }
  };
  const loop = now => { raf = 0; if (!vis || !playing) return; step(last ? Math.min(.1, (now - last) / 1000) : 0); last = now; raf = requestAnimationFrame(loop) };
  const kick = () => { if (vis && playing && !raf) { last = 0; raf = requestAnimationFrame(loop) } };
  const play = on => { playing = on; B.play(on); kick() };
  const C = chips(RUNS.map(r => r[0]), 0, n => { run = n; i = 0; t = .4; auto = false; light('S1'); play(true) }, 'Choose what happens to the meter');
  C.el.style.cssText = phone ? `left:0;width:390px;padding:0 20px;top:${parseFloat(scr.style.top) - 60}px` : 'left:48px;top:706px'; box.append(C.el, B.el);
  B.btn.onclick = () => play(!playing); B.play(playing); light('S1'); dot.style.opacity = 0;
  if (scr) {
    for (const e of ['touchstart', 'wheel', 'mousedown']) scr.addEventListener(e, () => { B.el.classList.add('used'); if (playing) play(false) }, { passive: true });
    scr.addEventListener('scroll', () => B.el.style.setProperty('--k', scr.scrollLeft / (scr.scrollWidth - scr.clientWidth)), { passive: true });
  }
  if (!phone) box.style.paddingBottom = '24px';
  seen(scr || box, on => { vis = on; kick() }, .3);
}

// ---- Case 05, heat map: a probe that reads the simulated temperature under your finger --------------------
export async function heat(box, phone) {
  const svg = box.querySelector(':scope>svg'), G = await (await fetch(new URL('heat.json', import.meta.url))).json();
  const r = leaves(svg).find(([c]) => c.tagName === 'rect' && (c.getAttribute('fill') || '').includes('#pattern'))[1], k = r.width / 56;   // the picture is 56 x 38 mm round a 52 x 34 board
  const stops = $$('circle', svg).filter(c => Math.abs(+c.getAttribute('r') - (phone ? 9.5 : 3.6)) < .3 && +c.getAttribute('cx') > r.x && +c.getAttribute('cx') < r.x + r.width).map(c => [+c.getAttribute('cx'), +c.getAttribute('cy')]);
  const T = (x, y) => {
    const gx = clamp((x - r.x) / k - 2, 0, 52), gy = clamp(34 - ((y - r.y) / k - 2), 0, 34), i = Math.min(51, gx | 0), j = Math.min(33, gy | 0), a = gx - i, b = gy - j, v = (m, n) => G.t[n * G.w + m] / 10;
    return (v(i, j) * (1 - a) + v(i + 1, j) * a) * (1 - b) + (v(i, j + 1) * (1 - a) + v(i + 1, j + 1) * a) * b;
  };
  const NAME = ['CHARGER', 'BUCK-BOOST', 'RADIO MODULE', 'FRONT END'];
  if (phone) shift(box, r.y + r.height + 2, 74);   // room for the scale and the hint
  const bar = phone ? null : leaves(svg).find(([c]) => c.tagName === 'rect' && (c.getAttribute('fill') || '').includes('#paint'))[1], S = phone ? { x: 50, y: r.y + r.height + 34, w: 290 } : { x: bar.x, y: bar.y, w: bar.width };
  const leg = document.createElement('div'); leg.className = 'leg' + (phone ? ' ph' : ''); leg.style.cssText = `left:${S.x}px;top:${S.y}px;width:${S.w}px`; leg.innerHTML = '<i></i>' + (phone ? '<em>60 °C</em><em>72 °C</em>' : ''); box.append(leg); const mark = leg.firstChild;
  const p = document.createElement('div'), hit = document.createElement('div'), tip = document.createElement('div');
  p.className = 'probe'; p.innerHTML = '<s></s><b></b>'; hit.className = 'hp'; hit.style.cssText = `left:${r.x}px;top:${r.y}px;width:${r.width}px;height:${r.height}px`; hit.append(p);
  tip.className = 'tip'; tip.textContent = phone ? 'Drag across the board to read it' : 'Move over the board to read it'; tip.style.cssText = phone ? `left:20px;right:20px;text-align:center;top:${r.y + r.height + 56}px` : `left:${r.x}px;width:${r.width}px;text-align:center;top:${S.y + 16}px`; box.append(hit, tip);
  const set = (x, y) => { x = clamp(x, r.x + 2 * k, r.x + 54 * k); y = clamp(y, r.y + 2 * k, r.y + 36 * k); p.style.transform = `translate(${x - r.x}px,${y - r.y}px)`; const v = T(x, y), n = stops.findIndex(s => Math.hypot(s[0] - x, s[1] - y) < 3.4 * k); p.lastChild.innerHTML = v.toFixed(1) + ' °C' + (n < 0 ? '' : `<small>${NAME[n]}</small>`); p.classList.toggle('lf', x - r.x > r.width - 150); mark.style.left = clamp((v - 60) / 12) * 100 + '%' };
  let mine = false, vis = false, raf = 0, t = 0, last = 0;
  const loop = now => {
    raf = 0; if (!vis || mine || !stops.length) return; t += last ? Math.min(.1, (now - last) / 1000) : 0; last = now;
    const n = stops.length, u = t / 2.6, i = Math.floor(u) % n, f = clamp((u % 1 - .45) / .55), e = f < .5 ? 2 * f * f : 1 - (-2 * f + 2) ** 2 / 2, a = stops[i], b = stops[(i + 1) % n];
    set(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e); raf = requestAnimationFrame(loop);
  };
  const kick = () => { if (vis && !mine && !raf && !still) { last = 0; raf = requestAnimationFrame(loop) } };
  const to = e => { const b = hit.getBoundingClientRect(); mine = true; set(r.x + (e.clientX - b.left) / b.width * r.width, r.y + (e.clientY - b.top) / b.height * r.height) };
  hit.addEventListener('pointerdown', to); hit.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) to(e) });
  hit.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { mine = false; kick() } });
  if (stops[0]) set(...stops[0]); seen(hit, on => { vis = on; kick() }, .3);
}

// a set that shows one thing at a time, by itself or under the pointer
function turns(box, B, n, ms, show) {
  let cur = 0, vis = false, timer = 0, playing = !still;
  const go = i => show(cur = i), kick = () => { clearInterval(timer); if (vis && playing) timer = setInterval(() => go((cur + 1) % n), ms) }, play = on => { playing = on; B.play(on); kick() };
  B.btn.onclick = () => play(!playing); B.play(playing); go(0); seen(box, on => { vis = on; kick() }, .3);
  return { hover(i) { clearInterval(timer); go(i) }, leave: kick, tap(i) { play(false); go(i) } };
}
const zone = (box, css, label, T, i, phone) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'rl'; b.setAttribute('aria-label', label); b.style.cssText = css; if (!phone) { b.onmouseenter = () => T.hover(i); b.onmouseleave = T.leave } b.onclick = () => T.tap(i); box.append(b) };

// ---- Case 09, who can do what: one role at a time ------------------------------------------------------
export function roles(box, phone) {
  const svg = box.querySelector(':scope>svg'), T = leaves(svg).filter(([c]) => c.tagName === 'text').map(([c, b]) => ({ c, b, s: c.textContent.trim(), x: b.x + b.width / 2, y: b.y }));
  const H = [/^OPERATOR$/, /^(LINE )?LEAD$/, /^QUALITY$/, /^ADMIN$/].map(r => T.find(t => r.test(t.s))); if (H.some(h => !h)) return;
  const cells = T.filter(t => /^(YES|NEW|NEW ENTRY|[–-])$/.test(t.s)).map(t => ({ ...t, r: H.map(h => Math.abs(h.x - t.x)).reduce((a, v, i, A) => v < A[a] ? i : a, 0) })).filter(t => Math.abs(H[t.r].x - t.x) < 30);
  const last = Math.max(...cells.map(c => c.y)), rows = T.filter(t => t.x < H[0].b.x && t.y > H[0].y + 10 && t.y < last + 8), h = last - H[0].y + 36, w = phone ? 50 : 104, NAME = ['OPERATOR', 'LINE LEAD', 'QUALITY', 'ADMIN'];
  const bg = card(svg, H[0].x, H[0].y), mark = mk('rect', { y: H[0].y - 10, width: w, height: h, fill: '#F2F2F2' }); leaves(svg).find(([c, b]) => c.tagName === 'rect' && b.width === bg.width && b.y === bg.y)[0].after(mark);
  cells.concat(H, rows).forEach(t => t.c.style.transition = 'opacity .3s'); mark.style.transition = 'transform .35s cubic-bezier(.2,.7,.2,1)';
  const B = bar(false); B.el.style.cssText = `right:${(phone ? 390 : 1600) - bg.x - bg.width + (phone ? 0 : 12)}px;top:${bg.y + (phone ? 2 : 12)}px`; if (phone) text(svg, 'FIG. 05')?.parentNode.remove(); box.append(B.el);
  const tt = turns(box, B, 4, 2400, i => {
    mark.style.transform = `translateX(${H[i].x - w / 2}px)`; cells.forEach(c => c.c.style.opacity = c.r === i ? 1 : .3); H.forEach((t, j) => t.c.setAttribute('fill', j === i ? '#1740D8' : '#9A9A9A'));
    const can = cells.filter(c => c.r === i && /YES|NEW/.test(c.s)); rows.forEach(r => r.c.style.opacity = can.some(c => Math.abs(c.y - r.y) < 12) ? 1 : .35); B.out.textContent = `${NAME[i]}   ·   ${can.length} OF ${rows.length} ACTIONS`;
  });
  H.forEach((t, i) => zone(box, `left:${t.x - w / 2}px;width:${w}px;top:${H[0].y - 10}px;height:${h}px`, 'Show what the ' + NAME[i].toLowerCase() + ' can do', tt, i, phone));
}

// ---- Case 05, copper layers: one after another -----------------------------------------------------------
export function layers(box, phone) {
  if (phone || still) return; const svg = box.querySelector(':scope>svg'), T = ['L1 / F.CU', 'L2 / IN1.CU', 'L3 / IN2.CU', 'L4 / B.CU'].map(s => text(svg, s)); if (T.some(t => !t)) return;
  const X = T.map(t => +t.getAttribute('x')), y = +T[0].getAttribute('y'), pitch = X[1] - X[0], L = leaves(svg).filter(([, b]) => b.y > 330 && b.y < y + 110 && b.width < pitch), bg = card(svg, X[0] + 10, y);
  const G = X.map(x => L.filter(([, b]) => b.x + b.width / 2 >= x - 8 && b.x + b.width / 2 < x + pitch - 8).map(i => i[0]));
  const NAME = ['L1   ·   PARTS AND SIGNALS', 'L2   ·   GROUND, WHOLE', 'L3   ·   3V3, WHOLE', 'L4   ·   CROSSINGS, THEN GROUND'], B = bar(false);
  G.flat().forEach(e => e.style.transition = 'opacity .4s'); B.el.style.cssText = `right:${1600 - bg.x - bg.width + 12}px;top:${bg.y + 12}px`; box.append(B.el);
  const tt = turns(box, B, 4, 2600, i => { G.forEach((g, j) => g.forEach(e => e.style.opacity = i === j ? 1 : .35)); B.out.textContent = NAME[i] });
  X.forEach((x, i) => zone(box, `left:${x - 8}px;width:${pitch - 24}px;top:${bg.y + 70}px;height:${y + 10 - bg.y}px`, 'Show copper layer ' + (i + 1), tt, i));
}

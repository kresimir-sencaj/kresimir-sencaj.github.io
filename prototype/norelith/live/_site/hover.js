// Sections that answer the pointer: parts on the board, the energy budget, before and after, the related projects.
// Mouse: hover. Phone: tap, tap again to clear. Keyboard: every zone is a button, so Tab works too.
import { $$, mk, leaves, shift, drop, bar, seen, still } from './charts.js';
const one = box => box.querySelector(':scope>svg');
const fade = e => e.style.transition = 'opacity .25s';

// zones over the drawing; show(i) or show(-1) for the resting state
function zones(box, list, show, phone) {
  let on = -1; const set = i => show(on = i);
  for (const { i, label, r } of list) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'rl'; b.setAttribute('aria-label', label); b.style.cssText = `left:${r[0]}px;top:${r[1]}px;width:${r[2]}px;height:${r[3]}px`;
    if (phone) b.onclick = () => set(on === i ? -1 : i);
    else { b.onmouseenter = b.onfocus = () => set(i); b.onmouseleave = b.onblur = () => set(-1) }
    box.append(b);
  }
  return set;
}

// ---- Case 05, the board: one zone at a time, marked on the board --------------------------------------------
// part outlines in mm from the board's centre, y up (from the KiCad placement)
const LOGGER = [
  ['Buck-boost converter', [[-5.0, 8.6, 3.8, 3.8]]], ['USB-C port', [[-22.1, -1, 8.2, 9.4]]], ['Two sensor ports', [[-3, -13.6, 6.7, 5.7], [5.9, -13.6, 6.7, 5.7]]],
  ['MCU and BLE module', [[17.2, .35, 16.2, 11.7]]], ['Sensor front end', [[.9, -5, 7.7, 6]]], ['Four M3 fixings', [[-22.2, 13.2], [22.2, 13.2], [-22.2, -13.2], [22.2, -13.2]]],
];
// Case 06, the meter's main board (cad/pcb/flow_board.py); picture 114 x 68 mm round the 110 x 64 board
export const FLOW_BOARD = { mm: 114.1, w: 110, h: 64, zones: [
  ['Transducer terminals', [[-50, 16, 7, 6], [-50, 5, 7, 6]]], ['Transit-time front end', [[-44, -13, 9.8, 5.6], [-36.5, -25, 5.6, 5.6]]],
  ['E-paper connector and booster', [[-24, -17, 15.6, 5.6], [-7, -17.5, 4.8, 4.2]]], ['LTE-M modem and eSIM', [[30, 16, 16, 26], [32, -14, 6, 5]]],
  ['STM32L4 microcontroller', [[10, -4, 8.2, 8.2]]], ['Ideal diodes and LDO', [[46.5, -12, 2.4, 2.6], [50.8, -2, 2.4, 2.6], [42, -24, 3.2, 3]]],
] };
const $l3 = svg => svg.querySelector('svg.look3');      // a place with three pictures (build_site.py looks())
export function board(box, phone, { zones: ZONES = LOGGER, mm = 56.08, w: BW = 52, h: BH = 34 } = {}) {
  const svg = one(box), L = leaves(svg), pe = $l3(svg) || L.find(([c]) => c.tagName === 'rect' && (c.getAttribute('fill') || '').includes('#pattern'))[0], p = Object.fromEntries(['x', 'y', 'width', 'height'].map(k => [k, +pe.getAttribute(k)]));
  const k = p.width / mm, cx = p.x + p.width / 2, cy = p.y + p.height / 2;
  const heads = L.filter(([c]) => c.tagName === 'text' && 'head' in c.dataset);
  // every piece belongs to the callout whose band it starts in
  const band = heads.map(([, b], i) => ({ i, r: !phone && b.x > 800, y: b.y - 10 }));
  const of = (x, y) => band.filter(b => b.r === (!phone && x > 800) && y >= b.y - 4).sort((a, b) => b.y - a.y)[0]?.i;
  const G = heads.map(() => []);
  for (const [c, b] of L) {
    if (c.tagName === 'text') { if (b.y < band[0].y - 4) continue; const i = /^FIG|^TOP|^0[1-6]$/.test(c.textContent.trim()) ? undefined : of(b.x, b.y); if (i !== undefined) G[i].push(c); continue }
    if (phone) continue;
    const m = c.tagName === 'path' && c.getAttribute('d').match(/^M([\d.]+) ([\d.]+)/), t = m ? [+m[1], +m[2]] : c.tagName === 'circle' && b.width < 6 ? [+c.getAttribute('cx'), +c.getAttribute('cy')] : null;
    if (!t || (t[0] > 460 && t[0] < 1140)) continue;
    const h = band.filter(q => q.r === (t[0] > 800)).sort((a, b) => Math.abs(a.y + 15 - t[1]) - Math.abs(b.y + 15 - t[1]))[0]; G[h.i].push(c);
  }
  // markers: the dots at the leader ends on the desktop, the numbered circles on the phone, both in order
  L.filter(([c, b]) => c.tagName === 'circle' && Math.abs(b.width - (phone ? 19 : 7.2)) < .8).forEach(([c], i) => G[i]?.push(c));
  if (phone) L.filter(([c]) => c.tagName === 'text' && /^0[1-6]$/.test(c.textContent.trim())).forEach(([c], i) => G[i]?.push(c));
  G.flat().forEach(fade);
  const at = ([x, y, w, h]) => w ? { x: cx + (x - w / 2) * k, y: cy - (y + h / 2) * k, width: w * k, height: h * k, rx: 2 } : { x: cx + (x - 3.25) * k, y: cy - (y + 3.25) * k, width: 6.5 * k, height: 6.5 * k, rx: 3.25 * k };
  const bx = { x: cx - BW / 2 * k, y: cy - BH / 2 * k, w: BW * k, h: BH * k }, hole = q => { const R = Math.min(q.rx, q.width / 2), W = q.width - 2 * R, H = q.height - 2 * R; return `M${q.x + R} ${q.y}h${W}a${R} ${R} 0 0 1 ${R} ${R}v${H}a${R} ${R} 0 0 1 ${-R} ${R}h${-W}a${R} ${R} 0 0 1 ${-R} ${-R}v${-H}a${R} ${R} 0 0 1 ${R} ${-R}z` };
  const veil = mk('path', { fill: '#fff', 'fill-opacity': .62, 'fill-rule': 'evenodd' }), ring = mk('g', { fill: 'none', stroke: '#1740D8', 'stroke-width': phone ? 2 : 2.5 }), up = mk('g', { style: 'opacity:0;transition:opacity .25s' });
  up.append(veil, ring); (pe.closest('g[clip-path]') || pe).after(up);
  const show = i => {
    G.forEach((g, j) => g.forEach(e => e.style.opacity = i < 0 || i === j ? 1 : .18)); up.style.opacity = i < 0 ? 0 : 1; if (i < 0) return;
    const q = ZONES[i][1].map(at); veil.setAttribute('d', `M${bx.x} ${bx.y}h${bx.w}v${bx.h}h${-bx.w}z` + q.map(hole).join(''));   // the part shows through the veil, no outline
  };
  const list = ZONES.flatMap(([label, P], i) => {
    const b = band[i], next = band.filter(q => q.r === b.r && q.y > b.y).sort((a, c) => a.y - c.y)[0], h = Math.min(next ? next.y - b.y : 130, 130);
    return [{ i, label: 'Show on the board: ' + label, r: phone ? [20, b.y, 350, 104] : [b.r ? 1150 : 150, b.y, 300, h] }, ...P.map(at).map(q => ({ i, label, r: phone ? [q.x - 8, q.y - 8, q.width + 16, q.height + 16] : [q.x - 4, q.y - 4, q.width + 8, q.height + 8] }))];
  });
  zones(box, list, show, phone);
}

// ---- Case 06, the energy budget: who spends what --------------------------------------------------------------
const USE = [['SLEEP', 526, 'The whole meter, asleep'], ['MEASURE', 420, 'A reading every 15 minutes'], ['RADIO', 1135, 'Four sends a day'], ['UPDATES', 333, 'New firmware over the air'], ['SELF-DISCHARGE', 520, 'What the cells lose by themselves'], ['MARGIN', 2266, 'Kept back for cold and ageing']];
export function energy(box, phone) {
  const svg = one(box), L = leaves(svg), T = s => L.find(([c]) => c.tagName === 'text' && c.textContent.trim().startsWith(s));
  const fig = T('FIG. 02'), axis = T('5,200 MAH'); if (!fig || !axis) return;
  const segs = L.filter(([c, b]) => c.tagName === 'rect' && c.getAttribute('fill-opacity') && b.height > 15 && b.height < 40), y = segs[0][1].y, h = segs[0][1].height, x0 = segs[0][1].x;
  const end = phone ? 320.9 : 1482, X = segs.map(([, b]) => [b.x, b.width]); X.push([X[4][0] + X[4][1], end - X[4][0] - X[4][1]]);
  // names, numbers and leaders go with their own bar; the readout says it larger
  const G = X.map(() => []), of = x => X.findIndex(([a, w]) => x >= a - 1 && x <= a + w + 1);
  segs.forEach(([c], i) => G[i].push(c));
  const names = USE.map(([n]) => T(n));
  names.forEach((t, i) => { if (!t) return; G[i].push(t[0]); L.filter(([c, b]) => c.tagName === 'text' && c !== t[0] && b.y > t[1].y && b.y - t[1].y < 20 && Math.abs((i === 5 ? b.x + b.width / 2 - t[1].x - t[1].width / 2 : b.x - t[1].x)) < (i === 5 ? 40 : 2)).forEach(([c]) => G[i].push(c)) });
  L.forEach(([c, b]) => { if (b.width < 6 && b.y >= y - 160 && b.y < y + h && (c.tagName === 'path' || c.tagName === 'circle')) { const i = of(b.x + b.width / 2); if (i >= 0 && b.y + b.height < y + h + 2) G[i].push(c) } });
  if (phone) G.forEach((g, i) => { g.slice(i < 5 ? 1 : 0).forEach(e => e.remove()); G[i] = g.slice(0, i < 5 ? 1 : 0) });   // the readout names them in a size that can be read
  G.flat().forEach(fade); fig[0].remove();
  const hot = mk('rect', { y: y - 3, height: h + 6, fill: '#1740D8' }); hot.style.transition = 'opacity .25s'; svg.append(hot);
  const out = document.createElement('div'); out.className = 'use' + (phone ? ' ph' : ''); out.style.cssText = phone ? 'left:36px;top:490px' : 'left:948px;top:136px'; box.append(out);
  const B = bar(false); B.out.remove(); B.el.style.cssText = phone ? 'left:322px;top:488px' : 'left:1500px;top:132px'; box.append(B.el);
  let cur = 2, timer = 0, vis = false, playing = !still;
  const show = i => {
    cur = i; const [n, v, why] = USE[i]; G.forEach((g, j) => g.forEach(e => e.style.opacity = i === j ? 1 : .28)); hot.setAttribute('x', X[i][0]); hot.setAttribute('width', X[i][1]);
    // 5,200 mAh over ten years is 59.3 µA on average
    out.innerHTML = `<b>${v.toLocaleString('en')} <i>mAh</i></b><span><strong>${n[0] + n.slice(1).toLowerCase()}</strong>, ${Math.round(v / 52)}% of the two cells</span><span>${why}, ${(v / 87.66).toFixed(v < 1000 ? 1 : 0)} µA on average</span>`;
  };
  const kick = () => { clearInterval(timer); if (vis && playing) timer = setInterval(() => show((cur + 1) % 6), 2600) };
  B.btn.onclick = () => { playing = !playing; B.play(playing); kick() }; B.play(playing);
  zones(box, X.map(([x, w], i) => ({ i, label: `${USE[i][0].toLowerCase()}, ${USE[i][1]} milliamp hours`, r: [phone ? x - 2 : x, phone ? y - 60 : y - 110, phone ? w + 4 : w, h + (phone ? 70 : 120)] })), i => { if (i < 0) { if (!phone) kick(); return } clearInterval(timer); if (phone) { playing = false; B.play(false) } show(i) }, phone);
  show(2); seen(box, on => { vis = on; kick() }, .3);
}

// ---- Case 06, before and after: the dashes light up one by one --------------------------------------------------
export function dashes(box, phone) {
  const svg = one(box), D = leaves(svg).filter(([c, b]) => c.tagName === 'rect' && Math.abs(b.width - 2) < .1 && Math.abs(b.height - 14) < .1);
  if (D.length < 60) return;
  const set = [D.slice(0, 41), D.slice(41)].map(list => list.map(([c, b]) => ({ c, b, f: c.getAttribute('fill') })));
  const run = s => { if (still) return; s.forEach((d, i) => { if (/D4D4D4/i.test(d.f)) return; d.c.style.transition = 'none'; d.c.setAttribute('fill', '#D4D4D4'); d.c.style.transform = ''; void box.offsetWidth; d.c.style.transition = `fill .12s ${s === set[0] ? i * 34 : i * 220}ms`; requestAnimationFrame(() => d.c.setAttribute('fill', d.f)) }) };
  set.forEach((s, i) => { const a = s[0].b, z = s[40].b, y = a.y - 64, b = document.createElement('button'); b.type = 'button'; b.className = 'rl'; b.setAttribute('aria-label', i ? 'After: 33 microamps, play again' : 'Before: 410 microamps, play again'); b.style.cssText = `left:${a.x}px;top:${y}px;width:${z.x + 2 - a.x}px;height:${116}px`; b.onclick = () => run(s); if (!phone) b.onmouseenter = () => run(s); box.append(b) });
  if (!still) set.flat().forEach(d => d.c.setAttribute('fill', '#D4D4D4'));
  let done = false; seen(box, on => { if (on && !done) { done = true; set.forEach(run) } }, phone ? .55 : .35);
}

// ---- Case 05, the leaking capacitor: sleep current against temperature -----------------------------------------------
export function curves(box, phone) {
  const svg = one(box), P = leaves(svg).filter(([c, b]) => c.tagName === 'path' && /^M[\d.]+ [\d.]+H[\d.]+H/.test(c.getAttribute('d')) && c.getAttribute('d').length > 600 && !/M.+M/.test(c.getAttribute('d')) && b.width > 250 && b.height < 110).map(i => i[0]);
  if (P.length !== 2) return; const [x0, w] = [P[0].getBBox().x, P[0].getBBox().width], m = P[0].getCTM(), s = svg.getCTM(), kx = m.a / s.a, ky = m.d / s.a, ox = (m.e - s.e) / s.a, oy = (m.f - s.f) / s.a, B = P.map(p => { const b = p.getBBox(); return { y: b.y * ky + oy, height: b.height * ky } }), base = Math.max(B[0].y + B[0].height, B[1].y + B[1].height), top = B[0].height > B[1].height ? 0 : 1;
  const at = (p, x) => { const L = p.getTotalLength(); let a = 0, b = L; for (let i = 0; i < 18; i++) { const c = (a + b) / 2; p.getPointAtLength(c).x < x ? a = c : b = c } return p.getPointAtLength(a).y * ky + oy };                      // phone drawings move and shrink the pair together
  const g = mk('g', { style: 'opacity:0;transition:opacity .15s' }), line = mk('path', { stroke: '#1A1A1A', 'stroke-dasharray': '3 3' }), dots = P.map((p, i) => mk('circle', { r: 4.5, fill: '#fff', 'stroke-width': 2, stroke: i === top ? '#0A0A0A' : '#1740D8' })); g.append(line, ...dots); svg.append(g);
  const tag = document.createElement('div'); tag.className = 'tag'; tag.innerHTML = '<b></b>'; box.append(tag);
  const hit = document.createElement('div'); hit.className = 'hp'; hit.style.cssText = `left:${ox + x0 * kx}px;top:${base - 96}px;width:${w * kx}px;height:110px`; box.append(hit);
  const to = e => {
    const r = hit.getBoundingClientRect(), k = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), x = x0 + k * w, y = P.map(p => at(p, x)), X = ox + x * kx;
    // scale: the worst Rev B board slept at 25.9 µA, the Rev C mean is 17.9 µA
    const uA = v => (16.7 + (base - v) * 9.2 / Math.max(B[0].height, B[1].height)).toFixed(1);
    line.setAttribute('d', `M${X} ${base - 92}V${base + 8}`); dots.forEach((d, i) => { d.setAttribute('cx', X); d.setAttribute('cy', y[i]) }); g.style.opacity = 1;
    tag.className = 'tag on' + (k > .6 ? ' lf' : ''); tag.style.transform = `translate(${X}px,${base - 70}px)`; tag.firstChild.textContent = `${Math.round(20 + 40 * k)} °C\nREV B  ${uA(y[top])} µA\nREV C  ${uA(y[1 - top])} µA`;
  };
  const off = () => { g.style.opacity = 0; tag.classList.remove('on') };
  hit.addEventListener('pointerdown', to); hit.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) to(e) }); hit.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') off() });
}

// ---- More from the workshop: the Projects cards, three of them ---------------------------------------------------------
const CARD = { '04': ['c04', 'Mechanical & CAD', 'Two holders swapped in under four seconds', 'Rotary exchange'], '05': ['c05', 'Electronics & PCB', 'A bench of dev boards, shrunk to 52 × 34 mm', 'Sealed logger, taken apart'], '06': ['c06', 'Firmware & IoT', 'Ten years on two AA cells', 'Clamp-on flow meter, taken apart'],
  '07': ['c07', 'Robotics & Controls', 'Assist that arrives 40 ms before the step', 'Hip exoskeleton'], '08': ['c08', 'AI & Data', 'Every cup measured to within 0.6%', 'Scan station'], '09': ['c09', 'IoT & field app', 'One tap to a meter in a basement', 'Field app on a phone, in front of the clamp-on flow meter'],
  '10': ['c10', 'Mechanical & CAD', 'Pressed, leak-tested and marked in 13.6 s', 'Press-fit and leak-test dial machine'],
  '11': ["c11", "Mechanical & CAD", "A 45° turn makes a vacuum a 73 m/s blower", "Cordless blower and vacuum, opened"], '12': ["c12", "Firmware & IoT", "A plant pot that says Thursday, not thirsty", "Plant pot with a forecast"], '13': ["c13", "Mechanical & CAD", "One lever, one motor, one good espresso", "Pod machine, near side cut away"], '14': ["c14", "Robotics & Controls", "Rocks on 0.2 watts, stops against a hand", "Baby rocker, runner and base"], '15': ["c15", "Robotics & Controls", "A lawn cut without a wire in the ground", "Robotic lawnmower, shell lifted"], '16': ["c16", "Robotics & Controls", "Two tracks, no driver, back by dark", "Tracked site robot, climbing"], '17': ["c17", "Mechanical & CAD", "A new pencil sharp in 13 seconds, and it stops by itself", "Desk pencil sharpener, cut open"], '18': ["c18", "Electronics & PCB", "One sheet, no touch, three years on four cells", "Touch-free dispenser, one sheet out"] };
const NEXT = { c04: ['17', '08', '13'], c05: ['18', '06', '11'], c06: ['12', '05', '09'], c07: ['14', '15', '04'], c08: ['15', '09', '10'], c09: ['12', '06', '18'], c10: ['13', '04', '11'] };   // every case leads to a consumer product and a neighbour
export async function related(box, id, phone) {
  const svg = one(box), L = leaves(svg), y = phone ? Math.max(...L.filter(([c, b]) => c.tagName === 'text' && b.y < 250).map(([, b]) => b.y + b.height)) + 24 : 208;
  L.forEach(([c, b]) => { if (b.y > y - 12 && b.width < (phone ? 389 : 1590)) c.remove() });
  const g = document.createElement('div'); g.className = 'rel' + (phone ? ' ph' : ''); g.style.top = y + 'px';
  g.innerHTML = NEXT[id].map(no => { const [dir, svc, title, alt] = CARD[no], url = `../${dir}/`; return `<div class="pc" data-no="${no}"><div class="pic"><a class="art" href="${url}" tabindex="-1"><img data-card="${no}" src="${NRL.card(no)}" alt="${alt}" loading="lazy" decoding="async"></a></div><a class="cap" href="${url}"><span class="mono">${svc.replace('&', '&amp;')}</span><h3>${title}</h3><span class="go" aria-hidden="true">→</span></a></div>` }).join('');
  box.append(g); const { card } = await import('./cards.js'); [...g.children].forEach(el => card(el, el.dataset.no));
  const H = svg.viewBox.baseVal.height, need = Math.round(y + g.offsetHeight + (phone ? 56 : 96)); if (phone && need > H) shift(box, H + 1, need - H);
  return g;
}

// ---- Case 04, Concept A: the shuttle slides its 140 mm stroke, so each holder in turn stops under the tool ----
// the stroke as fractions of the card picture (end_neg - end_pos)
const STROKE = [0.33559 - 0.43025, 0.67121 - 0.6356];   // cad/out/render/cases/c04-a-stroke.json (2026-12-21 rework)
export function shuttle(box) {
  const all = [...(one(box)?.querySelectorAll('image.cs-shuttle') || [])], im = all[0]; if (!im || still) return;
  const w = +im.getAttribute('width'), h = +im.getAttribute('height'), to = `translate(${STROKE[0] * w}px,${STROKE[1] * h}px)`;
  // rest with the red holder under the tool, slide, rest with the white one under it, slide back: 6 s a cycle
  const as = all.map(im => im.animate([{ transform: 'none' }, { transform: 'none', offset: .3, easing: 'cubic-bezier(.45,0,.2,1)' }, { transform: to, offset: .5 }, { transform: to, offset: .8, easing: 'cubic-bezier(.45,0,.2,1)' }, { transform: 'none' }], { duration: 6000, iterations: Infinity }));
  as.forEach(a => a.pause()); seen(box, on => as.forEach(a => on ? a.play() : a.pause()), .3);
}

// ---- Questions (Cases 07 to 09): the drawn list becomes a real one; a question opens or closes its answer ------
export function faq(box, phone) {
  const svg = one(box), L = leaves(svg), qs = phone ? '18' : '20';
  const Q = L.filter(([c]) => c.tagName === 'text' && c.getAttribute('font-weight') === '500' && c.getAttribute('font-size') === qs); if (!Q.length) return;
  const top = Math.min(...Q.map(([, b]) => b.y)) - (phone ? 30 : 36), H = svg.viewBox.baseVal.height, gone = new Set();
  const items = Q.map(([q, b]) => {
    const qx = +q.querySelector('tspan').getAttribute('x'), a = L.filter(([c, d]) => c.tagName === 'text' && c.getAttribute('fill') === '#555555' && Math.abs(+c.querySelector('tspan')?.getAttribute('x') - qx) < 1 && d.y > b.y && d.y < b.y + 70).sort((m, n) => m[1].y - n[1].y)[0];
    gone.add(q); if (a) gone.add(a[0]);
    return { x: +q.querySelector('tspan').getAttribute('x'), q: q.textContent.trim(), a: a ? [...a[0].querySelectorAll('tspan')].map(t => t.textContent).join(' ').replace(/\s+/g, ' ').trim() : '', end: a ? a[1].y + a[1].height : b.y + b.height };
  });
  const bottom = Math.max(...items.map(i => i.end)), pad = H - bottom;
  // the drawn pieces go: questions, answers, the dashes and the rules between them
  for (const [c, b] of L) if (gone.has(c) || (b.y >= top - 2 && b.y <= bottom + 4 && ((c.tagName === 'text' && c.textContent.trim() === '-') || (c.tagName === 'path' && c.getAttribute('fill') === '#E0E0E0' && b.height <= 2)))) c.remove();
  const cols = [...new Set(items.map(i => Math.round(i.x)))].sort((a, b) => a - b), W = phone ? 350 : 728;
  const el = document.createElement('div'); el.className = 'fq' + (phone ? ' m' : ''); el.style.cssText = `top:${top}px;left:${cols[0]}px;width:${phone ? 350 : 1504}px`;
  el.innerHTML = cols.map(x => `<div style="width:${W}px">` + items.filter(i => Math.round(i.x) === x).map((i, n) =>
    `<div class="it${n ? '' : ' open'}"><button type="button" aria-expanded="${!n}"><span>${i.q}</span><i aria-hidden="true"></i></button><div class="an"><p>${i.a}</p></div></div>`).join('') + '</div>').join('');
  box.append(el);
  el.querySelectorAll('button').forEach(b => b.onclick = () => { const it = b.parentNode, o = !it.classList.contains('open'); it.classList.toggle('open', o); b.setAttribute('aria-expanded', o) });
  // the section grows and shrinks with the list
  const bg = L.filter(([c, b]) => c.tagName === 'rect' && b.width >= 389 && b.height > H * .9).map(i => i[0]), w = phone ? 390 : 1600;
  const fit = () => { const h = Math.max(top + el.offsetHeight + pad, top + 60); svg.setAttribute('viewBox', `0 0 ${w} ${h}`); svg.removeAttribute('height'); bg.forEach(r => r.setAttribute('height', h)) };
  new ResizeObserver(fit).observe(el); fit();
}

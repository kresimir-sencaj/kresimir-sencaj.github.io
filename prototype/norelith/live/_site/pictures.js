// Pictures that exist in three styles: a line drawing (ln), a full render (fu) and a photo (ph). Settings > Graphics picks one;
// mix names the style Mixed shows here (case.html, .look3). The callouts drawn over a picture go away with the photo (.no-photo).
const NS = 'http://www.w3.org/2000/svg', IMG = 'img/';
const mk = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e };
const pic = (cls, src, [x, y, w, h], fit) => want(cls, IMG + src, { class: cls, x, y, width: w, height: h, preserveAspectRatio: fit || 'xMidYMid meet' });
const group = (mix, alt, ...im) => { const g = mk('g', { class: 'look3', 'data-mix': mix, role: 'img', 'aria-label': alt }); g.append(...im); return g };
// where each picture sits, in the section's own px (Figma: "Press station drawing", "Machine picture")
const AT = { press: { draw: [88, 336, 295.2, 560], photo: [48, 336, 760, 565] }, machine: { d: [48, 296, 1504, 764], m: [20, 304, 350, 263] } };
const ALT = { press: 'Station 2 at the end of a press', machine: 'The press-fit and leak-test machine from behind, service door open' };

// Case 10, the press station. Desktop: the pictures go under the callouts. Phone: drawing and callouts keep their full size and swipe
// sideways; the photo needs no callouts, so it fits the screen.
export async function press(box, phone, get) {
  const under = svg => {
    const g = group('full', ALT.press, pic('ln', 'press-lines.svg', AT.press.draw), pic('fu', 'press-full.webp', AT.press.draw)), [x0, y0, w, h] = [48, 290, 780, 626], bg = svg.querySelector(':scope>rect');
    for (const c of [...svg.children]) { if (c === bg || !c.getBBox || ['defs', 'mask', 'clipPath'].includes(c.tagName)) continue; const b = c.getBBox(); if (b.width && b.x >= x0 - 1 && b.x + b.width <= x0 + w && b.y >= y0 && b.y + b.height <= y0 + h) c.classList.add('no-photo') }
    bg.after(g);
  };
  const svg = box.querySelector(':scope>svg');
  if (!phone) { under(svg); svg.append(group('none', ALT.press, pic('ph', 'press-photo.webp', AT.press.photo, 'xMidYMid slice'))); return }
  svg.querySelectorAll('text').forEach(t => t.textContent.startsWith('FIG. 03') && t.classList.add('no-photo'));   // "from the CAD" is not true of the photo
  const y = 389, d = document.createElement('div'); d.className = 'cs no-photo'; d.tabIndex = 0; d.setAttribute('role', 'region'); d.setAttribute('aria-label', ALT.press + ', swipe sideways');
  d.innerHTML = await get('sec/03-Press.svg'); box.append(d); const s = d.firstElementChild; under(s);
  s.setAttribute('viewBox', '68 326 760 590'); s.setAttribute('width', 760); s.setAttribute('height', 590); d.style.cssText = `top:${y}px;height:590px`;
  const n = document.createElement('div'); n.className = 'cx ph no-photo'; n.innerHTML = '<output>STATION 2 · END OF A PRESS</output><em>Swipe <span>→</span></em><i></i>'; n.style.cssText = `left:20px;width:350px;top:${y + 590}px`; box.append(n);
  const bar = n.querySelector('i'), go = () => bar.style.setProperty('--k', d.scrollLeft / Math.max(1, d.scrollWidth - d.clientWidth)); d.addEventListener('scroll', go, { passive: true }); go();
  svg.append(group('none', ALT.press, pic('ph', 'press-photo-m.webp', [20, y, 350, 672], 'xMidYMid slice')));
}

// Case 10, the whole machine from behind with its service door open. Line drawing, Full render and Realistic: every service point named,
// one lit at a time. Mixed: the photo with the four facts under it.
// The picture is the camera "machine" of cad/c10/views.py, 1504 x 760 px; the machine fills x 510.7 to 993.7, y 13.3 to 571 of it.
// Points are measured on that picture. Labels stand round the machine's own middle; the gap above it equals the gap under it (96).
const SV = { d: { x: -425.4, y: 298.3, k: 1.63, h: 1325 }, m: { x: 20 - 510.7 * .7246, y: 304 - 13.3 * .7246, k: .7246, h: 1108 }, rows: [546, 726, 906], at: [
  ['Status', 'Light tower', ['Red, amber and green, above', 'the rear post.'], 0, 0, [646.8, 152]],
  ['Stop', 'Emergency stop', ['On the front post, beside the', 'load tunnel.'], 0, 1, [516.8, 194]],
  ['Cables', 'Motor cables', ['Clipped to the outside of the', 'columns, clear of the dial.'], 0, 2, [609.5, 330]],
  ['Leak test', 'Leak tester', ['On the rear column, a short', 'tube away from the test heads.'], 1, 0, [714.7, 289]],
  ['Air', 'Valve terminal', ['Six valves, one spare. Ten hoses', 'to the seal heads and the cylinder.'], 1, 1, [754.7, 286]],
  ['Access', 'Service door', ['One hinged door across the back,', 'with an interlock.'], 1, 2, [983, 372.8]] ] };
const REST = 5;   // the door: lit until you point at something else
function service(box, svg, phone) {
  const v = SV[phone ? 'm' : 'd'], g = mk('g', { class: 'svc', role: 'img', 'aria-label': ALT.machine }), f = [v.x, v.y, 1504 * v.k, 760 * v.k]; g.append(pic('ln', 'service-lines.svg', f), pic('fu', 'service-full.webp', f)); svg.append(g);
  g.append(pic('ph', 'service-photo.webp', [v.x + 500 * v.k, v.y + 4 * v.k, 504 * v.k, 576 * v.k]));   // the photo is the part x 500, y 4, 504 x 576 of the same frame
  const text = (t, x, y, c, end) => { const e = mk('text', { x, y, class: c, 'text-anchor': end ? 'end' : 'start' }); e.textContent = t; return e }, at = ([a, b]) => [v.x + a * v.k, v.y + b * v.k];
  const G = SV.at.map(([tag, name, body, right, row, p]) => {
    const [px, py] = at(p), q = mk('g', { class: 'sv' }); g.append(q); if (phone) { q.append(mk('circle', { cx: px, cy: py, r: 5, class: 'pt' })); return q }
    const y = SV.rows[row], x = right ? 1224 : 48, n = right ? 1224 : 376, l = text(tag.toUpperCase(), right ? 1552 : 48, y + 4, 'st', right), d = `M${n} ${y}H${px}V${py}`;
    q.append(mk('path', { d, class: 'hl' }), mk('path', { d, class: 'ld' }), l, text(name, x, y + 42, 'sh'), ...body.map((b, i) => text(b, x, y + 72 + i * 24, 'sb')), mk('circle', { cx: n, cy: y, r: 3, class: 'rg' }), mk('circle', { cx: px, cy: py, r: 4.5, class: 'pt' }));
    const w = l.getComputedTextLength() || 60; q.prepend(mk('path', { d: right ? `M${n} ${y}H${1552 - w - 12}` : `M${48 + w + 12} ${y}H${n}`, class: 'rl0' })); return q });
  const B = [], show = i => G.forEach((q, k) => { q.classList.toggle('on', k === i); if (phone) B[k].setAttribute('aria-expanded', k === i) }), host = phone ? document.createElement('div') : box;
  if (phone) { host.className = 'svl'; host.style.top = '732px'; box.append(host) }
  SV.at.forEach(([, name, body, right, row], i) => { const b = document.createElement('button'); b.type = 'button'; B.push(b);
    if (phone) { b.innerHTML = `<b>${name}</b><span>${body.join(' ')}</span>`; b.onclick = () => show(i) }
    else { b.className = 'rl svb'; b.setAttribute('aria-label', name + '. ' + body.join(' ')); b.style.cssText = `left:${right ? 1212 : 36}px;top:${SV.rows[row] - 16}px;width:352px;height:132px`; b.onmouseenter = b.onfocus = () => show(i); b.onmouseleave = b.onblur = () => show(REST) }
    host.append(b) }); show(REST);
  // the labelled machine needs another height than the photo with its facts
  const h0 = +svg.getAttribute('height'), w0 = +svg.getAttribute('width'), bg = svg.querySelector(':scope>rect'), fit = () => { const h = document.documentElement.dataset.look !== 'mix' ? v.h : h0; svg.setAttribute('height', h); svg.setAttribute('viewBox', `0 0 ${w0} ${h}`); if (bg && +bg.getAttribute('width') === w0) bg.setAttribute('height', h) };
  addEventListener('nrl', fit); fit();
}
export function machine(box, phone) {
  const svg = box.querySelector(':scope>svg'), at = AT.machine[phone ? 'm' : 'd'], m = phone ? '-m' : '';
  const g = group('real', ALT.machine, pic('ln', 'machine-lines.svg', at, 'xMidYMid slice'), pic('fu', 'machine-full.webp', at, 'xMidYMid slice'), pic('ph', `machine-photo${m}.webp`, at, 'xMidYMid slice')); svg.append(g);
  g.classList.add('svc-photo'); [...svg.querySelectorAll(':scope>g[clip-path]')].pop().classList.add('svc-photo');   // the four facts under the photo
  service(box, svg, phone);
}

// only the picture of the look that is on is fetched; the others when Settings asks for them
function want(cls, src, a) { const e = mk('image', a), k = { ln: 'lines', fu: 'full', ph: 'real' }[cls], go = () => { if (!e.getAttribute('href') && document.documentElement.dataset.look === k) e.setAttribute('href', src) }; go(); addEventListener('nrl', go); return e }

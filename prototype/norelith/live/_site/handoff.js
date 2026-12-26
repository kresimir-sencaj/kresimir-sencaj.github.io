// Case 04, "No one between you and the work": ask a question and watch where it goes.
// Left, it passes through five hands and changes a little each time. Right, it goes straight to the engineer who owns the part.
import { $$, mk, still, seen, clamp, bar, chips, shift, leaves } from './charts.js';
const WHO = ['Your team', 'Sales', 'Project manager', 'Mechanical team', 'Electronics team', 'Firmware team'];
const Q = [
  { q: 'The arm feels jerky near the end', to: 'Firmware', a: 'That is the motion profile. I will soften the last 20° today.',
    hop: ['The arm feels jerky near the end', 'Client wants a smoother arm', 'Arm: improve feel, priority 2', 'Bearing checked, no fault found', 'Motor checked, no fault found', 'Nothing to fix. Closed.'] },
  { q: 'Can the door stop the arm sooner?', to: 'Electronics', a: 'Yes. The interlock cuts the drive, I will send you the timing.',
    hop: ['Can the door stop the arm sooner?', 'Client asks about door safety', 'Door: review safety, next sprint', 'Hinge drawing attached', 'Which door do they mean?', 'No door in our code. Closed.'] },
  { q: 'Our holder is now 4 mm wider', to: 'Mechanical', a: 'Got it. Same arm, new clamp pads. Updated drawing on Friday.',
    hop: ['Our holder is now 4 mm wider', 'Client changed the holder', 'Holder change, cost to confirm', 'How much wider?', 'Is the connector affected?', 'Waiting for the dimension.'] },
];
const N = 5, HOP = 1.15, WAIT = .7, END = 3.2;

export function handoff(box, phone) {
  const svg = box.querySelector(':scope>svg'); let L, R, mark, talk, spots = [];   // spots: what the pointer can rest on to read a step   // L(p 0..5), R(p 0..1): draw both sides
  const ui = document.createElement('div'); ui.className = 'ho' + (phone ? ' m' : ''); box.append(ui);
  if (phone) {
    // the phone gets both routes side by side, above the three engineers
    const y0 = Math.min(...leaves(svg).filter(([c, b]) => c.tagName === 'rect' && b.width > 340 && b.width < 360 && b.height > 100).map(i => i[1].y)), h = 604; shift(box, y0 - 2, h + 24);
    ui.style.cssText = `top:${y0}px;height:${h}px`;
    ui.innerHTML = `<div class="two"><div class="side"><span>Typical supplier</span><b class="l">0 handoffs</b><ol>${WHO.map(w => `<li>${w}</li>`).join('')}</ol><i class="dot"></i></div><div class="side r"><span>Norelith</span><b>0 handoffs</b><ol><li>Your team</li><li class="own"></li></ol><i class="dot"></i></div></div><div class="say"><p class="l"></p><p class="r"></p></div>`;
    const [a, b] = $$('.side', ui), la = $$('li', a), lb = $$('li', b), da = a.querySelector('.dot'), db = b.querySelector('.dot');
    const mid = e => e.offsetTop + e.offsetHeight / 2;
    L = p => { const i = Math.min(N - 1, Math.floor(p)), f = clamp(p - i); la.forEach((e, j) => e.classList.toggle('on', j <= p + .001)); da.style.transform = `translateY(${mid(la[i]) + (mid(la[i + 1]) - mid(la[i])) * f}px)` };
    R = p => { lb[1].classList.toggle('on', p >= 1); db.style.transform = `translateY(${mid(lb[0]) + (mid(lb[1]) - mid(lb[0])) * p}px)` };
    mark = q => lb[1].textContent = q.to + ' engineer';
    const n = a.querySelector('b'); talk = (i, l, r) => { n.textContent = `${i} handoff${i === 1 ? '' : 's'}`; $$('.say p', ui)[0].innerHTML = l; $$('.say p', ui)[1].innerHTML = r };
  } else {
    // the drawing stays; a question travels along its own lines
    const rect = (x, y) => leaves(svg).filter(([c, b]) => c.tagName === 'rect' && c.getAttribute('stroke') && b.width < 200 && Math.abs(b.x - x) < 2 && Math.abs(b.y - y) < 2).map(i => i[0])[0];
    const box5 = [0, 1, 2, 3, 4, 5].map(i => rect(81.5 + 111 * i, 317.5 + 64 * i)), own = { Firmware: rect(901, 459.5), Electronics: rect(1300.5, 459.5), Mechanical: rect(1099, 345.5) };
    const way = { Firmware: [[1134, 477], [1049.5, 477]], Electronics: [[1226, 477], [1300, 477]], Mechanical: [[1180, 459], [1180, 381]] };
    const tr = mk('path', { stroke: '#1740D8', 'stroke-width': 2 }), d1 = mk('circle', { r: 6, fill: '#1740D8' }), d2 = mk('circle', { r: 6, fill: '#1740D8' }); svg.append(tr, d1, d2);
    const count = $$('tspan', svg).find(t => t.textContent.trim() === '5 HANDOFFS'); let who = 'Firmware';
    // the five step numbers sit on the line, in front of it: accent disc, white figure. The drawn ones go.
    const AT = [0, 1, 2, 3, 4].map(i => [148.5 + 111 * i, 399 + 64 * i]);
    leaves(svg).forEach(([c, b]) => { const x = b.x + b.width / 2, y = b.y + b.height / 2; if ((c.tagName === 'circle' || (c.tagName === 'text' && /^[1-5]$/.test(c.textContent.trim()))) && AT.some(a => Math.abs(a[0] - x) < 6 && Math.abs(a[1] - y) < 8)) c.style.display = 'none' });
    AT.forEach(([x, y], i) => { const g = mk('g'); g.append(mk('circle', { cx: x, cy: y, r: 10, fill: '#1740D8' })); const n = mk('text', { x, y: y + 4, 'text-anchor': 'middle', fill: '#fff', 'font-size': 11, 'font-weight': 500, 'font-family': '"Saans Mono-TRIAL",ui-monospace,monospace' }); n.textContent = i + 1; g.append(n); svg.append(g);
      spots.push({ x: x - 14, y: y - 14, w: 28, h: 28, label: `Handoff ${i + 1}: ${WHO[i]} to ${WHO[i + 1]}`, at: [x - 20, y + 18], step: i + 1,
        say: q => `<b>Handoff ${i + 1} · ${WHO[i + 1]}</b><span>Heard from ${WHO[i].toLowerCase()}: “${q.hop[i + 1]}”</span>` }) });
    svg.append(d1, d2);   // the travelling dot passes over the numbers
    for (const k in own) { const e = own[k]; if (!e) continue; const b = e.getBBox(), A = Q.find(o => o.to === k);
      spots.push({ x: b.x, y: b.y, w: b.width, h: b.height, label: `${k} engineer`, at: [b.x, b.y + b.height + 10], to: k,
        say: () => `<b>${k} engineer · 0 handoffs</b><span>“${A.q}” – ${A.a}</span>` }) }
    const leg = i => [[105 + 111 * i, 353 + 64 * i], [105 + 111 * i, 399 + 64 * i], [192 + 111 * i, 399 + 64 * i]];
    L = p => {
      const i = Math.min(N - 1, Math.floor(p)), f = clamp(p - i), P = leg(i), d = f * 133, q = d < 46 ? [P[0][0], P[0][1] + d] : [P[0][0] + d - 46, P[1][1]];
      d1.setAttribute('cx', q[0]); d1.setAttribute('cy', q[1]); d1.style.opacity = f > 0 && f < 1 ? 1 : 0;
      box5.forEach((r, j) => r && r.setAttribute('stroke', j === 0 || Math.abs(j - p) < .02 ? '#1740D8' : '#1A1A1A'));
      let s = ''; for (let j = 0; j < i; j++) s += 'M' + leg(j).map(v => v.join(' ')).join('L'); if (f > 0) s += `M${P[0].join(' ')}` + (d < 46 ? '' : `L${P[1].join(' ')}`) + `L${q.join(' ')}`; tr.setAttribute('d', s || 'M0 0');
    };
    R = p => { const [a, b] = way[who]; d2.setAttribute('cx', a[0] + (b[0] - a[0]) * p); d2.setAttribute('cy', a[1] + (b[1] - a[1]) * p); d2.style.opacity = p > 0 && p < 1 ? 1 : 0; for (const k in own) { own[k]?.setAttribute('stroke', k === who && p >= 1 ? '#1740D8' : '#1A1A1A'); own[k]?.setAttribute('stroke-width', k === who && p >= 1 ? 2 : 1) } };
    mark = q => who = q.to;
    // the answer takes the place of the drawn sentence under the diagram
    $$('text', svg).filter(t => /^You talk to the people/.test(t.textContent.trim()) || /^shared issue list/.test(t.textContent.trim())).forEach(t => t.parentNode.removeChild(t));
    ui.innerHTML = '<p class="l"></p><p class="r"></p>'; const [pl, pr] = ui.children;
    talk = (i, l, r) => { count.textContent = `${i} HANDOFF${i === 1 ? ' ' : 'S'}`; pl.innerHTML = l; pr.innerHTML = r };
  }
  let q = Q[0], n = 0, t = 0, playing = !still, vis = false, raf = 0, last = 0, auto = true, said = '', held = false;
  const B = bar(false), C = chips(Q.map(o => o.q), 0, i => { n = i; auto = false; start(i); if (still) draw(TOTAL); else play(true) }, 'Ask the team a question');
  const TOTAL = N * (HOP + WAIT) + END;
  const draw = t => {
    const i = Math.min(N, Math.floor(t / (HOP + WAIT))), f = i >= N ? 0 : clamp((t - i * (HOP + WAIT)) / HOP), e = f < .5 ? 2 * f * f : 1 - (-2 * f + 2) ** 2 / 2, p = i + e, h = Math.min(N, Math.floor(p + .001));
    const r = clamp(t / HOP), re = r < .5 ? 2 * r * r : 1 - (-2 * r + 2) ** 2 / 2; L(p); R(re);
    const key = q.q + h + (re >= 1); if (key !== said) { said = key; talk(h, `<small>${h ? WHO[h] + ' heard' : 'You ask'}</small>${q.hop[h]}`, re >= 1 ? `<small>${q.to} engineer, same day</small>${q.a}` : `<small>You ask</small>${q.q}`) }
    B.out.textContent = h >= N ? 'ARRIVED AFTER 5 HANDOFFS' : `HANDOFF ${Math.min(N, i + 1)} OF 5`;
  };
  const start = i => { q = Q[i]; t = 0; mark(q); draw(0) };
  const loop = now => { raf = 0; if (!vis || !playing || held) return; t += last ? Math.min(.1, (now - last) / 1000) : 0; last = now; if (t > TOTAL) { if (auto) n = (n + 1) % Q.length; C.mark(n); start(n) } draw(t); raf = requestAnimationFrame(loop) };
  const kick = () => { if (vis && playing && !held && !raf) { last = 0; raf = requestAnimationFrame(loop) } };
  const play = on => { playing = on; B.play(on); kick() };
  B.btn.onclick = () => play(!playing); B.play(playing);
  if (phone) { C.el.style.cssText = 'position:relative;margin:0 -20px;padding:0 20px 16px'; ui.prepend(C.el); B.el.style.cssText = 'left:0;bottom:0;flex-direction:row'; ui.append(B.el) }
  else {
    // one row under the drawing: play and where it is, then the three questions you can send
    const row = document.createElement('div'), ask = document.createElement('span'); row.className = 'hrow'; row.style.cssText = 'left:48px;top:734px'; ask.textContent = 'Ask the team';
    row.append(B.el, ask, C.el); box.append(row); box.style.paddingBottom = '40px';
  }
  // rest on a step number or an engineer: the animation holds there and says what was heard
  const tip = document.createElement('div'); tip.className = 'htip'; ui.append(tip);
  spots.forEach(s => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'hb'; b.setAttribute('aria-label', s.label); b.style.cssText = `left:${s.x}px;top:${s.y}px;width:${s.w}px;height:${s.h}px`; ui.append(b);
    const on = () => { held = true; tip.innerHTML = s.say(q); tip.style.left = s.at[0] + 'px'; tip.style.top = s.at[1] + 'px'; tip.classList.add('on');
      if (s.step) draw((s.step - 1) * (HOP + WAIT) + HOP + .01); else { mark({ to: s.to }); R(1) } };
    const off = () => { held = false; tip.classList.remove('on'); mark(q); said = ''; draw(t); kick() };
    b.onmouseenter = on; b.onfocus = on; b.onmouseleave = off; b.onblur = off; b.onclick = () => (tip.classList.contains('on') ? off : on)();
  });
  start(0); if (still) draw(TOTAL); seen(ui, on => { vis = on; kick() }, phone ? .4 : .05);
}

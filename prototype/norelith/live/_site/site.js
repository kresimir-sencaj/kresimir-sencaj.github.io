// Shared header, menus and review settings. Load with <script src="../_site/site.js"></script> as the first thing in <body>.
// Settings can also come from the address: ?look=lines|real  &gfx=auto|high|light|still  &pad=0-200  &review=off
(() => {
  const root = document.documentElement, KEY = 'norelith-portfolio-demo', BASE = { nav: 'B', look: 'real', gfx: 'auto', pad: 0, theme: 'star', v: 4 };   // line drawings by default; North star is the only theme (red is out, 2026-12-21)
  const small = matchMedia('(max-width:1023px)'), calm = matchMedia('(prefers-reduced-motion:reduce)');
  const SITE = document.currentScript.src.replace(/site\.js.*/, '');
  let S = { ...BASE };
  try { const o = JSON.parse(localStorage.getItem(KEY) || '{}'); if (o.v !== 4) { delete o.theme; delete o.look } S = { ...S, ...o, theme: 'star', v: 4 } } catch (e) {}   // a theme saved before v3 was only the old default
  const q = new URLSearchParams(location.search);
  S.nav = 'B';   // decided 2026-12-21: B (menu + chapters) on every page, no other navigation
  if (['auto', 'high', 'light', 'still'].includes(q.get('gfx'))) S.gfx = q.get('gfx');
  if (q.get('look')) S.look = q.get('look');
  if (S.look !== 'lines' && S.look !== 'real') S.look = ['full', 'mix'].includes(S.look) ? 'real' : 'lines';   // two looks since 2026-12-24; an address or a setting saved with one of the old colour looks opens in Realistic
  root.dataset.look = S.look;
  if (q.has('pad')) S.pad = Math.max(0, Math.min(200, +q.get('pad') || 0));
  const PAGES = SITE.replace(/_site\/$/, ''), UI = () => SITE + 'ui/';
  root.dataset.theme = S.theme;
  // a case's card picture, in the Graphics setting: the line drawing (framed like the render) or the render. <img data-card="05"> follows a change.
  const LINE = { '04': 'lines/c04.webp', '05': 'lines/pcb.svg', '06': 'lines/flow.svg', '07': 'lines/exo.svg', '08': 'lines/rig.svg', '09': '../projects/img/c09-lines.webp', '10': '../projects/img/c10-lines.webp' };
  // NEW_ consumer cases, made by build_cases.py
  '11 12 13 14 15 16 17 18'.split(' ').forEach(n => LINE[n] = `../projects/img/c${n}-lines.webp`);
  // two looks. A picture without a photo shows its colour render in Realistic. The styles for "full" and "mix" and their pictures stay in the files;
  // only the setting is gone. Mixed picked per place: the moving hero and the cards
  // in full colour, the technical sections as drawings, the machine itself as a photo (.look-mix marks the picture to show).
  const PHOTO = { '04': 'projects/img/c04-photo.webp', '05': 'projects/img/c05-photo.webp', '06': 'projects/img/c06-photo.webp', '07': 'projects/img/c07-photo.webp', '08': 'projects/img/c08-photo.webp', '09': 'projects/img/c09-photo.webp', '10': 'projects/img/c10-photo.webp' };
  '11 12 13 14 15 16 17 18'.split(' ').forEach(n => PHOTO[n] = `projects/img/c${n}-photo.webp`);
  // data-plain: the product alone on a clear ground, for a place that is not a picture frame (Home)
  const plain = no => S.look === 'lines' ? card(no) : PAGES + `projects/img/c${no}${S.look === 'real' && +no > 4 && +no < 9 ? '-cut' : ''}.webp`;
  const card = no => S.look !== 'lines' && PHOTO[no] ? PAGES + PHOTO[no] : S.look === 'lines' && LINE[no] ? SITE + LINE[no] : PAGES + `projects/img/c${no}.webp`;
  const cards = () => document.querySelectorAll('img[data-card]').forEach(i => { const alone = 'plain' in i.dataset, u = (alone ? plain : card)(i.dataset.card); if (i.src !== u) i.src = u; i.classList.toggle('photo', !alone && S.look !== 'lines' && !!PHOTO[i.dataset.card]) });
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)) } catch (e) {} };

  // a service without its own page yet opens its projects, so no card is a dead end
  const SERVICES = [['Mechanical & CAD', 'Mechanisms, enclosures, machined parts.', '../mechanical/'], ['Electronics & PCB', 'Boards, wiring and power, ready to fabricate.', '../electronics/'],
    ['Firmware & IoT', 'Embedded code, sensors, connectivity and field apps.', '../firmware/'], ['Robotics & Controls', 'Motion, automation and safe control.', '../robotics/'],
    ['AI & Data', 'Vision, models and the data behind them.', '../ai/']];
  const at = location.pathname.split('/').slice(-2)[0], MAIL = '../book/?from=' + at;   // every "Book a call" and "Start a project" opens the booking page; it knows where you came from, and '&body=' carries answers you already gave
  const mine = u => u === `../${at}/` ? ' class="cur" aria-current="page"' : '';
  // the same four ways in as the case pages' services menu
  const ENGAGE = [['Feasibility Study', 'Is it possible?'], ['Proof of Concept', 'The risky part, on a bench.'], ['Prototype', 'A machine you can test.'], ['V2 / MVP / Pilot Build', 'Ready for real users.']];
  const here = document.body.dataset.nav || 'projects', AT = ['services', 'projects', 'process', 'book'].indexOf(here);   // home marks nothing

  // ---- size: the header follows the 1600 design exactly, like the case study pages
  const css = getComputedStyle(root), T = n => +css.getPropertyValue('--nav-' + n);   // the navigation tokens in site.css
  const size = () => {
    const w = root.clientWidth, m = small.matches, k = m ? 1 : w / 1600;
    root.style.setProperty('--k', k); root.style.setProperty('--u', (m ? 1 : k) + 'px');   // both before the first paint
    const c = document.body.dataset.case !== undefined;
    root.style.setProperty('--hh', (m ? 64 : (S.nav === 'B' && !c ? T('row') + T('line') : 72) * k) + 'px');
    let edge;
    if (m) { const z = Math.min(1.75, w / 390), p = S.pad / 8; edge = c ? (w - 390 * z) / 2 + (p + 20 * (390 - 2 * p) / 390) * z : 20 + p; }
    else edge = c ? (S.pad + 48 * (1600 - 2 * S.pad) / 1600) * w / 1600 : (48 + S.pad) * w / 1600;
    root.style.setProperty('--edge', edge + 'px');
    root.style.setProperty('--pad', S.pad);
    root.dataset.nav = S.nav;
  };

  // ---- header
  const h = document.createElement('header'); h.className = 'nh';
  h.innerHTML = `<div class="w"><a class="lg" href="../home/" aria-label="Norelith home"><img src="${UI()}logo.svg" alt="Norelith"></a>
    <div class="ch"><button aria-expanded="false" aria-label="Chapters"><i></i><span></span><svg viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4"/></svg></button><div class="list"></div></div>
    <nav aria-label="Main"><a href="../mechanical/" data-sv aria-expanded="false">Services</a><a href="../projects/">Projects</a><a href="../process/">Process</a><a class="call" href="${MAIL}">Book a call</a></nav>
    <button class="bg" aria-label="Menu" aria-expanded="false"><s></s><s></s></button></div><div class="pr"></div><div class="cr"></div>`;
  const m = document.createElement('div'); m.className = 'nm';
  // phone: screen one is the list, screen two the service cards. Desktop shows the cards only.
  m.innerHTML = `<div class="mb"><button data-go>Services</button><a href="../projects/">Projects</a><a href="../process/">Process</a><button class="soon" aria-describedby="nsoon">About us<i id="nsoon">Page coming soon</i></button><a class="call" href="${MAIL}">Book a call</a>
      <div class="ft"><a href="mailto:hello@norelith.com">hello@norelith.com</a></div></div>
    <div class="sp"><button class="bk" aria-label="Back to the menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12H4M11 5l-7 7 7 7"/></svg>Services</button>
      <div class="sv">${SERVICES.map(([t, p, u], i) => `<a href="${u}"${mine(u)}><picture><source media="(max-width:1023px)" srcset="${UI()}svc${i + 1}.svg#svgView(viewBox(47,47,96,96))"><img src="${UI()}svc${i + 1}.svg" alt="" loading="lazy" draggable="false"></picture><div><b>${t.replace('&', '&amp;')}</b><span>${p}</span></div></a>`).join('')}</div></div>
    <div class="dk"><div class="hd"><span>Services - what we engineer</span><button type="button" class="x">Close<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M.5.5l9 9M9.5.5l-9 9"/></svg></button></div>
      <div class="gr">${SERVICES.map(([t, p, u], i) => `<a href="${u}"${mine(u)}><img src="${UI()}svc${i + 1}.svg" alt="" loading="lazy" draggable="false"><div class="t"><b>${t.replace('&', '&amp;')}</b><span>${p}</span><span class="xp">${mine(u) ? 'You are here' : 'Explore<i>→</i>'}</span></div></a>`).join('')}</div>
      <div class="en"><span>How we engage</span>${ENGAGE.map(([t, p], i) => `<div><b>${t}</b><span>${p}</span></div>`).join('')}</div></div>`;
  // desktop, pages that are not case studies: the case pages' own top header (logo, label, stacked links) scrolls away,
  // then the bar above comes in, so every page navigates the same way
  const top = document.body.dataset.case === undefined ? document.createElement('div') : null;
  if (top) {
    top.className = 'nt';
    top.innerHTML = `<a class="lg" href="../home/" aria-label="Norelith home"><img src="${UI()}logo.svg" alt="Norelith"></a>
      <nav aria-label="Main"><a href="../mechanical/" data-sv2>Services</a><a href="../projects/">Projects</a><a href="../process/">Process</a><a class="call" href="${MAIL}">Book a call</a></nav>`;
    { const c = top.querySelectorAll('nav a')[AT]; if (c) { c.classList.add('cur'); c.setAttribute('aria-current', 'page') } }
  }
  [h, top].forEach(x => x?.querySelectorAll('nav a').forEach(a => a.innerHTML = `<span data-t="${a.textContent}">${a.textContent}</span>`));   // the hidden medium copy holds the width (site.css)
  document.body.prepend(...[h, m, top].filter(Boolean));
  const tophead = () => root.classList.toggle('tophead', !!top && !small.matches);
  const cur = h.querySelectorAll('nav a')[AT]; if (cur) { cur.classList.add('cur'); cur.setAttribute('aria-current', 'page') }
  if (here !== 'home') m.querySelector(here === 'projects' ? '.mb a' : here === 'process' ? '.mb a[href*=process]' : here === 'book' ? '.mb a.call' : '[data-go]').classList.add('cur');

  const sv = h.querySelector('[data-sv]'), bg = h.querySelector('.bg'), ch = h.querySelector('.ch'); let t = 0;
  const menu = on => {
    clearTimeout(t); if (on && !small.matches) { const tp = top && root.classList.contains('tophead') ? top.getBoundingClientRect().bottom : 0; m.style.setProperty('--mt', Math.max(tp, h.classList.contains('on') ? h.getBoundingClientRect().bottom : 0) + 'px') }   // the menu opens under whichever header is showing, like the case pages'
    m.classList.toggle('open', on); h.classList.toggle('open', on); root.classList.toggle('menu', on && !small.matches); sv.setAttribute('aria-expanded', on); bg.setAttribute('aria-expanded', on);
    root.style.overflow = on && small.matches ? 'hidden' : ''; if (on) ch.classList.remove('open'); else if (small.matches) setTimeout(() => { if (!m.classList.contains('open')) screen(0) }, 200);
  };
  const later = on => { clearTimeout(t); t = setTimeout(() => menu(on), on ? 60 : 180) };
  const mouse = f => e => { if (e.pointerType === 'mouse' && !small.matches) f() };
  sv.addEventListener('pointerenter', mouse(() => later(true))); sv.addEventListener('pointerleave', mouse(() => later(false)));
  m.addEventListener('pointerenter', mouse(() => clearTimeout(t))); m.addEventListener('pointerleave', mouse(() => later(false)));
  let last = 'mouse'; addEventListener('pointerdown', e => last = e.pointerType, true);
  sv.addEventListener('click', e => { e.preventDefault(); menu(true) });   // a click or tap opens the menu, as on the case pages
  const sv2 = top && top.querySelector('[data-sv2]');
  if (sv2) { sv2.addEventListener('pointerenter', mouse(() => later(true))); sv2.addEventListener('pointerleave', mouse(() => later(false))); sv2.addEventListener('click', e => { e.preventDefault(); menu(true) }) }   // a click only opens, as on the case pages: the hover before it has often opened it already

  // ---- phone menu: two screens, each a step in the browser history, so the phone's own Back goes back one screen too
  const mb = m.querySelector('.mb'), sp = m.querySelector('.sp'); let depth = 0, then = '';
  const screen = x => { m.style.setProperty('--x', x); if (small.matches) { mb.inert = x === 1; sp.inert = x === 0; if (x === 1) sp.scrollTop = 0 } else mb.inert = sp.inert = false };
  const show = d => { depth = d; if (d) screen(d - 1); menu(d > 0) };
  const step = d => { if (d > depth) { if (d === 2) m.style.setProperty('--d', 1); history.pushState({ nrl: d }, ''); show(d) } else if (d < depth) { const n = d - depth; show(d); history.go(n) } };
  const leave = () => { if (then) { const u = then; then = ''; location.href = u } };
  addEventListener('popstate', e => { if (then) return leave(); if (!small.matches) return; const d = e.state && e.state.nrl || 0; if (d !== depth) show(d) });
  bg.addEventListener('click', () => step(depth ? 0 : 1));
  m.querySelector('[data-go]').addEventListener('click', () => step(2));
  m.querySelector('.bk').addEventListener('click', () => step(1));
  m.querySelector('.dk .x').addEventListener('click', () => menu(false));
  m.querySelector('.soon').addEventListener('click', e => { const b = e.currentTarget; b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 1600) });
  m.addEventListener('click', e => {
    const a = e.target.closest('a'); if (!a) return;
    if (!small.matches) return menu(false);
    if (a.protocol === 'mailto:' || e.ctrlKey || e.metaKey) return;
    e.preventDefault(); then = a.href; step(0); setTimeout(leave, 400);   // take the menu steps out of the history first
  });
  // swipe on the cards: the screen follows the finger, either way; let go past a third, or flick, to go back
  let g = null;
  sp.addEventListener('pointerdown', e => { if (small.matches && e.isPrimary && depth === 2) g = { x: e.clientX, y: e.clientY, t: e.timeStamp, on: false, dx: 0 } });
  sp.addEventListener('pointermove', e => {
    if (!g || !e.isPrimary) return; const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.on) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { g = null; return } if (Math.abs(dx) < 10) return; g.on = true; g.x = e.clientX; sp.setPointerCapture(e.pointerId); m.classList.add('drag'); return }
    if (Math.sign(dx)) m.style.setProperty('--d', Math.sign(dx));
    g.v = (dx - g.dx) / Math.max(1, e.timeStamp - g.t); g.dx = dx; g.t = e.timeStamp;
    m.style.setProperty('--x', 1 - Math.min(1, Math.abs(dx) / sp.offsetWidth));
  });
  const drop = ok => e => {
    if (!g) return; const s = g; g = null; if (!s.on) return; m.classList.remove('drag'); void m.offsetWidth;
    const eat = c => { c.preventDefault(); c.stopPropagation() }; addEventListener('click', eat, true); setTimeout(() => removeEventListener('click', eat, true), 60);
    const far = Math.abs(s.dx) > sp.offsetWidth / 3, flick = Math.abs(s.v || 0) > .4 && Math.sign(s.v) === Math.sign(s.dx) && Math.abs(s.dx) > 24;
    ok && (far || flick) ? step(1) : screen(1);
  };
  sp.addEventListener('pointerup', drop(true)); sp.addEventListener('pointercancel', drop(false));
  ch.querySelector('button').addEventListener('click', () => { const on = ch.classList.toggle('open'); ch.querySelector('button').setAttribute('aria-expanded', on); if (on && m.classList.contains('open')) menu(false) });
  document.addEventListener('click', e => { if (!e.target.closest('.ch')) ch.classList.remove('open'); if (!e.target.closest('.nset')) box.classList.remove('open') });
  addEventListener('keydown', e => { if (e.key === 'Escape') { depth ? step(0) : menu(false); ch.classList.remove('open'); box.classList.remove('open') } });

  // ---- chapters: a page calls NRL.chapters([[id, number, name], ...])
  let CH = []; const label = ch.querySelector('button span'), no = ch.querySelector('button i'), list = ch.querySelector('.list'), row = h.querySelector('.cr');
  // B on a page with chapters: menu row 60, chapter row 48 under it; reading down hides the menu row
  const two = () => S.nav === 'B' && !small.matches && CH.length > 0, K = () => parseFloat(root.style.getPropertyValue('--k'));
  let lastY = scrollY;
  const go = id => { const el = document.getElementById(id); if (el) scrollTo({ top: scrollY + el.getBoundingClientRect().top - (two() ? (el.getBoundingClientRect().top > 0 ? T('tabs') : T('row') + T('line') + T('tabs')) * K() : h.offsetHeight) + 1, behavior: calm.matches ? 'auto' : 'smooth' }) };
  const track = () => {
    const past = root.classList.contains('tophead') ? top.getBoundingClientRect().bottom < 1 : CH.length ? document.getElementById(CH[0][0]).getBoundingClientRect().top < innerHeight * .5 : scrollY > 8;
    if (Math.abs(scrollY - lastY) > 8) { h.classList.toggle('down', scrollY > lastY); lastY = scrollY }
    h.classList.toggle('on', past); if (!CH.length) return;
    let i = 0; CH.forEach(([id], j) => { if (document.getElementById(id).getBoundingClientRect().top <= h.offsetHeight + innerHeight * .25) i = j });
    if (label.textContent !== CH[i][2]) { no.textContent = CH[i][1]; label.textContent = CH[i][2]; for (const l of [list, row]) [...l.children].forEach((a, j) => a.classList.toggle('on', j === i)) }
    const r = document.getElementById(CH[i][0]).getBoundingClientRect(); row.style.setProperty('--p', Math.max(0, Math.min(1, (h.offsetHeight + innerHeight * .25 - r.top) / r.height)));
    const end = root.scrollHeight - innerHeight; h.style.setProperty('--pr', end > 0 ? Math.min(1, scrollY / end) : 0);
  };
  addEventListener('scroll', track, { passive: true });

  // ---- settings popup
  const box = document.createElement('div'); box.className = 'nset'; let info = {};
  const GFX = [['auto', 'Automatic'], ['high', 'High, soft shadows'], ['light', 'Light, for phones'], ['still', 'Still image']];
  box.innerHTML = `<div class="pop" role="dialog" aria-label="Review settings">
    <section><h3>Graphics</h3><div class="op" data-k="look"><button data-v="lines">Outline</button><button data-v="real">Realistic</button></div><p class="n1"></p></section>
    <section class="q3"><h3>3D quality</h3><div class="op" data-k="gfx">${GFX.map(([v, l]) => `<button data-v="${v}">${l}</button>`).join('')}</div><p class="n2"></p></section>
    <section><h3>Side padding</h3><div class="rg"><input type="range" min="0" max="200" step="10" aria-label="Extra side padding"><output></output></div><p>Extra space on each side, at 1600 px wide. A phone gets an eighth of it.</p></section>
    <div class="ft"><button data-a="link">Copy link</button><button data-a="reset">Reset</button></div></div>
    <button class="fab" aria-label="Settings" title="Settings"><svg viewBox="0 0 18 18" aria-hidden="true"><path d="M1 5h9M14 5h3M1 13h3M8 13h9"/><circle cx="12" cy="5" r="2"/><circle cx="6" cy="13" r="2"/></svg></button>`;
  const NOTE = { lines: 'Drawn straight from the CAD, hidden edges included. The main graphic moves and turns.', real: 'Pictures and films with real materials, in the client’s own look.' };
  const paint = () => {
    box.querySelectorAll('.op,.th').forEach(o => o.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', S[o.dataset.k] === b.dataset.v)));
    box.querySelector('input').value = S.pad; box.querySelector('output').textContent = '+' + S.pad + ' px';
    box.querySelector('.n1').textContent = NOTE[S.look];
    box.querySelector('.n2').textContent = info.text || 'Loading…';
    box.querySelector('.q3').hidden = !document.querySelector('.hero3d') || !!document.querySelector('.hero3d.photo');   // only a page with a 3D hero has a quality to choose
  };
  const set = (k, v) => { S[k] = v; save(); size(); if (k === 'look') { root.dataset.look = v; cards() } paint(); track(); dispatchEvent(new CustomEvent('nrl', { detail: { key: k, value: v } })) };
  box.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.classList.contains('fab')) { box.classList.toggle('open'); paint() }
    else if (b.dataset.v) set(b.parentNode.dataset.k, b.dataset.v);
    else if (b.dataset.a === 'reset') for (const k in BASE) set(k, BASE[k]);
    else if (b.dataset.a === 'link') {
      const u = location.origin + location.pathname + '?' + new URLSearchParams({ look: S.look, gfx: S.gfx, pad: S.pad }) + location.hash;
      const done = ok => { b.textContent = ok ? 'Copied' : 'Copy failed'; setTimeout(() => b.textContent = 'Copy link', 1500) };
      navigator.clipboard ? navigator.clipboard.writeText(u).then(() => done(true), () => done(false)) : done(false);
    }
  });
  box.querySelector('input').addEventListener('input', e => set('pad', +e.target.value));
  

  // ---- filter in the picker (phone): NRL.filter([[value, count, name], ...], value, pick)
  const filter = (items, on, pick) => {
    h.classList.add('pick'); ch.querySelector('button').setAttribute('aria-label', 'Filter projects');
    const c = items.find(i => i[0] === on) || items[0]; no.textContent = c[1]; label.textContent = c[2];
    list.innerHTML = items.map(([v, n, l]) => `<a href="#${v}"${v === c[0] ? ' class="on" aria-current="true"' : ''}><i>${n}</i>${l}</a>`).join('');
    list.onclick = e => { const a = e.target.closest('a'); if (a) { e.preventDefault(); ch.classList.remove('open'); pick(a.hash.slice(1)) } };
  };

  window.NRL = { S, filter, card, get settings() { return S }, get ui() { return UI() }, small, calm, SERVICES, MAIL, go, info: x => { info = { ...info, ...x }; paint() },
    chapters(c) { CH = c; h.classList.toggle('has', c.length > 0); list.innerHTML = c.map(([id, n, l]) => `<a href="#${id}"><i>${n}</i>${l}</a>`).join(''); row.innerHTML = list.innerHTML; list.onclick = row.onclick = e => { const a = e.target.closest('a'); if (a) { e.preventDefault(); ch.classList.remove('open'); go(a.hash.slice(1)) } }; track() } };
  size(); tophead(); paint(); document.readyState === 'loading' ? addEventListener('DOMContentLoaded', cards) : cards(); addEventListener('resize', () => { size(); track() });
  let cw = root.clientWidth; new ResizeObserver(() => { if (root.clientWidth !== cw) { cw = root.clientWidth; dispatchEvent(new Event('resize')) } }).observe(root);   // any change of the page width, not only of the window
  small.addEventListener('change', () => { depth = 0; screen(0); menu(false); paint(); tophead() });
  screen(0);
})();

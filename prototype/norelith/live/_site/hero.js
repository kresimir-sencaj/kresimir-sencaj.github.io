import { player } from './player.js';
import { callouts } from './callouts.js';
// the swap mechanism has its own cycle, see pose.js
const SWAP = [[0, .4, 'Let go'], [.4, .8, 'Lift'], [.8, 2.6, 'Turn'], [2.6, 3, 'Lower'], [3, 5, 'Clamp']];
const GROUP = ['', 'hub', 'arm', 'holders', 'drive', 'stations', 'base'];      // pose.js, the rotary's hover groups
// Every live picture: the still shows at once, the 3D fades in over it when it is ready.
// Automatic: still for reduced motion, data saver or a 2G line; light on a 3G line, phones and small machines; high elsewhere.
// If it runs under about 24 frames a second it steps down: high -> light -> still.
// The controls are the same everywhere (player.js). Drag to turn the model; the pointer shows the hand.
// Point at a part and it and its callout light up (whole parts). The pick has to agree twice before it changes, so it
// does not flicker at part edges or while parts move.
// hero(box, { name, rect })   name: rotary | pcb | flow | exo | rig     rect: where the still sits in the box
export function hero(box, { name = 'rotary', rect, lazy = false, controls = true, photo = false, words = null, move = null, only = '', outline = false } = {}) {   // words, move, only: the products (cases/case.js): their callouts, their movement, and the one Graphics setting that shows the model
  const NRL = window.NRL, NAME = { high: 'High', light: 'Light', still: 'Still image' }, phone = NRL.small.matches;
  let run = 0, host = null, live = null;
  const ctl = { t: name === 'rotary' ? 2.137 : 0, len: 5, play: true, yaw: 0, pitch: 0, clock: 0, zoom: { z: 1, ox: 0, oy: 0 } };
  const ZOOM = !!move || ['rotary', 'station', 'rig'].includes(name);   // the machines zoom; the products (logger, meter, exoskeleton) show whole
  box.classList.add('h3');
  const tell = o => { if (!lazy) NRL.info(o) };
  const auto = () => {
    const c = navigator.connection || {};
    // Chrome guesses effectiveType from recent traffic and a mobile line often reads 3g, so 3g gets the light model, not the picture
    if (NRL.calm.matches || c.saveData || /2g/.test(c.effectiveType || '')) return 'still';
    return /3g/.test(c.effectiveType || '') || phone || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4 ? 'light' : 'high';
  };
  // ---- controls
  let steps = [], now = -1, goal = null, want = true, held = false, co = null, sel = null;   // want: the visitor's play / pause; held: stopped by a hover
  const stepAt = t => { let i = steps.length - 1; while (i > 0 && steps[i][0] > t + .001) i--; return i };
  const set = () => { ctl.play = want && !held && goal === null; pl?.playing(want); kick() };
  // zoom: 1 to 4 times about a point (px in the box); the picture never leaves the box, so at 1 it is the still's own frame
  const Zm = ctl.zoom, fit = () => { const W = box.clientWidth, H = box.clientHeight; Zm.ox = Math.min(0, Math.max(W * (1 - Zm.z), Zm.ox)); Zm.oy = Math.min(0, Math.max(H * (1 - Zm.z), Zm.oy)); if (Zm.z <= 1.001) Zm.z = 1, Zm.ox = Zm.oy = 0; box.classList.toggle('zd', Zm.z > 1); pl?.zoomed(Zm.z); kick() };
  const zoomBy = (f, qx = box.clientWidth / 2, qy = box.clientHeight / 2) => { const z = Math.min(4, Math.max(1, Zm.z * f)); f = z / Zm.z; Zm.z = z; Zm.ox = qx + (Zm.ox - qx) * f; Zm.oy = qy + (Zm.oy - qy) * f; if (sel) choose(null); fit() };
  const pl = controls ? player({ onPlay() { want = !want; goal = null; set() }, onStep(i) { goal = steps[i][3] ?? steps[i][0] + .02; set() }, zoom: ZOOM && { in: () => zoomBy(1.5), out: () => zoomBy(1 / 1.5) } }) : null;
  pl?.zoomed(1);
  if (pl) { box.append(pl.el); co = callouts(box, name, phone, words) }

  // ---- the pointer: drag turns the model
  const at = e => { const b = host.getBoundingClientRect(), k = host.clientWidth / b.width; return [(e.clientX - b.left) * k, (e.clientY - b.top) * k] };
  const choose = r => {
    const s = r && { ...r, key: r.key || GROUP[r.g] };
    if ((s?.key || '') === (sel?.key || '') && s) { co?.show(sel, live); return }   // the same part: its callout keeps the point it took, so the leader never wanders
    sel = s; live.hot?.(s ? s.g : 0); co?.show(s, live); held = !!s; set();
  };
  let d = null, pend = null;
  // part hover, every model: each knows its parts' groups (cad/web3d.py, the .nrl groups). A new part has to be under the
  // pointer on two picks in a row, and an empty pick clears only after 150 ms, so an edge pixel never flickers.
  const HOVER = true; let cand = 0, seen0 = 0;
  const steady = r => { const g = r?.g || 0, t = performance.now();
    if (g === (sel?.g || 0)) { cand = 0; seen0 = 0; if (r) choose(r); return }
    if (!g) { if (!seen0) seen0 = t; if (t - seen0 > 150) { seen0 = 0; choose(null) } else setTimeout(() => pend || (pend = last0, requestAnimationFrame(look)), 160); return }
    seen0 = 0; if (cand === g) { cand = 0; choose(r) } else { cand = g; if (!pend) { pend = last0; requestAnimationFrame(look) } } };
  let last0 = null;
  const look = () => { const p = pend; pend = null; if (p && live?.pick) steady(live.pick(...p)) };
  const touch = new Map(); let pinch = null;   // two fingers: pinch to zoom, move them to shift the view
  const two = () => { const [a, b] = [...touch.values()], r = box.getBoundingClientRect(), k = box.clientWidth / r.width; return { dist: Math.hypot(a.x - b.x, a.y - b.y), x: ((a.x + b.x) / 2 - r.left) * k, y: ((a.y + b.y) / 2 - r.top) * k } };
  if (ZOOM) box.addEventListener('wheel', e => { if (!live || !e.ctrlKey) return; e.preventDefault(); const r = box.getBoundingClientRect(), k = box.clientWidth / r.width; zoomBy(Math.exp(-e.deltaY * .01), (e.clientX - r.left) * k, (e.clientY - r.top) * k) }, { passive: false });   // a trackpad pinch arrives as Ctrl + wheel
  box.addEventListener('pointerdown', e => { if (!live || pl?.el.contains(e.target) || e.button) return;
    if (ZOOM && e.pointerType === 'touch') { touch.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (touch.size === 2) { d = null; box.classList.remove('grab'); pinch = two(); return } }
    d = { x: e.clientX, y: e.clientY, yaw: ctl.yaw, pitch: ctl.pitch, far: 0, pan: ZOOM && e.shiftKey && Zm.z > 1, ox: Zm.ox, oy: Zm.oy }; box.classList.add('grab') });
  box.addEventListener('pointermove', e => {
    if (!live) return;
    if (touch.has(e.pointerId)) { touch.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pinch && touch.size === 2) { const n = two(); Zm.ox += n.x - pinch.x; Zm.oy += n.y - pinch.y; zoomBy(n.dist / pinch.dist, n.x, n.y); pinch = n; return } }
    if (!d) { if (HOVER && controls && e.pointerType === 'mouse' && !pl.el.contains(e.target)) { last0 = at(e); if (!pend) requestAnimationFrame(look); pend = last0 } return }
    d.far = Math.max(d.far, d.pan ? Math.hypot(e.clientX - d.x, e.clientY - d.y) : Math.abs(e.clientX - d.x)); if (d.far < 4) return; if (!box.hasPointerCapture(e.pointerId)) box.setPointerCapture(e.pointerId);
    if (sel) choose(null);
    if (d.pan) { const k = box.clientWidth / box.getBoundingClientRect().width; Zm.ox = d.ox + (e.clientX - d.x) * k; Zm.oy = d.oy + (e.clientY - d.y) * k; return fit() }
    const w = box.getBoundingClientRect().width; ctl.yaw = d.yaw + (e.clientX - d.x) / w * Math.PI * 1.4; if (e.pointerType === 'mouse') ctl.pitch = Math.max(-.3, Math.min(.6, d.pitch + (e.clientY - d.y) / w * 1.6)); kick();
  });
  const up = e => {
    touch.delete(e.pointerId); if (touch.size < 2) pinch = null;
    if (!d) return; const tap = d.far < 6; box.dragged = d.far > 8; d = null; box.classList.remove('grab');
    if (HOVER && controls && tap && e.type === 'pointerup' && e.pointerType !== 'mouse' && live?.pick) { const r = live.pick(...at(e)); choose(r && r.g === sel?.g ? null : r) }   // a tap shows the part, a second tap clears it
  };
  box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
  box.addEventListener('pointerleave', e => { last0 = null; pend = null; cand = 0; if (e.pointerType === 'mouse' && !d && sel) choose(null) });

  // ---- one loop for whatever is shown, asleep when off screen or when nothing moves
  let raf = 0, last = 0, seen = true, gaps = [], q = '', why = '', kb = 0, s = 0, slow = 0, born = 0, tries = 0;
  const kick = () => { if (!raf && live && seen) { last = 0; raf = requestAnimationFrame(loop) } };
  function loop(t) {
    raf = 0; if (!live || !seen) return;
    const dt = last ? Math.min(.1, (t - last) / 1000) : 0;
    if (last && t - last < 500) gaps.push(t - last); last = t;
    if (ctl.play || goal !== null) ctl.clock += dt;
    if (ctl.play) ctl.t = (ctl.t + dt) % (name === 'rotary' ? ctl.len * 2 : ctl.len);
    else if (goal !== null) {                                    // run to the chosen step, quicker the further away it is, then go on as before
      const u = ctl.t % ctl.len, g = goal - u, v = Math.max(3, Math.abs(g) * 2.2) * dt;
      if (Math.abs(g) <= v) { ctl.t += g; goal = null; set() } else ctl.t += Math.sign(g) * v;
    }
    if (steps.length) { const i = stepAt(ctl.t % ctl.len); if (i !== now) { now = i; pl?.set(i) } }
    live.draw(); co?.draw(live);
    if (gaps.length === 80) {
      const ms = gaps.slice(20).sort((a, b) => a - b)[30]; gaps = [];
      tell({ text: `Showing: ${NAME[q]}${why}. Model ${kb.toLocaleString('en')} KB, ready in ${s} s, ${Math.round(1000 / ms)} frames a second.` });
      // a page still loading its sections makes the first seconds slow: judge only after 4 s, and only twice in a row.
      // Auto never drops to the still picture on its own: light is the floor, the still image is the visitor's choice.
      if (NRL.settings.gfx === 'auto' && q === 'high' && t - born > 4000) { slow = ms > 42 ? slow + 1 : 0; if (slow > 1) return show('light', ', stepped down because it ran slowly') }
    }
    if (ctl.play || goal !== null) raf = requestAnimationFrame(loop);
  }
  new IntersectionObserver(es => { seen = es[0].isIntersecting; kick() }).observe(box);

  const show = async (to, because = '') => {
    const id = ++run; live?.stop(); live = null; host?.remove(); host = null; box.classList.remove('live'); co?.hide(); sel = null; held = false; box.dataset.q = q = to; why = because; gaps = [];
    if (q === 'still') { if (!lazy) dispatchEvent(new Event('nrl-hero')); return tell({ text: `Showing: ${NAME.still}${why}` }) }
    tell({ text: `Loading: ${NAME[q]}…` }); box.classList.add('busy');
    const t0 = performance.now(), el = document.createElement('div'); el.className = 'gl'; box.prepend(el); host = el;
    try {
      let m; const onProgress = a => kb = Math.round(a / 1024);
      if (name === 'rotary') {
        const hollow = NRL.settings.look === 'lines', big = q === 'high' || hollow;   // the line drawing is drawn by three.js only
        const { mountHero } = await import(big ? './hero3d.js' : './hero-ogl.js');
        const cams = await (await fetch(new URL('cams.json', import.meta.url))).json(); if (id !== run) return;
        m = await mountHero(el, { style: hollow ? 'hollow' : 'full', model: new URL(big ? 'rotary.glb.gz' : 'rotary-lite.glb.gz', import.meta.url).href, cams, ctl, onProgress });
      } else m = await (await import('./model3d.js')).mountModel(el, name, { rect, ctl, dpr: q === 'high' ? 2 : 1.6, onProgress, hollow: outline || NRL.settings.look === 'lines', path: move || {} });
      if (id !== run) { m.stop(); return el.remove() }
      live = m; born = performance.now(); slow = 0; steps = m.steps || (name === 'rotary' ? SWAP : []); now = -1; pl?.steps(steps.map(x => x[2]));
      box.classList.remove('busy'); box.classList.add('live'); s = ((performance.now() - t0) / 1000).toFixed(1);
      tell({ text: `Showing: ${NAME[q]}${why}. Model ${kb.toLocaleString('en')} KB, ready in ${s} s.` }); kick(); if (!lazy) dispatchEvent(new Event('nrl-hero'));
    } catch (e) { if (id === run) { console.error(e); box.classList.remove('busy'); if (!tries++) { host?.remove(); host = null; setTimeout(() => id === run && show(to, because), 2000) } else show('still', ', the 3D could not start') } }   // a dropped download gets one more try
  };
  // photo: this hero has a real picture; in Realistic it is shown alone, with no model and no controls
  const pick = () => { if (only && NRL.settings.look !== only) return show('still'); const p = photo && NRL.settings.look === 'real'; box.classList.toggle('photo', p); return p ? show('still') : show(NRL.settings.gfx === 'auto' ? auto() : NRL.settings.gfx) };
  if (!lazy) {
    addEventListener('nrl', e => { if (e.detail.key === 'gfx' || e.detail.key === 'look') pick() });   // the rotary model takes its accent at mount
    // the page's own content first: the browser's load event says the text, fonts and pictures are in; then the model
    document.readyState === 'complete' ? pick() : addEventListener('load', pick, { once: true });
  }
  // a tap is an answer to "do you want this?", so it also works on a slow line or with reduced motion
  const play = on => { want = on; goal = null; set() };
  return box.nrl = { play, ctl, get on() { return !!live }, start() { if (live) play(true); else show(auto() === 'high' ? 'high' : 'light') }, stop() { show('still') } };
}

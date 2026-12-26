// Projects page: tap a picture and the project moves. Nothing is loaded before that.
// Phone: a tap plays or pauses, dragging sideways turns the model, the title opens the case.
// Desktop: resting on a picture plays it, a click opens the case.
import { icon } from './parts.js';
const MODEL = { '04': 'rotary', '05': 'pcb', '06': 'flow', '07': 'exo', '08': 'rig', '09': 'app', '10': 'station' };
// the products: their outline model and its movement (<id>-move.json, written by build_cases.py). These and Case 10 have an outline model only, so it plays as an outline over the picture of every Graphics setting.
const PRODUCT = no => +no > 10, LINES = no => +no > 9;
const mouse = matchMedia('(hover:hover) and (pointer:fine)'), all = [];

// where the picture really sits inside its frame (object-fit: contain), in the frame's own pixels
// a card with a photo fills its frame; its model then sits where the plain picture (c<no>.webp, these sizes) would sit, 24 px in
const PLAIN = { '04': [1677, 1107], '05': [1400, 836], '06': [1100, 1195], '07': [1338, 1641], '08': [1400, 1330], '09': [1600, 1023], '10': [1337, 1400] };
const place = (art, img) => {
  const full = img.classList.contains('photo'), [nw, nh] = full ? PLAIN[img.dataset.card] || [1200, 750] : [img.naturalWidth, img.naturalHeight], pad = full ? Math.min(24, art.clientWidth * .04) : 0;
  const W = img.clientWidth - 2 * pad, H = img.clientHeight - 2 * pad, k = Math.min(W / nw, H / nh), w = nw * k, h = nh * k;
  return { x: img.offsetLeft + pad + (W - w) / 2, y: img.offsetTop + pad + (H - h) / 2, w, h, nw };
};

export function card(el, no) {
  const art = el.querySelector('.art'), img = art.querySelector('img'), name = MODEL[no] || (PRODUCT(no) ? 'c' + no : ''); if (!name) return;
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'pv'; art.after(btn); img.classList.add('st'); img.classList.toggle('photo', /-photo\./.test(img.src));
  let api = null, on = false, loading = null, hover = 0, fit = null;
  const sync = () => { btn.innerHTML = icon(on); btn.setAttribute('aria-label', (on ? 'Pause' : 'Play') + ' case ' + no); el.classList.toggle('playing', on) };
  const make = async () => {
    await img.decode().catch(() => 0);
    if (NRL.settings.look === 'real') {                       // Realistic: the project's film, over the whole card
      const F = await (await import('./film.js')).film(art, 'c' + no, true).catch(() => null); F?.v.classList.toggle('all', +no < 9);      // the machines take their whole frame when they come apart: shown whole, not cropped
      if (F) return { start: () => F.play(true), pause: () => F.play(false), stop: F.stop };
    }
    const r = place(art, img);
    if (name === 'app') {
      const { demo } = await import('./demo09.js'), box = document.createElement('div'); box.className = 'mini';
      fit = r => { const k = Math.min(r.w / 1048, r.h / 670); box.style.cssText = `left:${r.x + (r.w - 1048 * k) / 2}px;top:${r.y + (r.h - 670 * k) / 2}px;transform:scale(${k})` }; fit(r);   // the demo is laid out on the hero frame, 1048 x 670
      const d = document.createElement('div'); box.append(d); art.append(box); const D = demo(d, { controls: false, autoplay: false }); art.classList.add('live');
      return { start() { D.play(true) }, pause() { D.play(false) }, stop() { D.stop(); box.remove(); art.classList.remove('live') } };
    }
    const { hero } = await import('./hero.js');
    fit = n => Object.assign(r, n);                           // the model reads this rect on every frame
    if (name === 'rotary') {                                  // the picture is a crop of the full 2096 x 1344 render
      art.classList.add('ry');
      // where the 2096 x 1344 hero frame sits on the card picture: the render's crop, or the line drawing's (made by build_site.py, lines/c04.webp)
      const F = NRL.settings.look === 'lines' ? [58, 10.2, .84654] : [210, 96, 1];
      fit = r => { const k = r.w / r.nw, s = art.style; s.setProperty('--gx', r.x - F[0] * F[2] * k + 'px'); s.setProperty('--gy', r.y - F[1] * F[2] * k + 'px'); s.setProperty('--gw', 2096 * F[2] * k + 'px'); s.setProperty('--gh', 1344 * F[2] * k + 'px') }; fit(r);
    }
    const move = PRODUCT(no) ? await (await fetch(new URL(name + '-move.json', import.meta.url))).json() : null;
    const h = hero(art, { name, rect: r, lazy: true, controls: false, move, outline: LINES(no) });
    return { start: h.start, pause: () => h.play(false), stop: h.stop, hero: true };
  };
  const me = {
    async start() {
      on = true; sync(); if (!mouse.matches) all.forEach(c => c !== me && c.stop());     // a phone keeps one model in memory
      try { api ||= await (loading ||= make()); if (on) api.start() } catch (e) { console.error(e); on = false; sync() }
    },
    pause() { on = false; sync(); api?.pause() },
    stop() { if (!api && !on) return; on = false; sync(); api?.stop(); if (api && !api.hero) { api = null; loading = null } },
  };
  all.push(me); sync();
  addEventListener('nrl', e => { if (e.detail.key !== 'look' || !api) return; const was = on; api.stop(); api = null; loading = null; on = false; sync(); if (was) img.decode().then(() => me.start()) });   // Settings > Graphics: a card that was made in the other style is made again
  btn.addEventListener('click', () => on ? me.pause() : me.start());
  art.addEventListener('dragstart', e => e.preventDefault());
  art.addEventListener('click', e => {
    if (art.dragged) { art.dragged = false; return e.preventDefault() }
    if (mouse.matches && e.pointerType !== 'touch') return;
    e.preventDefault(); on ? me.pause() : me.start();
  });
  const pic = art.parentNode;
  pic.addEventListener('mouseenter', () => { if (mouse.matches && !NRL.calm.matches && !on) hover = setTimeout(() => { hover = -1; me.start() }, 200) });
  pic.addEventListener('mouseleave', () => { if (hover > 0) clearTimeout(hover); if (hover === -1) me.pause(); hover = 0 });
  // filtering and resizing change the frame: keep the model on the picture
  new ResizeObserver(() => { if (fit && img.clientWidth) fit(place(art, img)) }).observe(img);
}

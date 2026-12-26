// Realistic: the project's movement as a film (24 pictures a second, one round that ends where it starts), with the shared player.
// films.json, written by cad/kit/film_encode.py: { c04: { len, steps, at: where a step's button lands, seg: [[from s, step], ...], start } }
import { player } from './player.js';
const url = f => new URL(f, import.meta.url).href; let list = null, copy = {};
export const films = () => list ||= fetch(url('films.json')).then(r => r.ok ? r.json() : {}).catch(() => ({}));
const blob = f => copy[f] ||= fetch(url('film/' + f)).then(r => r.ok ? r.blob() : Promise.reject(r.status)).then(URL.createObjectURL).catch(e => { delete copy[f]; throw e });
const step = (m, t) => { let i = 0; while (i < m.seg.length - 1 && m.seg[i + 1][0] <= t + .001) i++; return m.seg[i][1] };

// a bare film in a box; resolves when its first picture is ready
export async function film(box, no, small) {
  const m = (await films())[no]; if (!m) return null;
  const v = document.createElement('video'); v.className = 'fmv'; v.muted = v.playsInline = v.loop = true; v.setAttribute('aria-hidden', 'true'); v.src = await blob(no + (small ? '-m' : '') + '.mp4');
  await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = no; v.load() }); v.currentTime = m.start + .02; await new Promise(ok => v.onseeked = ok); v.onloadeddata = v.onseeked = v.onerror = null; box.append(v);
  return { v, m, play: on => on ? v.play().catch(() => 0) : v.pause(), step: () => step(m, v.currentTime), seek: i => { v.currentTime = m.at[i] + .02 }, stop() { v.pause(); v.remove() } };
}
// the top picture of a case page: shows only in Realistic. place(video) sets where the film lies; the class "film" on the box hides what is under it
export function filmHero(box, no, { phone = false, place } = {}) {
  const real = () => document.documentElement.dataset.look === 'real', calm = matchMedia('(prefers-reduced-motion:reduce)').matches; let on = !calm && !new URLSearchParams(location.search).has('hold'), seen = true, F = null, p = null, asked = false, w = null;
  const go = () => { const show = !!F && real(); box.classList.toggle('film', show); w?.classList.toggle('on', show); if (F) { const run = show && on && seen; run === F.v.paused && F.play(run); if (run) requestAnimationFrame(tick) } };
  const tick = () => { if (!F || F.v.paused && !(on && seen && real())) return; p.set(F.step()); if (on && seen && real()) requestAnimationFrame(tick) };
  const need = async () => {
    if (real() && !asked) { asked = true; w = document.createElement('div'); w.className = 'fl'; box.append(w);
      try { F = await film(w, no, phone) } catch (e) { asked = false }
      if (!F) return w.remove(), box.classList.add('nofilm'); box.classList.remove('nofilm'); place?.(F.v);
      p = player({ onPlay() { on = !on; p.playing(on); go() }, onStep(i) { on = false; p.playing(false); go(); F.seek(i); p.set(i) } }); w.append(p.el); p.steps(F.m.steps); p.playing(on); p.set(F.step()) }
    go() };
  new IntersectionObserver(q => { seen = q[q.length - 1].isIntersecting; go() }, { threshold: .2 }).observe(box);
  addEventListener('nrl', e => e.detail.key === 'look' && need()); return need();
}

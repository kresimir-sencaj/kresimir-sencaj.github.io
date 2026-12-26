// One player for every main animation (the 3D heroes and the Case 09 demo):
// a play / pause button, the step it is on in words, and the steps as dots you can press.
import { icon } from './parts.js';

export function player({ label = 'Pause', onPlay, onStep, zoom } = {}) {
  const el = document.createElement('div'); el.className = 'pl';
  el.innerHTML = '<button type="button" class="pp"></button><p aria-live="polite"><b></b><span></span></p><div class="ds" role="group" aria-label="Steps"></div>';
  const [pp, p, ds] = el.children, [num, cap] = p.children;
  let list = [], now = -1;
  pp.onclick = () => onPlay?.();
  // zoom, machines only: out and in, the same square buttons; the out button rests while the whole machine shows
  const zm = zoom && document.createElement('div');
  if (zm) { zm.className = 'zm'; zm.setAttribute('role', 'group'); zm.setAttribute('aria-label', 'Zoom');
    const ln = d => `<svg viewBox="0 0 14 14" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="${d}"/></svg>`;
    zm.innerHTML = `<button type="button" class="pp" aria-label="Zoom out" title="Zoom out">${ln('M2 7h10')}</button><button type="button" class="pp" aria-label="Zoom in" title="Zoom in (Ctrl + wheel or pinch; Shift + drag moves the view)">${ln('M2 7h10M7 2v10')}</button>`;
    zm.children[0].onclick = () => zoom.out(); zm.children[1].onclick = () => zoom.in(); el.append(zm) }
  const out = {
    el,
    zoomed(z) { if (!zm) return; zm.children[0].disabled = z <= 1.001; zm.children[1].disabled = z >= 3.999 },
    playing(on) { const t = on ? label : label.replace('Pause', 'Play'); pp.innerHTML = icon(on); pp.setAttribute('aria-label', t) },   // the same square button as every chart control
    steps(names) {
      if (names === list) return; list = names || []; now = -1; ds.innerHTML = ''; el.classList.toggle('one', list.length < 2);
      list.forEach((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `Step ${i + 1} of ${list.length}: ${s}`); b.title = s; b.onclick = () => onStep?.(i); ds.append(b) });
    },
    set(i) {
      if (i === now || !list.length) return; now = i;
      num.textContent = `${i + 1} / ${list.length}`; cap.textContent = list[i];
      [...ds.children].forEach((b, j) => { b.classList.toggle('on', j === i); b.classList.toggle('was', j < i); b.setAttribute('aria-current', j === i ? 'step' : 'false') });
    },
  };
  out.playing(true);
  return out;
}

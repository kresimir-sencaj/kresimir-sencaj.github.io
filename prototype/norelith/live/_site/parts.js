// Small pieces shared by the heroes, the charts and the demo.
const ICON = { pause: '<path d="M4 2.5v9M10 2.5v9"/>', play: '<path d="M4 2.2v9.6L11.5 7z" fill="currentColor" stroke="none"/>' };
export const icon = on => `<svg viewBox="0 0 14 14" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true">${ICON[on ? 'pause' : 'play']}</svg>`;
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const seen = (el, fn, threshold = .35) => new IntersectionObserver(es => fn(es[es.length - 1].isIntersecting), { threshold }).observe(el);

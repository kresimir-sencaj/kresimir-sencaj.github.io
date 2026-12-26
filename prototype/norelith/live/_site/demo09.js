// Case 09: the field app as a phone you can use, in front of the meter it talks to.
// One visit in eleven steps: pick the meter, tap the lid, type the passkey, both sides prove who they are,
// read it live, change how often it sends, sign the change, see it logged, end the session.
// The drawing round the phone shows the radio: what wakes the meter, what crosses the link and when it goes quiet.
// Every screen is made from the step number, so going back, jumping and replaying always show the right thing.
// demo(el, { phone, controls, autoplay }) -> { play, stop }
import { still, seen } from './parts.js';
import { player } from './player.js';
const BASE = new URL('.', import.meta.url).href, CSS = BASE + 'demo09.css';
const PLEX = new URL('vendor/plex/plex.css', import.meta.url).href;

const I = {
  ok: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', warn: '<path d="M12 3.5 2.5 20h19zM12 10v4.5M12 17.2v.3"/>', lock: '<path d="M6 10.5h12V20H6zM8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  chev: '<path d="m9.5 6 6 6-6 6"/>', back: '<path d="m14.5 6-6 6 6 6"/>', more: '<path d="M5.5 12h.01M12 12h.01M18.5 12h.01" stroke-width="3"/>',
  home: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>', bt: '<path d="m7 7.5 10 9-5 4.5V3l5 4.5-10 9"/>', log: '<path d="M6 3.5h12v17H6zM9 8h6M9 12h6M9 16h4"/>', shield: '<path d="M12 3.5 19 6v6c0 4.5-3 7.5-7 8.5-4-1-7-4-7-8.5V6z"/>',
  send: '<path d="M4 12 20 4l-5 16-3.5-6.5zM11.5 13.5 20 4"/>', clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>', wave: '<path d="M3 12h3l2.5-6 4 12 3-9 2 3H21"/>', chip: '<path d="M7 7h10v10H7zM10 3.5V7M14 3.5V7M10 17v3.5M14 17v3.5M3.5 10H7M3.5 14H7M17 10h3.5M17 14h3.5"/>',
  face: '<path d="M4 8.5V5.5A1.5 1.5 0 0 1 5.5 4h3M15.5 4h3A1.5 1.5 0 0 1 20 5.5v3M20 15.5v3a1.5 1.5 0 0 1-1.5 1.5h-3M8.5 20h-3A1.5 1.5 0 0 1 4 18.5v-3M9 9.5v1.5M15 9.5v1.5M12 9.5v4h-1M9.5 16c1.5 1.3 3.5 1.3 5 0"/>',
  off: '<path d="m7 7.5 10 9-5 4.5v-6M12 9V3l5 4.5-2.5 2.2M4 4l16 16"/>', nfc: '<path d="M8 8.5a5 5 0 0 0 0 7M5.5 6a8.5 8.5 0 0 0 0 12M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12"/><circle cx="12" cy="12" r="1.5"/>',
};
const ic = (n, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;
const chip = (t, c, i) => `<span class="cp ${c}">${i ? ic(i) : ''}${t}</span>`;
// status bar glyphs as solid shapes on whole pixels, so they stay sharp when the hero is scaled
const SBI = '<svg class="sbi" viewBox="0 0 66 12" width="66" height="12" fill="currentColor" aria-hidden="true" shape-rendering="geometricPrecision">'
  + '<rect x="0" y="8" width="3" height="4" rx="1"/><rect x="4.5" y="5.5" width="3" height="6.5" rx="1"/><rect x="9" y="3" width="3" height="9" rx="1"/><rect x="13.5" y="0.5" width="3" height="11.5" rx="1"/>'
  + '<path d="M26.2 0.2 30.7 4 27.4 6.6 30.7 9.2 26.2 13V7.9L23.6 10l-.9-1.1L26 6.6 22.7 4.2l.9-1.1L26.2 5.2zM27.6 3v2.4l1.4-1.2zm0 5.8v2.4l1.4-1.2z" transform="translate(0 -.6)"/>'
  + '<rect x="38.5" y="0.5" width="22" height="11" rx="3" fill="none" stroke="currentColor" stroke-opacity=".45"/><rect x="40.5" y="2.5" width="15" height="7" rx="1.5"/><path d="M62 4v4a2 2 0 0 0 0-4z" fill-opacity=".45"/></svg>';
const bar = t => `<div class="sb"><b>${t}</b>${SBI}</div>`;
const top = (title, back = true) => `<div class="hd">${back ? `<span class="ib">${ic('back')}</span>` : '<span></span>'}<b>${title}</b><span class="ib">${ic('more')}</span></div>`;
const tabs = on => `<nav class="tb">${[['home', 'Meters'], ['bt', 'Nearby'], ['log', 'Log'], ['shield', 'Access']].map(([i, t], n) => `<span class="${n === on ? 'on' : ''}">${ic(i)}${t}</span>`).join('')}</nav>`;

// one visit, 09:46 to 09:54 on a Monday, R. Okafor, technician, site 07
const STEPS = [
  ['meters', 'Pick the meter', '09:46'],
  ['tap', 'Tap the lid', '09:47'],
  ['pair', 'Enter passkey', '09:47'],
  ['prove', 'Prove identity', '09:47'],
  ['home', 'Live readings', '09:48'],
  ['report', 'Sends a day', '09:51'],
  ['report', 'See the cost', '09:51'],
  ['sign', 'Sign, Face ID', '09:52'],
  ['done', 'Change applied', '09:52'],
  ['log', 'The log', '09:53'],
  ['end', 'Disconnect', '09:54'],
];
// what the radio is doing at each step: link state, what crosses it, the words beside it, what the meter's display shows
const RADIO = [
  { link: 'off', tag: ['RADIO OFF', 'Meter asleep, 7 µA'], lte: ['LTE-M · LAST SEND 06:00', 'Weak signal, 2 retries'] },
  { link: 'nfc', tag: ['NFC TAP · 13.56 MHZ', 'Wakes the radio, passes a one-time ID'], lte: ['LTE-M', 'Not used on site'] },
  { link: 'pair', tag: ['BLUETOOTH LE · PAIRING', 'LE Secure Connections, passkey entry'], disp: '418 027', lte: ['LTE-M', 'Not used on site'] },
  { link: 'on', flow: 'both', tag: ['ENCRYPTED · AES-CCM', 'Certificates both ways'], lte: ['LTE-M', 'Not needed to check them'] },
  { link: 'on', flow: 'down', tag: ['ENCRYPTED LINK', 'A reading every 2 s'], lte: ['LTE-M · NEXT SEND 12:00', 'Four a day'] },
  { link: 'on', tag: ['ENCRYPTED LINK', 'Idle, session ends after 10 min'], lte: ['LTE-M · NEXT SEND 12:00', 'Four a day'] },
  { link: 'on', tag: ['ENCRYPTED LINK', 'Nothing sent until you sign'], lte: ['LTE-M · NEXT SEND 12:00', 'Four a day'] },
  { link: 'on', tag: ['ENCRYPTED LINK', 'Waiting for the signature'], lte: ['LTE-M · NEXT SEND 12:00', 'Four a day'] },
  { link: 'on', flow: 'up', tag: ['SIGNED COMMAND', 'Counter 1188, checked on the meter'], disp: 'SET 6/D', lte: ['LTE-M · NEXT SEND 12:00', 'Six a day from now'] },
  { link: 'on', flow: 'down', tag: ['LOG ENTRY', 'Signed by the meter'], lte: ['LTE-M · OFFICE COPY 12:00', 'With the next send'] },
  { link: 'off', tag: ['RADIO OFF', 'Back to 7 µA until the next tap'], lte: ['LTE-M · NEXT SEND 12:00', 'Six a day'] },
];

const METERS = [['FM-0408', 'Riser 1 · supply · DN 80', 'ok', 'In service'], ['FM-0409', 'Riser 1 · return · DN 80', 'ok', 'In service'], ['FM-0410', 'Riser 2 · supply · DN 50', 'ok', 'In service'],
  ['FM-0411', 'Riser 2 · return · DN 50', 'ok', 'In service'], ['FM-0412', 'Riser 3 · return line · DN 50', 'wn', 'LTE-M weak'], ['FM-0413', 'Riser 3 · supply · DN 50', 'ok', 'In service']];
const KEYS = [1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'], CODE = '418027';
const sends = s => s >= 6 ? 6 : 4;

const VIEW = {
  meters() {
    return `<div class="bd"><h2 class="pt">Meters</h2><p class="sub">Site 07 · Plant room B · 6 meters</p><p class="lks">${ic('clock')}Last known state, from the office at 06:12</p>
      <div class="ls">${METERS.map(([id, at, c, st]) => `<div class="rw${id === 'FM-0412' ? ' hot' : ''}"${id === 'FM-0412' ? ' data-go role="button" tabindex="0"' : ''}><p><b>${id}</b>${at}</p>${chip(st, c, c === 'ok' ? 'ok' : 'warn')}${ic('chev', 'ch')}</div>`).join('')}</div></div>${tabs(0)}`;
  },
  tap() {
    return `${top('FM-0412')}<div class="bd"><div class="nf" data-go role="button" tabindex="0" aria-label="Tap the lid"><div class="lid"><i class="dsp"></i><i class="mk"></i></div><div class="pho"></div><i class="rg"></i><i class="rg"></i><i class="rg"></i></div>
      <h3>Hold the top of your phone to the mark on the lid</h3><p class="sub">NFC wakes the meter’s Bluetooth for two minutes and tells the app which meter is in front of you. Nothing is changed yet.</p>
      <p class="hint">Tap the mark on the lid</p></div>${tabs(1)}`;
  },
  pair(s, st) {
    const n = st.typed;
    return `${top('Connecting to FM-0412')}<div class="bd"><div class="pr"><span>${ic('shield')}Your phone</span><i></i><em>${ic('lock')}AES-CCM</em><i></i><span>${ic('chip')}FM-0412</span></div>
      <div class="pk"><p>Type the six digits shown on the meter display</p><div class="dg">${[...CODE].map((c, i) => `<b class="${i < n ? 'f' : i === n ? 'c' : ''}">${i < n ? c : ''}</b>`).join('')}</div><small>New key every session. Nothing is kept after it ends.</small></div>
      <div class="kp" role="group" aria-label="Keypad">${KEYS.map(k => k === '' ? '<span></span>' : `<button type="button" data-key>${k}</button>`).join('')}</div></div>`;
  },
  prove() {
    const R = [['Meter found by NFC tap', 'FM-0412 · serial matches the label'], ['Encrypted Bluetooth link', 'LE Secure Connections, passkey entry'], ['Meter proves who it is', 'Device certificate, signed by the client’s CA'], ['You prove your role', 'R. Okafor · Technician until 18:00']];
    return `${top('Connecting to FM-0412')}<div class="bd"><div class="ck">${R.map(([a, b], i) => `<div style="--d:${i * .45}s"><i>${ic('ok')}</i><p><b>${a}</b>${b}</p></div>`).join('')}</div>
      <p class="sub sm">Checked on the meter against the client’s CA, with no signal in the room. The certificate ends at 18:00.</p><div class="ft"><button type="button" class="bt pri" data-go>Open FM-0412</button></div></div>`;
  },
  home(s) {
    const n = sends(s);
    return `<div class="bd"><div class="tt pt"><h2>FM-0412</h2><span class="ib">${ic('more')}</span></div><p class="sub">Riser 3 · return line · DN 50</p><p class="cn"><i></i>Connected · encrypted · Technician until 18:00</p>
      <div class="rn"><img src="${BASE}meter-app.webp" alt=""><div class="lv"><small>FLOW</small><b><span class="fv">12.84</span> <em>m³/h</em></b></div></div>
      <div class="cps">${chip('In service', 'ok', 'ok')}${chip('LTE-M weak', 'wn', 'warn')}</div>
      <div class="tl"><div><small>TOTAL</small><b>101,306 <em>m³</em></b><span>Since commissioning</span></div><div><small>CELLS</small><b>3.58 <em>V</em></b><span class="g">9.1 years left</span></div></div>
      <div class="ac"><div class="rw" data-go role="button" tabindex="0"><i class="bx">${ic('send')}</i><p><b>Reporting</b>Sends ${n} a day · next 12:00</p>${ic('chev', 'ch')}</div><div class="rw"><i class="bx">${ic('wave')}</i><p><b>Diagnose</b>Signal, cells, radio, log</p>${ic('chev', 'ch')}</div></div></div>${tabs(0)}`;
  },
  report(s) {
    const pick = s >= 6;
    return `${top('Reporting')}<div class="bd"><small class="lb">SENDS A DAY</small><div class="sg">${[2, 4, 6, 12].map(v => `<button type="button" class="${v === (pick ? 6 : 4) ? 'on' : ''}"${v === 6 && !pick ? ' data-go' : ''}>${v}${v === 4 ? '<i>now</i>' : ''}</button>`).join('')}</div>
      <small class="lb">WHAT IT COSTS THE CELLS</small><div class="im">
        <div><span>Average draw</span><b>34 µA${pick ? ' <i>→</i> <em>40.5 µA</em>' : ''}</b></div>
        <div><span>Life left at this draw</span><b>9.1${pick ? ' <i>→</i> <em>7.6</em>' : ''} years</b></div>
        <div><span>Ten-year budget</span><b class="${pick ? 'g' : ''}">59 µA${pick ? ' · inside' : ''}</b></div></div>
      <p class="sub sm">${pick ? 'Each send a day costs about 3.3 µA on average, from the Case 06 power model.' : 'Pick a new number to see the cost before anything changes.'}</p>
      <div class="ft"><button type="button" class="bt pri${pick ? '' : ' dis'}"${s === 6 ? ' data-go' : ''}>Sign and apply</button></div></div>`;
  },
  sign(s) {
    return VIEW.report(6) + `<div class="vl"></div><div class="sh"><i class="gr"></i><h3>Sign 1 change to FM-0412</h3>
      <div class="im"><div><span>Sends a day</span><b>4 <i>→</i> <em>6</em></b></div><div><span>Signed by</span><b>R. Okafor · Technician</b></div><div><span>Key</span><b>Secure Enclave · P-256</b></div><div><span>Counter</span><b>1188</b></div></div>
      <button type="button" class="bt pri" data-go>${ic('face')}Sign with Face ID</button></div>`;
  },
  done() {
    const R = [['ok', 'Signature checked by the meter', 'Client CA, counter 1188 is new'], ['ok', 'Applied', 'Next send 12:00, then every 4 h'], ['ok', 'Logged on the meter', 'Kept for two years in flash'], ['clock', 'Office copy', 'Goes with the next send, 12:00']];
    return `${top('FM-0412')}<div class="bd"><div class="dn">${ic('ok')}</div><h3 class="c">FM-0412 now sends six times a day</h3>
      <div class="ck">${R.map(([i, a, b], n) => `<div style="--d:${n * .35}s" class="${i === 'clock' ? 'wt' : ''}"><i>${ic(i)}</i><p><b>${a}</b>${b}</p></div>`).join('')}</div>
      <div class="ft"><button type="button" class="bt" data-go>See the log</button></div></div>`;
  },
  log() {
    const R = [['09:52', 'Sends 4 → 6 a day', 'R. Okafor · Technician · counter 1188', 'new'], ['09:47', 'Session opened by NFC tap', 'R. Okafor · phone key 3F:A2…9C'], ['06:00', 'Reading sent over LTE-M', 'Retry 1 · RSRP −118 dBm'], ['28 Jan 14:41', 'Commissioned, zero −0.41 ns', 'R. Okafor · Technician · counter 1187']];
    return `${top('Log · FM-0412')}<div class="bd"><div class="lg">${R.map(([t, a, b, n]) => `<div class="${n || ''}"><time>${t}</time><p><b>${a}</b>${b}<small>${n ? 'ON METER · OFFICE COPY AT 12:00' : 'ON METER · SYNCED'}</small></p></div>`).join('')}</div>
      <p class="sub sm">Each entry is signed by the meter and kept in its flash for two years. Nobody, including us, can edit one.</p>
      <div class="ft"><button type="button" class="bt" data-go>End session</button></div></div>${tabs(2)}`;
  },
  end() {
    return `${top('FM-0412')}<div class="bd"><div class="dn off">${ic('off')}</div><h3 class="c">Disconnected. FM-0412 is asleep</h3>
      <p class="sub c">The radio stays off until the next tap. Your certificate still ends at 18:00, and the session key is gone.</p>
      <div class="ft"><button type="button" class="bt pri" data-go>Start again</button></div></div>${tabs(0)}`;
  },
};

// where things sit, in design px: the meter render behind, the phone in front, the lid display the link ends at
const LAYOUT = {
  desk: { W: 1048, H: 670, meter: [56, 241, 390], phone: [503, 56, 232], disp: [.436, .3304], ant: [.5987, .115], from: [503, 272], tag: [792, 56], lte: [300, 56], code: [56, 56] },   // one top line at 56: (594 free above the player - 481 phone) / 2; meter bottom on the phone's bottom line
  phone: { W: 350, H: 600, meter: [-24, 230, 250], phone: [118, 40, 236], disp: [.436, .3304], ant: [.5987, .115], from: [118, 300], tag: [0, 0], lte: [0, -999], code: [0, 470] },
};

export function demo(el, { phone = false, controls = true, autoplay = true } = {}) {
  for (const h of [CSS, PLEX]) if (!document.querySelector(`link[href="${h}"]`)) document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: h }));
  const L = phone ? LAYOUT.phone : LAYOUT.desk, [mx, my, mw] = L.meter, mh = mw * .7599, [px, py, pw] = L.phone, k = (pw - 18) / 390, ph = 844 * k + 18;
  const D = [mx + L.disp[0] * mw, my + L.disp[1] * mh], A = [mx + L.ant[0] * mw, my + L.ant[1] * mh], F = L.from;
  const path = `M${F[0]} ${F[1]}C${F[0] + (D[0] - F[0]) * .35} ${F[1] - 70} ${D[0] + (F[0] - D[0]) * .3} ${D[1] - 60} ${D[0]} ${D[1]}`;
  el.classList.add('d9'); if (phone) el.classList.add('ph'); el.style.height = L.H + 'px';
  el.innerHTML = `<img class="mt" src="${BASE}meter-lines.svg" alt="Line drawing of the clamp-on flow meter from Case 06, on its pipe" style="left:${mx}px;top:${my}px;width:${mw}px">
   <svg class="rd" viewBox="0 0 ${L.W} ${L.H}" aria-hidden="true"><path class="ln" d="${path}"/><path class="lf" d="${path}"/><g class="pk"></g>
    <g class="nr" transform="translate(${D[0]} ${D[1]})"><circle r="14"/><circle r="14"/><circle r="14"/></g><circle class="end" cx="${D[0]}" cy="${D[1]}" r="5"/><circle class="beg" cx="${F[0]}" cy="${F[1]}" r="5"/>
    <g class="am"><path/><circle r="2.5"/></g><g class="cl"><path/><circle r="2.5"/></g></svg>
   <button type="button" class="lidhit" style="left:${D[0] - 60}px;top:${D[1] - 40}px" aria-label="Tap the lid with the phone"></button>
   <div class="rtg" style="left:${L.tag[0]}px;top:${L.tag[1]}px"><b></b><span></span></div><div class="lte" style="left:${L.lte[0]}px;top:${L.lte[1]}px"><b></b><span></span></div>
   <div class="code" style="left:${L.code[0]}px;top:${L.code[1]}px"><small>ON THE METER</small><b></b></div>
   <div class="dev" style="left:${px}px;top:${py}px;width:${pw}px;height:${ph}px;border-radius:${(40 * k + 9).toFixed(1)}px"><div class="fa" style="transform:scale(${k})"><div class="sc"></div><i class="hm"></i></div></div>
   <div class="cur" aria-hidden="true"></div>`;
  const P = controls ? player({ label: 'Pause demo', onPlay: () => play(!playing), onStep: n => mine(n) }) : null;
  if (P) { el.append(P.el); P.el.style.cssText = phone ? 'left:0;right:0;bottom:0' : 'left:24px;right:24px;bottom:16px'; P.steps(STEPS.map(x => x[1])) }
  const $ = q => el.querySelector(q), sc = $('.sc'), cur = $('.cur'), pk = $('.pk');
  const leader = (g, from, to) => { g.querySelector('path').setAttribute('d', `M${from[0]} ${from[1]}L${to[0]} ${to[1]}`); const c = g.querySelector('circle'); c.setAttribute('cx', to[0]); c.setAttribute('cy', to[1]) };
  // a label's box in stage px: its place is the layout's own number, its size is unscaled (offsetWidth/Height)
  const box = (e, at) => ({ x: at[0], y: at[1], w: e.offsetWidth, h: e.offsetHeight });
  const leaders = () => { const lt = $('.lte'), cd = $('.code');
    if (lt && !phone && lt.offsetHeight) { const b = box(lt, L.lte); leader($('.am'), [b.x + 1, b.y + b.h], A) }
    if (cd && cd.offsetHeight) { const b = box(cd, L.code), up = D[1] < b.y; leader($('.cl'), [b.x + b.w - 18, up ? b.y : b.y + b.h], [D[0] - 9, D[1] + 4]) } };   // leave from the edge that faces the feature
  requestAnimationFrame(leaders); document.fonts?.ready.then(leaders);
  if (window.ResizeObserver) { const ro = new ResizeObserver(leaders); for (const q of ['.lte', '.code']) { const e = $(q); if (e) ro.observe(e) } }
  let s = 0, st = { typed: 0 }, playing = autoplay && !still, vis = false, T = [];
  const wait = (f, ms) => T.push(setTimeout(f, ms)), clear = () => { T.forEach(clearTimeout); T = [] };
  // Settings > Graphics: the meter behind the phone follows the rule like every other picture (line drawing or full render, same frame)
  const mt = el.querySelector('img.mt'), mlook = () => { const k = window.NRL?.settings?.look; mt.src = BASE + (k === 'lines' ? 'meter-lines.svg' : k === 'real' ? 'meter-real.webp' : 'meter-full.webp'); mt.alt = (k === 'lines' ? 'Line drawing' : 'Picture') + ' of the clamp-on flow meter from Case 06, on its pipe' };
  mlook(); addEventListener('nrl', e => { if (e.detail?.key === 'look') mlook() });
  const packets = flow => {
    const dot = (rev, d) => `<circle r="4" class="${rev ? 'up' : 'dn'}"><animateMotion dur="1.6s" begin="${d}s" repeatCount="indefinite" keyPoints="${rev ? '0;1' : '1;0'}" keyTimes="0;1" calcMode="linear" path="${path}"/></circle>`;
    pk.innerHTML = !flow || still ? '' : [flow !== 'down' && [dot(1, 0), dot(1, .8)], flow !== 'up' && [dot(0, .4), dot(0, 1.2)]].flat().filter(Boolean).join('');
  };
  const scene = () => {
    const r = RADIO[s]; el.dataset.link = r.link;
    $('.rtg b').textContent = r.tag[0]; $('.rtg span').textContent = r.tag[1]; $('.lte b').textContent = r.lte[0]; $('.lte span').textContent = r.lte[1];
    el.classList.toggle('cd', !!r.disp); if (r.disp) $('.code b').textContent = r.disp;
    packets(r.flow);
  };
  const show = (n, keep) => {
    s = (n + STEPS.length) % STEPS.length; if (!keep) st = { typed: s > 2 ? 6 : 0 };
    const [v, , t] = STEPS[s], changed = sc.dataset.v !== v || s === 6 || s === 7;
    sc.innerHTML = bar(t) + `<div class="vw v-${v}">${VIEW[v](s, st)}</div>`; sc.dataset.v = v;
    if (changed && !keep) sc.firstElementChild.nextElementSibling.classList.add('enter');
    P?.set(s); scene(); plan();
  };
  const type = () => {
    if (s !== 2 || st.typed >= 6) return; st.typed++; show(2, true);
    if (st.typed === 6) { clear(); wait(() => show(3), 650) }
  };
  const flowTick = () => { const f = $('.fv'); if (f) f.textContent = (12.84 + (Math.random() - .5) * .06).toFixed(2) };
  setInterval(() => { if (vis && s === 4) flowTick() }, 2000);
  // autoplay: read the caption, then a fingertip lands on the control that matters and presses it. It is a phone app:
  // a tap, never a mouse pointer, on every screen size
  // where a control sits, in the stage's own px; null when it is not laid out (never send the pointer to 0,0)
  const at = b => { if (!b || !b.isConnected) return null; const r = b.getBoundingClientRect(), a = el.getBoundingClientRect(); if (!r.width || !a.width) return null; const z = a.width / el.offsetWidth; return [(r.left - a.left + r.width * .5) / z, (r.top - a.top + r.height * .55) / z] };
  let placed = false;
  const point = b => { const q = at(b); if (!q) return;   // the fingertip appears over the control just before the press
    cur.style.transform = `translate(${q[0]}px,${q[1]}px)`; cur.classList.add('on'); placed = true };
  const press = b => { cur.classList.add('prs'); const q = at(b); if (!q) return;   // a touch ripple where the finger lands
    const r = document.createElement('i'); r.className = 'rip'; r.style.left = q[0] + 'px'; r.style.top = q[1] + 'px'; el.append(r); setTimeout(() => r.remove(), 650) };
  const plan = () => {
    clear(); el.classList.toggle('auto', playing && vis); if (!playing || !vis) { placed = false; cur.classList.remove('on'); return }
    if (s === 2) {   // the passkey is typed a digit at a time
      const kb = [...el.querySelectorAll('[data-key]')], idx = d => kb.find(b => b.textContent === CODE[d]);
      for (let d = st.typed; d < 6; d++) { const t0 = 1300 + (d - st.typed) * 520; wait(() => point(idx(d)), t0); wait(() => { idx(d)?.classList.add('press'); press(idx(d)) }, t0 + 380); wait(() => { cur.classList.remove('prs', 'on'); type() }, t0 + 470) }
      return;
    }
    const b = sc.querySelector('[data-go]'); if (!b) return;
    const read = s === 3 || s === 8 ? 3600 : 2600;
    wait(() => point(b), read - 1200);
    wait(() => { b.classList.add('press'); press(b) }, read);
    wait(() => { cur.classList.remove('prs', 'on'); show(s + 1) }, read + 380);
  };
  const play = on => { playing = on; P?.playing(on); plan() };
  const mine = n => { play(false); show(n) };
  el.addEventListener('click', e => {
    const b = e.target.closest('button,[data-go]'); if (!b || !el.contains(b) || P?.el.contains(b)) return;
    if (b.classList.contains('lidhit')) { if (s === 1) mine(2); return }
    if (b.hasAttribute('data-key')) { play(false); return type() }
    if (b.hasAttribute('data-go')) mine(s + 1);
  });
  el.addEventListener('keydown', e => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-go][role=button]')) { e.preventDefault(); return mine(s + 1) }
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d && !e.target.closest('.pl')) { e.preventDefault(); mine(s + d) }
  });
  play(playing); show(0);
  seen(el, on => { vis = on; plan() }, .35);
  return { play, stop() { clear(); el.innerHTML = ''; el.classList.remove('d9', 'ph') } };
}

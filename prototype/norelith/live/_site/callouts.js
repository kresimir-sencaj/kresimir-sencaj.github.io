// The callout of the main animations: only for the part under the pointer (or the finger), in the theme's accent.
// It points at the part and follows it when the model is turned; the text keeps inside the picture.
// Leaders run level first, then drop at 45 or 90 degrees, never at another angle.
const TEXT = {
  pcb: { case: ['Case', 'Holds the cell under the board'], cell: ['600 mAh cell', 'Under the board'], sockets: ['Two M5 sensor sockets', 'Four poles, keyed, in the wall'],
    bung: ['USB-C behind a silicone plug', 'Charging and service'], spacers: ['Hex spacers', 'They hold the board and take the lid screws'], gasket: ['Sealing cord', 'In a groove all round the rim'],
    lid: ['Lid', 'It stops on the rim, not on the board'], button: ['Button and status light', 'In line with the parts on the board'], screws: ['Four M3 screws', 'Into the spacers'],
    board: ['One board, 52 × 34 mm', 'Three dev boards became one'], port: ['Two sensor ports', 'Each feeds an M5 socket in the wall'], mcu: ['MCU and BLE module', 'Logs the readings and sends them'],
    afe: ['Sensor front end', 'A 3 ppm/°C reference'], conv: ['Buck-boost converter', 'It loses 0.04 W of its own'], usbc: ['USB-C port', 'Behind the silicone plug'] },
  flow: { pipe: ['DN50 steel pipe', 'Never cut: the meter clamps on'], bands: ['Steel bands', 'Clamped on, the pipe is never cut'], rail: ['Transducer rail', 'Holds the two transducers a fixed distance apart'],
    transducers: ['Two ultrasonic transducers', 'Each one sends, then listens'], case: ['Case', 'Sits on the rail, above the pipe'], glands: ['Cable glands', 'The transducer leads come in sealed'],
    cells: ['Two AA cells', 'Ten years on one set'], standoffs: ['Four standoffs', 'The cells hang under the board'], lid: ['Lid', 'Four M3 screws, all reached from above'],
    gasket: ['Seal', 'Pressed between lid and case'], screws: ['Four M3 screws', 'All reached from above'], display: ['E-paper display', 'Keeps the reading without power'],
    antenna: ['LTE-M antenna', 'Outside the case, four short sends a day'], board: ['One board', 'Measures, stores and sends'] },
  exo: { belt: ['Hip belt', 'Carries most of the 5.1 kg'], back: ['Back plate', 'Spreads the load over the belt'], stop: ['Emergency stop', 'Under the right hand'], pack: ['Battery and drivers', '4 hours of walking per charge'],
    act_r: ['Hip actuator', 'Up to 12 N·m, timed to the gait'], act_l: ['Hip actuator', 'Up to 12 N·m, timed to the gait'], bar_r: ['Thigh link', '260 to 335 mm in 15 mm steps'],
    bar_l: ['Thigh link', '260 to 335 mm in 15 mm steps'], cuff_r: ['Thigh cuff', 'Strapped on, no tools'], cuff_l: ['Thigh cuff', 'Strapped on, no tools'] },
  rig: { base: ['Base plate', 'Every station bolts to one plate'], axis: ['Belt axis', 'Cups ride one belt, 420 mm of travel'], camera: ['Depth camera', 'One image a cup, 0.8 s'],
    disp: ['Dispenser', 'Fills to the corrected amount'], tray: ['Four cups a tray', 'The next one moves up'], gauge: ['Step gauge', 'Known heights to check the camera'],
    ctrl: ['Controller', 'Display and two buttons on the line'] },
  // Case 10: every group of cad/web_cases.py station_group(); the numbers are those of the page and cad/c10/calc.py
  station: { press: ['10 kN servo press', 'It stops at 7.5 kN, on the shoulder'], ram: ['Ram, load cell and sleeve', 'The sleeve pushes the inner ring only'],
    beam: ['Press beam, 140 × 80 × 8', '14.3 µm of bend at 7.5 kN'], anvil: ['Anvil', '0.02 mm under the dial: it takes the press force'],
    cylinder: ['Ø50 cylinder', 'Lowers the leak plate 170 mm on two guide shafts'], leakplate: ['Leak plate', 'Carries four seal heads down to the valve'],
    heads: ['Four seal heads', '295 N each to seal a port, 184 N needed'], tester: ['Leak tester', 'Limit: 135 Pa of pressure drop in 4 s'],
    valves: ['Valve terminal', 'Switches the air for the cylinder and the heads'], marker: ['Dot-peen head', 'Marks a DataMatrix on the flange'],
    axis: ['Electric axis', 'Lowers the marking head 180 mm'], camera: ['Code camera on a welded arm', 'Reads and grades every code in 0.4 s'],
    dial: ['Dial, Ø600 on a cam indexer', 'Turns 90° in 0.6 s, 0.54 g at the nest'], part: ['Coolant valve housing', 'Its 6201 bearing is pressed at station 2'],
    nests: ['Four nests', 'Two pins and three pads, no clamp needed'], sensor: ['Part sensor', 'Sees the flange: no part, no press'],
    divider: ['Dividers on the dial', 'They close the load sector at every stop'], skirt: ['Skirt ring', 'Closes the gap under the dial'],
    curtain: ['Light curtain', 'Stops the dial in 0.13 s, 335 mm away'], tunnel: ['Load tunnel', 'The only way in is through the light curtain'],
    frame: ['Columns, arms and hub', 'Each station hangs on a beam over the dial'], plate: ['Steel top plate', 'Takes the press force from anvil and columns'] },
  rotary: { hub: ['Hub & bearing', 'Preloaded angular-contact pair'], arm: ['Exchange arm', '380 mm box section: lifts 20 mm, turns 180°'], holders: ['Suspended holders', 'The client’s own, left unchanged'],
    drive: ['Drive & lift', 'Stepper and 3:1 belt, guided 20 mm lift'], stations: ['Two stations', 'Each one clamps a holder'], base: ['Base plate', '560 × 380 × 15 mm aluminium'] },
};
const NS = 'http://www.w3.org/2000/svg';
const FULL = 12.84, SPEED = 1.68, DT = 71;                          // m³/h, m/s in a 52 mm bore, ns between the two pulses

export function callouts(box, name, phone, own = null) {
  const words = own || TEXT[name]; if (!words) return null;
  const el = document.createElement('div'); el.className = 'co' + (phone ? ' ph' : ''); el.setAttribute('aria-live', 'polite');
  const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('aria-hidden', 'true'); el.append(svg); box.append(el);
  const g = document.createElementNS(NS, 'g'); g.innerHTML = '<path class="w"/><path/><circle r="4.5"/>'; svg.append(g);
  const d = document.createElement('div'); d.innerHTML = '<b></b><span></span>'; el.append(d);
  let sel = null, side = '', hud = null;
  const lead = (sx, sy, [px, py]) => {
    const dx = px - sx, dy = py - sy, a = Math.abs(dy) <= Math.abs(dx) ? `L${px - Math.sign(dx) * Math.abs(dy)} ${sy}` : `H${px}`, path = `M${sx} ${sy}${a}L${px} ${py}`;
    g.children[0].setAttribute('d', path); g.children[1].setAttribute('d', path); g.children[2].setAttribute('cx', px); g.children[2].setAttribute('cy', py);
  };
  if (name === 'flow') {
    hud = document.createElement('div'); hud.className = 'hud';
    hud.innerHTML = phone ? '<b>0.00</b><i>m³/h</i><span></span>' : '<small>Live flow, water</small><b>0.00</b><i>m³/h</i><svg viewBox="0 0 232 44"><path/></svg><dl><dt>Speed in the pipe</dt><dd></dd><dt>With and against the flow</dt><dd></dd></dl>';
    el.append(hud); hud.n = hud.querySelector('b'); hud.dd = hud.querySelectorAll('dd,span'); hud.tr = hud.querySelector('svg path'); hud.log = []; hud.k = 0;
  }
  // Where the words go: in empty space beside the part, never over the model. The renderer says which cells of the
  // picture the model covers (live.cover); the spot is chosen once per part and kept, the leader follows the part.
  let spot = null;
  const layout = (live, a) => {
    const W = box.clientWidth, H = box.clientHeight, bottom = H - 76, w = d.offsetWidth, h = d.offsetHeight, PAD = 10;
    const cv = live.cover?.(); let best = null;
    const hit = (x, y) => { if (!cv) return 0; let n = 0; const { cell, gw, gh, g } = cv;
      for (let gy = Math.max(0, Math.floor((y - PAD) / cell)); gy <= Math.min(gh - 1, Math.floor((y + h + PAD) / cell)); gy++)
        for (let gx = Math.max(0, Math.floor((x - PAD) / cell)); gx <= Math.min(gw - 1, Math.floor((x + w + PAD) / cell)); gx++) n += g[gy * gw + gx]; return n };
    for (const s of ['l', 'r']) for (let x = 24; x + w <= W - 24; x += 12) {
      if (s === 'l' ? x + w > a[0] - 40 : x < a[0] + 40) continue;          // the words beside the part, with room for a leader
      for (let y = 24; y + h <= bottom; y += 8) {
        const over = hit(x, y), far = Math.abs(y + 11 - a[1]) + Math.abs((s === 'l' ? x + w : x) - a[0]) * .5;
        const score = over * 1e4 + far;
        if (!best || score < best.score) best = { s, x, y, score };
      }
    }
    return best || { s: a[0] < W / 2 ? 'r' : 'l', x: a[0] < W / 2 ? W - 24 - w : 24, y: Math.max(24, Math.min(bottom - h, a[1] - 64)) };
  };
  const place = live => {
    if (!sel) return; const a = live.project(sel.node, sel.p); if (!a) return;
    const W = box.clientWidth;
    if (phone) { d.style.cssText = 'left:0;top:0'; lead(Math.max(8, Math.min(W - 8, a[0])), d.offsetHeight + 6, a); return }
    if (!spot) { spot = layout(live, a); d.className = spot.s; side = spot.s }
    const w = d.offsetWidth;
    d.style.cssText = `left:${spot.x}px;top:${spot.y}px`;
    lead(spot.s === 'l' ? spot.x + w + 12 : spot.x - 12, spot.y + 11, a);
  };
  return {
    // sel: { key, node, p } from the model's pick; null to clear
    show(s, live) {
      if (!s || !words[s.key]) { sel = null; spot = null; el.classList.remove('on'); return }
      if (!sel || sel.key !== s.key) { const [t, sub] = words[s.key]; d.children[0].textContent = t; d.children[1].textContent = sub; spot = null }
      sel = s; el.classList.add('on'); place(live);
    },
    draw(live) {
      place(live);
      if (!hud) return;
      const st = live.state, on = st.wet > .02; hud.classList.toggle('on', on); if (!on) { hud.log = []; return }
      const v = FULL * st.flow; hud.n.textContent = v.toFixed(2);
      if (phone) hud.dd[0].textContent = `Water, ${(SPEED * st.flow).toFixed(2)} m/s`;
      else {
        hud.dd[0].textContent = (SPEED * st.flow).toFixed(2) + ' m/s'; hud.dd[1].textContent = Math.round(DT * st.flow) + ' ns apart';
        if (++hud.k % 3 === 0) hud.log.push(st.flow); if (hud.log.length > 117) hud.log.shift(); hud.log.length && hud.tr.setAttribute('d', 'M' + hud.log.map((q, k) => `${k * 2} ${42 - 38 * q}`).join('L'));
      }
    },
    get on() { return !!sel },
    hide() { sel = null; spot = null; el.classList.remove('on'); hud?.classList.remove('on') },
  };
}

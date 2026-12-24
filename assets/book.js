/* Contact page: Book a call. Project, time, details; booked by the Google script in booking/Code.gs */
(function () {
  'use strict';
  // Paste the web address of the Google script here (ends in /exec). While it is empty, the form opens the visitor's email app instead.
  var BOOK = 'https://script.google.com/macros/s/AKfycby6TC5ND2ptut-vvt-hDlDvJiQNndCijjhVpb98vYrxjt6WpIZAV3jex9o39AA_G9Q04g/exec';
  var B = '../', $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var bk = $('#book'); if (!bk) return;
  var form = $('form', bk), steps = $$('[data-step]', form), nav = $$('.bk__steps button', bk), at = 0, most = 0;
  var st = { need: [], have: '', when: '', budget: '', day: '', slot: null, write: false };
  var val = function (n) { return form.elements[n].value.trim(); };
  var ZONE = 'Europe/Zagreb', HOURS = [9, 10, 11, 13, 14, 15, 16, 17], OFF = ['12-25', '12-26', '01-01', '01-06', '05-01', '05-30', '06-22', '08-05', '08-15', '11-01', '11-18'];   // my working hours and public holidays
  var mine; try { mine = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {} mine = mine || ZONE;
  var fmt = function (d, o, z) { o.timeZone = z || mine; return new Intl.DateTimeFormat('en-GB', o).format(d); };
  // an hour in Zagreb as a moment in time (handles summer time)
  var zagreb = function (y, m, d, h) { var u = Date.UTC(y, m, d, h), seen = +fmt(new Date(u), { hour: '2-digit', hourCycle: 'h23' }, ZONE); return new Date(u - ((seen - h + 24) % 24) * 36e5); };
  var all = (function () {
    var out = [], days = 0, now = new Date();
    for (var i = 1; days < 10 && i < 40; i++) {
      var d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + i)), w = d.getUTCDay(), md = d.toISOString().slice(5, 10);
      if (!w || w === 6 || OFF.indexOf(md) > -1) continue;
      days++; HOURS.forEach(function (h) { var s = zagreb(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), h); if (s - now > 18 * 36e5) out.push(s); });
    }
    return out;
  })();
  var dayOf = function (s) { return fmt(s, { weekday: 'short', day: 'numeric', month: 'short' }); }, timeOf = function (s) { return fmt(s, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); };
  // night hours are hidden, unless a zone would then have nothing left
  var slots, days, listDays = function () { slots = all.filter(function (s) { var l = +fmt(s, { hour: '2-digit', hourCycle: 'h23' }); return l > 6 && l < 22; }); if (!slots.length) slots = all; days = slots.map(dayOf).filter(function (d, i, a) { return a.indexOf(d) === i; }).slice(0, 10); };
  listDays();
  var chip = function (t, on, f) { var b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.setAttribute('aria-pressed', !!on); b.onclick = f; return b; };
  var city = function (z) { return z.split('/').pop().replace(/_/g, ' '); }, offset = function (d, z) { try { var o = new Intl.DateTimeFormat('en-GB', { timeZone: z, timeZoneName: 'shortOffset' }).formatToParts(d).filter(function (x) { return x.type === 'timeZoneName'; })[0]; return o ? ' (' + o.value + ')' : ''; } catch (e) { return ''; } };
  // "Zagreb time (GMT+1)": the offset is the one on the chosen day, so summer time is right too
  var zoneName = function (d) { return city(mine) + ' time' + offset(d, mine); };
  var drawTime = function () {
    var D = $('#days'), T = $('#times'); D.textContent = ''; T.textContent = '';
    days.forEach(function (d) { D.appendChild(chip(d, d === st.day, function () { st.day = d; st.slot = null; st.write = false; drawTime(); paint(); var x = $$('button', D)[days.indexOf(d)]; x.focus(); })); });
    $('#tf').hidden = !st.day;
    var one = slots.filter(function (s) { return dayOf(s) === st.day; })[0]; if (one) $('#tz').textContent = '30 minutes, ' + zoneName(one);
    slots.filter(function (s) { return dayOf(s) === st.day; }).forEach(function (s, i) { T.appendChild(chip(timeOf(s), +s === +st.slot, function () { st.slot = s; drawTime(); paint(); $$('button', T)[i].focus(); })); });
  };

  var LIKE = { 'product-design': ['eventwise', 'EventWise'], 'design-systems': ['threatnote', 'ThreatNote'], 'web-development': ['scaled-website', 'Scaled Cognition website'], 'native-mobile': ['motr', 'MOTR'], 'hybrid-apps': ['ambiente', 'Ambiente'], 'brand-identity': ['selfsia', 'SelfSia'], editorial: ['whitepaper', 'Scaled Cognition whitepaper'] };
  // design systems is a service without its own card: its link opens product design and keeps the detail
  var ds = new URLSearchParams(location.search).get('service') === 'design-systems', key = function (k) { return ds && k === 'product-design' ? 'design-systems' : k; };
  // "What do you have today?" follows the first service picked
  var HAVE = { 'design-systems': ['No system yet', 'Some components', 'A system to improve'], 'web-development': ['No website yet', 'A design', 'A live website'], 'native-mobile': ['An idea', 'A design', 'A live app'], 'hybrid-apps': ['An idea', 'A design', 'A live app'],
    'brand-identity': ['No brand yet', 'A logo', 'A brand to refresh'], editorial: ['Raw content', 'Finished text', 'An old document'] };
  var drawHave = function () {
    var g = $('[data-k=have]', form), L = HAVE[key(st.need[0])] || ['An idea', 'Sketches or a brief', 'A design', 'A live product'];
    if (L.indexOf(st.have) < 0) st.have = '';
    g.textContent = ''; L.forEach(function (t) { g.appendChild(chip(t, t === st.have, function () { st.have = st.have === t ? '' : t; $$('button', g).forEach(function (x) { x.setAttribute('aria-pressed', x.textContent === st.have); }); paint(); })); });
  };
  var names = function () { return st.need.map(function (k) { return $('[data-need=' + k + ']', form).dataset.n + (ds && k === 'product-design' ? ' (design systems)' : ''); }); };
  var call = function () { return st.write ? 'By email' : st.slot ? dayOf(st.slot) + ', ' + timeOf(st.slot) : st.day; };
  var rows = function () { return [['Project', names().join(', ')], ['Today', st.have], ['Start', st.when], ['Budget', st.budget], ['Call', call()], ['Name', val('name')], ['Email', val('email')]]; };
  var paint = function () {
    var p = $('.bk__sum > p', bk), like = st.need.map(function (k) { return LIKE[key(k)]; }).filter(Boolean).pop(); p.textContent = '';
    if (!st.need.length) p.textContent = 'This fills in as you choose.';
    else if (like) { var a = document.createElement('a'); a.className = 'bk__link'; a.target = '_blank'; a.href = B + 'project/' + like[0] + '/index.html'; a.textContent = like[1]; p.append('A project like this: ', a); }
    var dl = $('.bk__sum dl', bk); dl.textContent = '';
    rows().forEach(function (r, i) { if (i > 4 && !r[1]) return; var d = document.createElement('div'), t = document.createElement('dt'), v = document.createElement('dd'); t.textContent = r[0]; v.textContent = r[1] || '–'; d.append(t, v); dl.append(d); });
  };
  var say = function (n, m) { $('.bk__next em', steps[n]).textContent = m; };
  var ready = function (n) {
    if (n === 1 && !st.slot && !st.write) { say(1, st.day ? 'Pick a time.' : 'Pick a day and a time.'); return false; }
    say(n, ''); return true;
  };
  var go = function (n, quiet) {
    for (var i = at; i < n; i++) if (!ready(i)) { n = i; break; }
    at = n; most = Math.max(most, n); label();
    steps.forEach(function (s, i) { s.hidden = i !== n; });
    nav.forEach(function (b, i) { b.disabled = i > most; b.classList.toggle('dn', i < most && i !== n); if (i === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    if (!quiet) { var f = $('button,input', steps[n]); if (f) f.focus({ preventScroll: true }); if (bk.getBoundingClientRect().top < -40) bk.scrollIntoView(); }
  };
  // time zone menu: the visitor's own zone is chosen, any other can be picked
  (function () {
    var sel = $('#zone'), now = new Date(), zones = Intl.supportedValuesOf ? Intl.supportedValuesOf('timeZone') : [];
    var add = function (g, name, list) { if (!list.length) return; var o = document.createElement('optgroup'); o.label = name; list.forEach(function (z) { o.appendChild(new Option(city(z) + offset(now, z), z)); }); g.appendChild(o); };
    add(sel, 'Suggested', mine === ZONE ? [ZONE] : [mine, ZONE]);
    zones = zones.filter(function (z) { return z.indexOf('/') > 0 && z.indexOf('Etc/') && z !== mine && z !== ZONE; });
    ['Europe', 'America', 'Asia', 'Australia', 'Pacific', 'Africa', 'Atlantic', 'Indian', 'Antarctica', 'Arctic'].forEach(function (n) { add(sel, n, zones.filter(function (z) { return z.split('/')[0] === n; }).sort(function (a, b) { return city(a) < city(b) ? -1 : 1; })); });
    sel.value = mine;
    sel.onchange = function () {
      mine = sel.value; listDays();
      // the chosen moment stays the same, only its local day and hour change
      if (st.slot && !slots.some(function (s) { return +s === +st.slot; })) st.slot = null;
      st.day = st.slot ? dayOf(st.slot) : days.indexOf(st.day) > -1 ? st.day : '';
      drawTime(); paint();
    };
  })();
  // the script knows which times are free in my calendar; without an answer the usual hours stay
  var refresh = function () {
    return fetch(BOOK).then(function (r) { return r.json(); }).then(function (r) {
      if (!r.ok) return;
      all = r.open.map(function (t) { return new Date(t); }); listDays();
      if (st.slot && !slots.some(function (s) { return +s === +st.slot; })) st.slot = null;
      if (days.indexOf(st.day) < 0) st.day = '';
      drawTime(); paint();
    }).catch(function () {});
  };
  nav.forEach(function (b, i) { b.onclick = function () { go(i); }; });
  $$('[data-go]', form).forEach(function (b) { b.onclick = function () { go(+b.dataset.go); }; });
  $('#nocall').onclick = function () { st.write = true; st.day = ''; st.slot = null; drawTime(); paint(); go(2); };
  $$('[data-need]', form).forEach(function (b) { b.onclick = function () { var k = b.dataset.need, i = st.need.indexOf(k); if (i < 0) st.need.push(k); else st.need.splice(i, 1); b.setAttribute('aria-pressed', i < 0); say(0, ''); drawHave(); paint(); }; });
  $$('.bk__chips[data-k]', form).forEach(function (g) { $$('button', g).forEach(function (b) { b.onclick = function () { var k = g.dataset.k; st[k] = st[k] === b.textContent ? '' : b.textContent; $$('button', g).forEach(function (x) { x.setAttribute('aria-pressed', x.textContent === st[k]); }); paint(); }; }); });
  var ERR = { name: function (v) { return v ? '' : 'Please add your name.'; }, email: function (v) { return !v ? 'Please add your email so I can reply.' : /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'This address looks incomplete.'; } };
  var check = function (n) { var m = ERR[n](val(n)), f = form.elements[n]; if (m) f.setAttribute('aria-invalid', 'true'); else f.removeAttribute('aria-invalid'); $('#e-' + n).textContent = m; return !m; };
  form.addEventListener('input', function (e) { if (e.target.getAttribute('aria-invalid')) check(e.target.name); paint(); });

  // the end: a small drawing plays once, the facts stand under it
  var DRAW = {
    call: '<path class="ln" pathLength="1" d="M20 22h56a6 6 0 0 1 6 6v48a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6V28a6 6 0 0 1 6-6z"/><path class="ln l2" pathLength="1" d="M14 40h68"/><path class="ln l2" pathLength="1" d="M32 14v14"/><path class="ln l2" pathLength="1" d="M64 14v14"/><g class="dots"><path d="M29 52h.01M42 52h.01M55 52h.01M29 66h.01M42 66h.01"/></g>',
    mail: '<path class="ln" pathLength="1" d="M18 24h60a6 6 0 0 1 6 6v42a6 6 0 0 1-6 6H18a6 6 0 0 1-6-6V30a6 6 0 0 1 6-6z"/><path class="ln l2" pathLength="1" d="m14 28 34 27 34-27"/>'
  };
  var done = function (kind, title, big, small, text) {
    var d = document.createElement('div'); d.className = 'bk__done'; d.setAttribute('role', 'status'); d.tabIndex = -1;
    d.innerHTML = '<svg viewBox="0 0 108 108" aria-hidden="true">' + DRAW[kind] + '<g class="ok"><circle cx="78" cy="78" r="20"/><path class="tick" pathLength="1" d="m69 78.500 6.500 6.500L88 72"/></g></svg>';
    [['h2', title, ''], ['p', big, 'big'], ['p', small, 'small'], ['p', text, 'text']].forEach(function (x) { if (!x[1]) return; var e = document.createElement(x[0]); e.className = x[2]; e.textContent = x[1]; d.append(e); });
    form.replaceWith(d); $('.bk__steps', bk).hidden = true; $('h1', bk).textContent = 'Thank you, ' + val('name').split(' ')[0]; $('.bk__after', bk).hidden = true;
    $$('.bk__sum dl div', bk).forEach(function (r) { r.hidden = r.lastChild.textContent === '–'; }); $('.bk__sum > p', bk).hidden = !st.need.length;
    d.focus({ preventScroll: true }); if (bk.getBoundingClientRect().top < -40) bk.scrollIntoView();
  };
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (at < 2) return go(at + 1);
    var bad = ['name', 'email'].filter(function (n) { return !check(n); }); if (bad[0]) return form.elements[bad[0]].focus();
    var btn = $('[type=submit]', form);
    var data = { Project: names().join(', '), Today: st.have, Start: st.when, Budget: st.budget, Call: st.write ? 'Rather write' : call() + (st.slot ? ', ' + zoneName(st.slot) : '') };
    if (st.slot) data['Call in Zagreb time'] = fmt(st.slot, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }, ZONE);
    data.Company = val('company'); data.Link = val('link'); data.Notes = val('notes');
    Object.keys(data).forEach(function (k) { if (!data[k]) delete data[k]; });
    if (!BOOK) {
      var text = Object.keys(data).map(function (k) { return k + ': ' + data[k]; }).join('\n');
      return window.emailGuard.compose({ name: val('name'), email: val('email'), message: text }).then(function () { say(2, 'Your email app should be open with the request. Send it from there.'); }, function () {});
    }
    btn.disabled = true; btn.textContent = st.write ? 'Sending…' : 'Booking…'; say(2, '');
    var again = function (m) { btn.disabled = false; label(); say(2, m); };
    // sent as plain text on purpose: Google scripts do not answer the extra check browsers make for JSON
    fetch(BOOK, { method: 'POST', body: JSON.stringify({ id: ID, slot: st.slot ? +st.slot : 0, theirs: st.slot ? call() + ', ' + zoneName(st.slot) : '', project: names().join(', '), today: st.have, start: st.when, budget: st.budget,
      name: val('name'), email: val('email'), company: val('company'), link: val('link'), notes: val('notes'), botcheck: form.elements.botcheck.value }) })
      .then(function (r) { return r.json(); }).then(function (r) {
        if (r.why === 'taken') { btn.disabled = false; label(); st.slot = null; drawTime(); paint(); go(1); say(1, 'That time was just taken. Please pick another one.'); return refresh(); }
        if (r.why === 'full') return again('Booking is closed for today. Please write to me by email instead.');
        if (!r.ok) throw 0;
        if (window.gtag) gtag('event', 'generate_lead');
        if (st.write) done('mail', 'Your message is sent', '', '', 'I will reply by email to ' + val('email') + '.');
        else done('call', 'Your call is booked', fmt(st.slot, { weekday: 'long', day: 'numeric', month: 'long' }) + ' at ' + timeOf(st.slot), '30 minutes on Google Meet, ' + zoneName(st.slot),
          'Google is sending the invitation with the Meet link to ' + val('email') + '. If you don’t see it, check your spam folder.');
      }).catch(function () { again('It did not send. Your answers are still here, so please try again.'); });
  });
  var ID = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
  var label = function () { $('[type=submit]', form).textContent = BOOK && !st.write ? 'Book the call' : 'Send request'; };
  var want = new URLSearchParams(location.search).get('service'), w = want && /^[a-z-]+$/.test(want) && $('[data-need=' + (ds ? 'product-design' : want) + ']', form);
  drawHave();
  if (w) w.click();
  if (BOOK) { $('.bk__after p', bk).textContent = 'You get a calendar invitation with a Google Meet link straight away.'; refresh(); }
  drawTime(); paint(); go(0, true);
})();

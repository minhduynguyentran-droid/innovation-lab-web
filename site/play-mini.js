/*! Qualcomm × Arduino Innovation Lab website and simulator. Designed and built by Duy Nguyen (Daniel), Industry Liaison Officer, Swinburne Vietnam, Ho Chi Minh City, 2026. */
/* Lab challenges for the Innovation Lab Simulator:
   - LabOS: the desktop shown when a visitor sits at a lab computer (launches every game).
   - Wire It Up (Arduino circuit wall): wire an LED, a button and Modulino chains to a UNO Q.
   - Edge AI Trainer (display wall): label camera frames, train a model, deploy it to a board.
   Accuracy, memory and latency numbers are simplified game rules, not hardware specs. */
(function () {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const stars = n => '★★★'.slice(0, n) + '<i>' + '★★★'.slice(0, 3 - n) + '</i>';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- shared overlay ---------- */
document.body.insertAdjacentHTML('beforeend', `
<div id="mg" class="hide"><div class="gbox mg-box">
  <div class="ghead"><h2 id="mgT"></h2><div class="steps" id="mgSteps"></div><button class="gx" id="mgX" aria-label="Close">×</button></div>
  <div class="mg-body" id="mgB"></div>
  <div class="gfoot"><button class="btn btn-g" id="mgBack">Back</button><div class="mid" id="mgMid"></div><button class="btn btn-p" id="mgNext">Next</button></div>
</div></div>
<div id="os" class="hide"><div class="os-scr">
  <div class="os-bar"><b>Lab OS</b><span>Qualcomm × Arduino Innovation Lab</span><em id="osClock"></em><button id="osX">Log out</button></div>
  <div class="os-desk" id="osDesk"></div>
  <div class="os-win hide" id="osWin"><div class="os-wh"><b id="osWT">Lab photos</b><button id="osWX" aria-label="Close">×</button></div><div class="os-wb" id="osWB"></div></div>
</div></div>`);
let G = null, cb = {};
function show(game, callbacks) { G = game; cb = callbacks || {}; $('#mg').classList.remove('hide'); $('#mgT').innerHTML = game.title; game.start(); }
function hide() { if (G && G.stop) G.stop(); G = null; $('#mg').classList.add('hide'); const c = cb; cb = {}; if (c.onClose) c.onClose(); }
$('#mgX').onclick = hide;
$('#mgBack').onclick = () => G && G.back();
$('#mgNext').onclick = () => G && G.next();
$('#mg').addEventListener('keydown', e => e.stopPropagation());
addEventListener('keydown', e => { if (!$('#mg').classList.contains('hide') && e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); hide(); } else if (!$('#os').classList.contains('hide') && $('#mg').classList.contains('hide') && $('#game').classList.contains('hide') && e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (!$('#osWin').classList.contains('hide')) $('#osWin').classList.add('hide'); else osClose(); } }, true); /* Esc closes only the top panel, it never also opens the pause menu */
const foot = (back, mid, next, nextOn) => { const b = $('#mgBack'), n = $('#mgNext'); b.textContent = back || 'Back'; b.style.visibility = back === null ? 'hidden' : ''; $('#mgMid').innerHTML = mid || ''; n.textContent = next || 'Next'; n.disabled = !nextOn; n.style.visibility = next === null ? 'hidden' : ''; };
const steps = (names, cur, max, go) => { const el = $('#mgSteps'); el.innerHTML = names.map((s, i) => `<button class="${i === cur ? 'on' : i < max ? 'ok' : ''}" ${i > max ? 'disabled' : ''} data-i="${i}">${i + 1} · ${s}</button>`).join(''); el.onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled) go(+b.dataset.i); }; };

/* =====================================================================
   WIRE IT UP
   ===================================================================== */
/* pins: [id, label, x, y]; parts: drawn by type; check(net) returns '' when solved or a hint */
const BOARD = { x: 24, y: 40, w: 190, h: 320 };
const hdr = (ids) => ids.map((p, i) => [p[0], p[1], BOARD.x + BOARD.w, 86 + i * 44]);
const LEVELS = [
  {
    name: 'Blink', goal: 'Make the LED light up from pin <b>D13</b>.',
    tip: 'Current flows from D13, through the resistor and the LED, back to GND. The LED\'s long leg (+) faces the pin.',
    pins: hdr([['D13', 'D13'], ['D2', 'D2'], ['A0', 'A0'], ['3V3', '3V3'], ['GND', 'GND']]),
    parts: [{ t: 'res', x: 330, y: 110, pins: [['r1', 'A', 300, 110], ['r2', 'B', 410, 110]] }, { t: 'led', x: 470, y: 250, pins: [['la', '+', 448, 300], ['lk', '−', 494, 300]] }],
    code: ['digitalWrite(13, HIGH);   // switch D13 on'],
    check(N) {
      if (N.same('3V3', 'GND')) return 'Short circuit: 3V3 is wired straight to GND.';
      if (N.same('D13', 'GND')) return 'D13 is wired straight to GND, so the current skips the LED.';
      if (N.same('r1', 'r2')) return 'Both ends of the resistor are joined, so it does nothing.';
      const viaR = (N.same('D13', 'r1') && N.same('r2', 'la')) || (N.same('D13', 'r2') && N.same('r1', 'la'));
      const back = (N.same('D13', 'r1') && N.same('r2', 'lk')) || (N.same('D13', 'r2') && N.same('r1', 'lk'));
      if (N.same('D13', 'la') && N.same('lk', 'GND')) return 'Add the resistor: without it the LED draws too much current and burns out.';
      if (back && N.same('la', 'GND')) return 'The LED is in backwards. Its long leg (+) must face D13.';
      if (!viaR) return 'Connect D13 to the resistor, then the resistor to the LED\'s long leg (+).';
      if (!N.same('lk', 'GND')) return 'Close the loop: the LED\'s short leg (−) goes to GND.';
      return '';
    },
    run: 'led'
  },
  {
    name: 'Button', goal: 'Add a push button on pin <b>D2</b> that switches the LED on.',
    tip: 'The code uses the board\'s built-in pull-up, so the button connects D2 to GND when pressed. UNO Q pins use 3.3 V logic: never wire 5 V into a pin.',
    pins: hdr([['D13', 'D13'], ['D2', 'D2'], ['5V', '5V'], ['3V3', '3V3'], ['GND', 'GND']]),
    parts: [{ t: 'res', x: 330, y: 92, pins: [['r1', 'A', 300, 92], ['r2', 'B', 410, 92]] }, { t: 'led', x: 470, y: 160, pins: [['la', '+', 448, 210], ['lk', '−', 494, 210]] }, { t: 'btn', x: 360, y: 300, pins: [['b1', '1', 320, 300], ['b2', '2', 400, 300]] }],
    locked: [['D13', 'r1'], ['r2', 'la'], ['lk', 'GND']],
    code: ['pinMode(2, INPUT_PULLUP);', 'if (digitalRead(2) == LOW) digitalWrite(13, HIGH);'],
    check(N) {
      if (N.same('5V', 'GND') || N.same('3V3', 'GND')) return 'Short circuit: a power pin is wired straight to GND.';
      if (N.same('5V', 'D2') || N.same('5V', 'b1') && N.same('b2', 'D2') || N.same('5V', 'b2') && N.same('b1', 'D2')) return 'That feeds 5 V into D2. UNO Q pins are 3.3 V: use GND with the built-in pull-up.';
      if (N.same('b1', 'b2')) return 'Both button legs are joined, so it is always pressed.';
      const ok = (N.same('D2', 'b1') && N.same('b2', 'GND')) || (N.same('D2', 'b2') && N.same('b1', 'GND'));
      if (!ok) return 'Wire one leg of the button to D2 and the other leg to GND.';
      return '';
    },
    run: 'btn'
  },
  {
    name: 'Parking sensor', goal: 'Beep when something is closer than 20 cm. Chain the right <b>Modulinos</b> to the Qwiic port.',
    tip: 'Qwiic is one cable for power and data. Every Modulino has two Qwiic connectors, so modules can be chained one after another.',
    pins: [['QW', 'Qwiic', BOARD.x + BOARD.w, 200]],
    parts: [{ t: 'mod', n: 'Distance', img: 'photos/m_dist.jpg', x: 330, y: 90, pins: [['dA', '', 270, 90], ['dB', '', 390, 90]] }, { t: 'mod', n: 'Buzzer', img: 'photos/m_buzz.jpg', x: 490, y: 200, pins: [['zA', '', 430, 200], ['zB', '', 550, 200]] }, { t: 'mod', n: 'Thermo', img: 'photos/m_thermo.jpg', x: 330, y: 310, pins: [['tA', '', 270, 310], ['tB', '', 390, 310]] }],
    links: [['dA', 'dB'], ['zA', 'zB'], ['tA', 'tB']],
    choose: { q: 'Pick the rule for the UNO Q', opts: ['if (distance < 20) buzzer.beep();', 'if (distance > 20) buzzer.beep();', 'buzzer.beep();   // every loop'], ok: 0, why: ['', 'That beeps when the way is clear and stays quiet near a wall.', 'That beeps all the time, whatever the sensor sees.'] },
    check(N) {
      if (!N.same('QW', 'dA')) return 'The Distance sensor is not connected to the board\'s Qwiic port.';
      if (!N.same('QW', 'zA')) return 'The Buzzer is not on the chain yet.';
      return '';
    },
    extra: N => N.same('QW', 'tA') ? 'The Thermo module is not needed here, but it does no harm on the chain.' : '',
    run: 'beep'
  },
  {
    name: 'Night light', goal: 'Turn the RGB pixels on when the room gets dark.',
    tip: 'Modulino Light measures brightness. Modulino Pixels is a strip of RGB LEDs.',
    pins: [['QW', 'Qwiic', BOARD.x + BOARD.w, 200]],
    parts: [{ t: 'mod', n: 'Buttons', img: 'photos/m_btn.jpg', x: 330, y: 90, pins: [['bA', '', 270, 90], ['bB', '', 390, 90]] }, { t: 'mod', n: 'Light', img: 'photos/m_light.jpg', x: 490, y: 200, pins: [['lA', '', 430, 200], ['lB', '', 550, 200]] }, { t: 'mod', n: 'Pixels', img: 'photos/m_px.jpg', x: 330, y: 310, pins: [['pA', '', 270, 310], ['pB', '', 390, 310]] }],
    links: [['bA', 'bB'], ['lA', 'lB'], ['pA', 'pB']],
    choose: { q: 'Pick the rule for the UNO Q', opts: ['if (light > 30) pixels.on();', 'if (light < 30) pixels.on(); else pixels.off();', 'if (light < 30) pixels.on();'], ok: 1, why: ['That lights up in daylight, the opposite of a night light.', '', 'Close: it turns on at night but never turns off in the morning.'] },
    check(N) {
      if (!N.same('QW', 'lA')) return 'The Light sensor is not on the chain.';
      if (!N.same('QW', 'pA')) return 'The Pixels module is not on the chain.';
      return '';
    },
    extra: N => N.same('QW', 'bA') ? 'The Buttons module is not needed here, but it does no harm.' : '',
    run: 'pixels'
  },
  {
    name: 'Smart fan', goal: 'Run a fan motor when it is hotter than 28 °C, or when a button is pressed.',
    tip: 'Three modules, one chain. The fan is a small DC motor driven by Modulino Motors.',
    pins: [['QW', 'Qwiic', BOARD.x + BOARD.w, 200]],
    parts: [{ t: 'mod', n: 'Thermo', img: 'photos/m_thermo.jpg', x: 330, y: 80, pins: [['tA', '', 270, 80], ['tB', '', 390, 80]] }, { t: 'mod', n: 'Motors', img: 'photos/m_motor.jpg', x: 490, y: 160, pins: [['mA', '', 430, 160], ['mB', '', 550, 160]] }, { t: 'mod', n: 'Buttons', img: 'photos/m_btn.jpg', x: 330, y: 240, pins: [['bA', '', 270, 240], ['bB', '', 390, 240]] }, { t: 'mod', n: 'Distance', img: 'photos/m_dist.jpg', x: 490, y: 320, pins: [['dA', '', 430, 320], ['dB', '', 550, 320]] }],
    links: [['tA', 'tB'], ['mA', 'mB'], ['bA', 'bB'], ['dA', 'dB']],
    choose: { q: 'Pick the rule for the UNO Q', opts: ['if (temp > 28 && button) motor.on();', 'if (temp > 28 || button) motor.on(); else motor.off();', 'if (temp < 28 || button) motor.on();'], ok: 1, why: ['&& needs both at once: the fan would only run when it is hot and someone presses the button.', '', 'That runs the fan when it is cool, not when it is hot.'] },
    check(N) {
      if (!N.same('QW', 'tA')) return 'The Thermo sensor is not on the chain.';
      if (!N.same('QW', 'mA')) return 'The Motors module is not on the chain.';
      if (!N.same('QW', 'bA')) return 'The Buttons module is not on the chain.';
      return '';
    },
    extra: N => N.same('QW', 'dA') ? 'The Distance sensor is not needed here, but it does no harm.' : '',
    run: 'fan'
  }
];
const WCOL = ['#19A7AC', '#F2A93B', '#7C8CF8', '#3DDC84', '#FF8A3D', '#E0607E', '#38BDF8'];

const Wire = {
  title: 'Wire It Up',
  lv: 0, max: 0, wires: [], sel: null, tries: 0, best: [], solved: false, pick: -1, msg: '',
  start() { this.fin = false; this.lv = Math.min(this.lv, this.max); this.load(); },
  load() { const L = LEVELS[this.lv]; this.wires = (L.locked || []).map(w => ({ a: w[0], b: w[1], lock: 1 })); this.sel = null; this.tries = 0; this.solved = false; this.pick = -1; this.msg = ''; this.render(); },
  pinXY(id) { const L = LEVELS[this.lv]; const p = L.pins.find(q => q[0] === id); if (p) return [p[2], p[3]]; for (const pt of L.parts) { const q = pt.pins.find(r => r[0] === id); if (q) return [q[2], q[3]]; } return [0, 0]; },
  nets() {
    const L = LEVELS[this.lv], par = {}, f = x => { while (par[x] !== undefined && par[x] !== x) x = par[x]; return x; }, u = (a, b) => { const A = f(a), B = f(b); if (A !== B) par[A] = B; };
    this.wires.forEach(w => u(w.a, w.b)); (L.links || []).forEach(l => u(l[0], l[1]));
    return { same: (a, b) => f(a) === f(b) };
  },
  svg() {
    const L = LEVELS[this.lv], B = BOARD;
    let s = `<svg viewBox="0 0 600 400" class="wsvg ${this.solved ? 'run run-' + L.run : ''}">`;
    s += `<rect x="${B.x}" y="${B.y}" width="${B.w}" height="${B.h}" rx="16" fill="#13246B" stroke="#2c3f8f"/><text x="${B.x + 22}" y="${B.y + 34}" class="bt">UNO Q</text><text x="${B.x + 22}" y="${B.y + 54}" class="bs">Dragonwing + STM32</text>`;
    s += `<rect x="${B.x + 22}" y="${B.y + 84}" width="70" height="70" rx="6" fill="#0a1233" stroke="#3a4f9f"/><rect x="${B.x + 104}" y="${B.y + 100}" width="44" height="44" rx="4" fill="#0a1233" stroke="#3a4f9f"/>`;
    s += `<g class="ledm"><rect x="${B.x + 22}" y="${B.y + 200}" width="120" height="70" rx="6" fill="#0e1a4d"/>${Array.from({ length: 24 }, (_, i) => `<circle cx="${B.x + 34 + (i % 8) * 14}" cy="${B.y + 214 + Math.floor(i / 8) * 20}" r="3.5" fill="#2a3a7a"/>`).join('')}</g>`;
    /* wires under pins */
    this.wires.forEach((w, i) => { const [x1, y1] = this.pinXY(w.a), [x2, y2] = this.pinXY(w.b), d = Math.max(40, Math.abs(x2 - x1) * 0.45); s += `<path class="wire ${w.lock ? 'lock' : ''}" data-w="${i}" d="M${x1} ${y1} C${x1 + d} ${y1},${x2 - d} ${y2},${x2} ${y2}" stroke="${w.lock ? '#6b7699' : WCOL[i % WCOL.length]}"/><path class="whit" data-w="${i}" d="M${x1} ${y1} C${x1 + d} ${y1},${x2 - d} ${y2},${x2} ${y2}"/>`; });
    /* parts */
    L.parts.forEach(p => {
      if (p.t === 'res') s += `<g><line x1="${p.pins[0][2]}" y1="${p.y}" x2="${p.pins[1][2]}" y2="${p.y}" stroke="#c9ccd6" stroke-width="3"/><rect x="${p.x - 26}" y="${p.y - 11}" width="80" height="22" rx="10" fill="#e8d6a8"/>${[0, 14, 28, 44].map((o, k) => `<rect x="${p.x - 14 + o}" y="${p.y - 11}" width="6" height="22" fill="${['#c0392b', '#c0392b', '#6d3b1f', '#c9a227'][k]}"/>`).join('')}<text x="${p.x + 14}" y="${p.y - 20}" class="pl" text-anchor="middle">Resistor 220 Ω</text></g>`;
      if (p.t === 'led') s += `<g class="led"><line x1="${p.pins[0][2]}" y1="${p.y + 6}" x2="${p.pins[0][2]}" y2="${p.pins[0][3]}" stroke="#c9ccd6" stroke-width="3"/><line x1="${p.pins[1][2]}" y1="${p.y + 6}" x2="${p.pins[1][2]}" y2="${p.pins[1][3] - 12}" stroke="#c9ccd6" stroke-width="3"/><circle class="glow" cx="${p.x + 1}" cy="${p.y - 10}" r="30" fill="#ff4655" opacity=".15"/><path d="M${p.x - 24} ${p.y + 6} v-16 a25 25 0 0 1 50 0 v16 z" fill="#ff4655" class="bulb"/><text x="${p.x + 1}" y="${p.y - 40}" class="pl" text-anchor="middle">LED (long leg +)</text></g>`;
      if (p.t === 'btn') s += `<g class="pbtn"><rect x="${p.x - 26}" y="${p.y - 22}" width="52" height="44" rx="6" fill="#1d2a52" stroke="#3a4f9f"/><circle cx="${p.x}" cy="${p.y}" r="13" fill="#e9eef3" class="cap"/><text x="${p.x}" y="${p.y - 32}" class="pl" text-anchor="middle">Push button</text></g>`;
      if (p.t === 'mod') s += `<g class="mod mod-${p.n.toLowerCase()}"><rect x="${p.pins[0][2]}" y="${p.y - 34}" width="${p.pins[1][2] - p.pins[0][2]}" height="68" rx="10" fill="#1f63c9"/><image href="${p.img}" x="${p.x - 30}" y="${p.y - 30}" width="60" height="60" preserveAspectRatio="xMidYMid slice"/><text x="${p.x}" y="${p.y - 42}" class="pl" text-anchor="middle">Modulino ${p.n}</text><g class="fx"></g></g>`;
    });
    /* pins on top */
    const pin = (id, label, x, y, side) => `<g class="pin ${this.sel === id ? 'sel' : ''}" data-p="${id}"><circle cx="${x}" cy="${y}" r="18" fill="transparent"/><circle cx="${x}" cy="${y}" r="${label === '' || label === 'Qwiic' ? 9 : 8}" class="${label === '' || label === 'Qwiic' ? 'qw' : 'hd'}"/>${label ? `<text x="${side ? x - 14 : x}" y="${side ? y + 5 : y + 26}" class="pn" text-anchor="${side ? 'end' : 'middle'}">${label}</text>` : ''}</g>`;
    L.pins.forEach(p => { s += pin(p[0], p[1], p[2], p[3], 1); });
    L.parts.forEach(pt => pt.pins.forEach(p => { s += pin(p[0], pt.t === 'mod' ? '' : p[1], p[2], p[3], 0); }));
    return s + '</svg>';
  },
  render() {
    const L = LEVELS[this.lv], go = i => { this.lv = i; this.load(); };
    steps(LEVELS.map(l => l.name), this.lv, this.max, go);
    const ch = L.choose ? `<div class="wq"><b>${L.choose.q}</b>${L.choose.opts.map((o, i) => `<button class="wopt ${this.pick === i ? 'on' : ''}" data-o="${i}"><code>${esc(o)}</code></button>`).join('')}</div>` : `<div class="wcode"><b>The code on the board</b>${L.code.map(c => `<code>${esc(c)}</code>`).join('')}</div>`;
    const m = this.msg ? `<div class="wmsg ${this.solved ? 'ok' : 'bad'}">${this.msg}</div>` : '';
    $('#mgB').innerHTML = `<div class="wgrid"><div class="wboard">${this.svg()}<p class="whelp">${this.sel ? 'Now tap the pin to connect it to.' : 'Tap a pin, then another pin, to add a wire. Tap a wire to remove it.'}</p></div>
      <div class="wside"><div class="kick">Level ${this.lv + 1} of ${LEVELS.length}</div><h3>${L.name}</h3><p>${L.goal}</p><div class="wtip">${L.tip}</div>${ch}${m}
      <div class="wact"><button class="btn btn-g" id="wClear">Clear wires</button><button class="btn btn-p" id="wTest">${this.solved ? 'Solved ✓' : 'Test it'}</button></div></div></div>`;
    const svg = $('.wsvg');
    svg.onclick = e => {
      if (this.solved) return;
      const w = e.target.closest('[data-w]'); if (w && !this.sel) { const k = +w.dataset.w; if (!this.wires[k].lock) { this.wires.splice(k, 1); this.msg = ''; this.render(); } return; }
      const p = e.target.closest('[data-p]'); if (!p) { this.sel = null; this.render(); return; }
      const id = p.dataset.p;
      if (!this.sel) { this.sel = id; this.render(); return; }
      if (this.sel !== id) { const a = this.sel, b = id; const i = this.wires.findIndex(x => (x.a === a && x.b === b) || (x.a === b && x.b === a)); if (i < 0) this.wires.push({ a, b }); this.msg = ''; }
      this.sel = null; this.render();
    };
    $$('.wopt').forEach(b => b.onclick = () => { if (this.solved) return; this.pick = +b.dataset.o; this.msg = ''; this.render(); });
    $('#wClear').onclick = () => { if (this.solved) return; this.wires = this.wires.filter(w => w.lock); this.sel = null; this.msg = ''; this.render(); };
    $('#wTest').onclick = () => this.test();
    const done = this.best.filter(Boolean).length;
    const last = this.lv === LEVELS.length - 1;
    foot(this.lv ? 'Back' : null, this.best[this.lv] ? 'This level: ' + stars(this.best[this.lv]) : `Levels done: ${done} of ${LEVELS.length}`, last ? 'Finish' : 'Next level', last ? done === LEVELS.length : (this.solved || !!this.best[this.lv]));
  },
  test() {
    if (this.solved) return; const L = LEVELS[this.lv], N = this.nets();
    let why = L.check(N);
    if (!why && L.choose) { if (this.pick < 0) why = 'The wiring is right. Now pick the rule the board should run.'; else if (this.pick !== L.choose.ok) why = 'The wiring is right, but the rule is not: ' + L.choose.why[this.pick]; }
    this.tries++;
    if (why) { this.msg = '✕ ' + why; this.render(); return; }
    const st = this.tries === 1 ? 3 : this.tries <= 3 ? 2 : 1; this.best[this.lv] = Math.max(this.best[this.lv] || 0, st);
    this.solved = true; this.max = Math.max(this.max, Math.min(LEVELS.length - 1, this.lv + 1));
    const ex = L.extra ? L.extra(N) : ''; this.msg = `✓ It works. ${stars(st)} ${ex ? '<small>' + ex + '</small>' : ''}`; this.render();
  },
  back() { if (this.fin) { this.fin = false; this.lv = 0; this.load(); return; } if (this.lv) { this.lv--; this.load(); } },
  next() {
    if (this.fin) { this.fin = false; hide(); return; }
    if (this.lv < LEVELS.length - 1) { this.lv++; this.load(); return; }
    const all = this.best.slice(0, LEVELS.length); if (all.filter(Boolean).length < LEVELS.length) return;
    const total = Math.floor(all.reduce((a, b) => a + b, 0) / LEVELS.length);
    if (cb.onResult) cb.onResult(total);
    steps(LEVELS.map(l => l.name), -1, this.max + 1, i => { this.lv = i; this.load(); });
    $('#mgB').innerHTML = `<div class="mres"><div class="kick">Wire It Up · complete</div><h3>Circuit Maker ${stars(total)}</h3><p>You wired an LED, a button and three Modulino chains to a UNO Q. That is the start of every IoT project in the lab: sensors in, logic on the board, actions out.</p><p class="mut">Level stars: ${all.map((s, i) => LEVELS[i].name + ' ' + '★'.repeat(s)).join(' · ')}</p></div>`;
    this.fin = true; foot('Play again', '', 'Close', true);
  }
};

/* =====================================================================
   EDGE AI TRAINER
   ===================================================================== */
const CLS = [['ped', 'Pedestrian'], ['stop', 'STOP sign'], ['car', 'Car'], ['clear', 'Clear road']];
const MODELS = { tiny: { n: 'Tiny', d: 'Quick to train, lower accuracy', base: 0.8, need: 6, cost: 1, mem: 0.2 }, small: { n: 'Small', d: 'A good balance', base: 0.9, need: 12, cost: 4, mem: 1 }, large: { n: 'Large', d: 'Most accurate, heavy to run', base: 0.955, need: 20, cost: 14, mem: 3 } };
const BOARDS = { unoq2: { n: 'UNO Q 2GB', img: 'photos/unoq2.jpg', ms: 26, mem: 2, d: 'Linux on a Qualcomm Dragonwing chip, CPU inference' }, unoq4: { n: 'UNO Q 4GB', img: 'photos/unoq4.jpg', ms: 22, mem: 4, d: 'More memory for bigger models' }, ventuno: { n: 'VENTUNO Q', img: 'photos/ventuno.jpg', ms: 3.2, mem: 16, d: 'Dragonwing IQ8 with a dedicated AI accelerator (NPU)' } };
const rnd = s => () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
function makeFrames(n, seed) {
  const r = rnd(seed), out = [];
  for (let i = 0; i < n; i++) out.push({ c: CLS[i % 4][0], dark: r() < 0.22, edge: r() < 0.2, x: 0.3 + r() * 0.4, s: 0.85 + r() * 0.35, hue: Math.floor(r() * 360), seed: Math.floor(r() * 1e6) });
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}
function drawFrame(cv, f) {
  const x = cv.getContext('2d'), W = cv.width, H = cv.height;
  const sky = x.createLinearGradient(0, 0, 0, H * 0.5); sky.addColorStop(0, '#9cc8e8'); sky.addColorStop(1, '#dfeef6'); x.fillStyle = sky; x.fillRect(0, 0, W, H);
  x.fillStyle = '#7fae6e'; x.fillRect(0, H * 0.48, W, H * 0.52);
  x.fillStyle = '#4a4f5c'; x.beginPath(); x.moveTo(W * 0.44, H * 0.48); x.lineTo(W * 0.56, H * 0.48); x.lineTo(W * 0.95, H); x.lineTo(W * 0.05, H); x.fill();
  x.strokeStyle = '#f4f1e6'; x.lineWidth = 3; x.setLineDash([12, 12]); x.beginPath(); x.moveTo(W * 0.5, H * 0.5); x.lineTo(W * 0.5, H); x.stroke(); x.setLineDash([]);
  const cx = (f.edge ? (f.x < 0.5 ? 0.04 : 0.96) : f.x) * W, by = H * 0.86, k = f.s * H / 200;
  if (f.c === 'ped') { x.fillStyle = `hsl(${f.hue},55%,45%)`; x.fillRect(cx - 9 * k, by - 62 * k, 18 * k, 34 * k); x.fillStyle = '#2b2b33'; x.fillRect(cx - 8 * k, by - 28 * k, 6 * k, 28 * k); x.fillRect(cx + 2 * k, by - 28 * k, 6 * k, 28 * k); x.fillStyle = '#e0b48c'; x.beginPath(); x.arc(cx, by - 72 * k, 10 * k, 0, 7); x.fill(); }
  if (f.c === 'stop') { x.fillStyle = '#8b8f99'; x.fillRect(cx - 2.5 * k, by - 70 * k, 5 * k, 70 * k); x.fillStyle = '#d62a2a'; x.beginPath(); for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; x.lineTo(cx + Math.cos(a) * 22 * k, by - 84 * k + Math.sin(a) * 22 * k); } x.fill(); x.fillStyle = '#fff'; x.font = `700 ${11 * k}px Barlow, Arial`; x.textAlign = 'center'; x.fillText('STOP', cx, by - 80 * k); }
  if (f.c === 'car') { x.fillStyle = `hsl(${f.hue},60%,45%)`; x.beginPath(); x.roundRect ? x.roundRect(cx - 40 * k, by - 34 * k, 80 * k, 26 * k, 6 * k) : x.rect(cx - 40 * k, by - 34 * k, 80 * k, 26 * k); x.fill(); x.fillRect(cx - 24 * k, by - 50 * k, 46 * k, 18 * k); x.fillStyle = '#bfe0f0'; x.fillRect(cx - 20 * k, by - 47 * k, 18 * k, 12 * k); x.fillRect(cx + 2 * k, by - 47 * k, 16 * k, 12 * k); x.fillStyle = '#16161a'; [-24, 24].forEach(o => { x.beginPath(); x.arc(cx + o * k, by - 8 * k, 9 * k, 0, 7); x.fill(); }); }
  if (f.c === 'clear') { x.fillStyle = '#f08a24'; for (const o of [-1, 1]) { const px = W * 0.5 + o * W * 0.36; x.beginPath(); x.moveTo(px - 7, by); x.lineTo(px + 7, by); x.lineTo(px, by - 22); x.fill(); } }
  if (f.dark) { x.fillStyle = 'rgba(4,8,26,.68)'; x.fillRect(0, 0, W, H); const g = x.createRadialGradient(W / 2, H, 10, W / 2, H, H * 0.9); g.addColorStop(0, 'rgba(255,240,200,.28)'); g.addColorStop(1, 'rgba(255,240,200,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
}
const AI = {
  title: 'Edge AI Trainer',
  st: 0, max: 0, frames: [], labels: [], i: 0, model: 'small', ep: 10, trained: null, board: '', live: null, raf: 0,
  start() { if (!this.frames.length) this.reset(); this.go(Math.min(this.st, this.max)); },
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; },
  reset() { this.frames = makeFrames(12, 1 + Math.floor(Math.random() * 1e6)); this.labels = []; this.i = 0; this.trained = null; this.board = ''; this.live = null; this.st = 0; this.max = 0; },
  go(s) { this.stop(); this.st = s; steps(['Label', 'Train', 'Deploy', 'Road test'], s, this.max, i => this.go(i)); [this.label, this.train, this.deploy, this.test][s].call(this); },
  back() { if (this.st) this.go(this.st - 1); },
  next() { if (this.st < 3) { this.max = Math.max(this.max, this.st + 1); this.go(this.st + 1); } else if (this.live && this.live.done) hide(); },
  quality() { return this.labels.filter((l, i) => l === this.frames[i].c).length / this.frames.length; },
  label() {
    const n = this.frames.length, done = this.labels.length >= n;
    $('#mgB').innerHTML = `<div class="agrid"><div class="aview"><canvas id="aCv" width="480" height="300"></canvas><div class="abtns" id="aBtns">${CLS.map(c => `<button class="btn btn-g" data-c="${c[0]}">${c[1]}</button>`).join('')}</div></div>
      <div class="aside"><div class="kick">Step 1 · Collect data</div><h3>Label what the camera sees</h3><p>A smart car's camera needs examples before it can learn. Tag each frame with what is in front of the car. Some frames are dark or cut off, just like real roads.</p>
      <div class="abar"><i style="width:${Math.min(n, this.labels.length) / n * 100}%"></i></div><p class="mut" id="aCount">${Math.min(n, this.labels.length)} of ${n} frames labelled</p><div id="aRes"></div></div></div>`;
    const cv = $('#aCv'), paint = () => { if (this.labels.length < n) drawFrame(cv, this.frames[this.labels.length]); else { const x = cv.getContext('2d'); x.fillStyle = '#0a1233'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#9FDDE0'; x.font = '300 30px Barlow, Arial'; x.textAlign = 'center'; x.fillText('Dataset ready', cv.width / 2, cv.height / 2); } };
    paint();
    const fin = () => { const q = this.quality(), c = Math.round(q * n); $('#aRes').innerHTML = `<div class="wmsg ${q >= 0.9 ? 'ok' : 'bad'}">${c} of ${n} labels are correct. ${q >= 0.9 ? 'Clean data: the model will learn the right thing.' : 'Wrong labels teach the model wrong answers. You can relabel, or train anyway and see what happens.'}</div><button class="btn btn-g" id="aRelabel" style="margin-top:10px">Relabel</button>`; $('#aRelabel').onclick = () => { this.labels = []; this.trained = null; this.label(); }; $('#aBtns').classList.add('off'); this.max = Math.max(this.max, 1); steps(['Label', 'Train', 'Deploy', 'Road test'], 0, this.max, i => this.go(i)); foot(null, '', 'Train a model', true); };
    $('#aBtns').onclick = e => { const b = e.target.closest('button'); if (!b || this.labels.length >= n) return; this.labels.push(b.dataset.c); this.trained = null; $('#aCount').textContent = this.labels.length + ' of ' + n + ' frames labelled'; $('.abar i').style.width = this.labels.length / n * 100 + '%'; paint(); if (this.labels.length >= n) fin(); };
    foot(null, '', 'Train a model', done); if (done) fin();
  },
  calc(m, e) {
    const M = MODELS[m], q = this.quality(), fit = 1 - Math.exp(-3 * e / M.need), over = Math.max(0, e - M.need * 1.6) * (m === 'large' ? 0.008 : 0.004);
    const val = clamp(M.base * fit * (0.55 + 0.45 * q) - over, 0.25, 0.99), tr = clamp(M.base * fit + 0.03 + over * 1.6, 0.25, 0.995);
    return { val, tr };
  },
  train() {
    $('#mgB').innerHTML = `<div class="agrid"><div class="aview"><canvas id="aCurve" width="480" height="300"></canvas></div>
      <div class="aside"><div class="kick">Step 2 · Train</div><h3>Pick a model and train it</h3>
      <div class="aopts" id="aModels">${Object.entries(MODELS).map(([k, m]) => `<button class="aopt ${this.model === k ? 'on' : ''}" data-m="${k}"><b>${m.n}</b><small>${m.d}</small></button>`).join('')}</div>
      <label class="arow">Training rounds (epochs) <b id="aEpV">${this.ep}</b></label><input type="range" id="aEp" min="1" max="40" value="${this.ep}">
      <p class="mut">Too few rounds and the model has not learned yet. Too many and it memorises your 12 frames instead of learning the road.</p>
      <button class="btn btn-p" id="aTrain">Train</button><div id="aOut"></div></div></div>`;
    const cv = $('#aCurve'), x = cv.getContext('2d'), W = cv.width, H = cv.height;
    const axes = () => { x.fillStyle = '#0a1233'; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = 1; for (let k = 0; k <= 4; k++) { const y = 20 + (H - 50) * k / 4; x.beginPath(); x.moveTo(40, y); x.lineTo(W - 14, y); x.stroke(); x.fillStyle = 'rgba(255,255,255,.5)'; x.font = '12px Barlow, Arial'; x.fillText(100 - k * 25 + '%', 6, y + 4); } x.fillText('epochs →', W - 70, H - 8); };
    const draw = (upto) => {
      axes(); const E = this.ep, px = e => 40 + (W - 54) * e / 40, py = v => 20 + (H - 50) * (1 - v);
      [['tr', '#7C8CF8', 'Training data'], ['val', '#3DDC84', 'New frames (what matters)']].forEach(([k, c, n], j) => { x.strokeStyle = c; x.lineWidth = 3; x.beginPath(); for (let e = 1; e <= Math.min(upto, E); e++) { const v = this.calc(this.model, e)[k]; e === 1 ? x.moveTo(px(e), py(v)) : x.lineTo(px(e), py(v)); } x.stroke(); x.fillStyle = c; x.fillRect(52, 26 + j * 18, 10, 10); x.fillStyle = '#fff'; x.font = '13px Barlow, Arial'; x.fillText(n, 68, 35 + j * 18); });
    };
    draw(this.trained ? 40 : 0);
    const out = () => { const r = this.trained; if (!r) { $('#aOut').innerHTML = ''; return; } const gap = r.tr - r.val; $('#aOut').innerHTML = `<div class="wmsg ${r.val >= 0.85 ? 'ok' : 'bad'}">Accuracy on new frames: <b>${Math.round(r.val * 100)}%</b>. ${gap > 0.12 ? 'Big gap to the training data: the model is memorising. Try fewer rounds.' : r.val < 0.7 ? 'Still learning: try more rounds, a bigger model or cleaner labels.' : 'Looks healthy.'}</div>`; };
    out();
    $('#aModels').onclick = e => { const b = e.target.closest('button'); if (!b) return; this.model = b.dataset.m; this.trained = null; $$('.aopt', $('#aModels')).forEach(o => o.classList.toggle('on', o === b)); draw(0); out(); foot('Back', '', 'Deploy', false); };
    $('#aEp').oninput = e => { this.ep = +e.target.value; $('#aEpV').textContent = this.ep; this.trained = null; draw(0); out(); foot('Back', '', 'Deploy', false); };
    $('#aTrain').onclick = () => {
      this.stop(); const t0 = performance.now(), dur = 900 + this.ep * 30;
      const tick = now => { const k = Math.min(1, (now - t0) / dur); draw(Math.max(1, Math.round(k * this.ep))); if (k < 1) this.raf = requestAnimationFrame(tick); else { this.trained = Object.assign({ model: this.model, ep: this.ep }, this.calc(this.model, this.ep)); this.max = Math.max(this.max, 2); steps(['Label', 'Train', 'Deploy', 'Road test'], 1, this.max, i => this.go(i)); out(); foot('Back', '', 'Deploy', true); } };
      this.raf = requestAnimationFrame(tick);
    };
    foot('Back', '', 'Deploy', !!this.trained);
  },
  lat(b) { return MODELS[this.trained.model].cost * BOARDS[b].ms; },
  fits(b) { return MODELS[this.trained.model].mem <= BOARDS[b].mem * 0.75; },
  deploy() {
    if (!this.trained) return this.go(1);
    const M = MODELS[this.trained.model];
    $('#mgB').innerHTML = `<div class="aside wide"><div class="kick">Step 3 · Deploy</div><h3>Choose the board that runs your ${M.n} model on the car</h3><p>The car sees about ten frames a second, so each answer has to come back in under <b>100 ms</b>. The model also has to fit in the board's memory next to Linux.</p>
      <div class="aboards">${Object.entries(BOARDS).map(([k, b]) => { const l = this.lat(k), f = this.fits(k); return `<button class="aboard ${this.board === k ? 'on' : ''} ${f ? '' : 'no'}" data-b="${k}" ${f ? '' : 'disabled'}><span class="im"><img src="${b.img}" alt=""></span><b>${b.n}</b><small>${b.d}</small><em class="${!f ? 'bad' : l <= 100 ? 'ok' : 'bad'}">${f ? Math.round(l) + ' ms per frame' : 'Model does not fit'}</em></button>`; }).join('')}</div>
      <p class="mut">Numbers are simplified for the game.</p></div>`;
    $('.aboards').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; this.board = b.dataset.b; this.live = null; $$('.aboard').forEach(o => o.classList.toggle('on', o === b)); this.max = Math.max(this.max, 3); steps(['Label', 'Train', 'Deploy', 'Road test'], 2, this.max, i => this.go(i)); foot('Back', '', 'Road test', true); };
    foot('Back', '', 'Road test', !!this.board);
  },
  test() {
    if (!this.board) return this.go(2);
    const lat = this.lat(this.board), keep = Math.min(1, 100 / lat), acc = this.trained.val, N = 20, frames = makeFrames(N, 7 + Math.floor(Math.random() * 1e5)), r = rnd(Math.floor(acc * 1e4) + N);
    const res = frames.map((f, i) => (i * keep) % 1 > keep - 1e-9 && keep < 1 ? 'skip' : (r() < acc ? 'ok' : 'bad'));
    /* evenly skip frames when the board is too slow */
    if (keep < 1) { let a = 0; for (let i = 0; i < N; i++) { a += keep; if (a >= 1) { a -= 1; if (res[i] === 'skip') res[i] = r() < acc ? 'ok' : 'bad'; } else res[i] = 'skip'; } }
    this.live = { i: 0, res, done: false };
    $('#mgB').innerHTML = `<div class="agrid"><div class="aview"><canvas id="aLive" width="480" height="300"></canvas><div class="astrip" id="aStrip">${res.map(() => '<i></i>').join('')}</div></div>
      <div class="aside"><div class="kick">Step 4 · Road test</div><h3>${MODELS[this.trained.model].n} model on ${BOARDS[this.board].n}</h3><p>Twenty frames from a new drive. Every frame the car misses or gets wrong is a moment it is driving blind.</p><div id="aFin"></div></div></div>`;
    const cv = $('#aLive'), x = cv.getContext('2d'), cells = $$('#aStrip i');
    let t0 = performance.now();
    const tick = now => {
      const L = this.live; if (!L) return; const i = Math.min(N - 1, Math.floor((now - t0) / 420));
      if (i !== L.shown) { L.shown = i; drawFrame(cv, frames[i]); const v = res[i], c = frames[i].c, name = CLS.find(q => q[0] === c)[1], wrong = CLS.filter(q => q[0] !== c)[i % 3][1];
        x.fillStyle = v === 'ok' ? 'rgba(61,220,132,.9)' : v === 'bad' ? 'rgba(255,70,85,.9)' : 'rgba(242,169,59,.9)'; x.fillRect(0, 0, cv.width, 34); x.fillStyle = '#0B1640'; x.font = '600 17px Barlow, Arial'; x.textAlign = 'left';
        x.fillText(v === 'ok' ? '✓ ' + name : v === 'bad' ? '✕ Saw "' + wrong + '", it was ' + name : '… Frame skipped: still thinking about the last one', 12, 23);
        for (let k = 0; k <= i; k++) cells[k].className = res[k]; }
      if ((now - t0) / 420 < N) { this.raf = requestAnimationFrame(tick); return; }
      L.done = true; const ok = res.filter(v => v === 'ok').length, pct = ok / N, s = lat > 100 ? 1 : pct >= 0.9 ? 3 : pct >= 0.75 ? 2 : 1;
      const tip = lat > 100 ? 'The board was too slow for this model, so the car missed frames. Try a lighter model or a board with an AI accelerator.' : pct < 0.75 ? 'Fast enough, but not accurate. Better labels, a bigger model or the right number of rounds will help.' : pct < 0.9 ? 'A safe car needs 90% or more. A bigger model on a faster board can get there.' : 'Fast and accurate: this is edge AI working on the device, with no cloud needed.';
      $('#aFin').innerHTML = `<div class="wmsg ${s === 3 ? 'ok' : 'bad'}">${ok} of ${N} frames right (${Math.round(pct * 100)}%). ${stars(s)}<small>${tip}</small></div><button class="btn btn-g" id="aAgain" style="margin-top:10px">Start over with new frames</button>`;
      $('#aAgain').onclick = () => { this.reset(); this.go(0); };
      if (cb.onResult) cb.onResult(s); foot('Back', '', 'Close', true);
    };
    this.raf = requestAnimationFrame(tick); foot('Back', '', 'Close', false);
  }
};

window.MiniGames = { open(id, callbacks) { show(id === 'wire' ? Wire : AI, callbacks); } };
if (/[?&]debug\b/.test(location.search)) Object.assign(window.MiniGames, { _wire: Wire, _ai: AI }); /* play.html?debug only */

/* =====================================================================
   LAB OS: the computer desktop
   ===================================================================== */
const PHOTOS = [['renders/2_lab_aerial.jpg', 'The Innovation Lab from above (design visualisation)'], ['renders/7_display_wall.jpg', 'Brand display wall (design visualisation)'], ['renders/10_group_tables.jpg', 'Petal table clusters (design visualisation)'], ['renders/6_tools_wall.jpg', 'Tools wall and 3D printers (design visualisation)'], ['photos-hanoi/hn6.jpg', 'Design reference: the lab at Swinburne Innovation Centre Hanoi'], ['photos-hanoi/hn1.jpg', 'Design reference: Hanoi display wall and tools wall'], ['photos-hanoi/hn2.jpg', 'Design reference: Hanoi Qualcomm alcove'], ['photos-hanoi/hn7.jpg', 'Design reference: Hanoi circuit wall']];
let os = null, clockT = 0;
function osRender() {
  const b = os.best ? os.best() : {};
  const app = (id, name, sub, ic, st) => `<button class="os-app" data-a="${id}"><span class="os-ic">${ic}</span><b>${name}</b><small>${sub}</small>${st !== undefined ? `<em>${st ? stars(st) : 'Not played'}</em>` : ''}</button>`;
  $('#osDesk').innerHTML = `<div class="os-hi"><div class="kick">Welcome, visitor</div><h2>What would you like to <b>build</b>?</h2></div><div class="os-apps">
    ${app('wire', 'Wire It Up', 'Circuits and Modulinos · IoT', '<img src="photos/m_btn.jpg" alt="">', b.wire)}
    ${app('ai', 'Edge AI Trainer', 'Label, train, deploy · AI', '<img src="photos/ventuno.jpg" alt="">', b.ai)}
    ${app('car', 'Smart Car Workbench', 'Build and road-test a car', '<img src="photos/m_motor.jpg" alt="">', b.car)}
    ${app('race', 'Model Match', 'Pick the right AI computer', '<img src="renders/pc_gx10.jpg" alt="">', b.race)}
    ${app('about', 'About this computer', os.machine || 'Specs and uses', '<img src="renders/pc_workstation.jpg" alt="">')}
    ${app('photos', 'Lab photos', 'Renders and the Hanoi reference', '<img src="renders/2_lab_aerial.jpg" alt="">')}
  </div>`;
}
function osClose() { $('#os').classList.add('hide'); clearInterval(clockT); const o = os; os = null; if (o && o.onClose) o.onClose(); }
function osPhotos() {
  let i = 0; const W = $('#osWin'); W.classList.remove('hide'); $('#osWT').textContent = 'Lab photos';
  const draw = () => { $('#osWB').innerHTML = `<img src="${PHOTOS[i][0]}" alt=""><div class="os-cap"><button id="osP">‹</button><span>${i + 1} / ${PHOTOS.length} · ${PHOTOS[i][1]}</span><button id="osN">›</button></div>`; $('#osP').onclick = () => { i = (i + PHOTOS.length - 1) % PHOTOS.length; draw(); }; $('#osN').onclick = () => { i = (i + 1) % PHOTOS.length; draw(); }; };
  draw();
}
$('#osWX').onclick = () => $('#osWin').classList.add('hide');
$('#osX').onclick = osClose;
$('#osDesk').onclick = e => {
  const a = e.target.closest('[data-a]'); if (!a || !os) return; const id = a.dataset.a;
  if (id === 'photos') return osPhotos();
  const o = os; o.onApp(id, () => { if (os) osRender(); });
};
window.LabOS = {
  open(opts) {
    os = opts || {}; $('.os-bar span').textContent = os.machine ? os.machine + ' · Qualcomm × Arduino Innovation Lab' : 'Qualcomm × Arduino Innovation Lab'; $('#os').classList.remove('hide'); $('#osWin').classList.add('hide'); osRender();
    const tick = () => { const d = new Date(); $('#osClock').textContent = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }); }; tick(); clearInterval(clockT); clockT = setInterval(tick, 15000);
  },
  close: osClose
};
})();

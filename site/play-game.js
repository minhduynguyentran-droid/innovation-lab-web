/*! Qualcomm × Arduino Innovation Lab website and simulator. Designed and built by Duy Nguyen (Daniel), Industry Liaison Officer, Swinburne Vietnam, Ho Chi Minh City, 2026. */
/* Smart Car Workbench: build a car from real lab hardware, then road-test it.
   Part names, photos and descriptions follow data.js; the electrical limits below are game rules. */
(function () {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---------- parts ---------- */
const LASER_SVG = '<svg viewBox="0 0 64 64" fill="none" stroke="#13246B" stroke-width="3" stroke-linecap="round"><rect x="8" y="22" width="48" height="26" rx="5"/><path d="M32 8v22M24 16l8 8 8-8" stroke="#19A7AC"/><path d="M14 48h36"/></svg>';
const CHASSIS = {
  fdm:   { n: '3D-printed frame', sub: 'FDM · Elegoo Centauri Carbon 2', img: 'photos/fdm.jpg', speed: 6, tough: 8, color: '#19A7AC', d: 'Strong and quick to print. Survives bumps.' },
  resin: { n: 'Fine-detail frame', sub: 'Resin · Elegoo Saturn 4 Ultra 16K', img: 'photos/resin.jpg', speed: 8, tough: 4, color: '#7C8CF8', d: 'Light and precise, but brittle on rough ground.' },
  laser: { n: 'Laser-cut acrylic frame', sub: 'Laser cutter on the tools wall', svg: LASER_SVG, speed: 7, tough: 6, color: '#E0607E', d: 'Flat, rigid and fast to make.' }
};
const BRAINS = {
  ventuno: { n: 'VENTUNO Q', sub: 'Dragonwing IQ8 + STM32H5', img: 'photos/ventuno.jpg', tex: 'tex/ventuno.jpg', ai: 10, ctl: 7, cpu: 10, wifi: 1, pw: 'psu65', d: 'Most powerful edge AI board in the lab. Needs the 65 W supply.' },
  unoq4:   { n: 'UNO Q 4GB', sub: 'Linux + microcontroller', img: 'photos/unoq4.jpg', tex: 'tex/unoq4.jpg', ai: 6, ctl: 8, cpu: 7, wifi: 1, pw: 'psu45', usb1: 1, d: 'Dual-brain board. One USB-C port for power and peripherals.' },
  unoq2:   { n: 'UNO Q 2GB', sub: 'Linux + microcontroller', img: 'photos/unoq2.jpg', tex: 'tex/unoq2.jpg', ai: 4, ctl: 8, cpu: 5, wifi: 1, pw: 'psu45', usb1: 1, d: 'Lighter dual-brain board for small vision tasks.' },
  r4wifi:  { n: 'UNO R4 WiFi', sub: 'Microcontroller, Wi-Fi', img: 'photos/r4wifi.jpg', tex: 'tex/r4wifi.jpg', ai: 0, ctl: 7, cpu: 4, wifi: 1, pw: 'any', d: 'Reliable real-time control with Wi-Fi. No vision AI.' },
  nanoesp: { n: 'Nano ESP32', sub: 'Compact, Wi-Fi', img: 'photos/nanoesp.jpg', tex: 'tex/nanoesp.jpg', ai: 0, ctl: 6, cpu: 3, wifi: 1, pw: 'any', d: 'Small and wireless. Very little compute.' },
  r3:      { n: 'UNO Rev3', sub: 'Classic Arduino', img: 'photos/r3.jpg', tex: 'tex/r3.jpg', ai: 0, ctl: 5, cpu: 2, wifi: 0, pw: 'any', d: 'The classic reference board. Basic and dependable.' }
};
const POWER = {
  psu45: { n: 'USB-C Power Supply 45 W', sub: 'For UNO Q', img: 'photos/psu45.jpg', tex: 'tex/psu.jpg', d: 'Enough current for a UNO Q with a hub and camera.' },
  psu65: { n: 'USB-C Power Supply 65 W', sub: 'For VENTUNO Q', img: 'photos/psu65.jpg', tex: 'tex/psu.jpg', d: 'Stable power for heavy NPU work. Works with every board.' },
  cable: { n: 'USB-C Cable (24 pin)', sub: 'Data and power', img: 'photos/cable.jpg', tex: null, d: 'Fine for classic boards. Too weak for the Q boards.' }
};
const MODS = {
  m_dist:  { n: 'Modulino Distance', kind: 'q', img: 'photos/m_dist.jpg', tex: 'tex/m_dist.jpg', g: ['obst'], d: 'Time-of-flight sensor: sees obstacles ahead.' },
  m_light: { n: 'Modulino Light', kind: 'q', img: 'photos/m_light.jpg', tex: 'tex/m_light.jpg', g: ['lane', 'dark'], d: 'Reads light and colour: lane lines and dark tunnels.' },
  m_move:  { n: 'Modulino Movement', kind: 'q', img: 'photos/m_move.jpg', tex: 'tex/m_move.jpg', g: ['imu'], d: 'IMU: feels bumps, tilt and rotation.' },
  m_buzz:  { n: 'Modulino Buzzer', kind: 'q', img: 'photos/m_buzz.jpg', tex: 'tex/m_buzz.jpg', g: ['horn'], d: 'A horn to warn pedestrians.' },
  m_px:    { n: 'Modulino Pixels', kind: 'q', img: 'photos/m_px.jpg', tex: 'tex/m_px.jpg', g: ['lamps'], d: 'RGB LEDs for headlights and indicators.' },
  m_hub:   { n: 'Modulino Hub', kind: 'h', img: 'photos/m_hub.jpg', tex: 'tex/m_hub.jpg', g: ['qhub'], d: 'Splits one Qwiic port into several branches.' },
  cam:     { n: 'Arduino USB Camera', kind: 'u', img: 'photos/cam.jpg', tex: null, g: ['vision'], d: 'Autofocus camera for lanes, signs and people. Needs a Linux board.' },
  hub:     { n: 'USB-C Hub (8 in 1)', kind: 'h', img: 'photos/hub.jpg', tex: 'tex/hub.jpg', g: ['uhub'], d: 'Turns one USB-C port into USB, power and more.' }
};
const MOTOR = { n: 'Modulino Motors', img: 'photos/m_motor.jpg', tex: 'tex/m_motor.jpg' };
const MAX_SLOTS = 5, QWIIC_LIMIT = 3;

/* software behaviours: cost = compute points, need() returns true when the hardware supports it */
const BEH = {
  lane:   { n: 'Hold the lane', cost: 2, d: 'Steer along the lane markings.', need: 'a camera or Modulino Light', ok: c => c.has('lane') || c.has('vision') },
  stop:   { n: 'Emergency stop', cost: 1, d: 'Brake when something blocks the way.', need: 'a camera or Modulino Distance', ok: c => c.has('obst') || c.has('vision') },
  avoid:  { n: 'Steer around obstacles', cost: 2, d: 'Swerve past a blockage without stopping.', need: 'a sensor and control 6 or more', ok: c => (c.has('obst') || c.has('vision')) && c.ctl >= 6 },
  sign:   { n: 'Read road signs', cost: 3, d: 'Recognise a STOP sign with on-board AI.', need: 'a camera and AI 6 or more', ok: c => c.has('vision') && c.ai >= 6 },
  ped:    { n: 'Spot pedestrians', cost: 2, d: 'Stop for people at the crossing.', need: 'a camera or Modulino Distance', ok: c => c.has('vision') || c.has('obst') },
  horn:   { n: 'Sound the horn', cost: 1, d: 'Warn pedestrians. Bonus for a clean run.', need: 'Modulino Buzzer', ok: c => c.has('horn') },
  lamps:  { n: 'Auto headlights', cost: 1, d: 'Switch lights on in the tunnel.', need: 'Modulino Pixels and a light sensor or camera', ok: c => c.has('lamps') && (c.has('dark') || c.has('vision')) },
  stable: { n: 'Bump stabiliser', cost: 1, d: 'Ease off over rough ground.', need: 'Modulino Movement', ok: c => c.has('imu') },
  remote: { n: 'Wi-Fi rescue', cost: 1, d: 'Take over remotely after one failure.', need: 'a board with Wi-Fi', ok: c => c.wifi }
};
const STEPS = ['Chassis', 'Brain', 'Power', 'Sensors', 'Software', 'Test run'];

/* ---------- state ---------- */
const B = { chassis: null, brain: null, power: null, mods: [], beh: [] };
let step = 0, maxStep = 0, cb = null, run = null, raf = 0, appear = {}, lastRes = null;
const imgs = {};
const getImg = src => { if (!src) return null; if (!imgs[src]) { const i = new Image(); i.src = src; imgs[src] = i; } return imgs[src]; };
let warmed = false; const warm = () => { if (warmed) return; warmed = true; Object.values(BRAINS).concat(Object.values(MODS), Object.values(POWER), [MOTOR]).forEach(p => { getImg(p.tex); getImg(p.img); }); }; /* part photos load when the garage first opens, not with the lab */

/* capabilities of the current build */
function caps() {
  const br = BRAINS[B.brain], c = new Set(); B.mods.forEach(m => MODS[m].g.forEach(x => c.add(x)));
  const o = { has: k => c.has(k), ai: br ? br.ai : 0, ctl: br ? br.ctl : 0, wifi: br ? br.wifi : 0, cpu: br ? br.cpu : 0 };
  return o;
}
function validate() {
  const out = [], br = BRAINS[B.brain]; let blocking = false;
  const add = (t, m) => { out.push({ t, m }); if (t === 'bad') blocking = true; };
  if (!B.chassis) add('tip', 'Pick a chassis to start.'); else add('ok', CHASSIS[B.chassis].n + ' chosen');
  if (!br) add('tip', 'Pick a brain board.'); else add('ok', br.n + ' as the brain');
  if (br) {
    if (!B.power) add('tip', 'Pick a power supply.');
    else if (br.pw === 'psu65' && B.power !== 'psu65') add('bad', 'Brownout: the VENTUNO Q needs the 65 W supply.');
    else if (br.pw === 'psu45' && B.power === 'cable') add('bad', 'Brownout: a UNO Q needs a 45 W or 65 W supply, not a plain cable.');
    else add('ok', 'Power matches the board');
  }
  const q = B.mods.filter(m => MODS[m].kind === 'q').length + 1;
  if (B.mods.includes('m_hub')) add('ok', 'Qwiic chain: ' + q + ' modules, split by the Modulino Hub');
  else if (q > QWIIC_LIMIT) add('bad', 'Qwiic chain too long (' + q + ' modules). Add a Modulino Hub or drop one.');
  else add('ok', 'Qwiic chain: ' + q + ' of ' + QWIIC_LIMIT + ' modules (motors count as one)');
  if (B.mods.includes('cam')) {
    if (br && br.ai < 4) add('bad', 'The camera needs a Linux board (UNO Q or VENTUNO Q).');
    else if (br && br.usb1 && !B.mods.includes('hub')) add('bad', 'The UNO Q has one USB-C port, shared by power and camera. Add the USB-C Hub.');
    else if (br) add('ok', 'Camera connected');
  }
  if (B.mods.length > MAX_SLOTS) add('bad', 'Too many parts: the frame has ' + MAX_SLOTS + ' slots.');
  return { list: out, blocking };
}
const spent = () => B.beh.reduce((a, k) => a + BEH[k].cost, 0);

/* ---------- derived stats ---------- */
function stats() {
  const br = BRAINS[B.brain], ch = CHASSIS[B.chassis], c = caps();
  const sense = B.mods.reduce((a, m) => a + (m === 'cam' ? 4 : MODS[m].kind === 'q' ? 1.5 : 0), 0);
  return [['Speed', ch && br ? (ch.speed + br.ctl) / 2 : 0], ['Control', br ? br.ctl : 0], ['AI', br ? br.ai : 0], ['Tough', ch ? ch.tough : 0], ['Sensing', clamp(sense * 1.2, 0, 10)], ['Compute', br ? br.cpu : 0]];
}

/* ---------- car drawing (top view) ---------- */
const SLOT = { cam: [90, -2], m_dist: [118, 30], m_light: [118, -34], m_px: [100, -58], m_move: [-36, 44], m_buzz: [-92, -34], m_hub: [-92, 30], hub: [-40, -48] };
function rr(x, X, Y, W, H, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); }
function drawPart(x, id, p, X, Y, w, h, t) {
  const age = appear[id] ? clamp((t - appear[id]) / 380, 0, 1) : 1, e = 1 - Math.pow(1 - age, 3);
  x.save(); x.translate(X, Y); const s = 1 + (1 - e) * 0.9; x.scale(s, s); x.globalAlpha = e;
  rr(x, -w / 2, -h / 2, w, h, 6); x.save(); x.clip(); const im = getImg(p.tex || p.img);
  if (im && im.complete && im.naturalWidth) { x.fillStyle = '#fff'; x.fillRect(-w / 2, -h / 2, w, h); const r = Math.min(w / im.naturalWidth, h / im.naturalHeight); const iw = im.naturalWidth * r, ih = im.naturalHeight * r; x.drawImage(im, -iw / 2, -ih / 2, iw, ih); } else { x.fillStyle = '#19A7AC'; x.fillRect(-w / 2, -h / 2, w, h); }
  x.restore(); x.strokeStyle = 'rgba(11,22,64,.7)'; x.lineWidth = 1.5; rr(x, -w / 2, -h / 2, w, h, 6); x.stroke(); x.restore();
}
function drawCar(x, cx, cy, sc, rot, t, opt) {
  opt = opt || {}; x.save(); x.translate(cx, cy); x.rotate(rot); x.scale(sc, sc);
  const ch = CHASSIS[B.chassis]; const col = ch ? ch.color : '#5B6685';
  x.fillStyle = 'rgba(0,0,0,.25)'; rr(x, -138, -80, 290, 168, 30); x.fill();
  x.fillStyle = '#12151f'; [[-88, -88], [82, -88], [-88, 70], [82, 70]].forEach(([a, b]) => { rr(x, a, b, 56, 20, 7); x.fill(); });
  x.fillStyle = col; rr(x, -140, -74, 286, 148, 28); x.fill(); x.fillStyle = 'rgba(255,255,255,.14)'; rr(x, -128, -62, 262, 52, 22); x.fill();
  x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 2; rr(x, -140, -74, 286, 148, 28); x.stroke();
  if (!ch) { x.fillStyle = 'rgba(255,255,255,.7)'; x.font = '600 20px Barlow'; x.textAlign = 'center'; x.fillText('Choose a chassis', 0, 6); }
  if (ch) { drawPart(x, 'motor', MOTOR, -64, 40, 46, 30, t); if (B.brain) drawPart(x, 'b' + B.brain, BRAINS[B.brain], 4, 0, 104, 82, t); if (B.power && !opt.run) drawPart(x, 'p' + B.power, POWER[B.power], -78, -6, 38, 38, t);
    B.mods.forEach(m => { const s = SLOT[m]; if (s) drawPart(x, m, MODS[m], s[0], s[1], m === 'cam' ? 42 : 40, m === 'cam' ? 42 : 30, t); }); }
  if (opt.lamps) { x.fillStyle = 'rgba(255,240,170,.85)'; [-34, 34].forEach(y => { x.beginPath(); x.moveTo(146, y); x.lineTo(236, y - 26); x.lineTo(236, y + 26); x.closePath(); x.globalAlpha = .35; x.fill(); x.globalAlpha = 1; }); }
  x.restore();
}
const pv = $('#carcv'), px = pv.getContext('2d');
function previewLoop() {
  const t = performance.now(); const W = pv.width, H = pv.height; px.clearRect(0, 0, W, H);
  px.strokeStyle = 'rgba(159,221,224,.07)'; px.lineWidth = 1; for (let i = 0; i < W; i += 32) { px.beginPath(); px.moveTo(i, 0); px.lineTo(i, H); px.stroke(); } for (let j = 0; j < H; j += 32) { px.beginPath(); px.moveTo(0, j); px.lineTo(W, j); px.stroke(); }
  drawCar(px, W / 2 - 4, H / 2 + 4, 1.4 + Math.sin(t / 1400) * 0.012, 0, t);
  if (run) runFrame(t);
  raf = requestAnimationFrame(previewLoop);
}

/* ---------- build UI ---------- */
const L = $('#gleft');
const partCard = (id, p, kind, on, tag) => `<button class="part ${on ? 'on' : ''}" data-id="${id}" data-k="${kind}">${tag ? `<span class="tag">${tag}</span>` : ''}<span class="chk">✓</span><div class="im">${p.img ? `<img src="${p.img}" alt="">` : p.svg}</div><div class="tx"><b>${p.n}</b><span>${p.sub ? p.sub + '<br>' : ''}${p.d}</span></div></button>`;
function render() {
  $$('#gsteps button').forEach((b, i) => { b.classList.toggle('on', i === step); b.classList.toggle('ok', i < step); b.disabled = i > maxStep; b.style.opacity = i > maxStep ? .4 : 1; });
  const V = validate(); let h = '', mid = '';
  if (step === 0) h = `<h3>Choose a <b>chassis</b></h3><p>Every frame in the lab starts on a printer or the laser cutter. It sets how fast and how tough your car is.</p><div class="parts">${Object.entries(CHASSIS).map(([k, p]) => partCard(k, p, 'chassis', B.chassis === k)).join('')}</div>`;
  else if (step === 1) h = `<h3>Pick the <b>brain</b></h3><p>Boards with Linux can run vision AI. Classic boards give fast, simple control. Compute points limit how much software you can run later.</p><div class="parts">${Object.entries(BRAINS).map(([k, p]) => partCard(k, p, 'brain', B.brain === k, p.ai >= 6 ? 'AI ' + p.ai : '')).join('')}</div>`;
  else if (step === 2) h = `<h3>Match the <b>power</b></h3><p>Q boards draw more current than classic boards. A weak supply causes a brownout in the middle of a run.</p><div class="parts">${Object.entries(POWER).map(([k, p]) => partCard(k, p, 'power', B.power === k)).join('')}</div>`;
  else if (step === 3) h = `<h3>Add <b>sensors and modules</b></h3><p>Choose up to ${MAX_SLOTS}. Modulinos plug into one Qwiic chain. The camera needs a Linux board, and the UNO Q needs the USB-C Hub to power it.</p><div class="budget">${Array.from({ length: MAX_SLOTS }, (_, i) => `<i class="${i < B.mods.length ? 'f' : ''}"></i>`).join('')}</div><div class="parts">${Object.entries(MODS).map(([k, p]) => partCard(k, p, 'mod', B.mods.includes(k), p.kind === 'q' ? 'Qwiic' : p.kind === 'u' ? 'USB' : 'Hub')).join('')}</div>`;
  else if (step === 4) {
    const c = caps(), used = spent(), cap = c.cpu;
    h = `<h3>Write the <b>software</b></h3><p>Switch on behaviours your hardware can support. Each costs compute points, and your board has ${cap}.</p><div class="budget">${Array.from({ length: cap }, (_, i) => `<i class="${i < used ? (used > cap ? 'o' : 'f') : ''}"></i>`).join('')}</div><div class="beh">${Object.entries(BEH).map(([k, b]) => { const ok = b.ok(c); return `<button class="bh ${B.beh.includes(k) ? 'on' : ''} ${ok ? '' : 'lock'}" data-id="${k}"><div><b>${b.n}</b><span>${ok ? b.d : 'Needs ' + b.need}</span></div><em>${b.cost} pt${b.cost > 1 ? 's' : ''}</em></button>`; }).join('')}</div>`;
    mid = used + ' of ' + cap + ' compute points used';
  } else h = runPanel();
  L.innerHTML = h; $('.gbox').classList.toggle('testing', step === 5); $('.gbox').classList.toggle('finished', !!(run && run.done));
  /* right panel */
  $('#gstats').innerHTML = stats().map(([n, v]) => `<div class="st"><span>${n}</span><u><i style="width:${v * 10}%"></i></u><span style="text-align:right">${Math.round(v)}</span></div>`).join('');
  $('#gchecks').innerHTML = V.list.map(c => `<div class="${c.t}">${c.m}</div>`).join('');
  /* footer */
  const back = $('#gback'), next = $('#gnext'); back.disabled = step === 0 || (step === 5 && run && !run.done); back.style.visibility = step === 0 ? 'hidden' : 'visible';
  const need = stepOk(step, V); next.classList.toggle('hide', step === 5); next.disabled = !need.ok; next.textContent = step === 4 ? 'Start the test run' : 'Next';
  $('#gmid').textContent = need.ok ? mid : need.why;
}
function stepOk(s, V) {
  if (s === 0) return { ok: !!B.chassis, why: 'Choose a chassis to continue' };
  if (s === 1) return { ok: !!B.brain, why: 'Choose a brain board to continue' };
  if (s === 2) { const bad = V.list.some(c => c.t === 'bad' && /Brownout/.test(c.m)); return { ok: !!B.power && !bad, why: bad ? 'Fix the power mismatch to continue' : 'Choose a power supply to continue' }; }
  if (s === 3) { const bad = V.list.some(c => c.t === 'bad'); return { ok: !bad, why: 'Fix the red items on the right to continue' }; }
  if (s === 4) { const over = spent() > caps().cpu; return { ok: !over, why: 'Over budget: switch off a behaviour' }; }
  return { ok: true, why: '' };
}
function go(n) { step = clamp(n, 0, 5); maxStep = Math.max(maxStep, step); if (step !== 5) stopRun(); else if (!run) { startRun(); return; } render(); L.scrollTop = 0; }
L.addEventListener('click', e => {
  const part = e.target.closest('.part'), bh = e.target.closest('.bh'); if (run && !run.done && step === 5 && !e.target.dataset.a) return;
  if (part) {
    const id = part.dataset.id, k = part.dataset.k;
    if (k === 'chassis') { B.chassis = id; appear.chassis = 0; }
    else if (k === 'brain') { B.brain = id; appear['b' + id] = performance.now(); B.beh = B.beh.filter(x => BEH[x].ok(caps())); }
    else if (k === 'power') { B.power = id; appear['p' + id] = performance.now(); }
    else if (k === 'mod') { const i = B.mods.indexOf(id); if (i >= 0) B.mods.splice(i, 1); else if (B.mods.length < MAX_SLOTS) { B.mods.push(id); appear[id] = performance.now(); } B.beh = B.beh.filter(x => BEH[x].ok(caps())); }
    render();
  } else if (bh) {
    const id = bh.dataset.id, i = B.beh.indexOf(id); if (i >= 0) B.beh.splice(i, 1); else B.beh.push(id); render();
  } else if (e.target.dataset.a) {
    const a = e.target.dataset.a; if (a === 'again') startRun(); else if (a === 'rebuild') go(0); else if (a === 'exit') close(); else if (a === 'ff') { run.ff = !run.ff; e.target.textContent = run.ff ? 'Normal speed' : 'Fast forward'; }
  }
});
$('#gsteps').innerHTML = STEPS.map((s, i) => `<button data-i="${i}">${i + 1}. ${s}</button>`).join('');
$('#gsteps').onclick = e => { const b = e.target.closest('button'); if (b && +b.dataset.i <= maxStep) go(+b.dataset.i); };
$('#gback').onclick = () => go(step - 1);
$('#gnext').onclick = () => { if (step === 4) { go(5); startRun(); } else go(step + 1); };
$('#gx').onclick = () => close();
addEventListener('keydown', e => { if (!$('#game').classList.contains('hide') && e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true); /* Esc closes the workbench only, never also the pause menu */

/* ---------- the test run ---------- */
const PTS = [[400, 440], [640, 440], [742, 340], [712, 190], [570, 84], [380, 70], [232, 104], [108, 196], [92, 330], [190, 430]];
function catmull(p0, p1, p2, p3, t) { const t2 = t * t, t3 = t2 * t; return [0, 1].map(i => 0.5 * ((2 * p1[i]) + (-p0[i] + p2[i]) * t + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 + (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3)); }
const TRACK = (() => { const pts = [], n = PTS.length; for (let i = 0; i < n; i++) for (let k = 0; k < 24; k++) pts.push(catmull(PTS[(i - 1 + n) % n], PTS[i], PTS[(i + 1) % n], PTS[(i + 2) % n], k / 24)); const cum = [0]; for (let i = 1; i <= pts.length; i++) { const a = pts[i - 1], b = pts[i % pts.length]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); } return { pts, cum, len: cum[cum.length - 1] }; })();
function at(f) { f = ((f % 1) + 1) % 1; const d = f * TRACK.len; let lo = 0, hi = TRACK.cum.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (TRACK.cum[m] <= d) lo = m; else hi = m; } const a = TRACK.pts[lo % TRACK.pts.length], b = TRACK.pts[(lo + 1) % TRACK.pts.length]; const u = (d - TRACK.cum[lo]) / Math.max(1e-6, TRACK.cum[lo + 1] - TRACK.cum[lo]); return { x: a[0] + (b[0] - a[0]) * u, y: a[1] + (b[1] - a[1]) * u, a: Math.atan2(b[1] - a[1], b[0] - a[0]) }; }
const EVENTS = [
  { id: 'corner', f: 0.11, n: 'Tight corner', icon: '↩' }, { id: 'cone', f: 0.27, n: 'Obstacle in the lane', icon: '▲' }, { id: 'sign', f: 0.42, n: 'STOP sign', icon: '⛔' },
  { id: 'tunnel', f: 0.55, n: 'Dark tunnel', icon: '◐' }, { id: 'ped', f: 0.70, n: 'Pedestrian crossing', icon: '🚶' }, { id: 'bump', f: 0.85, n: 'Rough ground', icon: '≋' }
];
function resolve() {
  const c = caps(), has = k => B.beh.includes(k), ch = CHASSIS[B.chassis], res = [];
  let rescue = has('remote') && c.wifi;
  const out = (e, kind, msg, delay, pen) => { if (kind === 'hard' && rescue) { rescue = false; res.push({ e, kind: 'soft', msg: msg + ' Wi-Fi rescue took over.', delay: 1.6, pen: 3 }); } else res.push({ e, kind, msg, delay, pen }); };
  EVENTS.forEach(e => {
    if (e.id === 'corner') has('lane') ? out(e, 'ok', 'Held the lane through the corner.', 0, 0) : out(e, 'hard', 'Drifted off the lane at the corner.', 1.6, 4);
    if (e.id === 'cone') has('avoid') ? out(e, 'ok', 'Swerved cleanly around the obstacle.', 0, 0) : has('stop') ? out(e, 'soft', 'Stopped for the obstacle, then crept past.', 1.2, 1.5) : out(e, 'hard', 'Hit the obstacle.', 1.6, 4);
    if (e.id === 'sign') has('sign') ? out(e, 'ok', 'Read the STOP sign and stopped correctly.', 0.9, 0) : out(e, 'hard', 'Ran the STOP sign.', 1.6, 4);
    if (e.id === 'tunnel') has('lamps') ? out(e, 'ok', 'Headlights came on in the tunnel.', 0, 0) : out(e, 'soft', 'Crept through the dark tunnel without lights.', 1.4, 2);
    if (e.id === 'ped') { if (has('ped')) out(e, 'ok', has('horn') ? 'Stopped for the pedestrian and sounded the horn.' : 'Stopped for the pedestrian.', 1.0, 0); else out(e, 'hard', 'Did not see the pedestrian.', 1.6, 4); }
    if (e.id === 'bump') has('stable') ? out(e, 'ok', 'Stabiliser smoothed the rough ground.', 0, 0) : ch.tough >= 6 ? out(e, 'soft', 'Bounced over the rough ground.', 0.8, 1.5) : out(e, 'hard', 'The ' + ch.n.toLowerCase() + ' cracked on the rough ground.', 1.6, 4);
  });
  return res;
}
function runPanel() {
  if (!run) return '<div class="runwrap"><p>Loading…</p></div>';
  const logs = run.log.map(l => `<div class="${l.k}"><b>${l.e}</b><span>${l.m}</span></div>`).join('');
  let res = '';
  if (run.done) {
    const r = run.result, st = '★'.repeat(r.stars) + '<span class="e">' + '★'.repeat(3 - r.stars) + '</span>';
    res = `<div class="result"><div class="stars">${st}</div><h3>${['Needs another build', 'Finished the course', 'Great driving', 'Perfect run'][r.stars]}</h3><p>${r.tip}</p><div class="kv"><div><b>${r.time.toFixed(1)}s</b><span>Total time</span></div><div><b>${r.hard}</b><span>Collisions</span></div><div><b>${r.soft}</b><span>Slowdowns</span></div></div><div class="row"><button class="btn btn-g" data-a="rebuild">Rebuild</button><button class="btn btn-g" data-a="again">Run again</button><button class="btn btn-p" data-a="exit">Back to the lab</button></div></div>`;
  }
  return `<h3>Road <b>test</b></h3>${run.done ? res : '<p>Your car drives the robot test mat on its own. Watch how each hardware and software choice holds up.</p><div class="row" style="margin-bottom:10px"><button class="btn btn-g" data-a="ff" style="height:38px">Fast forward</button></div>'}<div class="runrow"><canvas id="runcv" width="800" height="500"></canvas><div class="log">${logs}</div></div>`;
}
function startRun() {
  stopRun(); const c = caps(), ch = CHASSIS[B.chassis], br = BRAINS[B.brain];
  const events = resolve(), speed = (ch.speed + br.ctl) / 2, lap = 120 / speed;
  run = { events, idx: 0, p: 0, lap, wait: 0, wmode: null, log: [], hard: 0, soft: 0, pen: 0, t: 0, last: performance.now(), done: false, ff: false, shake: 0, flash: 0, lamps: false, ped: 0 };
  render(); bindRunCanvas();
}
function bindRunCanvas() { run.cv = $('#runcv'); run.cx = run.cv ? run.cv.getContext('2d') : null; }
function stopRun() { run = null; }
function runFrame(now) {
  const R = run; if (!R.cv || !document.body.contains(R.cv)) bindRunCanvas();
  const dt = Math.min(0.12, (now - R.last) / 1000) * (R.ff ? 3 : 1); R.last = now;
  if (!R.done) {
    R.t += dt;
    if (R.wait > 0) { R.wait -= dt; if (R.wmode === 'hard') { R.shake = 8; R.flash = 1; } if (R.wait <= 0) { R.wmode = null; R.shake = 0; } }
    else {
      R.p += dt / R.lap; const ev = R.events[R.idx];
      if (ev && R.p >= ev.e.f) {
        R.p = ev.e.f; R.idx++; R.wait = ev.delay; R.wmode = ev.kind; R.pen += ev.pen; if (ev.kind === 'hard') R.hard++; if (ev.kind === 'soft') R.soft++;
        R.log.push({ k: ev.kind === 'ok' ? 'g' : ev.kind === 'soft' ? 'n' : 'b', e: ev.e.n, m: ev.msg }); updateLog();
        if (ev.e.id === 'ped') R.ped = 1.4; if (ev.e.id === 'tunnel') R.lamps = ev.kind === 'ok';
      }
      if (R.p >= 1) finishRun();
    }
    R.ped = Math.max(0, R.ped - dt);
  }
  R.flash = Math.max(0, R.flash - dt * 2);
  drawRun(R, now);
}
function updateLog() { const lg = $('.log', L); if (lg) { const l = run.log[run.log.length - 1]; lg.insertAdjacentHTML('beforeend', `<div class="${l.k}"><b>${l.e}</b><span>${l.m}</span></div>`); } }
function finishRun() {
  const R = run; R.done = true; R.p = 1;
  const time = R.t + R.pen; let stars = R.hard === 0 && R.soft <= 1 ? 3 : R.hard <= 1 ? 2 : R.hard <= 3 ? 1 : 0; if (R.hard === 0 && R.soft === 2) stars = 2;
  const tips = []; R.events.forEach(ev => { if (ev.kind !== 'ok') tips.push({ corner: 'Switch on Hold the lane (camera or Modulino Light).', cone: 'Use Steer around obstacles for a clean pass (needs a sensor and control 6 or more).', sign: 'Read road signs needs a camera and AI 6 or more: try the UNO Q 4GB or VENTUNO Q.', tunnel: 'Add Modulino Pixels with a light sensor or camera for auto headlights.', ped: 'Spot pedestrians needs a camera or Modulino Distance.', bump: 'Add Modulino Movement, or choose a tougher frame.' }[ev.e.id]); });
  const tip = stars === 3 ? 'No collisions with the hardware you chose. Try a different brain to see how few parts you need.' : tips[0] || 'Clean run. Reduce slowdowns for three stars.';
  R.result = { stars, time, hard: R.hard, soft: R.soft, tip };
  lastRes = R.result; render(); bindRunCanvas();
  if (cb && cb.onResult) cb.onResult({ stars, color: CHASSIS[B.chassis].color });
}
function drawRun(R, now) {
  const x = R.cx; if (!x) return; const W = 800, H = 500; x.clearRect(0, 0, W, H);
  x.fillStyle = '#1d2a4d'; x.fillRect(0, 0, W, H); x.fillStyle = '#16213f'; x.fillRect(30, 30, W - 60, H - 60);
  /* mat road */
  const tr = (w, col, dash) => { x.beginPath(); TRACK.pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.lineWidth = w; x.strokeStyle = col; x.setLineDash(dash || []); x.lineJoin = 'round'; x.stroke(); x.setLineDash([]); };
  tr(70, '#2b3558'); tr(60, '#3a4570'); tr(2.5, 'rgba(255,255,255,.55)', [14, 14]);
  /* tunnel */
  x.save(); x.globalAlpha = .55; x.strokeStyle = '#05081a'; x.lineWidth = 78; x.lineCap = 'butt'; x.beginPath(); for (let f = 0.51; f <= 0.60; f += 0.004) { const p = at(f); f === 0.51 ? x.moveTo(p.x, p.y) : x.lineTo(p.x, p.y); } x.stroke(); x.restore();
  /* event markers */
  EVENTS.forEach((e, i) => { const p = at(e.f), done = R.idx > i; x.save(); x.translate(p.x, p.y); x.rotate(p.a);
    if (e.id === 'cone') { x.fillStyle = '#F2A93B'; x.beginPath(); x.moveTo(0, -22); x.lineTo(10, -2); x.lineTo(-10, -2); x.closePath(); x.fill(); }
    if (e.id === 'sign') { x.rotate(-p.a); x.fillStyle = '#FF4655'; x.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + Math.PI / 8; k ? x.lineTo(Math.cos(a) * 14, -46 + Math.sin(a) * 14) : x.moveTo(Math.cos(a) * 14, -46 + Math.sin(a) * 14); } x.closePath(); x.fill(); x.fillStyle = '#fff'; x.font = '700 8px Barlow'; x.textAlign = 'center'; x.fillText('STOP', 0, -43); }
    if (e.id === 'ped') { x.fillStyle = 'rgba(255,255,255,.75)'; for (let k = -24; k <= 24; k += 12) x.fillRect(-4, k - 4, 8, 7); const py = R.ped > 0 ? -50 + (1.4 - R.ped) * 50 : -50; x.fillStyle = '#9FDDE0'; x.beginPath(); x.arc(0, py, 6, 0, 7); x.fill(); }
    if (e.id === 'bump') { x.strokeStyle = '#8a93b5'; x.lineWidth = 3; for (let k = -10; k <= 10; k += 7) { x.beginPath(); x.moveTo(k, -28); x.lineTo(k, 28); x.stroke(); } }
    if (e.id === 'corner') { x.fillStyle = 'rgba(255,255,255,.7)'; x.font = '700 22px Barlow'; x.textAlign = 'center'; x.rotate(-p.a); x.fillText('↩', 0, -46); }
    x.restore();
    x.fillStyle = done ? (R.events[i].kind === 'ok' ? '#3DDC84' : R.events[i].kind === 'soft' ? '#F2A93B' : '#FF4655') : 'rgba(255,255,255,.55)'; x.font = '600 12px Barlow'; x.textAlign = 'center'; const lx = p.x + (p.y < 250 ? 0 : 0), ly = p.y + (p.y > 250 ? 62 : -62) + (e.id === 'sign' ? -4 : 0); x.fillText((done ? (R.events[i].kind === 'ok' ? '✓ ' : R.events[i].kind === 'soft' ? '! ' : '✕ ') : '') + e.n, clamp(lx, 72, 728), clamp(ly, 22, 488)); });
  /* start line */
  const s = at(0); x.save(); x.translate(s.x, s.y); x.rotate(s.a); x.fillStyle = '#fff'; for (let k = -30; k < 30; k += 10) { x.fillRect(-3, k, 3, 5); x.fillStyle = k % 20 ? '#fff' : '#111'; } x.restore();
  /* car */
  const p = at(R.p), sh = R.shake ? (Math.random() - .5) * R.shake : 0;
  drawCar(x, p.x + sh, p.y + sh, 0.26, p.a, now, { run: 1, lamps: R.lamps && R.p > 0.5 && R.p < 0.66 });
  if (R.flash > 0) { x.fillStyle = `rgba(255,70,85,${R.flash * 0.28})`; x.fillRect(0, 0, W, H); }
  x.fillStyle = 'rgba(255,255,255,.85)'; x.font = '600 14px Barlow'; x.textAlign = 'left'; x.fillText('Time ' + (R.t + 0).toFixed(1) + 's   Penalties +' + R.pen.toFixed(1) + 's   Collisions ' + R.hard, 44, 56);
}

/* ---------- open / close ---------- */
function open(callbacks) {
  warm(); cb = callbacks || {}; $('#game').classList.remove('hide'); step = run && run.done ? 5 : Math.min(step, 4); if (!B.chassis || !B.brain) { step = 0; } maxStep = Math.max(maxStep, step);
  if (!raf) previewLoop(); render();
}
function close() { stopRun(); $('#game').classList.add('hide'); cancelAnimationFrame(raf); raf = 0; if (cb && cb.onClose) cb.onClose(); }
window.CarGame = { open, close, build: B };
})();

/*! Qualcomm × Arduino Innovation Lab website and simulator. Designed and built by Duy Nguyen (Daniel), Industry Liaison Officer, Swinburne Vietnam, Ho Chi Minh City, 2026. */
/* Innovation Lab Simulator: hands-on interactions, added 29 Nov 2026.
   play.js owns the world and calls Interact.init(api) once the lab is ready, Interact.tick(dt, now) every frame.
   - Part bins: inspect lab hardware up close (photo, specs, what it is for, student projects) and pick parts up.
   - Carrying: up to three parts; the newest one is in the visitor's hand. Q (or the Drop button) puts it down.
   - Maker bench (the desk under the glass window): put parts on the bench and build small projects from real lab hardware.
   - Workstation demos: sitting at an AI computer plays a short demo on its monitor.
   - Room controls (by the lab door): lights, and the big screens and LED wall (slideshow, QR poster or off).
   - VR headset (display wall counter): a first-person walk on a giant UNO Q, find its three main chips.
   - Booking terminal (corridor, beside the lab door): reserve a workstation (demo only, nothing real is booked).
   - Quests from the people in the lab, a score and badges. Lab people explain their space when you talk to them.
   Hardware facts come from LAB.DEVICES and LAB.COMPUTERS (data.js, public specs only: no prices or quantities).
   Project rules and demo numbers are game content, not measurements. */
(function () {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const TOUCH = matchMedia('(pointer:coarse)').matches;
const dev = id => (window.LAB && LAB.DEVICES || []).find(d => d.id === id);
const short = id => { if (/^x:/.test(id)) return window.Life ? Life.itemName(id) : 'Item'; const d = dev(id); return d ? d.n.replace(/^Arduino /, '').replace(/ - VENTUNO Q$/, '').replace(/ With Headers.*$/, '') : id; };
let A = null, T = null;

/* ---------- saved state (inside the game's own save, so Reset progress clears it too) ---------- */
function X() {
  const s = A.SAVE; if (!s.ix || typeof s.ix !== 'object') s.ix = {};
  const x = s.ix; for (const [k, v] of Object.entries({ insp: [], bench: [], built: [], chips: [], demo: [], talked: [], qs: {}, book: null, photos: 0, withPeople: false, carried: false, vr: false, qr: false, dimmed: false, normal: false })) if (x[k] === undefined) x[k] = Array.isArray(v) ? [] : (v && typeof v === 'object' ? {} : v);
  return x;
}
const save = () => A.persist();

/* ---------- one panel for everything in this file ---------- */
document.body.insertAdjacentHTML('beforeend', `<div id="ix" class="hide"><div class="gbox fun-box ix-box"><div class="ghead"><h2 id="ixT"></h2><div class="fun-sub" id="ixS"></div><button class="gx" id="ixX" aria-label="Close">×</button></div><div class="fun-body" id="ixB"></div><div class="fun-keys" id="ixK"></div></div></div>
<div id="vrfx" class="hide"><div class="vr-lens"></div><div class="vr-hud"><b>Inside the UNO Q</b><span id="vrTxt"></span></div></div>`);
let panelClose = null, panelTimers = [];
function open(title, sub, keys, onClose) {
  close(true); panelClose = onClose || null; $('#ixT').innerHTML = title; $('#ixS').textContent = sub || ''; $('#ixK').innerHTML = keys || ''; $('#ix').classList.remove('hide'); A.freeze();
}
function close(silent) {
  panelTimers.forEach(t => { clearTimeout(t); clearInterval(t); cancelAnimationFrame(t); }); panelTimers = [];
  const wasOpen = !$('#ix').classList.contains('hide'); $('#ix').classList.add('hide'); $('#ixB').innerHTML = '';
  const c = panelClose; panelClose = null; if (silent) return; if (c) c(); if (wasOpen) A.unfreeze();
}
$('#ixX').onclick = () => close();
addEventListener('keydown', e => { if ($('#ix').classList.contains('hide')) return; if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); } }, true);
const keyLine = (desk, touch) => `<span>${TOUCH ? touch : desk}</span>`;

/* ---------- small 3D helpers ---------- */
const col = c => new THREE.Color(c).convertSRGBToLinear();
const M = (c, r = 0.5, m = 0, e) => { const o = { color: col(c), roughness: r, metalness: m }; if (e) o.emissive = col(e); return new THREE.MeshStandardMaterial(o); };
function sign(text, sub, w = 0.8, accent = '#19A7AC') {
  const c = document.createElement('canvas'); c.width = 512; c.height = sub ? 150 : 110; const x = c.getContext('2d');
  x.fillStyle = 'rgba(9,17,48,.86)'; x.beginPath(); x.roundRect ? x.roundRect(4, 4, 504, c.height - 8, 30) : x.rect(4, 4, 504, c.height - 8); x.fill(); x.strokeStyle = accent; x.lineWidth = 4; x.stroke();
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '600 40px Barlow, Arial'; x.fillText(text, 256, sub ? 64 : 70);
  if (sub) { x.fillStyle = '#9FDDE0'; x.font = '600 24px Barlow, Arial'; x.fillText(sub.toUpperCase(), 256, 112); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(w, w * c.height / 512, 1); s.renderOrder = 9; return s;
}
/* a lab part at its real size, from the procedural models in models.js */
const SIZE = { ventuno: 0.16, unoq4: 0.069, unoq2: 0.069, r4wifi: 0.069, nanoesp: 0.045, cam: 0.09, psu65: 0.075, m_thermo: 0.041, m_px: 0.041, m_dist: 0.041, m_buzz: 0.041, m_btn: 0.041, m_move: 0.041, m_knob: 0.041 };
function part(id) {
  if (/^x:/.test(id) && window.Life) { const m = Life.item(id); m.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } }); return m; } /* a coffee, a 3D print or a name tag */
  const d = dev(id); let g;
  try { g = window.DeviceModels ? DeviceModels.build(d) : null; } catch (e) { g = null; }
  if (!g) { g = new THREE.Group(); const b = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 1.8), M('#1d4fd1')); b.position.y = 0.1; g.add(b); }
  const s = (SIZE[id] || 0.06) / 2.6; g.scale.setScalar(s);
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
  return g;
}
function vrHeadset() {
  const g = new THREE.Group(), shell = M('#2a2f3a', 0.45), face = M('#0b0d12', 0.15, 0.3), pad = M('#555b66', 0.9);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.105, 0.1), shell); body.position.y = 0.0525; g.add(body);
  const front = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.085, 0.006), face); front.position.set(0, 0.0525, 0.052); g.add(front);
  [-0.045, 0.045].forEach(x => { const cam = new THREE.Mesh(new THREE.CircleGeometry(0.008, 16), M('#3a4a66', 0.2, 0.6)); cam.position.set(x, 0.07, 0.0556); g.add(cam); });
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 8, 24, Math.PI), pad); strap.rotation.set(0, Math.PI / 2, Math.PI / 2); strap.position.set(0, 0.0525, -0.05); strap.scale.set(1, 0.9, 1.2); g.add(strap);
  const ring = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.004, 0.004), M('#19A7AC', 0.4, 0, '#19A7AC')); ring.position.set(0, 0.0125, 0.052); g.add(ring);
  return g;
}

/* ---------- part bins: inspect up close and pick up ---------- */
const BINS = [
  { id: 'qc', n: 'Qualcomm demo counter', where: 'display wall counter', items: ['ventuno', 'unoq4', 'cam', 'psu65'], spots: [[2.34, 1.48], [2.34, 1.88], [2.34, 2.28], [2.34, 2.65]], from: [1.55, 2.08], tray: [2.34, 2.06, 0.24, 1.35] },
  { id: 'cart', n: 'Parts cart', where: 'parts cart in the corner by the tools wall', items: ['r4wifi', 'unoq2', 'nanoesp', 'm_thermo', 'm_px', 'm_dist', 'm_buzz', 'm_btn', 'm_move', 'm_knob'], cart: [-6.2, 4.65] }
];
/* a rolling parts cart: boards on the back of the top shelf, Modulinos in a row at the front, coloured bins below */
function buildCart(b) {
  const [cx, cz] = b.cart, g = new THREE.Group(), W = 0.64, D = 0.4, H = 0.86, frame = M('#c9ced6', 0.35, 0.6), shelf = M('#f1f3f5', 0.6);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, H - 0.06, 8), frame); p.position.set(sx * (W / 2 - 0.02), 0.06 + (H - 0.06) / 2, sz * (D / 2 - 0.02)); g.add(p);
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 12), M('#222', 0.8)); w.rotation.z = Math.PI / 2; w.position.set(sx * (W / 2 - 0.04), 0.03, sz * (D / 2 - 0.04)); g.add(w); });
  [0.12, 0.47, H].forEach(y => { const s = new THREE.Mesh(new THREE.BoxGeometry(W, 0.02, D), shelf); s.position.y = y - 0.01; g.add(s); });
  const lip = new THREE.Mesh(new THREE.BoxGeometry(W, 0.05, 0.01), M('#19A7AC', 0.5)); lip.position.set(0, H + 0.015, D / 2 - 0.005); g.add(lip);
  ['#19A7AC', '#7C8CF8', '#F2A93B', '#E0607E'].forEach((c, i) => { const bin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.3), M(c, 0.6)); bin.position.set(-0.235 + i * 0.157, 0.52, 0); g.add(bin); const b2 = bin.clone(); b2.position.y = 0.17; g.add(b2); });
  const a = Math.atan2(-4.4 - cx, 3.2 - cz); g.rotation.y = a; g.position.set(cx, 0, cz); A.scene.add(g); g.updateMatrixWorld(true);
  b.items.forEach((id, i) => { const mod = /^m_/.test(id), k = mod ? i - 3 : i, lx = mod ? -0.255 + k * 0.085 : -0.2 + k * 0.2, lz = mod ? 0.11 : -0.08;
    const m = part(id); const v = new THREE.Vector3(lx, H + 0.002, lz).applyMatrix4(g.matrixWorld); m.position.copy(v); m.rotation.y = a + (mod ? 0 : 0.2); A.scene.add(m); });
  block(cx, cz, 0.3);
  const f = A.freeSpot(cx + Math.sin(a) * 0.6, cz + Math.cos(a) * 0.6); return f;
}
function block(x, z, r) { const k0 = Math.floor((x - A.GX0) / A.GC), j0 = Math.floor((z - A.GZ0) / A.GC), n = Math.ceil(r / A.GC); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) if (Math.hypot(i, j) * A.GC <= r) A.blocked[(j0 + j) * A.GW + k0 + i] = 1; } /* nobody walks through it */
const binOf = id => BINS.find(b => b.items.includes(id));
function buildBins() {
  BINS.forEach(b => {
    if (b.cart) { const f = buildCart(b); A.PROPS.push({ x: f[0], z: f[1], r: 1.2, btn: 'Look', label: () => (carry.length >= 3 ? 'Inspect: ' : 'Inspect or pick up: ') + b.n, act() { openBin(b); } }); return; }
    b.models = [];
    b.items.forEach((id, i) => {
      const [x, z] = b.spots[i]; const y = A.topAt(x, z, 1.4); if (y < 0.4) return;
      const m = part(id); m.position.set(x, y + 0.002, z); m.rotation.y = b.id === 'qc' ? -Math.PI / 2 : 0.3 + i * 0.4; A.scene.add(m); b.models.push(m);
    });
    { const [x, z, w, d] = b.tray, y = A.topAt(x, z, 1.4); if (y > 0.4) { const t = new THREE.Mesh(new THREE.BoxGeometry(w, 0.008, d), M('#1b2552', 0.7)); t.position.set(x, y - 0.002, z); if (b.id === 'qc') t.scale.set(1, 1, 1); A.scene.add(t); } }
    const f = A.freeSpot(b.from[0], b.from[1]);
    A.PROPS.push({ x: f[0], z: f[1], r: 1.25, btn: 'Look', label: () => (carry.length >= 3 ? 'Inspect: ' : 'Inspect or pick up: ') + b.n, act() { openBin(b); } });
  });
}
function specRows(d) { return (d.sp || []).map(r => `<tr><th>${esc(r[0])}</th><td>${esc(r[1])}</td></tr>`).join(''); }
function openBin(b, sel) {
  sel = sel || b.items.find(id => !X().insp.includes(id)) || b.items[0];
  open(esc(b.n).replace(/(\S+)$/, '<b>$1</b>'), 'Inspect a part, then pick it up to carry it', keyLine('Click a part to inspect it · Esc to close', 'Tap a part to inspect it · × to close'), null);
  const draw = () => {
    const d = dev(sel), x = X(), have = carry.length;
    if (!x.insp.includes(sel)) { x.insp.push(sel); save(); event(); }
    $('#ixB').innerHTML = `<div class="ix-bin"><div class="ix-tiles">${b.items.map(id => `<button data-id="${id}" class="${id === sel ? 'on' : ''}"><span><img src="photos/${id}.jpg" alt="" onerror="this.style.visibility='hidden'"></span><b>${esc(short(id))}</b>${x.insp.includes(id) ? '<i>✓</i>' : ''}</button>`).join('')}</div>
      <div class="ix-det"><div class="ix-ph"><img src="photos/${sel}.jpg" alt=""></div><div class="ix-txt"><div class="kick">${esc(d.sku || '')}</div><h3>${esc(d.n)}</h3><p>${esc(d.s || '')}</p>
      <div class="ix-row"><button class="btn btn-p" id="ixPick" ${have >= 3 ? 'disabled' : ''}>${have >= 3 ? 'Hands full (3 parts)' : 'Pick it up'}</button><span class="mut">${have ? 'Carrying: ' + carry.map(short).map(esc).join(', ') : 'Carry parts to the Maker bench under the window to build something.'}</span></div>
      <table class="ix-sp">${specRows(d)}</table>${d.u ? `<h4>What it is for</h4><p class="mut">${esc(d.u)}</p>` : ''}
      ${(d.pj || []).length ? `<h4>Student projects</h4><ul>${d.pj.slice(0, 3).map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
      </div></div></div>`;
    $('.ix-tiles').onclick = e => { const t = e.target.closest('button'); if (t) { sel = t.dataset.id; draw(); } };
    $('#ixPick').onclick = () => { if (carry.length >= 3) return; pickUp(sel); draw(); };
  };
  draw();
}

/* ---------- carrying ---------- */
const carry = []; let held = null, heldId = null; const drops = []; let grabT = 0, grabFrom = null, flyT = 0, ghost = null; /* ghost: an item on its way down to a surface */
function pickUp(id, quiet, from) {
  if (carry.length >= 3) { if (!quiet) A.toast('Your hands are full', 'Put something down first: ' + (TOUCH ? 'tap Drop.' : 'press Q.'), 2200); return false; }
  const item = /^x:/.test(id); carry.push(id); if (!item) X().carried = true; save(); showHeld(); hud(); event();
  /* the hand goes to the item first: third person reaches with the arm, first person the item glides to the hand */
  grabFrom = from ? from.clone() : null; grabT = window.Life ? Life.reachFor(from) : 0; flyT = A.S.view === 'fp' && from ? 0.3 : 0;
  if (!quiet) A.toast('Picked up: ' + short(id), item ? (/^x:cup/.test(id) ? (TOUCH ? 'Tap Drink' : 'Press R') + ' to drink, ' : '') + (TOUCH ? 'Drop' : 'Q') + ' puts it down' : carry.length + ' of 3 · take it to the Maker bench, or ' + (TOUCH ? 'tap Drop' : 'press Q') + ' to put it down', 2600);
  return true;
}
function showHeld() {
  const id = carry[carry.length - 1] || null; if (id === heldId) return;
  if (held) { A.scene.remove(held); held = null; } heldId = id; if (!id) return;
  held = part(id); if (!/^x:/.test(id)) held.scale.multiplyScalar(id === 'ventuno' ? 0.75 : 1.15); A.scene.add(held);
}
const _v = new THREE.Vector3(), _q = new THREE.Quaternion();
function heldTick(dt) {
  dt = dt || 0.016; ghostTick(dt);
  if (!held) return; const S = A.S;
  held.visible = !S.vr && !S.drive && A.S.playing;
  if (!held.visible) return;
  if (grabT > 0) { grabT -= dt; if (grabFrom) { held.position.copy(grabFrom); return; } held.visible = false; return; } /* still on the table: the hand is on its way */
  if (S.view === 'fp' && !S.selfie) {
    const cupH = /^x:cup/.test(heldId), dk = cupH && window.Life ? Life.drinkK : 0;
    if (cupH) { _v.set(0.2 - 0.18 * dk, -0.21 + 0.11 * dk, -0.42 + 0.15 * dk); A.cam.localToWorld(_v); held.position.copy(_v); held.quaternion.copy(A.cam.quaternion); held.rotateX(0.15 - 0.15 * dk); held.rotateX(-1.2 * dk * dk); } /* the cup comes up to the lips */
    else { _v.set(0.15, -0.17, -0.36); A.cam.localToWorld(_v); held.position.copy(_v); held.quaternion.copy(A.cam.quaternion); if (/^x:/.test(heldId)) { held.rotateX(0.5); } else { held.rotateX(0.9); held.rotateY(-0.5); } }
    if (flyT > 0 && grabFrom) { flyT -= dt; const k = Math.max(0, flyT / 0.3); held.position.lerp(grabFrom, k * k); }
  } else {
    if (window.Life && Life.attachVisitor(held, heldId)) return;
    const av = A.avatar, B = av && av.userData.bones, hand = B && (B.Bip01_R_Hand || B.Bip01_R_Forearm);
    if (hand && av.visible) { hand.getWorldPosition(_v); held.position.set(_v.x, _v.y - 0.02, _v.z); }
    else { const f = av ? av.rotation.y : A.P.face; held.position.set(A.P.x + Math.sin(f) * 0.3, 0.95, A.P.z + Math.cos(f) * 0.3); }
    held.rotation.set(0, (av ? av.rotation.y : A.P.face) + Math.PI / 2, 0.15);
  }
}
function drop() {
  if (!A.S.playing || A.S.modal || A.S.vr) return; if (!carry.length) { A.toast('Nothing to put down', 'Pick up parts from the bins first.', 1600); return; }
  if (ghost) ghostTick(1); /* finish the last one first */
  const id = carry.pop();
  if (bench && !/^x:/.test(id) && Math.hypot(A.P.x - bench.x, A.P.z - bench.z) < 1.8) { showHeld(); hud(); toBench([id]); A.toast('On the Maker bench: ' + short(id), 'Open the bench to build.', 1800); return; }
  const yaw = A.S.view === 'fp' ? A.P.yaw : A.P.face, s = A.S.view === 'fp' ? 1 : -1;
  const px = A.P.x - Math.sin(yaw) * 0.55 * s, pz = A.P.z - Math.cos(yaw) * 0.55 * s, y = A.topAt(px, pz, 1.25);
  const m = part(id); m.position.set(px, y + 0.002, pz); m.rotation.y = /^x:/.test(id) ? yaw : Math.random() * 6; A.scene.add(m);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.05, 0.07, 24), new THREE.MeshBasicMaterial({ color: col('#9FDDE0'), transparent: true, opacity: 0.6, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.set(px, y + 0.004, pz); A.scene.add(ring);
  /* the item stays in the hand while the arm reaches down, then sits on the surface */
  if (held && heldId === id && grabT <= 0) { const t = window.Life ? Life.reachFor(m.position) : 0; m.visible = ring.visible = false; ghost = { m: held, id, t: (t || 0.3) + 0.05, T: (t || 0.3) + 0.05, to: m, ring, from: held.position.clone() }; held = null; heldId = null; }
  showHeld(); hud();
  const f = A.freeSpot(px, pz), pr = { x: f[0], z: f[1], r: 1.1, btn: 'Take', label: () => 'Pick up the ' + short(id), act() { if (pickUp(id, false, m.position)) removeDrop(pr); } };
  pr.m = m; pr.ring = ring; A.PROPS.push(pr); drops.push(pr); if (drops.length > 8) removeDrop(drops[0]);
  A.toast('Put down: ' + short(id), '', 1400); A.promptTick();
}
function ghostTick(dt) {
  if (!ghost) return; const G = ghost; G.t -= dt;
  if (G.t <= 0) { A.scene.remove(G.m); G.to.visible = true; G.ring.visible = true; ghost = null; return; }
  if (A.S.view === 'tp' && window.Life && Life.attachVisitor(G.m, G.id)) return; /* follows the hand down */
  const k = 1 - G.t / G.T; G.m.position.lerpVectors(G.from, G.to.position, k * k * (3 - 2 * k)); /* first person: glides from the hand to the spot */
}
/* the visitor hands something to someone in the lab (play-life.js) */
function give(id) { const i = carry.lastIndexOf(id); if (i < 0) return false; carry.splice(i, 1); save(); showHeld(); hud(); return true; }
function drink() { if (!A.S.playing || A.S.modal || A.S.vr) return; if (window.Life) Life.drink(); }
function removeDrop(pr) { A.scene.remove(pr.m); A.scene.remove(pr.ring); const i = A.PROPS.indexOf(pr); if (i >= 0) A.PROPS.splice(i, 1); const j = drops.indexOf(pr); if (j >= 0) drops.splice(j, 1); A.promptTick(); }

/* ---------- Maker bench: the desk under the glass window, which has no monitor ---------- */
let bench = null;
const RECIPES = [
  { id: 'plant', n: 'Plant monitor', d: 'Reads temperature and humidity and shows a green, amber or red bar on the Pixels.', need: [['qwiic'], ['m_thermo'], ['m_px']] },
  { id: 'park', n: 'Parking sensor', d: 'Measures the gap with Time-of-Flight and beeps faster as something gets closer.', need: [['qwiic'], ['m_dist'], ['m_buzz']] },
  { id: 'react', n: 'Reaction game', d: 'A random button lights up: press it as fast as you can. The Pixels show your time.', need: [['qwiic'], ['m_btn'], ['m_px']] },
  { id: 'tilt', n: 'Tilt alarm', d: 'The motion sensor watches for tilting or shaking and the buzzer sounds an alarm.', need: [['qwiic'], ['m_move'], ['m_buzz']] },
  { id: 'cam', n: 'Smart camera', d: 'Runs an object detector on the board itself and labels what the camera sees.', need: [['ventuno', 'unoq4'], ['cam'], ['psu65']] }
];
const QWIIC = ['r4wifi', 'unoq2', 'unoq4', 'ventuno'];
const needName = n => n[0] === 'qwiic' ? 'A board with a Qwiic connector (UNO R4 WiFi or UNO Q)' : n.map(short).join(' or ');
const needOk = (n, id) => n[0] === 'qwiic' ? QWIIC.includes(id) && id !== 'ventuno' : n.includes(id);
function canBuild(r, list) { const left = list.slice(), use = []; for (const n of r.need) { const i = left.findIndex(id => needOk(n, id)); if (i < 0) return null; use.push(left.splice(i, 1)[0]); } return use; }
function buildBench() {
  const s = A.SEATS.filter(q => !q.pc).sort((a, b) => Math.hypot(a.x + 1.54, a.z + 1.38) - Math.hypot(b.x + 1.54, b.z + 1.38))[0]; if (!s || Math.hypot(s.x + 1.54, s.z + 1.38) > 0.6) return;
  s.npc = true; /* the bench uses this chair: no sit prompt here */
  const nx = 0, nz = 1; /* from the window towards the chair */
  bench = { x: s.x, z: s.z, seat: s, nx, nz, ax: -nz, az: nx, cx: s.x - 0.08, cz: s.z - 0.57, group: new THREE.Group() };
  bench.y = A.topAt(bench.cx, bench.cz, 1.3); A.scene.add(bench.group);
  const sg = sign('Maker bench', 'build with real lab parts', 0.36, '#F2A93B'); sg.position.set(s.x - 0.02, bench.y + 0.09, s.z - 0.8) /* below the window sill */; A.scene.add(sg);
  A.PROPS.push({ x: s.x, z: s.z, r: 1.15, btn: 'Build', label: () => carry.some(id => !/^x:/.test(id)) ? 'Put your parts on the Maker bench' : 'Open the Maker bench', act() { const ps = carry.filter(id => !/^x:/.test(id)); if (ps.length) { const keep = carry.filter(id => /^x:/.test(id)); carry.length = 0; carry.push(...keep); toBench(ps); showHeld(); hud(); } openBench(); } });
  drawBench();
}
function toBench(ids) { const b = X().bench; b.push(...ids); while (b.length > 8) b.shift(); save(); drawBench(); }
function drawBench() {
  if (!bench) return; const g = bench.group; while (g.children.length) g.remove(g.children[0]);
  const list = X().bench, shown = X().shown && RECIPES.find(r => r.id === X().shown);
  list.forEach((id, i) => { const m = part(id), k = (i % 4) - 1.5, row = Math.floor(i / 4); m.position.set(bench.cx + bench.ax * k * 0.15 + bench.nx * (0.06 - row * 0.12), bench.y + 0.002, bench.cz + bench.az * k * 0.15 + bench.nz * (0.06 - row * 0.12)); m.rotation.y = Math.atan2(bench.nx, bench.nz); g.add(m); });
  if (shown) { const p = new THREE.Group(); (X().shownParts || []).forEach((id, i) => { const m = part(id); m.position.set((i - 1) * 0.07, 0, 0); p.add(m); }); const glow = new THREE.Mesh(new THREE.RingGeometry(0.13, 0.15, 32), new THREE.MeshBasicMaterial({ color: col('#3DDC84'), transparent: true, opacity: 0.7, depthWrite: false })); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.003; p.add(glow);
    p.position.set(bench.cx - bench.ax * 0.38 - bench.nx * 0.02, bench.y + 0.002, bench.cz - bench.az * 0.38 - bench.nz * 0.02); p.rotation.y = Math.atan2(bench.nx, bench.nz); g.add(p);
    const sg = sign(shown.n, 'built here', 0.24, '#3DDC84'); sg.position.set(p.position.x, bench.y + 0.16, p.position.z); g.add(sg); }
}
function openBench(msg) {
  open('Maker <b>bench</b>', 'Build small projects from real lab hardware', keyLine('Bring parts from the bins · Esc to close', 'Bring parts from the bins · × to close'), null);
  const draw = note => {
    const x = X(), list = x.bench;
    const warn = list.includes('nanoesp') && !list.some(id => QWIIC.includes(id) && id !== 'ventuno') ? `<p class="ix-warn">Modulinos plug into a Qwiic connector, and the Nano ESP32 has none on the board. Use the UNO R4 WiFi or an UNO Q for Modulino projects.</p>` : '';
    $('#ixB').innerHTML = `<div class="ix-bench"><div class="ix-on"><h4>On the bench</h4>${list.length ? `<div class="ix-chips">${list.map((id, i) => `<button data-i="${i}" title="Put it back"><img src="photos/${id}.jpg" alt="">${esc(short(id))}<i>×</i></button>`).join('')}</div>` : '<p class="mut">Nothing yet. Pick parts up from the Qualcomm demo counter on the display wall and from the parts cart in the corner by the tools wall, then bring them here.</p>'}
      ${warn}${note ? `<p class="ix-ok">${note}</p>` : ''}<p class="mut ix-small">Built so far: ${x.built.length} of ${RECIPES.length}${x.built.length ? ' · ' + x.built.map(id => RECIPES.find(r => r.id === id).n).join(', ') : ''}</p></div>
      <div class="ix-rec">${RECIPES.map(r => { const use = canBuild(r, list), done = x.built.includes(r.id); return `<div class="ix-card ${use ? 'ready' : ''} ${done ? 'done' : ''}"><div class="ix-ch"><b>${esc(r.n)}</b>${done ? '<i>Built ✓</i>' : ''}</div><p>${esc(r.d)}</p><ul>${r.need.map(n => { const ok = list.some(id => needOk(n, id)); const where = n[0] === 'qwiic' ? 'Parts cart' : (binOf(n[0]) || {}).n || ''; return `<li class="${ok ? 'ok' : ''}"><i>${ok ? '✓' : '·'}</i>${esc(needName(n))}${ok ? '' : `<small>${esc(where)}</small>`}</li>`; }).join('')}</ul><button class="btn ${use ? 'btn-p' : 'btn-g'}" data-r="${r.id}" ${use ? '' : 'disabled'}>${use ? 'Build it' : 'Parts missing'}</button></div>`; }).join('')}</div></div>`;
    $$('.ix-chips button').forEach(b => b.onclick = () => { x.bench.splice(+b.dataset.i, 1); save(); drawBench(); draw(); });
    $$('.ix-rec button[data-r]').forEach(b => b.onclick = () => { const r = RECIPES.find(q => q.id === b.dataset.r), use = canBuild(r, x.bench); if (!use) return; runBuild(r, use, draw); });
  };
  draw(msg);
}
function runBuild(r, use, back) {
  const x = X(); use.forEach(id => { const i = x.bench.indexOf(id); if (i >= 0) x.bench.splice(i, 1); });
  const first = !x.built.includes(r.id); if (first) x.built.push(r.id); if (window.World) World.event('built', r.id); x.shown = r.id; x.shownParts = use; save(); drawBench(); if (window.Life) Life.event('build');
  $('#ixB').innerHTML = `<div class="ix-run"><canvas id="ixCv" width="720" height="380"></canvas><div class="ix-runtxt"><div class="kick">Testing on the bench</div><h3>${esc(r.n)}</h3><p>${esc(r.d)}</p><p class="mut">Parts: ${use.map(short).map(esc).join(' · ')}</p><p class="ix-ok" id="ixRes" style="opacity:0">${first ? 'It works. New project built: +50 points.' : 'It works again. You have built this one before.'}</p><button class="btn btn-p" id="ixBack">Back to the bench</button></div></div>`;
  const cv = $('#ixCv'), c = cv.getContext('2d'), t0 = performance.now();
  const loop = () => { const t = (performance.now() - t0) / 1000; DEMOS[r.id](c, 720, 380, t); if (t > 2.4) $('#ixRes').style.opacity = 1; panelTimers.push(requestAnimationFrame(loop)); }; loop();
  $('#ixBack').onclick = () => { panelTimers.forEach(cancelAnimationFrame); panelTimers = []; back(); };
  event();
}
/* bench test animations (game visuals, not measured data) */
const bg = (c, W, H) => { const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0B1640'); g.addColorStop(1, '#0E3F5A'); c.fillStyle = g; c.fillRect(0, 0, W, H); };
const txt = (c, s, x, y, f, fill) => { c.font = f; c.fillStyle = fill; c.fillText(s, x, y); };
const pixels = (c, x, y, n, f) => { for (let i = 0; i < n; i++) { c.fillStyle = f(i); c.beginPath(); c.arc(x + i * 34, y, 12, 0, 7); c.fill(); c.strokeStyle = 'rgba(255,255,255,.25)'; c.stroke(); } };
const DEMOS = {
  plant(c, W, H, t) { bg(c, W, H); const temp = 24 + Math.min(t, 5) * 1.6, hum = 62 - Math.min(t, 5) * 3, lvl = temp < 27 ? '#3DDC84' : temp < 30 ? '#F2A93B' : '#FF4655';
    c.fillStyle = '#7a4a2a'; c.fillRect(70, 250, 120, 80); c.fillStyle = '#2f8f46'; for (let i = 0; i < 5; i++) { c.beginPath(); c.ellipse(130 + Math.sin(i * 1.3) * 40, 230 - i * 22, 30, 12, i - 2, 0, 7); c.fill(); }
    txt(c, temp.toFixed(1) + ' °C', 260, 150, '600 64px Barlow, Arial', '#fff'); txt(c, hum.toFixed(0) + ' % humidity', 262, 195, '400 26px Barlow, Arial', '#9FDDE0');
    pixels(c, 265, 260, 8, i => i < Math.round((temp - 20) / 1.4) ? lvl : 'rgba(255,255,255,.08)'); txt(c, 'Modulino Thermo → board → Modulino Pixels', 262, 320, '400 18px Barlow, Arial', 'rgba(255,255,255,.6)'); },
  park(c, W, H, t) { bg(c, W, H); const d = Math.max(6, 120 - ((t * 40) % 140)), x = 560 - d * 3.2;
    c.fillStyle = '#5b6685'; c.fillRect(600, 120, 24, 200); c.fillStyle = '#19A7AC'; c.fillRect(x - 160, 230, 160, 60); c.fillStyle = '#13246B'; c.fillRect(x - 130, 200, 90, 34); c.fillStyle = '#111'; [x - 130, x - 40].forEach(w => { c.beginPath(); c.arc(w, 292, 16, 0, 7); c.fill(); });
    c.strokeStyle = 'rgba(159,221,224,.6)'; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(x, 260); c.lineTo(600, 260); c.stroke(); c.setLineDash([]);
    txt(c, Math.round(d) + ' cm', 60, 90, '600 56px Barlow, Arial', d < 25 ? '#FF4655' : '#fff'); const beep = Math.sin(t * Math.PI * 2 * (1 + 12 / Math.max(6, d) * 3)) > 0.6; txt(c, beep ? 'BEEP' : '', 60, 140, '600 30px Barlow, Arial', '#F2A93B'); },
  react(c, W, H, t) { bg(c, W, H); const k = Math.floor(t / 1.2) % 3, on = (t % 1.2) < 0.75, ms = 240 + ((Math.floor(t / 1.2) * 53) % 120);
    [0, 1, 2].forEach(i => { c.fillStyle = i === k && on ? '#F2A93B' : '#1b2552'; c.beginPath(); c.arc(200 + i * 160, 170, 56, 0, 7); c.fill(); c.strokeStyle = '#9FDDE0'; c.lineWidth = 3; c.stroke(); });
    txt(c, on ? 'Press it!' : ms + ' ms', 280, 300, '600 44px Barlow, Arial', on ? '#fff' : '#3DDC84'); pixels(c, 240, 345, 8, i => i < 8 - Math.floor(ms / 50) ? '#3DDC84' : 'rgba(255,255,255,.08)'); },
  tilt(c, W, H, t) { bg(c, W, H); const a = Math.sin(t * 1.6) * 0.75, alarm = Math.abs(a) > 0.52;
    c.save(); c.translate(250, 210); c.rotate(a); c.fillStyle = '#1d4fd1'; c.fillRect(-90, -55, 180, 110); c.fillStyle = '#111'; c.fillRect(-20, -20, 40, 40); c.restore();
    txt(c, 'Tilt ' + Math.round(Math.abs(a) * 57) + '°', 430, 170, '600 50px Barlow, Arial', alarm ? '#FF4655' : '#fff'); txt(c, alarm ? 'ALARM' : 'steady', 432, 225, '600 30px Barlow, Arial', alarm ? '#F2A93B' : '#9FDDE0'); },
  cam(c, W, H, t) { bg(c, W, H); c.fillStyle = '#c9d2dc'; c.fillRect(40, 40, 420, 300); c.fillStyle = '#8fa0b3'; c.fillRect(40, 250, 420, 90);
    const p = 120 + Math.sin(t) * 40; c.fillStyle = '#13246B'; c.fillRect(p, 120, 60, 150); c.beginPath(); c.arc(p + 30, 105, 26, 0, 7); c.fill(); c.fillStyle = '#19A7AC'; c.fillRect(330, 210, 34, 70);
    const box = (x, y, w, h, l) => { c.strokeStyle = '#3DDC84'; c.lineWidth = 3; c.strokeRect(x, y, w, h); c.fillStyle = '#3DDC84'; c.fillRect(x, y - 22, l.length * 10 + 12, 22); txt(c, l, x + 6, y - 6, '600 15px Barlow, Arial', '#0B1640'); };
    if (t > 0.6) { box(p - 8, 70, 76, 208, 'person 0.94'); box(322, 202, 50, 86, 'bottle 0.88'); }
    txt(c, 'Object detection', 490, 120, '600 30px Barlow, Arial', '#fff'); txt(c, 'running on the board, no cloud', 490, 155, '400 18px Barlow, Arial', '#9FDDE0'); txt(c, Math.round(28 + Math.sin(t * 3) * 2) + ' fps', 490, 220, '600 44px Barlow, Arial', '#3DDC84'); }
};

/* ---------- workstation demos: the monitor of the computer you sit at ---------- */
let demo = null;
const DEMO_NAME = { 'Workstation PC': 'training and running an object detector on the RTX card', 'Mac mini': 'converting a model with Core ML and testing it on device', 'Mac Studio': 'a language model answering questions, all on this machine', 'ASUS Ascent GX10': 'a large language model streaming its answer' };
function onSit(s) {
  const x = X(); if (x.book && x.book.key === seatKey(s)) { x.book.sat = true; save(); A.toast('Your booked workstation', 'Booked for ' + x.book.slot + '. Welcome back.', 2600); event(); }
  if (!s.pc || !s.mon || !s.machine) return;
  const cv = document.createElement('canvas'); cv.width = 768; cv.height = 432; const tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding;
  const bb = new THREE.Box3().setFromObject(s.mon), c = bb.getCenter(new THREE.Vector3()); if (!s.mon.geometry.boundingBox) s.mon.geometry.computeBoundingBox();
  const gs = s.mon.geometry.boundingBox.getSize(new THREE.Vector3()), mesh = new THREE.Mesh(new THREE.PlaneGeometry(gs.x || 0.597, gs.y || 0.336), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  s.mon.matrixWorld.decompose(mesh.position, mesh.quaternion, mesh.scale); const n = new THREE.Vector3(s.x - c.x, 0, s.z - c.z).normalize(); mesh.position.addScaledVector(n, 0.004);
  const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(mesh.quaternion); if (fwd.dot(n) < 0) mesh.rotateY(Math.PI);
  A.scene.add(mesh); demo = { s, mesh, cv, ctx: cv.getContext('2d'), tex, t: 0, last: 0, kind: s.machine, counted: x.demo.includes(s.machine) };
  setTimeout(() => { if (demo && demo.s === s) A.toast('Demo: ' + s.machine, DEMO_NAME[s.machine] || '', 3200); }, 1700);
}
function onStand() { if (!demo) return; A.scene.remove(demo.mesh); demo.tex.dispose(); demo = null; }
function demoTick(dt, now) {
  if (!demo) return; demo.t += dt; if (now - demo.last < 80) return; demo.last = now;
  const { ctx: c, cv } = demo, W = cv.width, H = cv.height, t = demo.t; SCREEN[demo.kind](c, W, H, t); demo.tex.needsUpdate = true;
  if (!demo.counted && t > 6) { demo.counted = true; const x = X(); if (!x.demo.includes(demo.kind)) { x.demo.push(demo.kind); save(); event(); } }
}
const mono = '15px Menlo, Consolas, monospace';
const SCREEN = {
  'Workstation PC'(c, W, H, t) { c.fillStyle = '#0d1117'; c.fillRect(0, 0, W, H); const k = t % 16;
    txt(c, 'train.py · RTX 5060 Ti · CUDA', 20, 30, '600 18px Barlow, Arial', '#76b900');
    if (k < 8) { const ep = Math.min(50, Math.floor(k * 6.5)); txt(c, `epoch ${ep}/50   loss ${(1.9 * Math.exp(-ep / 14) + 0.12).toFixed(3)}   mAP50 ${(0.2 + 0.68 * (1 - Math.exp(-ep / 12))).toFixed(2)}`, 20, 64, mono, '#c9d1d9');
      c.strokeStyle = '#30363d'; c.strokeRect(20, 90, W - 40, H - 140); c.strokeStyle = '#58a6ff'; c.lineWidth = 3; c.beginPath(); for (let e = 0; e <= ep; e++) { const px = 20 + (W - 40) * e / 50, py = 90 + (H - 140) * (1 - Math.exp(-e / 14)) * 0.9; e ? c.lineTo(px, py) : c.moveTo(px, py); } c.stroke(); c.lineWidth = 1;
      c.fillStyle = '#76b900'; c.fillRect(20, H - 34, (W - 40) * (0.82 + Math.sin(t * 5) * 0.06), 12); txt(c, 'GPU', 24, H - 40, '600 12px Barlow, Arial', '#8b949e'); }
    else { c.fillStyle = '#3a4250'; c.fillRect(20, 50, W - 40, H - 70); c.fillStyle = '#58606e'; c.fillRect(20, H - 120, W - 40, 100); const cx = 60 + ((k - 8) * 70) % (W - 200);
      c.fillStyle = '#19A7AC'; c.fillRect(cx, H - 160, 130, 60); c.fillStyle = '#e0607e'; c.fillRect(W - 220, H - 230, 40, 110); c.beginPath(); c.arc(W - 200, H - 245, 18, 0, 7); c.fill();
      const box = (x, y, w, h, l) => { c.strokeStyle = '#3DDC84'; c.lineWidth = 3; c.strokeRect(x, y, w, h); c.fillStyle = '#3DDC84'; c.fillRect(x, y - 20, 110, 20); txt(c, l, x + 4, y - 5, '600 13px Barlow, Arial', '#0d1117'); c.lineWidth = 1; };
      box(cx - 6, H - 168, 142, 76, 'robot car 0.93'); box(W - 228, H - 270, 58, 158, 'person 0.96'); txt(c, 'live · 62 fps', W - 150, 76, mono, '#3DDC84'); } },
  'Mac mini'(c, W, H, t) { c.fillStyle = '#f5f5f7'; c.fillRect(0, 0, W, H); c.fillStyle = '#e5e5ea'; c.fillRect(0, 0, W, 34); txt(c, 'Terminal · coremltools', 20, 23, '600 15px Helvetica, Arial', '#333');
    const L = ['$ python convert.py --model detector.pt', 'Loading PyTorch model…', 'Tracing graph…', 'Converting to ML Program (FP16)…', 'Saved detector.mlpackage', '$ python bench.py --device ane', 'Neural Engine · 4.1 ms per frame', 'Ready to deploy to the app']; const n = Math.min(L.length, Math.floor((t % 14) * 0.9) + 1);
    L.slice(0, n).forEach((l, i) => txt(c, l, 24, 70 + i * 30, mono, i === n - 1 && i >= 6 ? '#0a7d33' : '#1d1d1f')); },
  'Mac Studio'(c, W, H, t) { c.fillStyle = '#1e1f24'; c.fillRect(0, 0, W, H); txt(c, 'Local chat · running offline on this Mac Studio', 20, 30, '600 17px Helvetica, Arial', '#9FDDE0');
    const q = 'How does the UNO Q talk to its microcontroller?', a = 'The UNO Q has two brains. Linux runs on the Qualcomm QRB2210, and real-time jobs run on the STM32U585. They pass messages over a bridge, so Python on Linux can ask the microcontroller to read a sensor or drive a motor.';
    c.fillStyle = '#19A7AC'; c.fillRect(W - 470, 60, 450, 60); txt(c, q, W - 456, 96, '400 16px Helvetica, Arial', '#fff');
    const n = Math.floor(Math.max(0, (t % 18) - 1) * 18), s = a.slice(0, n), words = s.split(' '); let line = '', y = 160; c.font = '400 17px Helvetica, Arial'; c.fillStyle = '#e8e8ea';
    for (const w of words) { if (c.measureText(line + w).width > W - 80) { c.fillText(line, 30, y); line = ''; y += 26; } line += w + ' '; } c.fillText(line + (n < a.length && Math.sin(t * 8) > 0 ? '▍' : ''), 30, y); },
  'ASUS Ascent GX10'(c, W, H, t) { c.fillStyle = '#05080a'; c.fillRect(0, 0, W, H); txt(c, 'ASUS Ascent GX10 · 70B model · local inference', 20, 30, '600 17px Barlow, Arial', '#76b900');
    const k = Math.floor(t * 14); for (let r = 0; r < 11; r++) { let s = ''; for (let i = 0; i < 52; i++) s += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ abcdefghijklmnopqrstuvwxyz'[(r * 31 + i * 7 + (r < (k / 52) % 11 ? 0 : k)) % 53]; txt(c, s.slice(0, r === Math.floor(k / 52) % 11 ? k % 52 : 52), 24, 70 + r * 26, mono, r === Math.floor(k / 52) % 11 ? '#c9f7c9' : 'rgba(201,247,201,.35)'); }
    c.fillStyle = '#76b900'; c.fillRect(20, H - 40, (W - 40) * (0.6 + 0.35 * Math.abs(Math.sin(t))), 10); txt(c, 'tokens/s ' + Math.round(18 + Math.sin(t * 2) * 3), W - 150, H - 50, mono, '#76b900'); }
};

/* ---------- room controls: lights, the big screens and the LED wall ---------- */
function roomPanel() {
  open('Room <b>controls</b>', 'Innovation Lab · lights, screens and LED wall', keyLine('Click to switch · Esc to close', 'Tap to switch · × to close'), null);
  const draw = () => {
    const S = A.S, m = A.Slides.mode;
    $('#ixB').innerHTML = `<div class="ix-room"><div><h4>Lights</h4><div class="ix-seg" data-k="light"><button data-v="on" class="${S.dim ? '' : 'on'}"><b>Lights on</b><small>Normal working light</small></button><button data-v="dim" class="${S.dim ? 'on' : ''}"><b>Presentation</b><small>The room dims, screens stay bright</small></button></div></div>
      <div><h4>Big screens and LED wall</h4><div class="ix-seg" data-k="screen"><button data-v="slides" class="${m === 'slides' ? 'on' : ''}"><b>Slideshow</b><small>Lab renders and reference photos</small></button><button data-v="qr" class="${m === 'qr' ? 'on' : ''}"><b>QR poster</b><small>Scan to play this game on a phone</small></button><button data-v="off" class="${m === 'off' ? 'on' : ''}"><b>Off</b><small>Every big screen goes dark</small></button></div></div>
      <p class="mut ix-small">The QR poster is the same one made for the real LED wall. It opens the simulator on a phone.</p></div>`;
    $$('.ix-seg button').forEach(b => b.onclick = () => { const k = b.parentNode.dataset.k, v = b.dataset.v, x = X();
      if (k === 'light') { S.dim = v === 'dim'; if (S.setSwitch) S.setSwitch(); if (S.dim) x.dimmed = true; }
      else { A.Slides.mode = v; if (v === 'qr') x.qr = true; }
      if (x.qr && x.dimmed && !S.dim && A.Slides.mode === 'slides') x.normal = true;
      save(); event(); draw(); });
  };
  draw();
}

/* ---------- VR headset: a first-person walk on a giant UNO Q ---------- */
let vrProp = null, VR = null;
function buildVR() {
  const x = 2.34, z = 3.15, y = A.topAt(x, z, 1.4); if (y < 0.4) return;
  const stand = new THREE.Group(); const base = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.012, 24), M('#e9ecef', 0.4)); base.position.y = 0.006; stand.add(base);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 10), M('#c9ced6', 0.3, 0.6)); post.position.y = 0.09; stand.add(post);
  const hs = vrHeadset(); hs.position.y = 0.17; hs.rotation.y = -Math.PI / 2; stand.add(hs); stand.position.set(x, y, z); A.scene.add(stand); vrProp = stand;
  const f = A.freeSpot(1.6, 3.18); A.PROPS.push({ x: f[0], z: f[1], r: 1.15, btn: 'VR', label: () => 'Put on the VR headset', act() { vrIntro(); } });
}
function vrIntro() {
  const x = X();
  open('VR <b>headset</b>', 'A first-person scene', keyLine('Esc to close', '× to close'), null);
  $('#ixB').innerHTML = `<div class="ix-vr"><div class="ix-vrart"></div><div><div class="kick">Inside the UNO Q</div><h3>Shrink onto the board</h3><p>You stand on an UNO Q, the size of a grain of rice. Walk across the board and find its three main chips: the Qualcomm processor that runs Linux, the microcontroller for real-time jobs, and the memory.</p>
    <p class="mut">${TOUCH ? 'Left thumb to walk, drag on the right to look. Tap Exit to take the headset off.' : 'W A S D to walk, mouse to look, Shift to run. E or Esc takes the headset off.'}</p><p class="mut ix-small">Found so far: ${x.chips.length} of 3. A demo headset for this game; it is not on the lab hardware list.</p><button class="btn btn-p" id="vrGo">Put it on</button></div></div>`;
  $('#vrGo').onclick = () => { close(true); A.S.modal = false; vrEnter(); };
}
function chipTex(lines, w, h, base = '#2a2e38') {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = 'rgba(255,255,255,.08)'; x.lineWidth = 6; x.strokeRect(10, 10, c.width - 20, c.height - 20);
  x.fillStyle = '#eef3fa'; x.textAlign = 'center'; lines.forEach((l, i) => { x.font = (i ? '400 ' : '600 ') + (i ? 30 : 46) + 'px Barlow, Arial'; x.fillText(l, c.width / 2, c.height / 2 - (lines.length - 1) * 24 + i * 52); });
  x.beginPath(); x.arc(40, 40, 10, 0, 7); x.fill(); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
}
function pcbTex() {
  const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); x.fillStyle = '#0c4f37'; x.fillRect(0, 0, 1024, 1024);
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  x.strokeStyle = 'rgba(120,210,160,.35)'; x.lineWidth = 3; for (let i = 0; i < 140; i++) { let px = r() * 1024, py = r() * 1024; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 4; k++) { if (r() < 0.5) px += (r() - 0.5) * 300; else py += (r() - 0.5) * 300; x.lineTo(px, py); } x.stroke(); }
  x.fillStyle = 'rgba(214,180,90,.8)'; for (let i = 0; i < 260; i++) { x.beginPath(); x.arc(r() * 1024, r() * 1024, 3 + r() * 3, 0, 7); x.fill(); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 2); return t;
}
const CHIPS = [
  { id: 'qrb', n: 'Qualcomm Dragonwing QRB2210', d: 'The Linux brain: four cores run Debian, Python and AI models', x: -4, z: -2.5, w: 4.2, dd: 4.2, h: 0.5, goal: true },
  { id: 'stm', n: 'STM32U585 microcontroller', d: 'The real-time brain: sensors, motors and timing', x: 6.5, z: 2.5, w: 2.8, dd: 2.8, h: 0.4, goal: true },
  { id: 'ram', n: 'LPDDR4X memory', d: '4 GB of working memory for the Linux side', x: -4, z: 3.6, w: 3.6, dd: 2.2, h: 0.35, goal: true },
  { id: 'emmc', n: 'eMMC storage', d: '32 GB holds Linux, your code and models', x: -10.5, z: -1, w: 3, dd: 2.4, h: 0.35 },
  { id: 'wifi', n: 'Wi-Fi 5 and Bluetooth 5.1', d: 'The radio module, under its metal shield', x: 4.5, z: -6.2, w: 3.4, dd: 2.6, h: 0.45, metal: true },
  { id: 'usb', n: 'USB-C port', d: 'Power, data and a display, all through one cable', x: -15.2, z: 4.5, w: 2.6, dd: 3.4, h: 1.2, metal: true },
  { id: 'qwiic', n: 'Qwiic connector', d: 'Plug Modulinos in here, no soldering', x: 13.5, z: -5, w: 1.6, dd: 1.1, h: 0.8, white: true }
];
function makeVR() {
  const sc = new THREE.Scene(); sc.background = new THREE.Color('#071022'); sc.fog = new THREE.Fog('#071022', 14, 46);
  sc.add(new THREE.HemisphereLight(0xcfe8ff, 0x0b2a20, 0.9)); const dl = new THREE.DirectionalLight(0xffffff, 0.9); dl.position.set(8, 20, 6); sc.add(dl);
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(34, 0.6, 22), new THREE.MeshStandardMaterial({ map: pcbTex(), roughness: 0.6 })); pcb.position.y = -0.3; sc.add(pcb);
  const items = [];
  CHIPS.forEach(ch => {
    const mat = ch.metal ? M('#b8bec8', 0.35, 0.8) : ch.white ? M('#f2f2f2', 0.5) : new THREE.MeshStandardMaterial({ map: chipTex([ch.n.split(' ').slice(-1)[0] === 'microcontroller' ? 'STM32U585' : ch.n.split(' ')[0], ch.id === 'qrb' ? 'QRB2210' : ''], ch.w, ch.dd), roughness: 0.5 });
    const top = ch.metal || ch.white ? mat : [M('#16181d', 0.6), M('#16181d', 0.6), mat, M('#16181d', 0.6), M('#16181d', 0.6), M('#16181d', 0.6)];
    const m = new THREE.Mesh(new THREE.BoxGeometry(ch.w, ch.h, ch.dd), top); m.position.set(ch.x, ch.h / 2, ch.z); sc.add(m);
    if (!ch.metal && !ch.white) { const pm = M('#c9b37a', 0.3, 0.9); for (let i = 0; i < 10; i++) { [[-1, 0], [1, 0]].forEach(([sx]) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.08, 0.14), pm); p.position.set(ch.x + sx * (ch.w / 2 + 0.12), 0.04, ch.z - ch.dd / 2 + 0.2 + i * (ch.dd - 0.4) / 9); sc.add(p); }); } }
    const lb = sign(ch.n, ch.d.indexOf(':') > 0 ? ch.d.slice(0, ch.d.indexOf(':')) : ch.d.length > 40 ? '' : ch.d, 2.6, ch.goal ? '#F2A93B' : '#19A7AC'); lb.position.set(ch.x, ch.h + 2.0, ch.z); lb.material.depthTest = true; sc.add(lb);
    let ring = null; if (ch.goal) { ring = new THREE.Mesh(new THREE.RingGeometry(Math.max(ch.w, ch.dd) * 0.75, Math.max(ch.w, ch.dd) * 0.75 + 0.25, 48), new THREE.MeshBasicMaterial({ color: col('#F2A93B'), transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.set(ch.x, 0.03, ch.z); sc.add(ring); }
    items.push({ ch, m, ring, lb });
  });
  /* header pins along both long edges, an LED matrix and a few small parts */
  const pin = new THREE.InstancedMesh(new THREE.BoxGeometry(0.28, 1.1, 0.28), M('#d8c27a', 0.3, 0.9), 64), hdr = M('#111', 0.7); let k = 0; const o = new THREE.Object3D();
  [-10.2, 10.2].forEach(z => { const bar = new THREE.Mesh(new THREE.BoxGeometry(26, 0.9, 0.9), hdr); bar.position.set(1, 0.45, z); sc.add(bar); for (let i = 0; i < 32; i++) { o.position.set(-11.4 + i * 0.8, 1.2, z); o.updateMatrix(); pin.setMatrixAt(k++, o.matrix); } }); sc.add(pin);
  const led = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.12, 0.2), new THREE.MeshBasicMaterial({ color: col('#ff3b3b') }), 104); k = 0; for (let r = 0; r < 8; r++) for (let c = 0; c < 13; c++) { o.position.set(4 + c * 0.55, 0.06, 6 + r * 0.42); o.updateMatrix(); led.setMatrixAt(k++, o.matrix); } sc.add(led);
  const ll = sign('8 × 13 LED matrix', 'draw icons and text', 3, '#19A7AC'); ll.position.set(7.3, 1.8, 7.5); sc.add(ll);
  for (let i = 0; i < 40; i++) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.25, 0.28), M(i % 3 ? '#2b2b2b' : '#8a6a3b', 0.6)); r.position.set(-14 + ((i * 7.3) % 28), 0.12, -9 + ((i * 4.7) % 18)); if (CHIPS.some(ch => Math.abs(r.position.x - ch.x) < ch.w / 2 + 0.6 && Math.abs(r.position.z - ch.z) < ch.dd / 2 + 0.6)) continue; sc.add(r); }
  const camV = new THREE.PerspectiveCamera(80, innerWidth / innerHeight, 0.05, 80); camV.rotation.order = 'YXZ';
  return { sc, cam: camV, items, x: 0, z: 7.5, led };
}
function vrEnter() {
  if (A.S.vr) return; if (!VR) VR = makeVR(); const x = X(); x.vr = true; save();
  VR.saved = { view: A.S.view, yaw: A.P.yaw, pitch: A.P.pitch }; VR.x = 0; VR.z = 7.5; A.P.yaw = 0; A.P.pitch = -0.15;
  if (A.S.view !== 'fp') A.setView('fp'); A.S.vr = true; if (held) held.visible = false;
  document.body.classList.add('vr-on'); $('#vrfx').classList.remove('hide'); vrHud(); A.promptTick(); event();
  A.toast('Headset on', 'Find the three glowing chips', 2200);
}
function vrExit() {
  if (!A.S.vr) return; A.S.vr = false; document.body.classList.remove('vr-on'); $('#vrfx').classList.add('hide');
  if (VR.saved) { A.P.yaw = VR.saved.yaw; A.P.pitch = VR.saved.pitch; if (VR.saved.view !== 'fp') A.setView(VR.saved.view); }
  A.promptTick(); A.renderObjectives(); A.renderBadges();
}
function vrHud() { const n = X().chips.length; $('#vrTxt').textContent = n >= 3 ? 'All three chips found · take a look round, then take the headset off' : n + ' of 3 chips found · walk up to the orange rings'; }
function vrStep(fx, fz, dt, run) {
  if (!VR) return; const sp = run ? 7 : 4, sy = Math.sin(A.P.yaw), cy = Math.cos(A.P.yaw);
  VR.x = Math.max(-16, Math.min(16, VR.x + (-sy * fz + cy * fx) * sp * dt)); VR.z = Math.max(-10.6, Math.min(10.6, VR.z + (-cy * fz - sy * fx) * sp * dt));
  VR.items.forEach(it => { const ch = it.ch; if (!ch.goal) return; const d = Math.hypot(VR.x - ch.x, VR.z - ch.z); const x = X();
    if (d < Math.max(ch.w, ch.dd) * 0.75 + 1.2 && !x.chips.includes(ch.id)) { x.chips.push(ch.id); save(); vrHud(); A.toast('Chip found: ' + ch.n, ch.d + (x.chips.length >= 3 ? ' · all three found' : ' · ' + x.chips.length + ' of 3'), 3000); event(); } });
}
function renderVR(R, dt) {
  if (!VR) return false; const c = VR.cam, t = performance.now() / 1000;
  let h = 1.0; VR.items.forEach(it => { const ch = it.ch; if (Math.abs(VR.x - ch.x) < ch.w / 2 && Math.abs(VR.z - ch.z) < ch.dd / 2) h = Math.max(h, ch.h + 1.0); }); VR.y = VR.y === undefined ? h : VR.y + (h - VR.y) * Math.min(1, dt * 6);
  c.position.set(VR.x, VR.y, VR.z); c.rotation.set(A.P.pitch, A.P.yaw, 0); const asp = innerWidth / innerHeight; if (c.aspect !== asp) { c.aspect = asp; c.updateProjectionMatrix(); }
  const got = X().chips; VR.items.forEach(it => { if (it.ring) { it.ring.material.color.set(got.includes(it.ch.id) ? col('#3DDC84') : col('#F2A93B')); it.ring.material.opacity = 0.55 + Math.sin(t * 3) * 0.3; } });
  R.render(VR.sc, c); return true;
}

/* ---------- booking terminal ---------- */
const KIOSK = { x: 2.2, z: -2.9 }; /* in the lobby, beside the lab entrance and clear of the fire extinguisher */
let tent = null, kioskTex = null;
const seatKey = s => s.x.toFixed(2) + ',' + s.z.toFixed(2);
function stations() {
  const L = A.SEATS.filter(s => s.pc && s.machine), row = L.filter(s => s.machine === 'Workstation PC' || s.machine === 'Mac mini').sort((a, b) => a.z - b.z), alc = L.filter(s => !row.includes(s)).sort((a, b) => a.x - b.x);
  return row.map((s, i) => ({ s, n: 'Station ' + (i + 1) + ' · ' + s.machine, where: 'AI compute row' })).concat(alc.map(s => ({ s, n: s.machine, where: 'Window desks' })));
}
function buildKiosk() {
  const g = new THREE.Group(); const post = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.0, 0.18), M('#e9ecef', 0.45)); post.position.y = 0.5; g.add(post);
  const foot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.34), M('#13246B', 0.6)); foot.position.y = 0.015; g.add(foot);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.285, 0.05, 0.185), M('#19A7AC', 0.4)); stripe.position.y = 0.82; g.add(stripe);
  const c = document.createElement('canvas'); c.width = 512; c.height = 360; const x = c.getContext('2d'); const gr = x.createLinearGradient(0, 0, 512, 360); gr.addColorStop(0, '#0B1640'); gr.addColorStop(1, '#0E6F78'); x.fillStyle = gr; x.fillRect(0, 0, 512, 360);
  x.fillStyle = '#9FDDE0'; x.font = '600 26px Barlow, Arial'; x.fillText('INNOVATION LAB', 36, 70); x.fillStyle = '#fff'; x.font = '300 52px Barlow, Arial'; x.fillText('Book a', 36, 150); x.fillText('workstation', 36, 210); x.fillStyle = '#19A7AC'; x.fillRect(36, 260, 200, 52); x.fillStyle = '#fff'; x.font = '600 24px Barlow, Arial'; x.fillText('Tap to start', 58, 294);
  kioskTex = new THREE.CanvasTexture(c); kioskTex.encoding = THREE.sRGBEncoding;
  const scr = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.29, 0.03), [M('#111'), M('#111'), M('#111'), M('#111'), new THREE.MeshBasicMaterial({ map: kioskTex, toneMapped: false }), M('#111')]); scr.position.set(0, 1.12, 0.02); scr.rotation.x = -0.35; g.add(scr);
  /* its back to the lab wall, the screen to the corridor */
  const a = Math.PI; g.rotation.y = a; g.position.set(KIOSK.x, 0, KIOSK.z); A.scene.add(g);
  block(KIOSK.x, KIOSK.z, 0.2);
  const f = A.freeSpot(KIOSK.x + Math.sin(a) * 0.55, KIOSK.z + Math.cos(a) * 0.55);
  A.PROPS.push({ x: f[0], z: f[1], r: 1.1, btn: 'Book', label: () => X().book ? 'Booking terminal: see or change your booking' : 'Book a workstation', act() { openBooking(); } });
  placeTent();
}
function days() { const out = [], d = new Date(); for (let i = 0; i < 5; i++) { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i); out.push({ k: x.toISOString().slice(0, 10), n: i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : x.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) }); } return out; }
const SLOTS = ['09:00 to 11:00', '11:00 to 13:00', '13:00 to 15:00', '15:00 to 17:00', '17:00 to 19:00'];
const takenBy = (st, day, slot) => ((st.length * 7 + day.charCodeAt(9) * 3 + slot * 5) % 4) === 0; /* some slots already taken, the same on every visit */
function openBooking() {
  const x = X(), L = stations(); let sel = { st: 0, day: 1, slot: 1, name: x.book ? x.book.name : 'Visitor' };
  open('Book a <b>workstation</b>', 'Innovation Lab · AI compute row and window desks', keyLine('Esc to close', '× to close'), null);
  const D = days();
  const draw = () => {
    if (x.book) { const b = x.book;
      $('#ixB').innerHTML = `<div class="ix-ticket"><div class="kick">Booking confirmed</div><h3>${esc(b.label)}</h3><p>${esc(b.dayName)} · ${esc(b.slot)}</p><p class="ix-code">${esc(b.code)}</p><p class="mut">Booked for ${esc(b.name)} · ${esc(b.where)}. A reserved card now stands on the desk: go and sit there.</p><p class="mut ix-small">Demo only: this does not book a real computer in the lab.</p><div class="ix-row"><button class="btn btn-g" id="bkCancel">Cancel booking</button><button class="btn btn-p" id="bkOk">Done</button></div></div>`;
      $('#bkCancel').onclick = () => { x.book = null; save(); placeTent(); draw(); }; $('#bkOk').onclick = () => close(); return; }
    const st = L[sel.st];
    $('#ixB').innerHTML = `<div class="ix-book"><div><h4>1 · Choose a computer</h4><div class="ix-list">${L.map((q, i) => `<button data-i="${i}" class="${i === sel.st ? 'on' : ''}"><b>${esc(q.n)}</b><small>${esc(q.where)}${q.s.npc ? ' · in use now' : ''}</small></button>`).join('')}</div></div>
      <div><h4>2 · Day</h4><div class="ix-pills" id="bkDay">${D.map((d, i) => `<button data-i="${i}" class="${i === sel.day ? 'on' : ''}">${esc(d.n)}</button>`).join('')}</div>
      <h4>3 · Time</h4><div class="ix-pills" id="bkSlot">${SLOTS.map((s, i) => { const tk = st && takenBy(seatKey(st.s), D[sel.day].k, i); return `<button data-i="${i}" class="${i === sel.slot && !tk ? 'on' : ''} ${tk ? 'off' : ''}" ${tk ? 'disabled' : ''}>${s}${tk ? ' · taken' : ''}</button>`; }).join('')}</div>
      <h4>4 · Name on the booking</h4><input id="bkName" maxlength="18" value="${esc(sel.name)}" autocomplete="off">
      <button class="btn btn-p" id="bkGo">Confirm booking</button><p class="mut ix-small">Demo only: nothing is reserved in the real lab.</p></div></div>`;
    if (st && takenBy(seatKey(st.s), D[sel.day].k, sel.slot)) { const free = SLOTS.findIndex((_, i) => !takenBy(seatKey(st.s), D[sel.day].k, i)); if (free >= 0 && free !== sel.slot) { sel.slot = free; return draw(); } }
    $('.ix-list').onclick = e => { const b = e.target.closest('button'); if (b) { sel.st = +b.dataset.i; sel.name = $('#bkName').value; draw(); } };
    $('#bkDay').onclick = e => { const b = e.target.closest('button'); if (b) { sel.day = +b.dataset.i; sel.name = $('#bkName').value; draw(); } };
    $('#bkSlot').onclick = e => { const b = e.target.closest('button'); if (b && !b.disabled) { sel.slot = +b.dataset.i; sel.name = $('#bkName').value; draw(); } };
    $('#bkName').addEventListener('keydown', e => e.stopPropagation());
    $('#bkGo').onclick = () => { const name = ($('#bkName').value || 'Visitor').trim().slice(0, 18) || 'Visitor', q = L[sel.st];
      x.book = { key: seatKey(q.s), label: q.n, where: q.where, day: D[sel.day].k, dayName: D[sel.day].n, slot: SLOTS[sel.slot], name, code: 'IL-' + String(1000 + Math.floor(Math.random() * 9000)), sat: false };
      save(); placeTent(); event(); A.toast('Workstation booked', q.n + ' · ' + D[sel.day].n + ' ' + SLOTS[sel.slot], 2600); draw(); };
  };
  draw();
}
function placeTent() {
  if (tent) { A.scene.remove(tent); tent = null; } const b = X().book; if (!b) return;
  const s = A.SEATS.find(q => seatKey(q) === b.key); if (!s || !s.mon) return;
  const c = new THREE.Box3().setFromObject(s.mon).getCenter(new THREE.Vector3()), px = c.x + (s.x - c.x) * 0.42, pz = c.z + (s.z - c.z) * 0.42, y = A.topAt(px, pz, 1.0);
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 128); x.fillStyle = '#19A7AC'; x.fillRect(0, 0, 256, 34);
  x.fillStyle = '#fff'; x.font = '600 22px Barlow, Arial'; x.fillText('RESERVED', 16, 25); x.fillStyle = '#0B1640'; x.font = '600 26px Barlow, Arial'; x.fillText(b.name, 16, 72); x.font = '400 19px Barlow, Arial'; x.fillText(b.dayName + ' ' + b.slot.split(' ')[0], 16, 104);
  const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.7 });
  tent = new THREE.Group(); [-1, 1].forEach(sd => { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.08), m); p.position.set(0, 0.038, sd * 0.012); p.rotation.x = sd * 0.3; if (sd < 0) p.rotation.y = Math.PI; tent.add(p); });
  tent.position.set(px, y, pz); tent.rotation.y = Math.atan2(s.x - c.x, s.z - c.z); A.scene.add(tent);
}

/* ---------- people: their space explained, then a quest ---------- */
const ZTALK = {
  minh: 'Welcome to Level 1. Four spaces: the Innovation Lab through this door, the Seminar Room, the Applied Research Room and the CS Lecturers Room. The lab is where the boards, printers and AI computers live.',
  thu: 'This is the AI compute row. Workstation PCs with RTX graphics alternate with Mac minis, and the Mac Studio and ASUS Ascent GX10 are at the window desks.',
  ben: 'You are at the teal tools wall: pegboard, parts bins, drawers and two 3D printers. FDM for strong parts, resin for fine detail.',
  elena: 'The Seminar Room is for lectures, demos and workshops. It has its own walls, with a door in the corner straight into the lab. Whatever is on the lectern shows on the big display.',
  clara: 'The CS Lecturers Room: our desks, a meeting table and the coffee counter. Students come here for consultations.',
  lukas: 'I look after all four rooms. The room controls by the lab door switch the lights and every big screen, including the LED wall.',
  aisha: 'The Applied Research Room is for research teams and capstone groups: team tables with power built in, and a quiet corner with bean bags.',
  sophie: 'This corridor joins all four rooms. The lab entrance is the opening beside the frosted window. A walkway on the street side leads straight from the lab to the exit.',
  marcus: 'The Workstation PCs have glass sides, so you can see the graphics card. They train the models the boards run.'
};
const QUESTS = [
  { id: 'tour', by: 'minh', who: 'Minh, by the lab door in the corridor', n: 'Lab tour', offer: 'Here is a quest: a proper tour. Visit all four spaces, talk to three people and inspect five parts. Parts are on the display wall counter and on the parts cart in the corner by the tools wall.',
    steps: [['Visit all four spaces', () => A.SAVE.visited.length >= 4], ['Talk to three people', x => x.talked.filter(i => i !== 'minh').length >= 3], ['Inspect five parts', x => x.insp.length >= 5]] },
  { id: 'boards', by: 'elena', who: 'Elena, at the Seminar Room lectern', n: 'Know your boards', offer: 'A quest from me: know your boards. Inspect the VENTUNO Q and the UNO Q 4GB on the display wall counter, then three Modulinos from the parts cart in the corner by the tools wall.',
    steps: [['Inspect the VENTUNO Q', x => x.insp.includes('ventuno')], ['Inspect the UNO Q 4GB', x => x.insp.includes('unoq4')], ['Inspect three Modulinos', x => x.insp.filter(i => /^m_/.test(i)).length >= 3]] },
  { id: 'compute', by: 'thu', who: 'Thu, in the AI compute row', n: 'Try the machines', offer: 'Quest for you: try the machines. Sit at a Workstation PC, at a Mac and at the ASUS Ascent GX10, and watch each demo on its screen.',
    steps: [['Watch the Workstation PC demo', x => x.demo.includes('Workstation PC')], ['Watch a Mac demo (Mac mini or Mac Studio)', x => x.demo.includes('Mac mini') || x.demo.includes('Mac Studio')], ['Watch the ASUS Ascent GX10 demo', x => x.demo.includes('ASUS Ascent GX10')]] },
  { id: 'maker', by: 'ben', who: 'Ben, at the 3D printers', n: 'Build something', offer: 'Quest: build something. Carry parts to the Maker bench under the window and build a project. Three different projects and you are a real maker.',
    steps: [['Pick up a part', x => x.carried], ['Build a project at the Maker bench', x => x.built.length >= 1], ['Build three different projects', x => x.built.length >= 3]] },
  { id: 'tech', by: 'lukas', who: 'Lukas, the lab technician (he walks between the rooms)', n: 'Tech check', offer: 'Can you help with a tech check? At the room controls by the lab door, put the QR poster on the LED wall, try presentation lighting, then set everything back to normal.',
    steps: [['Show the QR poster on the LED wall', x => x.qr], ['Try presentation lighting', x => x.dimmed], ['Back to normal: lights on, slideshow on', x => x.normal]] },
  { id: 'book', by: 'clara', who: 'Clara, in the CS Lecturers Room', n: 'Booked in', offer: 'Quest: book a workstation. Use the booking terminal in the corridor beside the lab door, then go and sit at the computer you booked.',
    steps: [['Book a workstation', x => !!x.book], ['Sit at your booked workstation', x => !!(x.book && x.book.sat)]] },
  { id: 'vr', by: 'elena', after: 'boards', who: 'Elena, at the Seminar Room lectern', n: 'Inside the chip', offer: 'Next quest: put on the VR headset on the display wall counter. You shrink onto an UNO Q. Find its three main chips.',
    steps: [['Put on the VR headset', x => x.vr], ['Find the three main chips', x => x.chips.length >= 3]] },
  { id: 'photo', by: 'minh', after: 'tour', who: 'Minh, by the lab door in the corridor', n: 'Say cheese', offer: 'One more: take a photo with someone from the lab in it. Press F, or the camera button, and frame them in the shot.',
    steps: [['Take a photo', x => x.photos >= 1], ['Take a photo with someone from the lab', x => x.withPeople]] }
];
const qstate = id => X().qs[id] || null;
const stepsDone = q => { const st = qstate(q.id); return st ? st.done.filter(Boolean).length : 0; };
function giverQuest(by) { return QUESTS.filter(q => q.by === by).find(q => { const st = qstate(q.id); if (st && st.fin) return false; return !q.after || (qstate(q.after) || {}).fin; }); }
function lines(id, say, line) {
  const out = []; if (ZTALK[id]) out.push(ZTALK[id]);
  const q = giverQuest(id), mine = QUESTS.filter(k => k.by === id);
  if (q) { const st = qstate(q.id); if (!st || st.done.every(d => !d)) out.push(q.offer); else { const i = st.done.findIndex(d => !d); out.push(q.n + ': ' + (i >= 0 ? 'next, ' + q.steps[i][0].toLowerCase() + '. ' + stepsDone(q) + ' of ' + q.steps.length + ' done.' : 'all done, thank you.')); } }
  else if (mine.length && mine.every(k => (qstate(k.id) || {}).fin)) out.push('You finished every quest I had. Thank you!');
  return out.length ? out.concat(say) : null;
}
function talked(id) {
  const x = X(); let ch = false; if (!x.talked.includes(id)) { x.talked.push(id); ch = true; }
  const q = giverQuest(id); if (q && !qstate(q.id)) { x.qs[q.id] = { done: q.steps.map(() => false) }; ch = true; A.toast('New quest: ' + q.n, q.steps.map(s => s[0]).join(' · '), 4200); }
  if (ch) { save(); event(); }
}
/* every change runs through here: steps done, quests finished, the score and the HUD */
let lastScore = null;
function evaluate() {
  const x = X(); let msg = null;
  QUESTS.forEach(q => { const st = x.qs[q.id]; if (!st || st.fin) return;
    q.steps.forEach((s, i) => { if (!st.done[i] && s[1](x)) { st.done[i] = true; msg = msg || ['Quest step done: ' + q.n, s[0] + ' · +25 points']; } });
    if (st.done.every(Boolean)) { st.fin = true; msg = ['Quest complete: ' + q.n, '+100 points · new badge in Goals and badges']; } });
  return msg;
}
function score() {
  const s = A.SAVE, x = X(), mini = s.mini || {};
  let n = (window.World ? World.points() : 0) + 10 * (s.visited || []).length + 5 * (s.seen || []).length + 20 * (s.hunt || []).length + 10 * x.insp.length + 50 * x.built.length + 20 * x.chips.length + (x.photos ? 15 : 0) + (x.book ? 30 : 0) + 10 * x.demo.length;
  n += 10 * ((s.stars || 0) + ['wire', 'ai', 'race', 'quiz', 'tap'].reduce((a, k) => a + (mini[k] || 0), 0));
  QUESTS.forEach(q => { const st = x.qs[q.id]; if (st) { n += 25 * st.done.filter(Boolean).length; if (st.fin) n += 100; } });
  return n;
}
const RANKS = [[0, 'Visitor'], [200, 'Explorer'], [500, 'Maker'], [900, 'Engineer'], [1400, 'Lab Pro']];
const rank = n => RANKS.filter(r => n >= r[0]).pop()[1];
function event() {
  const m = evaluate(); save(); if (m) { A.toast(m[0], m[1], 3200); if (window.Life && /complete/.test(m[0])) Life.event('quest'); }
  A.renderObjectives(); A.renderBadges();
}
function hud() {
  const el = $('#ixCarry'); if (!el) return;
  if (!carry.length) { el.classList.remove('on'); return; }
  $('span', el).innerHTML = `<b>${esc(short(carry[carry.length - 1]))}</b>${carry.length > 1 ? ` +${carry.length - 1}` : ''}`; el.classList.add('on');
  const dr = $('#ixDrink'); if (dr) dr.style.display = /^x:cup/.test(carry[carry.length - 1]) ? '' : 'none';
}
function refresh() {
  if (!A) return; const n = score(), el = $('#ixScore'); if (el) { el.querySelector('b').textContent = n.toLocaleString('en-US'); el.title = 'Score · ' + rank(n); }
  const pg = $('#ixRank'); if (pg) { const nx = RANKS.find(r => r[0] > n); pg.innerHTML = `<b>${n.toLocaleString('en-US')}</b> points · rank <b>${rank(n)}</b>${nx ? ` · ${nx[1]} at ${nx[0].toLocaleString('en-US')}` : ''}`; }
  if (lastScore !== null && n > lastScore) { const p = $('#ixPlus'); if (p) { p.textContent = '+' + (n - lastScore); p.classList.remove('go'); void p.offsetWidth; p.classList.add('go'); } }
  lastScore = n;
}
function goals() {
  if (!A) return []; const x = X();
  return QUESTS.map(q => { const st = x.qs[q.id], lock = q.after && !(x.qs[q.after] || {}).fin;
    if (!st) return ['Quest: ' + q.n, lock ? 'After ' + QUESTS.find(k => k.id === q.after).n + ' · ' + q.who : 'Talk to ' + q.who, false];
    if (st.fin) return ['Quest: ' + q.n, 'Done · +' + (100 + 25 * q.steps.length) + ' points', true];
    const i = st.done.findIndex(d => !d); return ['Quest: ' + q.n, q.steps[i][0] + ' · ' + stepsDone(q) + ' of ' + q.steps.length, false]; });
}
function badges() {
  if (!A) return []; const x = X(), fin = id => (x.qs[id] || {}).fin, b = [];
  const B = { tour: 'Tour Complete', boards: 'Board Expert', compute: 'Compute Crawler', maker: 'Maker Bench', tech: 'Tech Crew', book: 'Booked In', vr: 'Chip Diver', photo: 'Shutterbug' };
  for (const k in B) if (fin(k)) b.push(B[k]);
  if (x.built.length >= RECIPES.length) b.push('Master Builder');
  if (QUESTS.every(q => fin(q.id))) b.push('Quest Master');
  if (score() >= 1400) b.push('Lab Pro');
  return b;
}
function photo(cam) {
  const x = X(); x.photos++; let who = null;
  if (window.NPC && NPC.list) { const fr = new THREE.Frustum(), pm = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(pm);
    for (const n of NPC.list) { if (!n.g || !n.g.visible) continue; const p = new THREE.Vector3(n.x + (n.ox || 0), n.seat ? 1.1 : 1.45, n.z + (n.oz || 0)); if (fr.containsPoint(p) && p.distanceTo(cam.position) < 6) { who = n.name; break; } } }
  if (who && !x.withPeople) { x.withPeople = true; setTimeout(() => A.toast('Photo with ' + who, 'Saved with someone from the lab in the shot', 2600), 400); }
  save(); event();
}

/* ---------- HUD bits: score chip, carrying chip ---------- */
function buildHud() {
  const hl = $('#hud .hl'); if (!hl || $('#ixScore')) return;
  $('#goalsBtn').insertAdjacentHTML('beforeend', `<em class="ix-score" id="ixScore" title="Score"><b>0</b> pts<i id="ixPlus"></i></em>`);
  $('#hud').insertAdjacentHTML('beforeend', `<div class="chip" id="ixCarry"><span></span><button id="ixDrop">${TOUCH ? 'Drop' : '<kbd>Q</kbd> drop'}</button></div>`);
  $('#ixDrop').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); drop(); });
  $('#ixDrop').insertAdjacentHTML('beforebegin', `<button id="ixDrink" style="display:none">${TOUCH ? 'Drink' : '<kbd>R</kbd> drink'}</button>`);
  $('#ixDrink').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); drink(); });
  const pg = $('#pg-goals'); if (pg && !$('#ixRank')) pg.insertAdjacentHTML('afterbegin', '<p class="ix-rank" id="ixRank"></p>');
}

/* ---------- life cycle ---------- */
let evalT = 0;
function init(api) {
  A = api; T = api.T; X();
  buildHud(); buildBins(); buildBench(); buildVR(); buildKiosk();
  const m = evaluate(); save(); if (m) {} refresh(); A.renderObjectives(); A.renderBadges();
}
function tick(dt, now) {
  if (!A) return; heldTick(dt); demoTick(dt, now);
  if ((evalT += dt) > 1) { evalT = 0; const m = evaluate(); if (m) { save(); A.toast(m[0], m[1], 3200); A.renderObjectives(); A.renderBadges(); } else refresh(); }
  if (VR && A.S.vr) { VR.led.material.color.setHSL((now / 4000) % 1, 0.9, 0.55); }
}
window.Interact = { init, tick, give, drink, short, partModel: part, goals: () => goals().concat(window.Life ? Life.goals() : [], window.World ? World.goals() : []), badges: () => badges().concat(window.Life ? Life.badges() : [], window.World ? World.badges() : []), refresh, lines, talked, onSit, onStand, drop, roomPanel, vrStep, vrExit, renderVR, photo,
  open: id => { const b = binOf(id); if (b) openBin(b, id); }, openBench, openBooking, vrEnter, pickUp, close: () => close(), isOpen: () => !$('#ix').classList.contains('hide'), _state: () => X(), _carry: carry, _score: score, _quests: QUESTS, _bench: () => bench };
})();

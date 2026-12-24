/*! Qualcomm × Arduino Innovation Lab website and simulator. Designed and built by Duy Nguyen (Daniel), Industry Liaison Officer, Swinburne Vietnam, Ho Chi Minh City, 2026. */
/* Architecture fixes applied to the floor model when it loads (every page: game, Explore, Journey), from the owner's review of 25 Nov 2026.
   1. The Qualcomm column cladding stopped at 2.6 m and showed the bare red column below the 2.79 m ceiling: it now reaches the ceiling.
   2. Applied Research doorway: its left leaf swung into a bare structural column. The doorway is a single leaf now, hinged on the far side,
      with a fixed glass sidelight up to the column, and the column is clad.
   3. The side strips of the Qualcomm cladding passed through the corridor wall (broken teal lines in the corridor): removed.
   4. The bare column among the lab's petal tables is clad like the Qualcomm column; the orange base plates under every column are gone.
   5. CS Lecturers Room: the TV hung on the glass facade. A solid media wall now stands inside the glass at the end of the table, carrying the TV.
   6. The permanent robot test zone marking filled the walkway by the display wall: removed (the rolled test mat comes out when needed).
   7. Seminar Room: the front row of desks left the presenter about 0.8 m: removed.
   8. Lab entrance: hazard-striped door posts replaced with the teal trim used elsewhere; the sign is redrawn from the official logo files.
   9. Qualcomm × Arduino showcase (3 Dec 2026): cabinet fronts, alcove shelves and header graphics rebuilt, product cards with real photos (see showcase()).
  10. Workspace wall (22 Dec 2026): the real glass window is open again, with low desks under it and no niches or tall shelves (see windowWall()).
   window.LabFixes.apply(scene) is called by LabMerge before LabPCs. */
(function () {
'use strict';
const T = THREE, CEIL = 2.81; /* cladding tops: 2 cm above the 2.79 m ceiling, so the 2.80 m columns never show (Explore has no ceiling) */
const bbox = o => new T.Box3().setFromObject(o);
const drop = o => { if (o && o.parent) o.parent.remove(o); };
function addWorld(parent, mesh) { mesh.castShadow = mesh.receiveShadow = true; parent.updateMatrixWorld(true); parent.attach(mesh); return mesh; }
function box(w, h, d, mat, x, y, z, name, kind) { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.name = name || ''; if (kind) m.userData.kind = kind; m.updateMatrixWorld(true); return m; }
/* move every vertex above `above` (world height) to `to` */
function raiseTop(o, above, to) {
  const g = o.geometry = o.geometry.clone(), P = g.attributes.position, mw = o.matrixWorld, inv = mw.clone().invert(), v = new T.Vector3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(mw); if (v.y > above) { v.y = to; v.applyMatrix4(inv); P.setXYZ(i, v.x, v.y, v.z); } }
  P.needsUpdate = true; g.computeBoundingBox(); g.computeBoundingSphere();
}
/* white cladding with a teal stripe on each face, floor to ceiling, round a structural column */
function clad(col, white, teal) {
  const b = bbox(col), cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2, w = b.max.x - b.min.x + 0.06, d = b.max.z - b.min.z + 0.06;
  addWorld(col.parent, box(w, CEIL, d, white, cx, CEIL / 2, cz, 'column_clad'));
  [[0, d / 2 + 0.01, 0.2, 0.02], [0, -d / 2 - 0.01, 0.2, 0.02], [w / 2 + 0.01, 0, 0.02, 0.2], [-w / 2 - 0.01, 0, 0.02, 0.2]].forEach(([dx, dz, sx, sz]) =>
    addWorld(col.parent, box(sx, CEIL - 0.12, sz, teal, cx + dx, CEIL / 2, cz + dz, 'column_stripe')));
}
/* Workspace wall (22 Dec 2026): the corridor wall behind the workspace has a real glass window, 1.4 m wide with its sill at 1.0 m. The old design
   covered it with two arched niches, tall shelves and a lit bay sign. All of that is gone: three low desks (under 0.8 m) stand along the wall, nothing
   stands in front of the glass, and only the solid wall on each side carries a flat printed film. The structural column hides the left part of the
   window, so the frame is closed against the column. The box under the ceiling, with its blue light and Qualcomm sign, stays above the glass. */
const WIN = { x0: -3.44, x1: -2.66, y0: 1.0, y1: 1.9 }; /* the visible glass, right of the column */
function moveX(o, test, to) {
  const g = o.geometry = o.geometry.clone(), P = g.attributes.position, mw = o.matrixWorld, inv = mw.clone().invert(), v = new T.Vector3();
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(mw); if (test(v.x)) { v.z += (to - v.x) * 0.009; v.x = to; v.applyMatrix4(inv); P.setXYZ(i, v.x, v.y, v.z); } }
  P.needsUpdate = true; g.computeBoundingBox(); g.computeBoundingSphere();
}
function film(w, h, lines, seed) {
  const F = canvasMat(1400, Math.round(1400 * h / w)), W = F.c.width, H = F.c.height;
  const draw = () => {
    const x = F.x, g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0E6F78'); g.addColorStop(0.55, '#13246B'); g.addColorStop(1, '#0B1640'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    circuitLines(x, W, H, seed); circuitLines(x, W, H, seed * 7 + 3);
    /* the words stay in the upper half: monitors stand in front of the lower half */
    const step = H * 0.5 / lines.length, px = Math.min(step * 0.86, 150); x.textBaseline = 'middle'; x.textAlign = 'left';
    lines.forEach((t, i) => { const last = i === lines.length - 1; x.fillStyle = last ? '#9FDDE0' : '#fff'; x.font = (last ? 600 : 300) + ' ' + Math.round(px) + 'px Barlow, "Helvetica Neue", Arial, sans-serif'; x.fillText(t, W * 0.08, H * 0.07 + step * (i + 0.5)); });
    F.t.needsUpdate = true;
  };
  draw(); if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('300 100px Barlow'), document.fonts.load('600 100px Barlow')]).then(draw, () => {});
  return new T.Mesh(new T.PlaneGeometry(w, h), F.m);
}
function windowWall(sc, itemsOf) {
  const left = itemsOf(73)[0], right = itemsOf(75)[0]; if (!left || !right) return;
  /* niches, shelves, posts, printed backs, letters and the bay sign: everything above monitor height except the two back boards */
  const board = {};
  [left, right].forEach((it, k) => { const gone = []; it.traverse(o => { if (!o.isMesh) return; const b = bbox(o); if (b.max.y > 2.5 && b.min.y < 0.1) board[k] = o; else if (b.max.y > 1.3) gone.push(o); }); gone.forEach(drop); });
  /* the right board covered the glass: it now starts beside the frame */
  if (board[1]) moveX(board[1], x => x < WIN.x1 + 0.09, WIN.x1 + 0.09);
  /* the frame is closed against the column instead of running on behind it */
  let frame = null, par = null;
  sc.traverse(o => {
    if (!o.isMesh || o.userData.kind !== 'wall') return; const b = bbox(o);
    if (b.min.x < -4.15 || b.max.x > -2.57 || b.min.z < -2.65 || b.max.z > -2.3 || b.min.y < 0.9 || b.max.y > 1.97) return;
    if (b.max.x < WIN.x0) { frame = o; return; }
    if (b.min.x < WIN.x0) moveX(o, x => x < WIN.x0 - 0.02, WIN.x0 - 0.02);
  });
  if (frame) { const b = bbox(frame); par = frame.parent; addWorld(par, box(0.05, b.max.y - b.min.y, b.max.z - b.min.z, frame.material, WIN.x0 + 0.025, (b.min.y + b.max.y) / 2, (b.min.z + b.max.z) / 2 + 0.005, 'wall_window_post', 'wall')); drop(frame); }
  [[0, ['CONNECT', 'COLLABORATE', 'CREATE', 'IMPACT'], 11], [1, ['THINK BIG', 'START SMALL', 'SCALE FAST'], 23]].forEach(([k, lines, seed]) => {
    if (!board[k]) return; const b = bbox(board[k]), w = b.max.x - b.min.x - 0.04, y0 = 0.79, y1 = 2.11, m = film(w, y1 - y0, lines, seed);
    m.rotation.y = -0.009; m.position.set((b.min.x + b.max.x) / 2, (y0 + y1) / 2, b.max.z - 0.009 * w / 2 + 0.004); m.name = 'window_film'; m.updateMatrixWorld(true); addWorld(board[k].parent, m); m.castShadow = false;
  });
}
function signTexture(o) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 444; const x = c.getContext('2d'), old = o.material.map;
  const t = new T.CanvasTexture(c); t.flipY = old ? old.flipY : false; t.encoding = T.sRGBEncoding; t.anisotropy = 8;
  o.material = o.material.clone(); o.material.map = t; o.material.needsUpdate = true;
  const qc = new Image(), ar = new Image(); let n = 0;
  const draw = () => { if (++n < 2) return;
    x.save(); if (!t.flipY) { x.translate(0, c.height); x.scale(1, -1); } /* the model's sign UVs read the image upside down */
    x.fillStyle = '#f7f8fa'; x.fillRect(0, 0, c.width, c.height);
    /* the official Qualcomm file carries its clear space as transparent margin: draw only the mark, scaled evenly */
    const k = qc.naturalWidth / 4313, qs = [523 * k, 523 * k, 3266 * k, 601 * k];
    const qh = 118, qw = qh * qs[2] / qs[3], ah = 236, aw = ah * ar.width / ar.height; let px = 110;
    x.drawImage(qc, qs[0], qs[1], qs[2], qs[3], px, (c.height - qh) / 2, qw, qh); px += qw + 70;
    x.fillStyle = '#c4ccd6'; x.fillRect(px, 102, 4, 240); px += 74;
    x.drawImage(ar, px, (c.height - ah) / 2, aw, ah); px += aw + 70;
    x.fillStyle = '#c4ccd6'; x.fillRect(px, 102, 4, 240); px += 74;
    x.fillStyle = '#101a44'; x.textBaseline = 'middle'; x.font = '700 112px Barlow, "Helvetica Neue", Arial, sans-serif';
    x.fillText('INNOVATION', px, 172, c.width - px - 90); x.fillText('LAB', px, 300);
    x.restore(); t.needsUpdate = true; };
  const go = () => { qc.onload = ar.onload = draw; qc.src = 'img/qc_blue.png'; ar.src = 'img/ard_teal.png'; };
  if (document.fonts && document.fonts.load) document.fonts.load('700 112px Barlow').then(go, go); else go();
}
/* 9. Qualcomm × Arduino showcase (display wall, item 30), from the review of 3 Dec 2026.
   - The cabinet fronts (door strips, handles, Arduino storage labels) floated 25 cm in front of the cabinets: rebuilt on the cabinet face,
     with a label band that names each storage bay by device group (no quantities: public rule).
   - The alcove shelves were set half into the wall (the board models hung off the shelf edge) and the top row of placards covered the
     header graphic, which the rounded opening also cut off ("ARDUINO CLASSIC", "alcomm"): shelves, side panels and the backlit header are
     rebuilt inside the niche, following the Hanoi showcase: header with the logos and a DEMO row, then three lit shelves of display cards.
   - The placards were generic graphics: each card now shows a real product photo and name from the approved list (20 products shown).
   - Placeholder blocks on the counter (one clipped through the alcove frames, one sat inside the demo tray) are gone.
   Product photos and logos load from photos/ and img/ (official files, never redrawn or recoloured). */
const SHOWCASE = {
  /* rows bottom to top; every id is on the approved list (data.js) */
  ard: { rows: [['r4min', 'r3', 'h7', 'c33'], ['nanor4', 'nanoesp', 'nanomatter', 'nano33'], ['r4wifi', 'giga']], tags: ['UNO', 'NANO', 'PRO'] },
  qc: { rows: [['cam', 'hub', 'psu65', 'psu45'], ['unoq2', 'media', 'breakout', 'bug'], ['ventuno', 'unoq4']], tags: ['ARDUINO UNO Q', 'ARDUINO VENTUNO Q'] },
  names: { ventuno: ['VENTUNO Q', 'Arduino × Qualcomm'], unoq4: ['UNO Q 4GB', 'Arduino × Qualcomm'], unoq2: ['UNO Q 2GB', 'Arduino × Qualcomm'], media: ['UNO Media Carrier', 'Q-series accessory'],
    breakout: ['UNO Breakout Carrier', 'Q-series accessory'], bug: ['Bug Hopper', 'Q-series accessory'], cam: ['USB Camera', 'Q-series accessory'], hub: ['USB-C Hub 8 in 1', 'Q-series accessory'],
    psu65: ['65 W Power Supply', 'For VENTUNO Q'], psu45: ['45 W Power Supply', 'For UNO Q'], r4wifi: ['UNO R4 WiFi', 'UNO family'], giga: ['GIGA Display', 'Pro family'],
    nanor4: ['Nano R4', 'Nano family'], nanoesp: ['Nano ESP32', 'Nano family'], nanomatter: ['Nano Matter', 'Nano family'], nano33: ['Nano 33 BLE Rev2', 'Nano family'],
    r4min: ['UNO R4 Minima', 'UNO family'], r3: ['UNO Rev3', 'UNO family'], h7: ['Portenta H7', 'Pro family'], c33: ['Portenta C33', 'Pro family'] },
  bays: [['01', 'Arduino boards and Pro', '#3D9BE9'], ['02', 'Modulino', '#7C8CF8'], ['03', 'Learning kits', '#F2A93B'], ['04', 'Q-series accessories', '#5FC4C8'], ['05', 'UNO Q and VENTUNO Q', '#19A7AC']]
};
const lin = h => new T.Color(h).convertSRGBToLinear();
const stdM = (h, r, m) => new T.MeshStandardMaterial({ color: lin(h), roughness: r == null ? 0.6 : r, metalness: m || 0 });
function canvasMat(w, h, basic) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8;
  const m = basic ? new T.MeshBasicMaterial({ map: t, toneMapped: false }) : new T.MeshStandardMaterial({ map: t, roughness: 0.45 });
  return { c, x: c.getContext('2d'), t, m };
}
function rrect(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
function fitText(x, s, font, max) { let px = parseFloat(font.match(/(\d+)px/)[1]); do { x.font = font.replace(/\d+px/, px + 'px'); px -= 1; } while (x.measureText(s).width > max && px > 10); }
function circuitLines(x, w, h, seed) {
  let k = seed; const r = () => (k = (k * 16807) % 2147483647) / 2147483647;
  x.save(); x.strokeStyle = 'rgba(255,255,255,0.22)'; x.fillStyle = 'rgba(255,255,255,0.3)'; x.lineWidth = 2;
  for (let i = 0; i < 9; i++) { const left = i % 2 === 0; let px = left ? r() * w * 0.16 : w - r() * w * 0.16, py = h * (0.1 + 0.8 * r()); x.beginPath(); x.moveTo(px, py);
    for (let j = 0; j < 2; j++) { px += (left ? 1 : -1) * w * (0.03 + r() * 0.05); x.lineTo(px, py); py += (r() - 0.5) * h * 0.4; x.lineTo(px + (left ? 1 : -1) * 18, py); px += (left ? 1 : -1) * 18; }
    x.stroke(); x.beginPath(); x.arc(px, py, 4, 0, 7); x.fill(); }
  x.restore();
}
function showcase(sc, itemsOf) {
  const g = itemsOf(30)[0]; if (!g) return null;
  /* 1. take out what was misplaced (positions are in the wall's own frame: x along the wall, z out of it, y up) */
  const gone = [];
  g.children.forEach(o => { const p = o.position;
    if (!o.isMesh) { if (Math.abs(p.x) < 0.2 && Math.abs(p.y - 0.9) < 0.05) gone.push(o); return; } /* the placeholder block in the demo tray */
    if (p.z > 0.45 && p.y < 0.9) gone.push(o); /* floating door strips, handles, storage labels */
    else if (Math.abs(p.x) > 2.3 && p.y > 0.88 && p.y < 1.0 && p.z > 0.2) gone.push(o); /* boxes clipping through the alcove frames */
    else if (Math.abs(p.x) > 1.25 && Math.abs(p.x) < 2.75 && p.y > 0.95 && p.y < 1.9 && p.z < 0.21 && !(Math.abs(p.y - 1.395) < 0.01 && Math.abs(p.z - 0.012) < 0.003)) gone.push(o); /* shelves, LED strips, boards, placards, headers, side panels */
  });
  gone.forEach(drop);
  const add = (geo, m, x, y, z, rx) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); if (rx) o.rotation.x = rx; o.castShadow = o.receiveShadow = true; o.name = 'showcase'; g.add(o); return o; };
  const B = (w, h, d) => new T.BoxGeometry(w, h, d), P = (w, h) => new T.PlaneGeometry(w, h);
  const white = stdM('#f2f4f4', 0.35), panel = stdM('#eef1f1', 0.5), groove = stdM('#868d97', 0.7), metal = stdM('#cfd4da', 0.3, 0.6), navy = stdM('#0b1640', 0.5);
  const led = new T.MeshBasicMaterial({ color: lin('#effcff'), toneMapped: false });
  const todo = [];
  /* 2. alcoves: niche 1.31 m wide from 0.93 to 1.86 m, rounded top corners from 1.70 m; front frame at 0.30 m */
  const HW = 1.31, D0 = 0.014, D1 = 0.30;
  [['ard', -2.0], ['qc', 2.0]].forEach(([k, cx]) => {
    [-1, 1].forEach(s => add(B(0.014, 0.93, D1 - D0), white, cx + s * (HW / 2 - 0.007), 1.395, (D0 + D1) / 2));
    /* backlit header */
    add(B(HW - 0.03, 0.235, 0.03), navy, cx, 1.585, 0.115);
    const hd = canvasMat(1400, 252, true); add(P(HW - 0.04, 0.225), hd.m, cx, 1.585, 0.131);
    add(B(HW - 0.03, 0.008, 0.02), led, cx, 1.462, 0.12);
    todo.push(() => header(hd, k));
    /* three shelves, lit from the front edge of the shelf above, cards leaning back */
    const rows = SHOWCASE[k].rows, ys = [0.955, 1.125, 1.295];
    ys.forEach((y, r) => {
      add(B(HW - 0.03, 0.016, D1 - D0 - 0.01), white, cx, y - 0.008, (D0 + D1) / 2);
      add(B(HW - 0.03, 0.008, 0.016), led, cx, y + 0.155, 0.285);
      add(B(HW - 0.03, 0.012, 0.012), white, cx, y + 0.006, 0.29); /* front lip */
      const ids = rows[r], n = ids.length, cw = n > 2 ? 0.27 : 0.34, ch = n > 2 ? 0.135 : 0.15, step = n > 2 ? 0.315 : 0.5;
      ids.forEach((id, i) => {
        const x = cx + (i - (n - 1) / 2) * step, tilt = -0.42;
        add(B(cw + 0.01, 0.014, 0.03), white, x, y + 0.007, 0.205); /* card stand */
        add(B(cw, ch, 0.006), white, x, y + Math.cos(tilt) * ch / 2 + 0.016, 0.17 + Math.sin(-tilt) * ch / 2 - 0.004, tilt);
        const cm = canvasMat(640, Math.round(640 * ch / cw), false);
        add(P(cw - 0.004, ch - 0.004), cm.m, x, y + Math.cos(tilt) * ch / 2 + 0.016 + Math.sin(-tilt) * 0.0035, 0.17 + Math.sin(-tilt) * ch / 2 - 0.004 + Math.cos(tilt) * 0.0035, tilt);
        todo.push(() => card(cm, id));
      });
    });
  });
  /* 3. cabinet fronts on the cabinet face (0.26 m): ten doors in five bays, a label band along the top */
  const F = 0.2605, L = 5.8;
  for (let i = 1; i < 10; i++) add(B(0.006, 0.72, 0.004), groove, -L / 2 + L * i / 10, 0.39, F);
  add(B(L, 0.006, 0.004), groove, 0, 0.758, F);
  for (let b = 0; b < 5; b++) { const sx = -2.32 + 1.16 * b; [-1, 1].forEach(s => add(B(0.014, 0.13, 0.02), metal, sx + s * 0.045, 0.64, F + 0.012)); }
  const band = canvasMat(4096, 58, false); add(P(L - 0.02, 0.084), band.m, 0, 0.808, F + 0.001); todo.push(() => labels(band));
  /* 4. draw when the logos, photos and Barlow are ready */
  const imgs = {}, need = ['img/qc_white.png', 'img/ard_white.png'];
  ['ard', 'qc'].forEach(k => SHOWCASE[k].rows.forEach(r => r.forEach(id => need.push('photos/' + id + '.jpg'))));
  const load = src => new Promise(res => { const im = new Image(); im.onload = () => { imgs[src] = im; res(); }; im.onerror = () => res(); im.src = src; });
  const fonts = document.fonts && document.fonts.load ? Promise.all(['300 40px Barlow', '500 40px Barlow', '600 40px Barlow'].map(f => document.fonts.load(f))).catch(() => 0) : Promise.resolve();
  function header(h, k) {
    const { x, c } = h, w = c.width, H = c.height, gr = x.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, '#5b5be6'); gr.addColorStop(0.5, '#3a9be4'); gr.addColorStop(1, '#79e0e0'); x.fillStyle = gr; x.fillRect(0, 0, w, H); circuitLines(x, w, H, k === 'qc' ? 11 : 7);
    const qc = imgs['img/qc_white.png'], ar = imgs['img/ard_white.png'];
    const draw = (im, cx, cy, hh) => { if (!im) return 0; const ww = hh * im.width / im.height; x.drawImage(im, cx - ww / 2, cy - hh / 2, ww, hh); return ww; };
    if (k === 'qc') { const qw = 70 * (qc ? qc.width / qc.height : 4.9), aw = 104 * (ar ? ar.width / ar.height : 1.47), gap = 56, tot = qw + gap * 2 + aw, x0 = w / 2 - tot / 2;
      draw(qc, x0 + qw / 2, 84, 70); x.fillStyle = 'rgba(255,255,255,0.75)'; x.fillRect(x0 + qw + gap - 1, 40, 3, 92); draw(ar, x0 + qw + gap * 2 + aw / 2, 86, 104); }
    else draw(ar, w / 2, 86, 112);
    const tags = SHOWCASE[k].tags, y = 196, hh = 46; x.font = '600 28px Barlow, Arial, sans-serif'; x.textBaseline = 'middle';
    const ws = tags.map(t => x.measureText(t).width + 44), dw = 128, tot = dw + ws.reduce((a, b) => a + b, 0); let px = w / 2 - tot / 2;
    x.fillStyle = '#ffffff'; x.fillRect(px, y - hh / 2, dw, hh); x.fillStyle = '#2b3fb0'; x.textAlign = 'center'; x.font = '700 28px Barlow, Arial, sans-serif'; x.fillText('DEMO', px + dw / 2, y + 1); px += dw;
    x.strokeStyle = 'rgba(255,255,255,0.95)'; x.lineWidth = 2.5; x.font = '500 28px Barlow, Arial, sans-serif';
    tags.forEach((t, i) => { x.strokeRect(px, y - hh / 2, ws[i], hh); x.fillStyle = '#ffffff'; x.fillText(t, px + ws[i] / 2, y + 1); px += ws[i]; });
    h.t.needsUpdate = true;
  }
  function card(h, id) {
    const { x, c } = h, w = c.width, H = c.height, gr = x.createLinearGradient(0, 0, w, H), nm = SHOWCASE.names[id] || [id, ''];
    gr.addColorStop(0, '#1497b0'); gr.addColorStop(0.55, '#46c1bd'); gr.addColorStop(1, '#d9e77a'); x.fillStyle = gr; x.fillRect(0, 0, w, H);
    x.fillStyle = 'rgba(255,255,255,0.16)'; for (let i = 14; i < w; i += 22) for (let j = 14; j < H; j += 22) { x.beginPath(); x.arc(i, j, 1.6, 0, 7); x.fill(); }
    const ar = imgs['img/ard_white.png']; if (ar) x.drawImage(ar, 26, 22, 46 * ar.width / ar.height, 46);
    const tw = w * 0.5, pad = 26; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillStyle = '#ffffff';
    x.font = '600 19px Barlow, Arial, sans-serif'; x.fillText(nm[1].toUpperCase(), pad, H - 44 - 48);
    fitText(x, nm[0], '600 44px Barlow, Arial, sans-serif', tw - pad); x.fillText(nm[0], pad, H - 44);
    const ph = imgs['photos/' + id + '.jpg'], bx = w * 0.53, by = 22, bw = w - bx - 22, bh = H - 44;
    x.save(); x.shadowColor = 'rgba(0,30,60,0.25)'; x.shadowBlur = 14; x.fillStyle = '#ffffff'; rrect(x, bx, by, bw, bh, 14); x.fill(); x.restore();
    if (ph) { const s = Math.min((bw - 16) / ph.width, (bh - 16) / ph.height), pw = ph.width * s, pH = ph.height * s; x.save(); rrect(x, bx, by, bw, bh, 14); x.clip(); x.drawImage(ph, bx + (bw - pw) / 2, by + (bh - pH) / 2, pw, pH); x.restore(); }
    h.t.needsUpdate = true;
  }
  function labels(h) {
    const { x, c } = h, w = c.width, H = c.height; x.fillStyle = '#f6f8fa'; x.fillRect(0, 0, w, H); x.fillStyle = '#d5dbe3'; x.fillRect(0, H - 3, w, 3);
    SHOWCASE.bays.forEach(([n, t, col], b) => {
      const cx = (-2.32 + 1.16 * b + L / 2) / L * w; x.textBaseline = 'middle';
      x.font = '600 30px Barlow, Arial, sans-serif'; const label = t.toUpperCase(); if ('letterSpacing' in x) x.letterSpacing = '4px';
      const tw = x.measureText(label).width; x.font = '600 30px Barlow, Arial, sans-serif'; const nw = x.measureText(n).width, gap = 16, tot = 14 + gap + nw + gap + tw; let px = cx - tot / 2;
      x.fillStyle = col; x.beginPath(); x.arc(px + 7, H / 2, 7, 0, 7); x.fill(); px += 14 + gap;
      x.fillStyle = '#0E6F78'; x.textAlign = 'left'; x.fillText(n, px, H / 2 + 1); px += nw + gap; x.fillStyle = '#0B1640'; x.fillText(label, px, H / 2 + 1);
      if ('letterSpacing' in x) x.letterSpacing = '0px';
    });
    h.t.needsUpdate = true;
  }
  return Promise.all([fonts, ...need.map(load)]).then(() => { todo.forEach(f => f()); });
}
function apply(sc) {
  sc.updateMatrixWorld(true);
  const N = {}, items = []; sc.traverse(o => { if (o.name) { if (!N[o.name]) N[o.name] = o; if (/^it_\d+_/.test(o.name)) items.push(o); } });
  const itemsOf = t => items.filter(o => new RegExp('^it_' + t + '_').test(o.name));
  if (!window.LabBuilt) windowWall(sc, itemsOf); /* 10 */
  /* 1 and 3: Qualcomm column cladding to the ceiling, side strips gone */
  const qc = itemsOf(78)[0]; let white = null, teal = null;
  if (qc) {
    const parts = []; qc.traverse(o => { if (o.isMesh) parts.push(o); });
    parts.forEach(o => { const b = bbox(o), w = b.max.x - b.min.x, d = b.max.z - b.min.z;
      if (w > 0.5 && d > 0.5) { white = o.material; raiseTop(o, 2.5, CEIL); } /* the cladding box */
      else if (b.max.z - b.min.z < 0.05) { teal = o.material; raiseTop(o, 2.5, CEIL - 0.06); } /* the front strip, facing the lab */
      else drop(o); }); /* side strips: they crossed the corridor wall */
  }
  white = white || new T.MeshStandardMaterial({ color: new T.Color('#e6e6e2').convertSRGBToLinear(), roughness: 0.8 });
  teal = teal || new T.MeshStandardMaterial({ color: new T.Color('#037475').convertSRGBToLinear(), roughness: 0.6 });
  /* 4: orange base plates go; the lab column and the Applied Research column are clad */
  ['mesh_22', 'mesh_24', 'mesh_26', 'mesh_28', 'mesh_30'].forEach(n => { if (N[n] && /945c26/.test(N[n].material.color.getHexString())) drop(N[n]); });
  if (N.mesh_25) clad(N.mesh_25, white, teal);
  /* 2: Applied Research doorway: single leaf on the far hinge, fixed glass sidelight to the clad column */
  if (N.mesh_23 && N.door_28 && N.door_31) {
    clad(N.mesh_23, white, teal);
    const glass = N.door_28.material, frame = N.door_29 ? N.door_29.material : teal, cb = bbox(N.mesh_23), z1 = cb.min.z - 0.03, z0 = -3.34, p = N.door_28.parent;
    ['door_28', 'door_29', 'door_30', 'mesh_122'].forEach(n => drop(N[n]));
    addWorld(p, box(0.02, 2.06, z1 - z0, glass, 4.25, 1.03, (z0 + z1) / 2, 'wall_sidelight', 'wall'));
    addWorld(p, box(0.06, 2.08, 0.04, frame, 4.25, 1.04, z0 + 0.02, 'wall_sidelight_post', 'wall'));
    [0.05, 2.05].forEach(y => addWorld(p, box(0.05, 0.06, z1 - z0, frame, 4.25, y, (z0 + z1) / 2, 'wall_sidelight_rail', 'wall')));
  }
  /* 5: media wall for the Lecturers Room TV, inside the glass at the end of the meeting table */
  const tv = itemsOf(66)[0];
  if (tv) {
    let wm = null; sc.traverse(o => { if (!wm && o.isMesh && o.userData.kind === 'wall' && /d5d3cd/.test(o.material.color.getHexString())) wm = o.material; });
    const b = bbox(tv), zc = (b.min.z + b.max.z) / 2, depth = 0.14, x0 = b.min.x; /* glass side of the TV */
    addWorld(tv.parent, box(depth, 2.79, 2.1, wm || white, x0 + depth / 2, 2.79 / 2, zc, 'wall_media', 'wall'));
    const p = tv.getWorldPosition(new T.Vector3()); p.x += depth; tv.position.copy(tv.parent.worldToLocal(p));
    /* the media wall closes the squeeze past the table's facade end, so the lounge chairs and coffee table move 0.6 m towards the door:
       the window-side chairs of the meeting table are reached round the other end (a 0.74 m gap) */
    [...itemsOf(51), ...itemsOf(52)].filter(o => { const c = bbox(o).getCenter(new T.Vector3()); return c.x < -5.6 && c.z < -7; })
      .forEach(o => { const q = o.getWorldPosition(new T.Vector3()); q.x += 0.6; o.position.copy(o.parent.worldToLocal(q)); });
  }
  /* 6: permanent test zone marking */
  itemsOf(64).forEach(drop);
  /* 7: Seminar Room front row (the desks nearest the lectern) */
  itemsOf(27).filter(o => bbox(o).min.x > 7.9).forEach(drop);
  /* entrance sign: the model's texture printed the title over the Arduino logo. It is drawn again from the official full-colour logo
     files (img/qc_blue.png, img/ard_teal.png: never redrawn or recoloured; in the lab the partner logos keep their original colours),
     divided by thin rules, with the title beside them */
  itemsOf(45).forEach(g => g.traverse(o => { if (!o.isMesh || !o.material.map) return; const b = bbox(o); if (b.max.x - b.min.x > 1.8 && b.max.y - b.min.y < 0.6) signTexture(o); }));
  /* 8: entrance posts: teal trim instead of hazard stripes */
  itemsOf(45).forEach(g => g.traverse(o => { if (o.isMesh && o.material.map) { const b = bbox(o); if (b.max.y - b.min.y > 2 && b.max.x - b.min.x < 0.15) o.material = teal; } }));
  /* 9: the Qualcomm × Arduino showcase on the display wall */
  LabFixes.ready = showcase(sc, itemsOf) || Promise.resolve();
  sc.updateMatrixWorld(true); return sc;
}
const LabFixes = window.LabFixes = { apply, ready: Promise.resolve() };
})();

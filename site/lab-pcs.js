/*! Qualcomm × Arduino Innovation Lab website and simulator. Designed and built by Duy Nguyen (Daniel), Industry Liaison Officer, Swinburne Vietnam, Ho Chi Minh City, 2026. */
/* The lab's AI computers, modelled in detail and placed into the floor model when it loads (every page uses it).
   AI compute row along the slanted facade: 8 desks, alternating Workstation PC (glass-sided tower under the desk) and Mac mini.
   Qualcomm two-seat alcove: Mac Studio and ASUS Ascent GX10.
   Every station has a 27-inch monitor on a V stand, a wireless keyboard and mouse; the desktop machines have a blue network cable.
   Each machine sits in its own item group (it_80_ to it_83_), so hovering or aiming at it names it.
   window.LabPCs.add(scene) is called by LabMerge after the model is parsed. */
(function () {
'use strict';
const T = THREE, PI = Math.PI;
const NAMES = {
  80: 'Mac Studio: Apple M5 Max, 18-core CPU, 40-core GPU, 64 GB unified memory',
  81: 'ASUS Ascent GX10: NVIDIA GB10 Grace Blackwell, 128 GB unified memory',
  82: 'Mac mini: Apple M6, 12-core CPU, 32 GB unified memory',
  83: 'Workstation PC: Core i7-12700KF, RTX 5060 Ti 16 GB, 32 GB DDR4, 1 TB NVMe, MIK Aion case'
};
const SHORT = { 80: 'Mac Studio', 81: 'ASUS Ascent GX10', 82: 'Mac mini', 83: 'Workstation PC' };
const DESK = 0.78; /* desk top height in both places */

/* ---------- materials and textures (made once, shared, so the merge turns them into a few draw calls) ---------- */
const col = h => new T.Color(h).convertSRGBToLinear();
function tex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; }
const rr = (x, X, Y, W, H, r) => { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); };
function apple(x, cx, cy, s, fill) { /* a plain apple silhouette with a bite and a leaf */
  x.save(); x.translate(cx, cy); x.scale(s / 200, s / 200); x.translate(-128, -140); x.fillStyle = fill;
  x.beginPath(); x.moveTo(128, 82); x.bezierCurveTo(100, 62, 50, 64, 44, 116); x.bezierCurveTo(38, 170, 80, 228, 104, 228); x.bezierCurveTo(116, 228, 120, 220, 128, 220); x.bezierCurveTo(136, 220, 140, 228, 152, 228); x.bezierCurveTo(178, 228, 204, 186, 212, 160); x.bezierCurveTo(186, 148, 176, 112, 200, 92); x.bezierCurveTo(184, 70, 150, 64, 128, 82); x.fill();
  x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(226, 126, 28, 0, 2 * PI); x.fill(); x.globalCompositeOperation = 'source-over';
  x.beginPath(); x.ellipse(150, 50, 13, 30, 0.75, 0, 2 * PI); x.fill(); x.restore();
}
/* screens: what each kind of machine is doing */
function macDesk(x, W, H, kind) {
  const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#1b2f6e'); g.addColorStop(0.45, '#2e7fa6'); g.addColorStop(1, '#7fd0c9'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.globalAlpha = 0.35; x.fillStyle = '#9ad8ff'; x.beginPath(); x.ellipse(W * 0.8, H * 0.25, W * 0.35, H * 0.3, -0.4, 0, 2 * PI); x.fill(); x.fillStyle = '#4b2c8f'; x.beginPath(); x.ellipse(W * 0.15, H * 0.85, W * 0.3, H * 0.3, 0.3, 0, 2 * PI); x.fill(); x.globalAlpha = 1;
  x.fillStyle = 'rgba(240,244,250,.75)'; x.fillRect(0, 0, W, 22); x.fillStyle = '#222'; x.font = '600 13px Helvetica, Arial'; apple(x, 22, 11, 15, '#222'); x.fillText(kind === 'studio' ? 'Create ML     File     Edit     View     Window' : 'Code     File     Edit     Selection     View     Run', 42, 16); x.textAlign = 'right'; x.fillText('Tue 10:24', W - 14, 16); x.textAlign = 'left';
  /* window */
  const wx = 70, wy = 50, ww = W - 140, wh = H - 150; x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 30; x.fillStyle = kind === 'studio' ? '#f4f5f7' : '#1e1f24'; rr(x, wx, wy, ww, wh, 12); x.fill(); x.shadowBlur = 0;
  x.fillStyle = kind === 'studio' ? '#e4e6ea' : '#2a2c33'; rr(x, wx, wy, ww, 34, 12); x.fill(); x.fillRect(wx, wy + 20, ww, 14);
  ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.arc(wx + 20 + i * 20, wy + 17, 6, 0, 2 * PI); x.fill(); });
  if (kind === 'studio') { /* image classifier training: thumbnails with boxes and an accuracy curve */
    x.fillStyle = '#333'; x.font = '600 16px Helvetica, Arial'; x.fillText('Object detector · training on Apple M5 Max', wx + 90, wy + 22);
    const tc = ['#e9a23b', '#4a9bd4', '#62b36f', '#d65d5d', '#8b6fd1', '#3bb3b0'];
    for (let i = 0; i < 6; i++) { const tx = wx + 24 + (i % 3) * 150, ty = wy + 56 + Math.floor(i / 3) * 120; x.fillStyle = tc[i]; rr(x, tx, ty, 136, 104, 6); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 3; x.strokeRect(tx + 26 + i * 4, ty + 22, 60, 50); x.fillStyle = '#fff'; x.font = '600 11px Helvetica, Arial'; x.fillText(['board', 'sensor', 'robot', 'servo', 'camera', 'motor'][i], tx + 28 + i * 4, ty + 18); }
    const cx = wx + 500, cy = wy + 60, cw = ww - 530, ch = 220; x.fillStyle = '#fff'; rr(x, cx, cy, cw, ch, 8); x.fill(); x.strokeStyle = '#dde'; x.lineWidth = 1; for (let i = 1; i < 5; i++) { x.beginPath(); x.moveTo(cx + 10, cy + i * ch / 5); x.lineTo(cx + cw - 10, cy + i * ch / 5); x.stroke(); }
    x.strokeStyle = '#2f6fe0'; x.lineWidth = 4; x.beginPath(); for (let i = 0; i <= 40; i++) { const px = cx + 14 + i * (cw - 28) / 40, py = cy + ch - 20 - (ch - 50) * (1 - Math.exp(-i / 9)); i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke();
    x.fillStyle = '#333'; x.font = '600 15px Helvetica, Arial'; x.fillText('Accuracy 96.4%', cx + 14, cy + ch + 30); x.fillStyle = '#2f6fe0'; rr(x, cx, cy + ch + 46, cw, 36, 8); x.fill(); x.fillStyle = '#fff'; x.fillText('Export model', cx + cw / 2 - 48, cy + ch + 69);
  } else { /* Python notebook in a code editor */
    x.fillStyle = '#cfd3dc'; x.font = '600 15px Helvetica, Arial'; x.fillText('edge_ai.ipynb', wx + 90, wy + 22);
    const L = [['#c586c0', 'import', '#9cdcfe', ' torch, coremltools as ct'], ['#6a9955', '# train on the Mac, deploy to the UNO Q', '', ''], ['#9cdcfe', 'model', '#d4d4d4', ' = TinyNet(classes=4).to("mps")'], ['#c586c0', 'for', '#d4d4d4', ' epoch in range(20):'], ['#d4d4d4', '    loss = train_one(model, loader)', '', ''], ['#dcdcaa', '    print', '#ce9178', '(f"epoch {epoch} loss {loss:.3f}")'], ['', '', '', ''], ['#6a9955', 'epoch 19 loss 0.084', '', ''], ['#9cdcfe', 'mlmodel', '#d4d4d4', ' = ct.convert(model)'], ['#dcdcaa', 'mlmodel.save', '#ce9178', '("TinyNet.mlpackage")']];
    x.font = '16px Menlo, Consolas, monospace'; L.forEach((l, i) => { const y = wy + 70 + i * 26; x.fillStyle = '#5a5d66'; x.fillText(String(i + 1).padStart(2), wx + 16, y); x.fillStyle = l[0]; x.fillText(l[1], wx + 56, y); x.fillStyle = l[2]; x.fillText(l[3], wx + 56 + x.measureText(l[1]).width, y); });
    x.fillStyle = '#2b5fd9'; x.fillRect(wx, wy + wh - 24, ww, 24); x.fillStyle = '#fff'; x.font = '13px Helvetica, Arial'; x.fillText('Python 3.12 · Apple M6 GPU (mps)', wx + 12, wy + wh - 8);
  }
  /* dock */
  x.fillStyle = 'rgba(255,255,255,.3)'; rr(x, W / 2 - 230, H - 66, 460, 56, 16); x.fill();
  ['#1e88e5', '#43a047', '#fb8c00', '#e53935', '#8e24aa', '#00acc1', '#fdd835', '#546e7a'].forEach((c, i) => { x.fillStyle = c; rr(x, W / 2 - 218 + i * 55, H - 59, 42, 42, 10); x.fill(); });
}
function pcDesk(x, W, H) { /* Linux desktop: training log and a loss curve on the RTX card */
  x.fillStyle = '#16181d'; x.fillRect(0, 0, W, H); const g = x.createRadialGradient(W * 0.7, H * 0.4, 20, W * 0.7, H * 0.4, W * 0.7); g.addColorStop(0, '#1d4f5a'); g.addColorStop(1, '#101216'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = '#0b0c0f'; x.fillRect(0, 0, W, 24); x.fillStyle = '#ddd'; x.font = '13px Helvetica, Arial'; x.fillText('Activities     Terminal', 14, 17); x.textAlign = 'right'; x.fillText('10:24', W - 14, 17); x.textAlign = 'left';
  x.fillStyle = '#0b0c0f'; x.fillRect(0, 24, 56, H - 24); ['#e95420', '#19A7AC', '#3d8bfd', '#f4b400', '#9b59b6'].forEach((c, i) => { x.fillStyle = c; rr(x, 9, 40 + i * 54, 38, 38, 8); x.fill(); });
  const wx = 80, wy = 44, ww = 560, wh = H - 80; x.fillStyle = '#300a24'; rr(x, wx, wy, ww, wh, 8); x.fill(); x.fillStyle = '#2c2c2c'; rr(x, wx, wy, ww, 30, 8); x.fill(); x.fillStyle = '#ccc'; x.font = '13px Helvetica, Arial'; x.fillText('student@workstation: ~/vision', wx + 150, wy + 20);
  const lines = [['#8ae234', 'student@workstation', '#fff', ':~/vision$ python train.py --model yolo-n'], ['#ddd', 'GPU 0: RTX 5060 Ti 16GB   CUDA ready', '', ''], ['#ddd', 'Dataset: 4,812 images, 6 classes', '', '']];
  for (let e = 1; e <= 12; e++) lines.push(['#ddd', `Epoch ${String(e).padStart(2)}/50  loss ${(1.9 * Math.exp(-e / 5) + 0.12).toFixed(3)}  mAP50 ${(0.31 + 0.5 * (1 - Math.exp(-e / 4))).toFixed(3)}`, '', '']);
  x.font = '15px Menlo, Consolas, monospace'; lines.forEach((l, i) => { const y = wy + 54 + i * 22; x.fillStyle = l[0]; x.fillText(l[1], wx + 14, y); x.fillStyle = l[2]; x.fillText(l[3], wx + 14 + x.measureText(l[1]).width, y); });
  x.fillStyle = '#fff'; x.fillRect(wx + 14, wy + 54 + lines.length * 22 - 14, 9, 17);
  const cx = 670, cy = 60, cw = W - cx - 30, ch = 230; x.fillStyle = '#1f232b'; rr(x, cx, cy, cw, ch + 40, 8); x.fill(); x.fillStyle = '#ccc'; x.font = '600 14px Helvetica, Arial'; x.fillText('Training loss', cx + 14, cy + 24);
  x.strokeStyle = '#76b900'; x.lineWidth = 3; x.beginPath(); for (let i = 0; i <= 30; i++) { const px = cx + 14 + i * (cw - 28) / 30, py = cy + 50 + (ch - 30) * (1 - Math.exp(-i / 6)) * -1 + (ch - 30); i ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke();
  const gy = cy + ch + 60; x.fillStyle = '#1f232b'; rr(x, cx, gy, cw, 150, 8); x.fill(); x.fillStyle = '#ccc'; x.fillText('GPU', cx + 14, gy + 24); x.fillStyle = '#2b2f38'; x.fillRect(cx + 14, gy + 40, cw - 28, 14); x.fillStyle = '#76b900'; x.fillRect(cx + 14, gy + 40, (cw - 28) * 0.92, 14); x.fillStyle = '#ccc'; x.fillText('Memory 11.8 / 16 GB', cx + 14, gy + 84); x.fillStyle = '#2b2f38'; x.fillRect(cx + 14, gy + 96, cw - 28, 14); x.fillStyle = '#19A7AC'; x.fillRect(cx + 14, gy + 96, (cw - 28) * 0.74, 14);
}
function gxDesk(x, W, H) { /* the GX10 runs a large language model locally */
  const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0d1a12'); g.addColorStop(1, '#050806'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.fillStyle = '#000'; x.fillRect(0, 0, W, 24); x.fillStyle = '#ddd'; x.font = '13px Helvetica, Arial'; x.fillText('Activities     Local AI chat', 14, 17); x.textAlign = 'right'; x.fillText('ASUS Ascent GX10   10:24', W - 14, 17); x.textAlign = 'left';
  const wx = 60, wy = 46, ww = W - 120, wh = H - 76; x.fillStyle = '#f6f7f9'; rr(x, wx, wy, ww, wh, 10); x.fill(); x.fillStyle = '#e7e9ee'; rr(x, wx, wy, 220, wh, 10); x.fill();
  x.fillStyle = '#333'; x.font = '600 16px Helvetica, Arial'; x.fillText('Chats', wx + 18, wy + 32); x.font = '14px Helvetica, Arial'; ['Explain this sensor log', 'Robot path planning', 'Capstone ideas', 'Summarise a paper'].forEach((t, i) => { x.fillStyle = i ? '#555' : '#19A7AC'; x.fillText(t, wx + 18, wy + 68 + i * 30); });
  x.fillStyle = '#76b900'; rr(x, wx + 240, wy + 14, 360, 28, 14); x.fill(); x.fillStyle = '#fff'; x.font = '600 14px Helvetica, Arial'; x.fillText('70B model · running on this machine', wx + 256, wy + 33);
  const bub = (y, me, t) => { x.font = '15px Helvetica, Arial'; const w = Math.min(520, x.measureText(t).width + 30), bx = me ? wx + ww - w - 24 : wx + 244; x.fillStyle = me ? '#19A7AC' : '#fff'; rr(x, bx, y, w, 40, 14); x.fill(); x.fillStyle = me ? '#fff' : '#222'; x.fillText(t, bx + 15, y + 25); };
  bub(wy + 64, true, 'Why does my line follower drift left?'); bub(wy + 116, false, 'Your left IR sensor reads 12% lower than the right.'); bub(wy + 162, false, 'Calibrate both on the white mat, then scale the left'); bub(wy + 208, false, 'value by 1.12 before the PID step. Example:');
  x.fillStyle = '#1e1f24'; rr(x, wx + 244, wy + 258, 520, 120, 8); x.fill(); x.font = '15px Menlo, Consolas, monospace'; x.fillStyle = '#9cdcfe'; x.fillText('left  = read_ir(L) * 1.12', wx + 262, wy + 290); x.fillText('right = read_ir(R)', wx + 262, wy + 316); x.fillStyle = '#dcdcaa'; x.fillText('steer = pid.step(left - right)', wx + 262, wy + 342);
  x.fillStyle = '#fff'; x.strokeStyle = '#ccd'; rr(x, wx + 244, wy + wh - 56, ww - 268, 40, 20); x.fill(); x.stroke(); x.fillStyle = '#999'; x.font = '14px Helvetica, Arial'; x.fillText('Ask anything. Nothing leaves the lab.', wx + 262, wy + wh - 31);
}
let MAT = null;
function mats() {
  if (MAT) return MAT;
  const std = (h, r, m, o) => new T.MeshStandardMaterial(Object.assign({ color: col(h), roughness: r, metalness: m }, o || {}));
  const decal = (t, h, r, m) => std(h || '#ffffff', r === undefined ? 0.6 : r, m || 0, { map: t, alphaTest: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  const scr = draw => new T.MeshBasicMaterial({ map: tex(1024, 576, draw), toneMapped: false });
  const rainbow = tex(256, 8, (x, W) => { for (let i = 0; i < W; i++) { x.fillStyle = `hsl(${i / W * 360},100%,58%)`; x.fillRect(i, 0, 1, 8); } });
  const blades = tex(128, 128, (x) => { x.translate(64, 64); x.fillStyle = 'rgba(60,60,70,1)'; for (let i = 0; i < 9; i++) { x.rotate(2 * PI / 9); x.beginPath(); x.moveTo(8, 0); x.quadraticCurveTo(40, -18, 60, -4); x.quadraticCurveTo(40, 8, 10, 8); x.fill(); } x.fillStyle = '#2a2a30'; x.beginPath(); x.arc(0, 0, 16, 0, 2 * PI); x.fill(); x.fillStyle = '#8f9bb3'; x.beginPath(); x.arc(0, 0, 6, 0, 2 * PI); x.fill(); });
  const keys = tex(512, 176, (x, W, H) => { x.fillStyle = '#111214'; x.fillRect(0, 0, W, H); x.fillStyle = '#26282c';
    const k = (X, Y, w) => { rr(x, X, Y, w - 3, 22, 3); x.fill(); };
    for (let i = 0; i < 13; i++) k(8 + i * 26 + (i > 0 ? 14 : 0) + (i > 4 ? 8 : 0) + (i > 8 ? 8 : 0), 6, 25);
    const rows = [[15, 26], [14, 26], [13, 26], [12, 26]]; const offs = [0, 10, 14, 20];
    rows.forEach((r, j) => { for (let i = 0; i < r[0]; i++) k(8 + offs[j] + i * 26.4, 36 + j * 26, 25); });
    k(80, 140, 170); k(8, 140, 30); k(40, 140, 34); k(256, 140, 30); k(290, 140, 30);
    for (let j = 0; j < 5; j++) for (let i = 0; i < 4; i++) k(410 + i * 25, 36 + j * 26, 24);
    x.fillStyle = '#d9dade'; x.font = '600 10px Helvetica, Arial'; x.fillText('logi', 474, 168); });
  const mesh = tex(128, 128, (x, W, H) => { x.fillStyle = '#0a0a0c'; x.fillRect(0, 0, W, H); x.fillStyle = 'rgba(0,0,0,0)'; x.globalCompositeOperation = 'destination-out'; for (let j = 0; j < 16; j++) for (let i = 0; i < 16; i++) { x.beginPath(); x.arc(4 + i * 8 + (j % 2) * 4, 4 + j * 8, 2.6, 0, 2 * PI); x.fill(); } });
  mesh.wrapS = mesh.wrapT = T.RepeatWrapping; mesh.repeat.set(6, 13);
  const label = (w, h, txt, font, fill) => tex(w, h, (x, W, H) => { x.fillStyle = fill; x.font = font; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, W / 2, H / 2); });
  const logo = tex(256, 256, x => apple(x, 128, 128, 210, '#fff'));
  const macPorts = (studio) => tex(512, 64, (x, W, H) => { x.fillStyle = '#1a1a1c'; const slot = X => { rr(x, X, 24, 44, 16, 8); x.fill(); }; if (studio) { slot(150); slot(214); rr(x, 300, 26, 70, 10, 4); x.fill(); } else { slot(190); slot(250); x.beginPath(); x.arc(340, 32, 9, 0, 2 * PI); x.fill(); } });
  const vents = tex(512, 128, (x, W, H) => { x.fillStyle = '#2a2b2e'; for (let j = 0; j < 9; j++) for (let i = 0; i < 60; i++) { x.beginPath(); x.arc(14 + i * 8.2 + (j % 2) * 4, 12 + j * 9, 2.4, 0, 2 * PI); x.fill(); } });
  MAT = {
    black: std('#151618', 0.55, 0.1), blackGloss: std('#0d0e10', 0.25, 0.2), bezel: std('#0b0b0c', 0.35, 0.1),
    silver: std('#d3d5d8', 0.32, 0.55), alu: std('#c4c7cc', 0.28, 0.6), darkRing: std('#2f3033', 0.6, 0.2),
    logo: decal(logo, '#9ea1a6', 0.12, 0.9),
    miniPorts: decal(macPorts(false), '#ffffff', 0.5), studioPorts: decal(macPorts(true), '#ffffff', 0.5), studioVents: decal(vents, '#ffffff', 0.6),
    gxBody: std('#3a3d43', 0.42, 0.55), gxFin: std('#b8bcc2', 0.3, 0.7), gxText: decal(label(256, 64, 'ASUS', '700 44px Helvetica, Arial', '#d8dade'), '#ffffff', 0.4),
    caseBlack: std('#101113', 0.45, 0.25), glass: std('#1c2026', 0.05, 0.2, { transparent: true, opacity: 0.3, depthWrite: false }),
    meshFront: new T.MeshStandardMaterial({ color: col('#ffffff'), map: mesh, roughness: 0.7, metalness: 0.2, transparent: true, opacity: 0.6, depthWrite: false }),
    board: std('#2a2f38', 0.6, 0.2), gpu: std('#25272c', 0.4, 0.5), gpuStripe: std('#a9adb4', 0.3, 0.7), heat: std('#b9bec5', 0.35, 0.7), ram: std('#0f1012', 0.4, 0.4),
    rgb: new T.MeshBasicMaterial({ map: rainbow, toneMapped: false }), blades: new T.MeshBasicMaterial({ map: blades, alphaTest: 0.4, color: col('#9aa4c4'), toneMapped: false }),
    gpuText: decal(label(512, 64, 'GeForce RTX 5060 Ti', '700 34px Helvetica, Arial', '#e6e8ec'), '#ffffff', 0.4), mik: decal(label(256, 64, 'MIK', '800 46px Helvetica, Arial', '#e6e8ec'), '#ffffff', 0.4),
    keys: std('#ffffff', 0.75, 0.05, { map: keys }), mouseWheel: std('#3a3c40', 0.6, 0.1),
    led: new T.MeshBasicMaterial({ color: col('#ffffff'), toneMapped: false }), ledBlue: new T.MeshBasicMaterial({ color: col('#7fc6ff'), toneMapped: false }),
    cable: std('#1f63c9', 0.5, 0.05),
    scrMac: scr((x, W, H) => macDesk(x, W, H, 'mini')), scrStudio: scr((x, W, H) => macDesk(x, W, H, 'studio')), scrPC: scr(pcDesk), scrGX: scr(gxDesk)
  };
  return MAT;
}

/* ---------- geometry helpers ---------- */
const GEO = {};
const once = (k, f) => GEO[k] || (GEO[k] = f());
function slab(w, h, d, r) { /* rounded-corner block, base at y = 0 */
  const s = new T.Shape(), x0 = -w / 2, y0 = -d / 2;
  s.moveTo(x0 + r, y0); s.lineTo(x0 + w - r, y0); s.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r); s.lineTo(x0 + w, y0 + d - r); s.quadraticCurveTo(x0 + w, y0 + d, x0 + w - r, y0 + d);
  s.lineTo(x0 + r, y0 + d); s.quadraticCurveTo(x0, y0 + d, x0, y0 + d - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0);
  const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 6 }); g.rotateX(-PI / 2); return g;
}
function add(parent, geo, mat, x, y, z, ry, rx) { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); if (ry) m.rotation.y = ry; if (rx) m.rotation.x = rx; m.castShadow = m.receiveShadow = true; parent.add(m); return m; }
const box = (w, h, d) => once('b' + [w, h, d], () => new T.BoxGeometry(w, h, d));
const plane = (w, h) => once('p' + [w, h], () => new T.PlaneGeometry(w, h));
const item = (type, name) => { const g = new T.Group(); g.name = 'it_' + type + '_z1a_' + name; g.userData.machine = SHORT[type]; return g; };

/* ---------- the pieces ---------- */
function monitor(st, scr, machine) { /* 27-inch 2K monitor on a V stand: panel 61.4 x 36.8 cm */
  const M = mats(), y0 = DESK, pz = -0.11, cy = 0.905 + 0.184;
  add(st, box(0.614, 0.368, 0.016), M.bezel, 0, cy, pz);
  add(st, box(0.36, 0.24, 0.03), M.black, 0, cy - 0.02, pz - 0.023);
  const s = add(st, plane(0.597, 0.336), scr, 0, cy + 0.006, pz + 0.0085); s.userData.machine = machine; s.castShadow = false;
  add(st, box(0.05, 0.2, 0.022), M.black, 0, y0 + 0.1, pz - 0.045, 0, -0.12);
  [-1, 1].forEach(k => add(st, box(0.032, 0.012, 0.255), M.black, k * 0.085, y0 + 0.006, pz + 0.05, k * 0.73)); /* V legs: apex under the neck, arms reaching forward */
  add(st, box(0.006, 0.003, 0.002), M.led, 0.27, 0.905 + 0.006, pz + 0.0085);
}
function keyboard(st, kz) { /* wireless keyboard and mouse */
  const M = mats();
  add(st, box(0.442, 0.016, 0.149), M.black, 0, DESK + 0.008, kz);
  add(st, plane(0.436, 0.142), M.keys, 0, DESK + 0.0165, kz, 0, -PI / 2);
  const mg = once('mouse', () => new T.SphereGeometry(1, 20, 10, 0, 2 * PI, 0, PI / 2));
  const m = add(st, mg, M.black, 0.29, DESK, kz + 0.02); m.scale.set(0.031, 0.034, 0.05);
  add(st, box(0.006, 0.006, 0.014), M.mouseWheel, 0.29, DESK + 0.033, kz + 0.005);
}
function cable(st, x, y, z) { /* blue network cable from the back of a machine, over the back edge of the desk */
  const c = new T.CatmullRomCurve3([new T.Vector3(x, y, z), new T.Vector3(x - 0.02, DESK + 0.008, -0.17), new T.Vector3(x - 0.05, DESK + 0.006, -0.235), new T.Vector3(x - 0.06, DESK - 0.03, -0.262), new T.Vector3(x - 0.06, 0.35, -0.27)]);
  add(st, new T.TubeGeometry(c, 24, 0.0032, 6, false), mats().cable, 0, 0, 0);
}
function macMini(st, x, z) { /* 12.7 x 12.7 x 5 cm, aluminium, logo on top, two USB-C ports and a headphone jack at the front */
  const M = mats(), g = item(82, 'mini'); g.position.set(x, DESK, z); st.add(g);
  add(g, once('miniFoot', () => new T.CylinderGeometry(0.05, 0.05, 0.004, 32)), M.darkRing, 0, 0.002, 0);
  add(g, once('mini', () => slab(0.127, 0.046, 0.127, 0.022)), M.silver, 0, 0.004, 0);
  add(g, plane(0.036, 0.036), M.logo, 0, 0.0505, 0, 0, -PI / 2);
  add(g, plane(0.1, 0.0125), M.miniPorts, 0, 0.022, 0.0641);
  add(g, box(0.003, 0.003, 0.001), M.led, 0.05, 0.012, 0.0641);
  cable(st, x, DESK + 0.02, z - 0.063);
}
function macStudio(st, x, z) { /* 19.7 x 19.7 x 9.5 cm, ring base, ports and SD slot at the front, vents at the back */
  const M = mats(), g = item(80, 'studio'); g.position.set(x, DESK, z); st.add(g);
  add(g, once('studioFoot', () => new T.CylinderGeometry(0.088, 0.088, 0.008, 40)), M.darkRing, 0, 0.004, 0);
  add(g, once('studio', () => slab(0.197, 0.087, 0.197, 0.034)), M.alu, 0, 0.008, 0);
  add(g, plane(0.05, 0.05), M.logo, 0, 0.0955, 0, 0, -PI / 2);
  add(g, plane(0.15, 0.019), M.studioPorts, 0, 0.03, 0.0991);
  add(g, box(0.003, 0.003, 0.001), M.led, 0.078, 0.016, 0.0991);
  add(g, plane(0.17, 0.042), M.studioVents, 0, 0.032, -0.0991, PI);
  cable(st, x, DESK + 0.03, z - 0.099);
}
function gx10(st, x, z) { /* 15 x 15 x 5.1 cm, gunmetal body with ribbed grilles front and back, ASUS on top */
  const M = mats(), g = item(81, 'gx10'); g.position.set(x, DESK, z); st.add(g);
  add(g, box(0.13, 0.003, 0.13), M.darkRing, 0, 0.0015, 0);
  add(g, once('gx', () => slab(0.15, 0.048, 0.15, 0.006)), M.gxBody, 0, 0.003, 0);
  const fins = once('gxFins', () => { const parts = []; for (let i = 0; i < 26; i++) { const b = new T.BoxGeometry(0.0022, 0.04, 0.005); b.translate(-0.0625 + i * 0.005, 0, 0); parts.push(b.toNonIndexed()); } return mergeGeos(parts); });
  add(g, fins, M.gxFin, 0, 0.027, 0.0765); add(g, fins, M.gxFin, 0, 0.027, -0.0765);
  add(g, plane(0.06, 0.015), M.gxText, -0.03, 0.0515, 0.03, 0, -PI / 2);
  add(g, box(0.003, 0.003, 0.001), M.ledBlue, 0.068, 0.009, 0.0792);
  cable(st, x, DESK + 0.025, z - 0.079);
}
function tower(st, x, z) { /* MIK Aion Black 3FA mid-tower, 20.5 x 45.5 x 40 cm: tempered glass side, three ARGB fans behind the mesh front.
   Inside: JGINYUE B760M-HD WIFI board, Palit RTX 5060 Ti Infinity 3, ID-Cooling Frozn A620 Pro SE, HIKSEMI DDR4, MSI PRO A650BN under the shroud */
  const M = mats(), g = item(83, 'pc'), W = 0.205, H = 0.455, D = 0.4, y0 = 0.012; g.position.set(x, 0, z); st.add(g);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => add(g, box(0.03, 0.012, 0.04), M.black, a * 0.07, 0.006, b * 0.16));
  add(g, box(0.004, H, D), M.caseBlack, W / 2 - 0.002, y0 + H / 2, 0); /* solid side */
  add(g, box(W, 0.004, D), M.caseBlack, 0, y0 + H - 0.002, 0); add(g, box(W, 0.004, D), M.caseBlack, 0, y0 + 0.002, 0); /* top, bottom */
  add(g, box(W, H, 0.004), M.caseBlack, 0, y0 + H / 2, -D / 2 + 0.002); /* back */
  add(g, box(W, H, 0.004), M.caseBlack, 0, y0 + H / 2, D / 2 - 0.022); /* fan wall behind the front mesh */
  add(g, box(0.012, H, 0.022), M.caseBlack, -W / 2 + 0.006, y0 + H / 2, D / 2 - 0.011); add(g, box(0.012, H, 0.022), M.caseBlack, W / 2 - 0.006, y0 + H / 2, D / 2 - 0.011);
  const ring = once('fanRing', () => new T.TorusGeometry(0.056, 0.0045, 8, 48)), disc = once('fanDisc', () => new T.CircleGeometry(0.052, 24));
  [0.105, 0.232, 0.359].forEach((fy, i) => { add(g, ring, M.rgb, 0, y0 + fy, D / 2 - 0.016).rotation.z = i * 2.1; add(g, disc, M.blades, 0, y0 + fy, D / 2 - 0.0185).rotation.z = i; });
  add(g, plane(W - 0.024, H - 0.01), M.meshFront, 0, y0 + H / 2, D / 2 - 0.003);
  add(g, plane(0.05, 0.0125), M.mik, 0, y0 + 0.025, D / 2 - 0.002);
  /* inside, seen through the glass */
  add(g, box(0.004, 0.3, 0.245), M.board, W / 2 - 0.008, y0 + 0.28, -0.07);
  add(g, box(W - 0.012, 0.11, D - 0.03), M.caseBlack, 0, y0 + 0.059, -0.005); /* PSU shroud */
  add(g, plane(0.06, 0.015), M.mik, -W / 2 + 0.0055, y0 + 0.06, 0.08, -PI / 2);
  add(g, box(0.14, 0.05, 0.3), M.gpu, W / 2 - 0.08, y0 + 0.19, -0.04); /* triple-fan graphics card */
  add(g, box(0.003, 0.006, 0.28), M.gpuStripe, W / 2 - 0.151, y0 + 0.205, -0.04);
  add(g, plane(0.15, 0.019), M.gpuText, W / 2 - 0.1515, y0 + 0.182, -0.04, -PI / 2);
  [-0.035, 0.0].forEach(dz => add(g, box(0.06, 0.12, 0.028), M.heat, W / 2 - 0.045, y0 + 0.33, dz - 0.06)); /* dual-tower cooler */
  add(g, box(0.06, 0.12, 0.012), M.ram, W / 2 - 0.045, y0 + 0.33, -0.077);
  [0.03, 0.042].forEach(dz => add(g, box(0.034, 0.13, 0.006), M.ram, W / 2 - 0.027, y0 + 0.335, dz));
  add(g, ring, M.rgb, 0, y0 + 0.36, -D / 2 + 0.03); add(g, disc, M.blades, 0, y0 + 0.36, -D / 2 + 0.028);
  add(g, box(0.006, 0.004, D - 0.06), M.rgb, -W / 2 + 0.02, y0 + H - 0.008, -0.01); /* ARGB strip under the top panel */
  add(g, box(0.003, H - 0.01, D - 0.01), M.glass, -W / 2 + 0.0015, y0 + H / 2, 0); /* tempered glass side */
  add(g, once('pwr', () => new T.CylinderGeometry(0.008, 0.008, 0.003, 16)), M.ledBlue, -0.05, y0 + H + 0.0015, D / 2 - 0.05);
}
function mergeGeos(list) {
  let n = 0; list.forEach(g => n += g.attributes.position.count);
  const out = new T.BufferGeometry(), A = ['position', 'normal', 'uv'];
  A.forEach(a => { const sz = list[0].attributes[a].itemSize, arr = new Float32Array(n * sz); let o = 0; list.forEach(g => { arr.set(g.attributes[a].array, o); o += g.attributes[a].array.length; }); out.setAttribute(a, new T.BufferAttribute(arr, sz)); });
  return out;
}
function station(parent, x, z, rot, kind) {
  const M = mats(), st = new T.Group(); st.position.set(x, 0, z); st.rotation.y = rot; st.updateMatrixWorld(true);
  const scr = kind === 'mini' ? M.scrMac : kind === 'pc' ? M.scrPC : kind === 'studio' ? M.scrStudio : M.scrGX;
  monitor(st, scr, kind === 'mini' ? SHORT[82] : kind === 'pc' ? SHORT[83] : kind === 'studio' ? SHORT[80] : SHORT[81]); keyboard(st, 0.25);
  if (kind === 'mini') macMini(st, -0.29, 0.03);
  if (kind === 'pc') tower(st, 0.36, -0.005);
  if (kind === 'studio') macStudio(st, 0.43, 0.02);
  if (kind === 'gx') gx10(st, 0.41, 0.02);
  parent.updateMatrixWorld(true); parent.attach(st);
}

/* ---------- placement ---------- */
function moveWorld(o, dx, dz) { const p = o.getWorldPosition(new T.Vector3()); p.x += dx; p.z += dz; o.position.copy(o.parent.worldToLocal(p)); o.updateMatrixWorld(true); }
function row(it) {
  /* the row runs along the slanted facade: station 0 of the original model sits at M1, the desk runs along D, visitors sit along N */
  const M1 = new T.Vector3(-7.028, 0, 3.9375), D = new T.Vector3(0.2606, 0, -0.9654), N = new T.Vector3(0.9654, 0, 0.2606), rot = Math.atan2(N.x, N.z);
  const sOf = p => (p.x - M1.x) * D.x + (p.z - M1.z) * D.z, bb = new T.Box3(), c = new T.Vector3();
  const chairs = [], legs = [], drop = [];
  it.children.slice().forEach(o => {
    bb.setFromObject(o); bb.getCenter(c); const size = bb.getSize(new T.Vector3());
    let isChair = false; o.traverse(m => { if (m.isMesh) { const b = new T.Box3().setFromObject(m); if (Math.abs(b.min.y - 0.435) < 0.02 && Math.abs(b.max.y - 0.505) < 0.02) isChair = true; } });
    if (!o.isMesh && isChair) { chairs.push({ o, s: sOf(c) }); return; }
    if (o.isMesh && Math.hypot(size.x, size.z) > 3) return; /* desk top and the cabinet under it stay */
    if (o.isMesh && size.y > 0.7 && bb.min.y < 0.02 && bb.max.y < 0.76) { legs.push({ o, s: sOf(c) }); return; }
    drop.push(o);
  });
  if (!chairs.length) return;
  chairs.sort((a, b) => a.s - b.s); const tpl = chairs[0];
  const S = k => -0.125 + 0.75 * k, KIND = ['pc', 'mini', 'pc', 'mini', 'pc', 'mini', 'pc', 'mini'];
  for (let k = 0; k < 8; k++) {
    const ch = tpl.o.clone(); it.add(ch); ch.position.copy(tpl.o.position); ch.quaternion.copy(tpl.o.quaternion); it.updateMatrixWorld(true); moveWorld(ch, D.x * (S(k) - tpl.s), D.z * (S(k) - tpl.s));
    const p = M1.clone().addScaledVector(D, S(k)); station(it, p.x, p.z, rot, KIND[k]);
  }
  chairs.forEach(c2 => it.remove(c2.o)); drop.forEach(o => it.remove(o));
  /* desk legs sit between stations, never in a visitor's knee space or where a tower stands */
  legs.sort((a, b) => a.s - b.s);
  if (legs.length === 4) {
    const mv = (L, s) => moveWorld(L.o, D.x * (s - L.s), D.z * (s - L.s));
    mv(legs[1], 1.0); mv(legs[2], 4.0);
    const extra = legs[1].o.clone(); it.add(extra); extra.position.copy(legs[1].o.position); extra.quaternion.copy(legs[1].o.quaternion); it.updateMatrixWorld(true); moveWorld(extra, D.x * 1.5, D.z * 1.5);
  }
}
/* each alcove has a display niche (white panel with a rounded opening, shelf and graphic) standing 30 cm out from the back wall.
   It began at 1.1 m, so its lower edge and trim cut across the monitors standing behind it, and the soffit above leaves no room to lift it.
   The niche now starts at 1.38 m, just above a 27-inch monitor: panel, trim and sides keep their tops and are shortened from below,
   and the back graphic is cropped from the bottom so its lettering keeps its proportions. */
function niche(it) {
  const TOP = 2.05, LOW = 1.38, bb = new T.Box3(), v = new T.Vector3();
  const parts = []; it.traverse(o => { if (!o.isMesh) return; bb.setFromObject(o); if (bb.min.y > 1.08 && bb.min.y < 1.16 && bb.max.y > 1.84 && bb.max.y < 2.07) parts.push(o); });
  parts.forEach(o => {
    const g = o.geometry = o.geometry.clone(), P = g.attributes.position, U = g.attributes.uv, mw = o.matrixWorld, inv = mw.clone().invert();
    const graphic = o.material && o.material.isMeshBasicMaterial && o.material.map && U;
    let y0 = 1e9, y1 = -1e9, v0 = 0, v1 = 0;
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(mw); if (v.y < y0) { y0 = v.y; if (U) v0 = U.getY(i); } if (v.y > y1) { y1 = v.y; if (U) v1 = U.getY(i); } }
    const k = (TOP - LOW) / (TOP - 1.1);
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(mw); const y = v.y;
      if (graphic) { if (y < LOW) { v.y = LOW; U.setY(i, U.getY(i) + (LOW - y) * (v1 - v0) / (y1 - y0)); } }
      else v.y = TOP - (TOP - y) * k;
      v.applyMatrix4(inv); P.setXYZ(i, v.x, v.y, v.z);
    }
    P.needsUpdate = true; if (U) U.needsUpdate = true; g.computeBoundingBox(); g.computeBoundingSphere();
  });
}
function alcove(it) {
  /* the two-seat Qualcomm alcove: replace its two plain monitors with the Mac Studio and the ASUS Ascent GX10 stations */
  const bb = new T.Box3(), mons = [], gone = [];
  it.traverse(o => { if (!o.isMesh) return; bb.setFromObject(o); const w = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z); if (bb.min.y > 0.735 && bb.max.y < 1.3 && w < 0.7) { if (bb.max.y > 1.2) mons.push((bb.min.x + bb.max.x) / 2); gone.push(o); } });
  gone.forEach(o => o.parent.remove(o));
  if (mons.length < 2) return;
  const xs = mons.sort((a, b) => a - b), z = -2.168; station(it, xs[0], z, 0, 'studio'); station(it, xs[xs.length - 1], z, 0, 'gx');
}
function addAll(sc) {
  sc.updateMatrixWorld(true); let r = null, a = null;
  const al = []; sc.traverse(o => { if (/^it_79_/.test(o.name || '')) r = o; if (/^it_75_/.test(o.name || '')) a = o; if (/^it_7[35]_/.test(o.name || '')) al.push(o); });
  al.forEach(niche); if (r) row(r); if (a) alcove(a);
  sc.updateMatrixWorld(true); return sc;
}
window.LabPCs = { add: addAll, NAMES };
})();

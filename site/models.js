/*! Qualcomm × Arduino Innovation Lab website and simulator. Designed and built by Duy Nguyen (Daniel), Industry Liaison Officer, Swinburne Vietnam, Ho Chi Minh City, 2026. */
/* Mô hình 3D thủ tục cho từng thiết bị (đơn vị mm, trục y hướng lên, mặt trên PCB tại y=0) */
(function () {
  const T = THREE;
  const MC = {};
  const M = (c, r = 0.55, m = 0, e) => { const k = c + r + m + (e || ''); if (MC[k]) return MC[k]; const o = new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m }); if (e) { o.emissive = new T.Color(e); o.emissiveIntensity = 1.2; } return (MC[k] = o); };
  const C = {
    teal: '#00878F', r3: '#0B8EA1', dark: '#1C2A33', qdark: '#16303A', black: '#141414', chip: '#1d1d1f', silver: '#c9ced6', gold: '#d9b45a', white: '#f3f3f3',
    alu: '#aeb4bd', blue: '#2f62d6', green: '#1f8a4c', orange: '#f08a24', screw: '#22a35a'
  };
  const tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); f(x, w, h); const t = new T.CanvasTexture(c); t.anisotropy = 4; t.encoding = T.sRGBEncoding; return t; };
  function part(g, geo, mat, x, y, z, ex) { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; if (ex !== undefined) m.userData.ex = ex; g.add(m); return m; }
  function box(g, w, h, d, mat, x, y, z, ex) { return part(g, new T.BoxGeometry(w, h, d), mat, x, y + h / 2, z, ex); }
  function cyl(g, r, h, mat, x, y, z, ex, seg = 24, r2) { return part(g, new T.CylinderGeometry(r2 === undefined ? r : r2, r, h, seg), mat, x, y + h / 2, z, ex); }
  function rbox(w, h, d, r) { const s = new T.Shape(); const x = -w / 2, y = -d / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d); s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); const geo = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelThickness: Math.min(r * 0.35, h * 0.2), bevelSize: Math.min(r * 0.35, 1.2), bevelSegments: 3, curveSegments: 6 }); geo.rotateX(-Math.PI / 2); geo.translate(0, 0, 0); return geo; }
  /* PCB with silkscreen */
  function pcbTex(w, d, col, label, sub) {
    const s = 6, W = Math.min(2048, Math.round(w * s)), H = Math.min(2048, Math.round(d * s));
    return tex(W, H, (x) => {
      x.fillStyle = col; x.fillRect(0, 0, W, H);
      const rnd = mulberry(label.length * 97 + W);
      x.strokeStyle = 'rgba(255,255,255,0.07)'; x.lineWidth = 2;
      for (let i = 0; i < 70; i++) { x.beginPath(); let px = rnd() * W, py = rnd() * H; x.moveTo(px, py); for (let k = 0; k < 4; k++) { if (rnd() > .5) px += (rnd() - .5) * W * .4; else py += (rnd() - .5) * H * .4; x.lineTo(px, py); } x.stroke(); }
      x.fillStyle = 'rgba(255,255,255,0.10)'; for (let i = 0; i < 160; i++) { x.beginPath(); x.arc(rnd() * W, rnd() * H, 2.2, 0, 7); x.fill(); }
      x.fillStyle = 'rgba(255,255,255,0.92)'; x.font = `600 ${Math.round(Math.min(H * .1, W * .07))}px Barlow, Arial`; x.textBaseline = 'bottom';
      x.fillText(label, W * .05, H * .95);
      if (sub) { x.font = `400 ${Math.round(Math.min(H * .055, W * .04))}px Barlow, Arial`; x.fillStyle = 'rgba(255,255,255,0.7)'; x.fillText(sub, W * .05, H * .95 - Math.min(H * .11, W * .075)); }
    });
  }
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  /* texture loading (real top-view images) */
  const LOADER = new T.TextureLoader(); const TXC = {}; let PROMS = [];
  function loadTex(url) {
    if (!TXC[url]) TXC[url] = new Promise(res => { LOADER.load(url, t => { t.encoding = T.sRGBEncoding; t.anisotropy = 8; res(t); }, undefined, () => res(null)); });
    return TXC[url];
  }
  function texMat(url, extra = {}) {
    const m = new T.MeshStandardMaterial(Object.assign({ color: new T.Color(0.46, 0.46, 0.46), roughness: 0.7, metalness: 0, envMapIntensity: 0.35 }, extra)); m.userData.lin = 1;
    const p = loadTex(url).then(t => { if (t) { m.map = t; m.needsUpdate = true; } }); PROMS.push(p); return m;
  }
  function pcb(g, w, d, col, label, sub, holes = true, o = {}) {
    const shape = new T.Shape(); const r = o.r || 2; const x0 = -w / 2, z0 = -d / 2;
    shape.moveTo(x0 + r, z0); shape.lineTo(x0 + w - r, z0); shape.quadraticCurveTo(x0 + w, z0, x0 + w, z0 + r); shape.lineTo(x0 + w, z0 + d - r); shape.quadraticCurveTo(x0 + w, z0 + d, x0 + w - r, z0 + d); shape.lineTo(x0 + r, z0 + d); shape.quadraticCurveTo(x0, z0 + d, x0, z0 + d - r); shape.lineTo(x0, z0 + r); shape.quadraticCurveTo(x0, z0, x0 + r, z0);
    if (holes && !o.url) [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([a, b]) => { const h = new T.Path(); h.absarc(a * (w / 2 - 3.2), b * (d / 2 - 3.2), 1.6, 0, Math.PI * 2, true); shape.holes.push(h); });
    const th = o.th || 1.6;
    const geo = new T.ExtrudeGeometry(shape, { depth: th, bevelEnabled: false, curveSegments: 10 });
    geo.rotateX(Math.PI / 2); // depth goes down
    const p = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + w / 2) / w, 1 - (p.getZ(i) + d / 2) / d);
    const top = o.url ? texMat(o.url) : new T.MeshStandardMaterial({ map: pcbTex(w, d, col, label, sub), roughness: 0.45, metalness: 0.05 });
    const side = M(o.edge || col || '#1d3b74', 0.6);
    const m = new T.Mesh(geo, [top, side]); m.receiveShadow = true; m.castShadow = true; m.userData.ex = 0; m.userData.pcb = 1; g.add(m);
    return m;
  }
  /* textured flat face (for product housings) */
  function face(g, w, d, url, x, y, z, ex = 0, rx = -Math.PI / 2) { const m = part(g, new T.PlaneGeometry(w, d), texMat(url, { transparent: false }), x, y, z, ex); m.rotation.x = rx; return m; }
  /* components */
  function chip(g, w, d, h, x, z, col = C.chip, label, y = 0) {
    let mat = M(col, 0.4, 0.1);
    if (label) { const t = tex(256, Math.round(256 * d / w), (c, W, H) => { c.fillStyle = col; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(255,255,255,.55)'; c.font = `500 ${Math.round(H * .16)}px Barlow, Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; label.split('\n').forEach((l, i, a) => c.fillText(l, W / 2, H / 2 + (i - (a.length - 1) / 2) * H * .2)); c.beginPath(); c.arc(W * .1, H * .15, W * .03, 0, 7); c.fill(); }); mat = [M(col, .4, .1), M(col, .4, .1), new T.MeshStandardMaterial({ map: t, roughness: .4 }), M(col, .4, .1), M(col, .4, .1), M(col, .4, .1)]; }
    const m = box(g, w, h, d, mat, x, y, z, 1);
    /* pins */
    if (w > 6 && h < 3) { const pm = M(C.silver, .3, .9); const n = Math.max(3, Math.round(w / 1.2)); const geo = new T.BoxGeometry(.35, .3, 1.2); for (let i = 0; i < n; i++) { const px = x - w / 2 + (i + .5) * w / n; part(g, geo, pm, px, y + .15, z - d / 2 - .4, 1); part(g, geo, pm, px, y + .15, z + d / 2 + .4, 1); } }
    return m;
  }
  function can(g, w, d, h, x, z, label) { // metal RF shield / module can
    const t = tex(256, Math.round(256 * d / w), (c, W, H) => { const gr = c.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#dfe3e8'); gr.addColorStop(1, '#aab1ba'); c.fillStyle = gr; c.fillRect(0, 0, W, H); c.fillStyle = 'rgba(40,50,60,.6)'; c.font = `600 ${Math.round(H * .13)}px Barlow, Arial`; c.textAlign = 'center'; c.textBaseline = 'middle'; (label || '').split('\n').forEach((l, i, a) => c.fillText(l, W / 2, H / 2 + (i - (a.length - 1) / 2) * H * .18)); });
    const sm = M(C.silver, .3, .8);
    return box(g, w, h, d, [sm, sm, new T.MeshStandardMaterial({ map: t, roughness: .3, metalness: .7 }), sm, sm, sm], x, 0, z, 1.4);
  }
  function header(g, n, x, z, dir = 'x', female = true, rows = 1, y = 0, down = false) {
    const pitch = 2.54, len = n * pitch, wd = rows * pitch;
    const hb = M(C.black, .6), pin = M(C.gold, .25, .9);
    const w = dir === 'x' ? len : wd, d = dir === 'x' ? wd : len;
    const H = female ? 8.5 : 2.5;
    const yy = down ? y - 1.6 - H : y;
    const b = box(g, w, H, d, hb, x, yy, z, down ? -1 : .7);
    const geo = new T.BoxGeometry(.64, female ? 1 : 8, .64);
    for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) {
      const o = -len / 2 + (i + .5) * pitch, q = -wd / 2 + (r + .5) * pitch;
      const px = dir === 'x' ? x + o : x + q, pz = dir === 'x' ? z + q : z + o;
      if (female) { part(g, new T.BoxGeometry(1, .2, 1), M('#050505', .9), px, yy + H + .05, pz, .7); }
      else part(g, geo, pin, px, down ? yy - 2.5 : yy + H + 2, pz, down ? -1 : .7);
    }
    return b;
  }
  function usbc(g, x, z, rot = 0, y = 0) { const gr = new T.Group(); const m = M(C.silver, .25, .95); const geo = rbox(8.9, 3.2, 7.4, 1.5); const s = new T.Mesh(geo, m); s.castShadow = true; gr.add(s); const hole = new T.Mesh(new T.BoxGeometry(7, 1.6, .5), M('#111', .8)); hole.position.set(0, 1.6, 3.8); gr.add(hole); gr.position.set(x, y, z); gr.rotation.y = rot; gr.userData.ex = 1; g.add(gr); return gr; }
  function usba(g, x, z, rot = 0, stack = 1, y = 0) { const gr = new T.Group(); for (let i = 0; i < stack; i++) { const b = new T.Mesh(new T.BoxGeometry(13.2, 5.6, 14), M(C.silver, .25, .95)); b.position.y = 2.8 + i * 7; gr.add(b); const t = new T.Mesh(new T.BoxGeometry(11, 1.8, .4), M(C.blue, .5)); t.position.set(0, 3.4 + i * 7, 7.05); gr.add(t); } gr.position.set(x, y, z); gr.rotation.y = rot; gr.userData.ex = 1; g.add(gr); return gr; }
  function rj45(g, x, z, rot = 0) { const gr = new T.Group(); const b = new T.Mesh(new T.BoxGeometry(16, 13.5, 21), M(C.silver, .3, .9)); b.position.y = 6.75; gr.add(b); const h = new T.Mesh(new T.BoxGeometry(11.5, 8, .6), M('#0b0b0b', .8)); h.position.set(0, 6, 10.6); gr.add(h); [-5.5, 5.5].forEach(o => { const l = new T.Mesh(new T.BoxGeometry(2.4, 1.6, .4), M('#3cff6a', .5, 0, '#3cff6a')); l.position.set(o, 12, 10.6); gr.add(l); }); gr.position.set(x, 0, z); gr.rotation.y = rot; gr.userData.ex = 1.2; g.add(gr); return gr; }
  function hdmi(g, x, z, rot = 0) { const gr = new T.Group(); const b = new T.Mesh(new T.BoxGeometry(15, 5.8, 11), M(C.silver, .25, .95)); b.position.y = 2.9; gr.add(b); const h = new T.Mesh(new T.BoxGeometry(13, 3.6, .4), M('#0d0d0d', .8)); h.position.set(0, 3, 5.6); gr.add(h); gr.position.set(x, 0, z); gr.rotation.y = rot; gr.userData.ex = 1; g.add(gr); return gr; }
  function barrel(g, x, z, rot = 0) { const gr = new T.Group(); const b = new T.Mesh(new T.BoxGeometry(9, 11, 14), M(C.black, .55)); b.position.y = 5.5; gr.add(b); const r = new T.Mesh(new T.CylinderGeometry(3.2, 3.2, .6, 20), M('#050505', .7)); r.rotation.x = Math.PI / 2; r.position.set(0, 6, 7.1); gr.add(r); gr.position.set(x, 0, z); gr.rotation.y = rot; gr.userData.ex = 1.1; g.add(gr); return gr; }
  function qwiic(g, x, z, rot = 0) { const gr = new T.Group(); const b = new T.Mesh(new T.BoxGeometry(6, 2.9, 4.2), M(C.white, .6)); b.position.y = 1.45; gr.add(b); const h = new T.Mesh(new T.BoxGeometry(4.6, 1.8, .3), M('#222', .8)); h.position.set(0, 1.5, 2.15); gr.add(h); gr.position.set(x, 0, z); gr.rotation.y = rot; gr.userData.ex = .9; g.add(gr); return gr; }
  function ledMatrix(g, cols, rows, x, z, pitch = 1.8, col = '#ff3b3b', y = 0) { const gr = new T.Group(); const on = M(col, .4, 0, col), off = M('#e8e8e8', .5); const geo = new T.BoxGeometry(pitch * .55, .6, pitch * .35); const rnd = mulberry(cols * 13 + rows); for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const l = new T.Mesh(geo, rnd() > .45 ? on : off); l.position.set((i - (cols - 1) / 2) * pitch, .3, (j - (rows - 1) / 2) * pitch); gr.add(l); } gr.position.set(x, y, z); gr.userData.ex = .8; g.add(gr); return gr; }
  function button(g, x, z, cap = '#111') { box(g, 6, 2, 6, M(C.silver, .3, .8), x, 0, z, .9); cyl(g, 1.7, 1.6, M(cap, .5), x, 2, z, 1.1); }
  function caps(g, n, x0, z0, dx, dz) { const m = M('#b49a6a', .5), e = M(C.silver, .3, .9); for (let i = 0; i < n; i++) { box(g, 1.6, .8, .8, m, x0 + i * dx, 0, z0 + i * dz, .5); } }
  function antenna(g, x, z, rot = 0) { box(g, 6, .9, 2.2, M('#f0f0f0', .4), x, 0, z, .8).rotation.y = rot; }
  function heatsink(g, w, d, h, x, z, y = 0) { const gr = new T.Group(); const m = M('#33373d', .45, .7); const base = new T.Mesh(new T.BoxGeometry(w, 2, d), m); base.position.y = 1; gr.add(base); const n = Math.round(w / 2.4); for (let i = 0; i < n; i++) { const f = new T.Mesh(new T.BoxGeometry(.9, h - 2, d), m); f.position.set(-w / 2 + (i + .5) * w / n, 2 + (h - 2) / 2, 0); gr.add(f); } gr.position.set(x, y, z); gr.userData.ex = 2.2; g.add(gr); return gr; }
  function fan(g, s, x, z, y) { const gr = new T.Group(); const fr = new T.Mesh(rbox(s, 6, s, 3), M('#1a1c20', .6)); gr.add(fr); const ring = new T.Mesh(new T.CylinderGeometry(s * .46, s * .46, 6.2, 32, 1, true), M('#0c0d0f', .7)); ring.position.y = 3; gr.add(ring); const hub = new T.Mesh(new T.CylinderGeometry(s * .14, s * .14, 6.4, 20), M('#26292e', .4)); hub.position.y = 3.1; gr.add(hub); const blades = new T.Group(); blades.position.y = 3.2; for (let i = 0; i < 7; i++) { const b = new T.Mesh(new T.BoxGeometry(s * .3, .6, s * .12), M('#2f3238', .5)); b.position.x = s * .22; const p = new T.Group(); p.rotation.y = i / 7 * Math.PI * 2; b.rotation.x = .5; p.add(b); blades.add(p); } gr.add(blades); gr.userData.spin = blades; gr.position.set(x, y, z); gr.userData.ex = 3.2; g.add(gr); return gr; }
  function screwTerm(g, n, x, z, rot = 0, col = C.screw) { const gr = new T.Group(); const p = 5; const b = new T.Mesh(new T.BoxGeometry(n * p, 10, 8), M(col, .55)); b.position.y = 5; gr.add(b); for (let i = 0; i < n; i++) { const s = new T.Mesh(new T.CylinderGeometry(1.5, 1.5, .6, 14), M(C.silver, .3, .9)); s.position.set(-n * p / 2 + (i + .5) * p, 10.2, -1); gr.add(s); } gr.position.set(x, 0, z); gr.rotation.y = rot; gr.userData.ex = 1; g.add(gr); return gr; }
  function screen(w, h, draw) { return tex(512, Math.round(512 * h / w), draw); }
  function uiDraw(title, accent = '#19A7AC') { return (c, W, H) => { const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0B1640'); g.addColorStop(1, '#0E6F78'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.font = `600 ${H * .1}px Barlow, Arial`; c.fillText(title, W * .06, H * .18); c.fillStyle = 'rgba(255,255,255,.18)'; for (let i = 0; i < 3; i++) { c.fillRect(W * .06 + i * W * .31, H * .3, W * .27, H * .3); } c.fillStyle = accent; c.fillRect(W * .06, H * .3, W * .27, H * .3); c.strokeStyle = '#9FDDE0'; c.lineWidth = H * .015; c.beginPath(); for (let i = 0; i <= 20; i++) { const xx = W * .06 + i * W * .88 / 20, yy = H * .85 - Math.abs(Math.sin(i * .7)) * H * .15 - i * H * .004; i ? c.lineTo(xx, yy) : c.moveTo(xx, yy); } c.stroke(); }; }

  /* ===== builders (geometry follows the official product images; top surfaces use the real top-view image) ===== */
  const B = {};
  const TX = (id) => 'tex/' + id + '.jpg';
  let DEV = null; /* current device */
  const U = (w, d) => (u, v) => [(u - .5) * w, (v - .5) * d]; /* image coords (0..1 from top-left) to board mm */
  function hdrU(g, P, n, u0, v, female = true, rows = 1, dir = 'x') { const [x, z] = P(u0, v); header(g, n, x + (dir === 'x' ? n * 1.27 : 0), z + (dir === 'z' ? n * 1.27 : 0), dir, female, rows); }
  function jst(g, x, z, rot = 0, n = 4) { const gr = new T.Group(); const b = new T.Mesh(new T.BoxGeometry(n * 1.3 + 2.2, 4, 4.6), M('#f1ede4', .6)); b.position.y = 2; gr.add(b); const h = new T.Mesh(new T.BoxGeometry(n * 1.3 + .6, 2.6, .4), M('#3a3a3a', .7)); h.position.set(0, 2.1, 2.35); gr.add(h); gr.position.set(x, 0, z); gr.rotation.y = rot; gr.userData.ex = .9; g.add(gr); return gr; }
  function microusb(g, x, z, rot = 0, mini) { const gr = new T.Group(); const b = new T.Mesh(new T.BoxGeometry(mini ? 7.7 : 7.5, mini ? 3.9 : 2.8, 5.8), M(C.silver, .25, .95)); b.position.y = (mini ? 3.9 : 2.8) / 2; gr.add(b); const hh = new T.Mesh(new T.BoxGeometry(6, 1.4, .3), M('#111', .8)); hh.position.set(0, b.position.y, 2.95); gr.add(hh); gr.position.set(x, 0, z); gr.rotation.y = rot; gr.userData.ex = 1; g.add(gr); return gr; }
  function usbb(g, x, z, rot = 0) { const gr = new T.Group(); const b = new T.Mesh(new T.BoxGeometry(12, 11, 16), M(C.silver, .25, .95)); b.position.y = 5.5; gr.add(b); const hh = new T.Mesh(new T.BoxGeometry(8, 7, .4), M('#111', .8)); hh.position.set(0, 5.5, 8.05); gr.add(hh); gr.position.set(x, 0, z); gr.rotation.y = rot; gr.userData.ex = 1.1; g.add(gr); return gr; }
  function jack35(g, x, z, rot = 0) { const gr = new T.Group(); const b = new T.Mesh(new T.BoxGeometry(6, 5, 12), M('#151515', .5)); b.position.y = 2.5; gr.add(b); const c = new T.Mesh(new T.CylinderGeometry(2.5, 2.5, 2.4, 20), M('#151515', .5)); c.rotation.x = Math.PI / 2; c.position.set(0, 2.5, 7); gr.add(c); const hole = new T.Mesh(new T.CylinderGeometry(1.7, 1.7, .3, 16), M('#000', .9)); hole.rotation.x = Math.PI / 2; hole.position.set(0, 2.5, 8.25); gr.add(hole); gr.position.set(x, 0, z); gr.rotation.y = rot; gr.userData.ex = 1; g.add(gr); return gr; }
  function hdcon(g, x, z, len, dir = 'z') { const w = dir === 'x' ? len : 4.4, d = dir === 'x' ? 4.4 : len; box(g, w, 5.5, d, M('#2a2d33', .5), x, 0, z, .8); box(g, w * (dir === 'x' ? .96 : .4), .3, d * (dir === 'x' ? .4 : .96), M('#0d0d0d', .9), x, 5.5, z, .8); }
  function sma(g, x, z, rot = 0) { const gr = new T.Group(); const b = new T.Mesh(new T.BoxGeometry(6.4, 6.4, 6.4), M(C.gold, .25, .95)); b.position.y = 3.2; gr.add(b); const c = new T.Mesh(new T.CylinderGeometry(3, 3, 9, 6), M(C.gold, .25, .95)); c.rotation.x = Math.PI / 2; c.position.set(0, 3.2, 7.5); gr.add(c); gr.position.set(x, 0, z); gr.rotation.y = rot; gr.userData.ex = 1.2; g.add(gr); return gr; }
  function tact(g, x, z, cap = '#d9d6cf', s = 6) { box(g, s, 2.4, s, M('#c3c7cc', .3, .85), x, 0, z, .9); cyl(g, s * .28, 1.5, M(cap, .6), x, 2.4, z, 1.1); }

  /* --- UNO form factor (68.6 × 53.3 mm) --- */
  function unoFrame(g, P, female = true) {
    hdrU(g, P, 10, .245, .045, female); hdrU(g, P, 8, .635, .045, female); hdrU(g, P, 8, .39, .955, female); hdrU(g, P, 6, .73, .955, female);
  }
  B.uno = (g, o = {}) => {
    const w = 68.6, d = 53.3, P = U(w, d), t = o.t || 'r4min';
    pcb(g, w, d, '#1d4f9e', '', '', false, { url: TX(DEV.id), r: 1.5, edge: t === 'r3' ? '#13807e' : '#163d7a' });
    unoFrame(g, P);
    if (t === 'r3') {
      let [x, z] = P(.02, .27); usbb(g, x - 2, z, -Math.PI / 2);
      [x, z] = P(.04, .86); barrel(g, x - 1, z, -Math.PI / 2);
      [x, z] = P(.67, .72); chip(g, 35, 7.4, 3.6, x, z, '#1b1b1b', 'ATMEGA328P');
      [[.27, .84], [.37, .84]].forEach(([u, v]) => { const [a, b] = P(u, v); cyl(g, 3.2, 6, M('#b9bec6', .35, .7), a, 0, b, 1.3); cyl(g, 3.25, .4, M('#3a3f48', .5), a, 6, b, 1.4); });
      [x, z] = P(.36, .55); part(g, new T.CylinderGeometry(1.4, 1.4, 9, 16), M(C.silver, .3, .9), x, 1.4, z, 1).rotation.z = Math.PI / 2;
      [x, z] = P(.93, .52); header(g, 3, x, z, 'z', false, 2);
      [x, z] = P(.09, .07); tact(g, x, z);
    } else {
      let [x, z] = P(.02, .33); usbc(g, x - 1.5, z, -Math.PI / 2);
      [x, z] = P(.04, .87); barrel(g, x - 1, z, -Math.PI / 2);
      [x, z] = P(.08, .07); tact(g, x, z);
      [x, z] = P(.92, .53); header(g, 3, x, z, 'z', false, 2);
      if (t === 'r4wifi') { [x, z] = P(.97, .76); qwiic(g, x - 1, z, Math.PI / 2); [x, z] = P(.27, .66); box(g, 18, 1.8, 25, M('#c9ced6', .3, .8), x, 0, z, 1.3); }
    }
  };
  B.unoq = (g) => {
    const w = 68.6, d = 53.3, P = U(w, d);
    pcb(g, w, d, '#1a3a7a', '', '', false, { url: TX(DEV.id), r: 1.5, edge: '#13306a' });
    unoFrame(g, P);
    let [x, z] = P(.04, .33); usbc(g, x - 1.5, z, -Math.PI / 2);
    [x, z] = P(.09, .07); tact(g, x, z, '#e6e6e6');
    [x, z] = P(.32, .17); header(g, 5, x, z, 'x', false, 2);
    [x, z] = P(.92, .53); header(g, 3, x, z, 'z', false, 2);
    [x, z] = P(.97, .79); qwiic(g, x - 1, z, Math.PI / 2);
    [x, z] = P(.24, .78); box(g, 13.5, 2, 17, M('#c9ced6', .3, .8), x, 0, z, 1.3);
    /* JMEDIA / JMISC high-density connectors underneath */
    box(g, 30, 2.4, 4.6, M('#202020', .5), 0, -4, -14, -2.2); box(g, 30, 2.4, 4.6, M('#202020', .5), 0, -4, 14, -2.2);
  };
  B.ventuno = (g) => {
    const w = 160, d = 105, P = U(w, d);
    pcb(g, w, d, '#14306a', '', '', false, { url: TX('ventuno'), r: 3, edge: '#112a5c' });
    /* large black finned heatsink (as on the real board) */
    const hs = new T.Group(); hs.userData.ex = 3; g.add(hs); const [hx, hz] = P(.66, .4); hs.position.set(hx, 4, hz);
    const hm = M('#1d1f23', .45, .55); const base = new T.Mesh(rbox(84, 5, 72, 4), hm); hs.add(base);
    for (let i = 0; i < 26; i++) { const f = new T.Mesh(new T.BoxGeometry(1.4, 22, 70), hm); f.position.set(-40 + i * 3.2, 5 + 11, 0); f.castShadow = true; hs.add(f); }
    const lab = new T.Mesh(new T.PlaneGeometry(26, 6), new T.MeshBasicMaterial({ map: tex(256, 60, (c, W, H) => { c.fillStyle = '#1d1f23'; c.fillRect(0, 0, W, H); c.fillStyle = '#e8e8e8'; c.font = '700 34px Barlow, Arial'; c.textAlign = 'center'; c.fillText('ARDUINO', W / 2, 44); }) }));
    lab.position.set(20, 16, 35.2); hs.add(lab);
    [[.06, -.6]].forEach(() => { });
    let [x, z] = P(.14, .95); rj45(g, x, z - 6, 0);
    [x, z] = P(.28, .95); usba(g, x, z - 4, 0, 2);
    [x, z] = P(.38, .97); usbc(g, x, z - 3, 0);
    [x, z] = P(.47, .97); usbc(g, x, z - 3, 0);
    [x, z] = P(.6, .93); screwTerm(g, 5, x, z, 0, '#151515');
    [x, z] = P(.73, .95); barrel(g, x, z - 4, 0);
    [x, z] = P(.37, .1); header(g, 20, x, z + 24, 'z', false, 2);
    [x, z] = P(.13, .2); header(g, 5, x, z, 'x', false, 2);
    [x, z] = P(.05, .25); tact(g, x, z);
  };
  B.nano = (g, o = {}) => {
    const w = 45, d = 18, P = U(w, d), t = o.t || 'classic';
    pcb(g, w, d, '#1a3e80', '', '', false, { url: TX(DEV.id), r: .8, edge: t === 'classic' ? '#14706c' : '#15336d' });
    header(g, 15, 0, -7.62, 'x', false, 1, 0, true); header(g, 15, 0, 7.62, 'x', false, 1, 0, true);
    let [x, z] = P(.03, .5);
    if (t === 'classic') microusb(g, x - 1, z, -Math.PI / 2, true); else if (t === 'every' || t === 'ble') microusb(g, x - 1, z, -Math.PI / 2); else usbc(g, x - 2, z, -Math.PI / 2);
    [x, z] = P(t === 'classic' ? .6 : .3, .5); tact(g, x, z, '#e6e6e6', 4);
  };
  B.portenta = (g, o = {}) => {
    const w = 66, d = 25.4, P = U(w, d), h7 = o.t === 'h7';
    pcb(g, w, d, '#121212', '', '', false, { url: TX(DEV.id), r: 1.6, edge: '#0e0e0e' });
    let [x, z] = P(.03, .5); usbc(g, x - 1.5, z, -Math.PI / 2);
    [x, z] = P(h7 ? .72 : .27, h7 ? .48 : .55); tact(g, x, z, '#4a90d9', 4);
    [x, z] = P(h7 ? .82 : .12, h7 ? .1 : .1); jst(g, x, z, 0, 5);
    [x, z] = P(h7 ? .88 : .25, .9); jst(g, x, z, Math.PI, 3);
    box(g, 30, 2, 4, M('#1a1a1a', .5), 0, -3.6, -7, -2); box(g, 30, 2, 4, M('#1a1a1a', .5), 0, -3.6, 7, -2);
  };
  B.maxcarrier = (g) => {
    const w = 104, d = 111, P = U(w, d);
    pcb(g, w, d, '#151617', '', '', false, { url: TX('maxc'), r: 3, edge: '#101010' });
    let [x, z] = P(.13, .03); sma(g, x, z + 4, Math.PI); [x, z] = P(.79, .03); sma(g, x, z + 4, Math.PI);
    [.33, .43, .53].forEach(u => { const [a, b] = P(u, .04); jack35(g, a, b + 5, Math.PI); });
    [x, z] = P(.21, .96); rj45(g, x, z - 8, 0); [x, z] = P(.35, .96); usba(g, x, z - 5, 0, 2);
    [x, z] = P(.67, .97); box(g, 12, 10, 12, M('#1a1a1a', .55), x, 0, z - 5, 1); [x, z] = P(.82, .97); box(g, 12, 10, 12, M('#1a1a1a', .55), x, 0, z - 5, 1);
    [x, z] = P(.94, .1); box(g, 9, 10, 9, M('#1a1a1a', .55), x, 0, z, 1);
    [[.82, .26], [.82, .7]].forEach(([u, v]) => { const [a, b] = P(u, v); const bt = part(g, new T.CylinderGeometry(5, 5, 14, 24), M('#c9ced6', .3, .8), a, 5, b, 1.4); bt.rotation.x = Math.PI / 2; });
    [x, z] = P(.47, .38); hdcon(g, x, z, 22, 'x'); [x, z] = P(.47, .78); hdcon(g, x, z, 22, 'x');
  };
  B.giga = (g) => {
    const w = 101.6, d = 53.8, P = U(w, d);
    pcb(g, w, d, '#14306a', '', '', false, { url: TX('giga'), r: 1.5, edge: '#112a5c' });
    hdrU(g, P, 18, .2, .05); hdrU(g, P, 18, .32, .95); let [x, z] = P(.965, .5); header(g, 18, x, z, 'z', true, 2);
    [x, z] = P(.79, .52); header(g, 12, x, z, 'z', false, 2); [x, z] = P(.21, .5); header(g, 10, x, z, 'z', false, 2);
    [x, z] = P(.02, .2); usbc(g, x - 1.5, z, -Math.PI / 2); [x, z] = P(.03, .48); usba(g, x - 3, z, -Math.PI / 2); [x, z] = P(.04, .82); barrel(g, x - 1, z, -Math.PI / 2);
    /* GIGA Display Shield stacked on top */
    const sh = new T.Group(); sh.userData.ex = 5; sh.position.y = 16; g.add(sh);
    pcb(sh, 92, 70, '#1d6f7c', '', '', false, { url: TX('gigadisp'), r: 5, edge: '#1d6f7c' });
    [[-40, -28], [40, -28], [-40, 28], [40, 28]].forEach(([a, b]) => cyl(g, 1.6, 16, M(C.gold, .3, .9), a * .95, 0, b * .8, 2.5));
  };
  B.due = (g) => {
    const w = 101.6, d = 53.3, P = U(w, d);
    pcb(g, w, d, '#13807e', '', '', false, { url: TX('due'), r: 1.5, edge: '#12706e' });
    hdrU(g, P, 18, .17, .035); hdrU(g, P, 18, .27, .96); let [x, z] = P(.96, .5); header(g, 18, x, z, 'z', true, 2);
    [x, z] = P(.02, .27); microusb(g, x - 1, z, -Math.PI / 2); [x, z] = P(.02, .54); microusb(g, x - 1, z, -Math.PI / 2);
    [x, z] = P(.04, .78); barrel(g, x - 1, z, -Math.PI / 2); [x, z] = P(.07, .07); tact(g, x, z);
    [x, z] = P(.24, .88); cyl(g, 2.6, 5, M('#2a2a2a', .5), x, 0, z, 1.2);
  };
  B.nesso = (g) => {
    const W = 48, D = 24, H = 18;
    part(g, rbox(W, H * .38, D, 2.5), M('#2d3035', .5, .15), 0, 0, 0, 0);
    part(g, rbox(W - 1, H * .62, D - 1, 3), M('#3d4148', .45, .2), 0, H * .38, 0, .6);
    const scr = tex(512, 256, (c, w, h) => { c.fillStyle = '#050608'; c.fillRect(0, 0, w, h); c.strokeStyle = '#fff'; c.lineWidth = 22; const cy = h / 2, r = 46; c.beginPath(); c.arc(w * .6 - r, cy, r, 0, 7); c.stroke(); c.beginPath(); c.arc(w * .6 + r, cy, r, 0, 7); c.stroke(); c.fillStyle = '#fff'; c.fillRect(w * .6 - r - 20, cy - 6, 40, 12); c.fillRect(w * .6 + r - 20, cy - 6, 40, 12); c.fillRect(w * .6 + r - 6, cy - 20, 12, 40); });
    part(g, new T.PlaneGeometry(34, 17), new T.MeshStandardMaterial({ map: scr, emissive: '#ffffff', emissiveMap: scr, emissiveIntensity: .55, roughness: .08 }), 5, H + .3, 0, 1).rotation.x = -Math.PI / 2;
    part(g, new T.BoxGeometry(2.4, .6, 9), M('#b6f23c', .3, 0, '#b6f23c'), -17, H + .2, -2, 1);
    usbc(g, -W / 2 - 1, -3, -Math.PI / 2, 2); jst(g, -W / 2 + 2, 6, -Math.PI / 2, 4);
    cyl(g, 1.4, 3, M(C.gold, .3, .9), 21, H - .5, -8, 1.2);
  };
  B.carrier = (g, o = {}) => {
    const media = o.t === 'media'; const w = 68.6, d = media ? 53.3 : 33.7, P = U(w, d);
    pcb(g, w, d, '#1a3a7a', '', '', false, { url: TX(DEV.id), r: 1.5, edge: '#13306a' });
    if (media) {
      let [x, z] = P(.24, .5); hdcon(g, x, z, 26); [x, z] = P(.87, .5); hdcon(g, x, z, 26);
      [[.5, .06, Math.PI], [.66, .06, Math.PI], [.66, .95, 0]].forEach(([u, v, r]) => { const [a, b] = P(u, v); jack35(g, a, b + (r ? 3 : -3), r); });
    } else {
      let [x, z] = P(.14, .5); hdcon(g, x, z, 24); [x, z] = P(.54, .5); hdcon(g, x, z, 24);
      [x, z] = P(.79, .5); header(g, 12, x, z, 'z', false, 2); [x, z] = P(.92, .5); header(g, 12, x, z, 'z', false, 2);
    }
  };
  B.camera = (g) => {
    /* clip base */
    box(g, 44, 8, 30, M('#141414', .55), 0, 0, 0, 0); const flap = box(g, 44, 4, 26, M('#202020', .8), 0, -1, -14, 0); flap.rotation.x = .9;
    box(g, 30, 10, 20, M('#1a1a1a', .5), 0, 8, 2, .5);
    cyl(g, 4, 9, M('#1f1f1f', .4), 0, 18, 4, 1);
    /* ring-light head */
    const hd = new T.Group(); hd.position.set(0, 52, 4); hd.userData.ex = 2; g.add(hd);
    const body = new T.Mesh(new T.CylinderGeometry(30, 30, 26, 48), M('#1c1c1c', .6)); body.rotation.x = Math.PI / 2; hd.add(body);
    const ring = new T.Mesh(new T.RingGeometry(19, 28, 48), new T.MeshStandardMaterial({ color: '#f4f6f8', emissive: '#ffffff', emissiveIntensity: .8, roughness: .3 })); ring.position.z = 13.1; hd.add(ring);
    const disc = new T.Mesh(new T.CircleGeometry(19, 40), M('#0f0f10', .35)); disc.position.z = 13.05; hd.add(disc);
    const shutter = new T.Mesh(new T.BoxGeometry(9, 18, 1.2), M('#2a2a2a', .5)); shutter.position.set(0, 3, 13.6); hd.add(shutter);
    const lens = new T.Mesh(new T.CylinderGeometry(3.2, 3.2, 1.6, 24), new T.MeshPhysicalMaterial({ color: '#16213f', roughness: .05, metalness: .4, clearcoat: 1 })); lens.rotation.x = Math.PI / 2; lens.position.set(0, -1, 14.3); hd.add(lens);
    const curve = new T.CatmullRomCurve3([new T.Vector3(26, 52, -6), new T.Vector3(60, 30, -10), new T.Vector3(70, 4, 20), new T.Vector3(48, 2, 52), new T.Vector3(90, 2, 70)]);
    part(g, new T.TubeGeometry(curve, 60, 1.6, 10), M('#111', .6), 0, 0, 0, 0);
    usba(g, 92, 74, -1.1, 1, 0).scale.setScalar(.9);
  };
  B.psu = (g, o = {}) => {
    const big = o.w > 50; const s = big ? 52 : 46, h = big ? 30 : 27;
    part(g, rbox(s, h, s, 9), M('#1d1e20', .55), 0, 0, 0, 0);
    face(g, s * .8, s * .8, TX('psu'), 0, h + 3.35, 0, 0);
    [-6, 6].forEach(x => box(g, 1.6, 6.4, 16, M(C.silver, .25, .95), x, h * .35, -s / 2 - 8, -1.6));
    box(g, 9, 3.4, 2, M('#0a0a0a', .7), 0, h * .45, s / 2 + .6, .8);
  };
  B.hub = (g) => {
    const L = 112, Wd = 30, H = 13;
    part(g, rbox(L, H, Wd, 5), M('#151618', .45, .2), 0, 0, 0, 0);
    face(g, L * .9, Wd * .6, TX('hub'), 0, H + 1.95, 0, 0);
    rj45(g, -L / 2 - 2, 0, -Math.PI / 2).scale.setScalar(.85);
    usba(g, -18, Wd / 2 + 1, 0, 1, 3).scale.setScalar(.85); usba(g, 2, Wd / 2 + 1, 0, 1, 3).scale.setScalar(.85); hdmi(g, 22, Wd / 2 + 1, 0).position.y = 3;
    const curve = new T.CatmullRomCurve3([new T.Vector3(L / 2, 6, 0), new T.Vector3(L / 2 + 30, 6, -8), new T.Vector3(L / 2 + 48, 5, -40), new T.Vector3(L / 2 + 20, 5, -70), new T.Vector3(L / 2 - 20, 5, -64)]);
    part(g, new T.TubeGeometry(curve, 60, 2.2, 10), M('#1a1a1a', .55), 0, 0, 0, 0);
    const pl = new T.Group(); const pb = new T.Mesh(rbox(10, 6, 20, 2.5), M('#2a2c30', .4, .5)); pl.add(pb); const tip = new T.Mesh(rbox(8.3, 2.6, 7, 1.2), M(C.silver, .25, .95)); tip.position.set(0, 1.7, -12); pl.add(tip); pl.position.set(L / 2 - 30, 2, -64); pl.rotation.y = -Math.PI / 2; pl.userData.ex = 1; g.add(pl);
  };
  B.cable = (g) => {
    const pts = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * Math.PI * 2.4; pts.push(new T.Vector3(Math.cos(a) * 52, 4 + i * .9, Math.sin(a) * 38)); }
    const curve = new T.CatmullRomCurve3([new T.Vector3(-70, 4, 60), ...pts, new T.Vector3(40, 22, 60), new T.Vector3(70, 22, 72)]);
    part(g, new T.TubeGeometry(curve, 240, 2.4, 12), new T.MeshStandardMaterial({ color: '#141414', roughness: .95 }), 0, 0, 0, 0);
    [[-70, 4, 60, 0], [70, 22, 72, Math.PI]].forEach(([x, y, z, r]) => { const p = new T.Group(); const b = new T.Mesh(rbox(11, 7, 22, 3), M('#202124', .35, .6)); b.position.y = -3.5; p.add(b); const tip = new T.Mesh(rbox(8.3, 2.6, 7, 1.2), M(C.silver, .25, .95)); tip.position.set(0, -1.3, 14); p.add(tip); p.position.set(x, y, z); p.rotation.y = r + Math.PI / 2; p.userData.ex = 1; g.add(p); });
  };
  B.bug = (g) => {
    const w = 46, d = 13.3, P = U(w, d);
    pcb(g, w, d, '#1d3567', '', '', false, { url: TX('bug'), r: .6, edge: '#162a54' });
    let [x, z] = P(.05, .5); usbc(g, x - 1.5, z, -Math.PI / 2);
    const gr = new T.Group(); gr.userData.ex = 1; g.add(gr); const hb = new T.Mesh(new T.BoxGeometry(2.6, 2.6, 12.7), M('#151515', .6)); hb.position.set(w / 2 - 2.5, 1.3, 0); gr.add(hb);
    for (let i = 0; i < 5; i++) { const pin = new T.Mesh(new T.BoxGeometry(11, .64, .64), M(C.gold, .25, .9)); pin.position.set(w / 2 - 4, 1.3, -5.08 + i * 2.54); gr.add(pin); }
  };
  /* Modulino family: real boards are blue, Qwiic connectors on the short ends, gold-rimmed mounting holes */
  const MODV = {
    hub: (g, P) => { [[.38, .12], [.62, .12], [.38, .88], [.62, .88]].forEach(([u, v]) => { const [x, z] = P(u, v); qwiic(g, x, z, v < .5 ? Math.PI : 0); }); [[.3, .38, -.8], [.7, .38, .8], [.3, .62, .8 + Math.PI], [.7, .62, -.8 + Math.PI]].forEach(([u, v, r]) => { const [x, z] = P(u, v); qwiic(g, x, z, r); }); },
    motor: (g, P) => { [.25, .75].forEach(u => { const [x, z] = P(u, .86); const t = screwTerm(g, 4, x, z, 0, '#1a1a1a'); t.scale.set(.85, .9, .9); }); },
    relay: (g, P) => { let [x, z] = P(.5, .4); box(g, 19, 15, 13, M('#141414', .5), x, 0, z, 1.3); [x, z] = P(.5, .85); const t = screwTerm(g, 2, x, z, 0, '#1a1a1a'); t.scale.set(1.1, 1, 1); },
    buttons: (g, P) => { [.26, .5, .74].forEach(u => { const [x, z] = P(u, .5); tact(g, x, z, '#ece8df', 6.2); }); },
    buzzer: (g, P) => { const [x, z] = P(.5, .5); box(g, 12, 4.5, 12, M('#1a1a1a', .45), x, 0, z, 1.3); },
    knob: (g, P) => { const [x, z] = P(.5, .5); box(g, 12.4, 6.5, 13, M('#a9aeb5', .3, .85), x, 0, z, 1); cyl(g, 3, 4, M(C.silver, .3, .9), x, 6.5, z, 1.4); const k = cyl(g, 6.4, 13, M('#f3f3f1', .5), x, 9, z, 2.2, 36, 5.8); box(g, .8, .3, 5, M('#111', .6), x, 22, z - 2.6, 2.3); },
    joy: (g, P) => { const [x, z] = P(.5, .5); box(g, 16, 8, 16, M('#a9aeb5', .3, .8), x, 0, z, .9); box(g, 5, 7, 6, M('#e2862a', .5), x - 10, 0, z, .9); cyl(g, 1.6, 8, M('#333', .4), x, 8, z, 1.6); part(g, new T.SphereGeometry(9, 28, 18, 0, Math.PI * 2, 0, Math.PI * .55), M('#1f1f1f', .75), x, 22, z, 2).scale.y = .8; cyl(g, 7, 6, M('#1f1f1f', .75), x, 15, z, 2, 28, 4.6); },
    vibro: (g, P) => { const [x, z] = P(.47, .5); const m = part(g, new T.CylinderGeometry(2.2, 2.2, 11, 20), M('#c9ced6', .3, .85), x, 2.4, z, 1.3); m.rotation.z = Math.PI / 2; box(g, 3, 4.4, 3.6, M('#d8d8d8', .3, .8), x + 7, .2, z, 1.4); },
    matrix: () => { }, pixels: () => { }, light: () => { }, thermo: () => { }, distance: () => { }, movement: () => { }, ext: () => { }
  };
  B.mod = (g, o = {}) => {
    const w = 41, d = 25.8, P = U(w, d);
    pcb(g, w, d, '#1d4f9e', '', '', false, { url: TX(DEV.id), r: 4.6, edge: '#e9e0c2' });
    if (o.t !== 'hub') { let [x, z] = P(.06, .5); qwiic(g, x - .5, z, -Math.PI / 2); [x, z] = P(.94, .5); qwiic(g, x + .5, z, Math.PI / 2); }
    else { let [x, z] = P(.06, .5); qwiic(g, x - .5, z, -Math.PI / 2); [x, z] = P(.94, .5); qwiic(g, x + .5, z, Math.PI / 2); }
    (MODV[o.t] || (() => { }))(g, P);
  };
  /* kits */
  function plateKit(g, url, w, d, col) {
    pcb(g, w, d, col, '', '', false, { url, r: 4, th: 3.2, edge: col });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => cyl(g, 2.5, 6, M('#d8d8d8', .3, .2), a * (w / 2 - 6), -9.2, b * (d / 2 - 6), -1));
  }
  B.kit = (g, o = {}) => {
    if (o.plate) { plateKit(g, TX(o.plate), o.pw || 100, o.pd || 100, o.c); return; }
    const W = 240, D = 170, H = 60, c = o.c || '#00979D';
    const lidT = tex(1024, 726, (x, w, h) => { const gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, c); gr.addColorStop(1, shade(c, -40)); x.fillStyle = gr; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = 3; for (let i = 0; i < 26; i++) { x.beginPath(); x.moveTo(i * 60 - 200, h); x.lineTo(i * 60 + 200, 0); x.stroke(); } x.fillStyle = '#fff'; x.font = '600 92px Barlow, Arial'; x.fillText(o.l || 'KIT', 70, h - 150); x.font = '400 38px Barlow, Arial'; x.fillStyle = 'rgba(255,255,255,.8)'; x.fillText(o.sub || 'LEARNING KIT', 74, h - 90); });
    const side = M(shade(c, -25), .6);
    const lid = new T.Group(); lid.userData.ex = 6; lid.userData.lid = 1; g.add(lid);
    const lb = new T.Mesh(new T.BoxGeometry(W + 4, 20, D + 4), [side, side, new T.MeshStandardMaterial({ map: lidT, roughness: .55 }), side, side, side]); lb.position.y = H - 4; lb.castShadow = true; lid.add(lb);
    box(g, W, H - 14, D, M('#efe9de', .8), 0, 0, 0, 0); box(g, W - 8, 2, D - 8, M('#d8cfbf', .9), 0, H - 15, 0, 0);
    const sub = new T.Group(); const prev = DEV; DEV = { id: o.board || 'r4wifi' }; (o.board === 'unoq4' ? B.unoq : o.board === 'nanomatter' ? B.nano : B.uno)(sub, { t: o.board === 'r3' ? 'r3' : o.board === 'r4min' ? 'r4min' : o.board === 'nanomatter' ? 'matter' : 'r4wifi' }); DEV = prev;
    sub.scale.setScalar(1.3); sub.position.set(-50, H - 10, -20); sub.userData.ex = 3.5; g.add(sub);
    const bb = tex(512, 160, (x, w, h) => { x.fillStyle = '#f7f7f4'; x.fillRect(0, 0, w, h); x.fillStyle = '#c8c8c0'; for (let i = 0; i < 60; i++) for (let j = 0; j < 10; j++) if (j !== 5) x.fillRect(10 + i * 8.2, 12 + j * 14, 3, 3); x.fillStyle = '#e33'; x.fillRect(0, 2, w, 2); x.fillStyle = '#33e'; x.fillRect(0, h - 4, w, 2); });
    box(g, 165, 9, 55, [M('#eee'), M('#eee'), new T.MeshStandardMaterial({ map: bb, roughness: .7 }), M('#eee'), M('#eee'), M('#eee')], 40, H - 14, 45, 2.6);
    ['#ff3355', '#3ddc84', '#ffd23f', '#38bdf8'].forEach((cc, i) => { part(g, new T.SphereGeometry(2.6, 14, 10), M(cc, .3, 0, cc), 70 + i * 10, H - 2, 40, 3); });
    for (let i = 0; i < 6; i++) { const cv = new T.CatmullRomCurve3([new T.Vector3(10 + i * 12, H - 4, 30), new T.Vector3(16 + i * 12, H + 10, 10), new T.Vector3(30 + i * 8, H - 4, -20)]); part(g, new T.TubeGeometry(cv, 20, .9, 6), M(['#e74c3c', '#2ecc71', '#3498db', '#f1c40f', '#111', '#fff'][i], .5), 0, 0, 0, 3.2); }
  };
  function shade(hex, a) { const n = parseInt(hex.slice(1), 16); const r = Math.max(0, Math.min(255, (n >> 16) + a)), g = Math.max(0, Math.min(255, ((n >> 8) & 255) + a)), b = Math.max(0, Math.min(255, (n & 255) + a)); return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1); }
  /* Elegoo Centauri Carbon 2 Combo: enclosed CoreXY, smoked hood, 4-spool rack on the side */
  B.fdm = (g) => {
    const W = 260, D = 270, H = 300, fr = M('#3a3d42', .5, .35), dk = M('#1b1d20', .5, .3), glass = new T.MeshPhysicalMaterial({ color: '#2a2e35', roughness: .05, metalness: .1, transparent: true, opacity: .45 });
    box(g, W, 60, D, fr, 0, 0, 0, 0);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => box(g, 12, H - 60, 12, fr, a * (W / 2 - 6), 60, b * (D / 2 - 6), 0));
    box(g, W, 12, D, fr, 0, H - 12, 0, 0);
    box(g, W - 14, H - 72, 4, glass, 0, 60, D / 2 - 2, 3); box(g, 4, H - 72, D - 14, glass, -W / 2 + 2, 60, 0, 0); box(g, 4, H - 72, D - 14, dk, W / 2 - 2, 60, 0, 0);
    const hood = box(g, W - 6, 110, D - 30, new T.MeshPhysicalMaterial({ color: '#202328', roughness: .1, transparent: true, opacity: .62 }), 0, H, -12, 2.8);
    box(g, 70, 30, 60, dk, 40, H + 110, -40, 3);
    box(g, 220, 6, 220, M('#2b2f36', .3, .6), 0, 110, 0, 0); box(g, 214, 1, 214, M('#c9a24a', .35, .7), 0, 116, 0, 0);
    for (let i = 0; i < 12; i++) cyl(g, 20 + Math.sin(i * .5) * 5, 4, M(['#e56aa7', '#6b4fc4', '#5fc8c0', '#8a8f96'][Math.floor(i / 3) % 4], .5), 10, 117 + i * 4, -10, .4, 28);
    const t = screen(70, 44, uiDraw('Printing 64%', '#ED1C2E')); box(g, 64, 36, 6, [M('#111'), M('#111'), M('#111'), M('#111'), new T.MeshStandardMaterial({ map: t, emissive: '#fff', emissiveMap: t, emissiveIntensity: .6 }), M('#111')], 80, 10, D / 2 + 3, .5);
    /* side spool rack (combo) */
    const rk = new T.Group(); rk.position.set(W / 2 + 70, 0, 0); rk.userData.ex = 5; g.add(rk);
    const rm = M('#2a2c30', .5, .3); const back = new T.Mesh(new T.BoxGeometry(130, 260, 10), rm); back.position.set(0, 130, -40); rk.add(back);
    ['#e56aa7', '#6b4fc4', '#5fc8c0', '#8a8f96'].forEach((c, i) => { const sp = new T.Mesh(new T.CylinderGeometry(30, 30, 48, 36), M(c, .7)); sp.rotation.x = Math.PI / 2; sp.position.set(i % 2 ? 32 : -32, 190 - Math.floor(i / 2) * 85, 0); rk.add(sp); [-26, 26].forEach(dz => { const rim = new T.Mesh(new T.CylinderGeometry(38, 38, 4, 40), M('#8a6a45', .7)); rim.rotation.x = Math.PI / 2; rim.position.set(sp.position.x, sp.position.y, dz); rk.add(rim); }); });
  };
  /* Elegoo Saturn 4 Ultra 16K: grey base, tall faceted smoked lid, touchscreen on the base */
  B.resin = (g) => {
    const W = 240, D = 240;
    box(g, W, 120, D, M('#3b3e43', .45, .45), 0, 0, 0, 0);
    box(g, W * .5, 70, 3, M('#d9dadc', .4, .5), -W * .22, 30, D / 2 + 1, .5);
    const tscr = tex(256, 320, (c, w, h) => { c.fillStyle = '#0b0d12'; c.fillRect(0, 0, w, h); c.fillStyle = '#2e3748'; for (let i = 0; i < 4; i++) c.fillRect(20 + (i % 2) * 115, 30 + Math.floor(i / 2) * 120, 100, 100); c.fillStyle = '#7c8cf8'; c.fillRect(20, 30, 100, 100); });
    const s = box(g, 60, 76, 3, [M('#111'), M('#111'), M('#111'), M('#111'), new T.MeshStandardMaterial({ map: tscr, emissive: '#fff', emissiveMap: tscr, emissiveIntensity: .6 }), M('#111')], W * .27, 26, D / 2 + 1.5, .6);
    box(g, 190, 30, 130, M('#4a4e55', .35, .6), -10, 120, 10, 1);
    box(g, 30, 290, 30, M('#8a8f96', .35, .7), 0, 120, -D / 2 + 40, 0);
    const arm = new T.Group(); arm.userData.ex = 2.4; g.add(arm); const pl = new T.Mesh(new T.BoxGeometry(170, 10, 110), M('#b8bec6', .25, .9)); pl.position.set(-10, 300, 10); arm.add(pl); const a1 = new T.Mesh(new T.BoxGeometry(40, 18, 80), M('#9aa1aa', .3, .8)); a1.position.set(0, 312, -60); arm.add(a1);
    const lid = new T.Group(); lid.userData.ex = 4; g.add(lid);
    const lm = new T.MeshPhysicalMaterial({ color: '#4d535c', roughness: .08, transparent: true, opacity: .42 });
    const body = new T.Mesh(new T.BoxGeometry(W - 4, 300, D - 4), lm); body.position.y = 120 + 150; lid.add(body);
    const cap = new T.Mesh(new T.CylinderGeometry((W - 4) * .5, (W - 4) * .72, 40, 4, 1), lm); cap.rotation.y = Math.PI / 4; cap.position.y = 120 + 300 + 20; cap.scale.set(1, 1, 1); lid.add(cap);
    const deco = tex(128, 64, (c, w, h) => { c.fillStyle = 'rgba(0,0,0,0)'; c.clearRect(0, 0, w, h); c.fillStyle = '#e8e8e8'; c.font = '700 44px Barlow, Arial'; c.fillText('16K', 20, 50); });
    const dm = new T.Mesh(new T.PlaneGeometry(40, 20), new T.MeshBasicMaterial({ map: deco, transparent: true })); dm.position.set(30, 360, D / 2 - 1); lid.add(dm);
  };

  /* public API */
  window.DeviceModels = {
    build(dev) {
      DEV = dev; PROMS = [];
      const g = new T.Group(); const [k, o] = dev.m; (B[k] || B.unoq)(g, o || {});
      g.traverse(m => { if (!m.isMesh) return; (Array.isArray(m.material) ? m.material : [m.material]).forEach(mt => { if (mt.userData.lin) return; mt.userData.lin = 1; if (mt.color) mt.color.convertSRGBToLinear(); if (mt.emissive && !mt.emissiveMap) mt.emissive.convertSRGBToLinear(); }); });
      const bb = new T.Box3().setFromObject(g); const sz = bb.getSize(new T.Vector3()); const s = 2.6 / Math.max(sz.x, sz.y * 1.3, sz.z);
      const wrap = new T.Group(); g.scale.setScalar(s); const c = bb.getCenter(new T.Vector3()); g.position.set(-c.x * s, -bb.min.y * s, -c.z * s); wrap.add(g); wrap.userData.inner = g; wrap.userData.scale = s;
      g.children.forEach(ch => { ch.userData.base = ch.position.clone(); });
      wrap.userData.height = sz.y * s; wrap.userData.md = Math.max(sz.x, sz.y, sz.z);
      wrap.userData.ready = Promise.all(PROMS);
      return wrap;
    },
    explode(wrap, k) {
      const g = wrap.userData.inner;
      g.children.forEach(ch => { const e = ch.userData.ex; if (!ch.userData.base) return; if (!e) { ch.position.copy(ch.userData.base); return; } const b = ch.userData.base; const md = wrap.userData.md; ch.position.set(b.x * (1 + k * .18), b.y + e * k * md * .07, b.z * (1 + k * .18)); if (ch.userData.lid) ch.rotation.x = -k * .5; });
    },
    tick(wrap, dt) { wrap.traverse(o => { if (o.userData.spin) o.userData.spin.rotation.y += dt * 9; }); }
  };
})();

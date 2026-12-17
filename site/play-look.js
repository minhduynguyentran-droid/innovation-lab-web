/*! Qualcomm × Arduino Innovation Lab website and simulator. Designed and built by Duy Nguyen (Daniel), Industry Liaison Officer, Swinburne Vietnam, Ho Chi Minh City, 2026. */
/* Innovation Lab Simulator: realistic lighting for the lab.
   The ceiling as built (black soffit, ducts, hanging LED panels), one baked shadow map, soft contact shading on floor and ceiling, reflections captured inside
   the lab itself, sky outside. Everything is computed once after loading, so it costs little per frame. */
(function () {
'use strict';
const T = THREE, lin = c => new T.Color(c).convertSRGBToLinear();
function blur(src, w, h, r, n) { let a = Float32Array.from(src), b = new Float32Array(w * h); for (let k = 0; k < n; k++) { for (let y = 0; y < h; y++) { let s = 0; for (let x = -r; x < w; x++) { if (x + r < w) s += a[y * w + x + r]; if (x - r - 1 >= 0) s -= a[y * w + x - r - 1]; if (x >= 0) b[y * w + x] = s / (2 * r + 1); } } for (let x = 0; x < w; x++) { let s = 0; for (let y = -r; y < h; y++) { if (y + r < h) s += b[(y + r) * w + x]; if (y - r - 1 >= 0) s -= b[(y - r - 1) * w + x]; if (y >= 0) a[y * w + x] = s / (2 * r + 1); } } } return a; }
function shadeTex(field, w, h, color, max) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), im = x.createImageData(w, h); for (let i = 0; i < w * h; i++) { im.data[i * 4] = color[0]; im.data[i * 4 + 1] = color[1]; im.data[i * 4 + 2] = color[2]; im.data[i * 4 + 3] = Math.min(255, field[i] * 255 * max); } x.putImageData(im, 0, 0); const t = new T.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = T.LinearFilter; return t; }
function prepare(root, R) {
  /* materials: fix values that look wrong or sort badly; runs before the meshes are merged */
  const done = new Set(), doorM = new Map();
  /* doors get a depth offset so they never flicker in their frames; they use their own copy of the material, since the same material is also on other items (the wall art frame) */
  const forDoor = q => { if (q.opacity < .7) return q; if (!doorM.has(q)) { const c = q.clone(); c.polygonOffset = true; c.polygonOffsetFactor = -1.5; c.polygonOffsetUnits = -3; doorM.set(q, c); } return doorM.get(q); };
  root.traverse(m => { if (m.isMesh && m.userData.kind === 'door') m.material = Array.isArray(m.material) ? m.material.map(forDoor) : forDoor(m.material); });
  root.traverse(m => { if (!m.isMesh) return; (Array.isArray(m.material) ? m.material : [m.material]).forEach(q => { if (done.has(q)) return; done.add(q); q.envMapIntensity = .72; if (q.transparent && q.opacity >= .7 && !q.map) { q.transparent = false; q.opacity = 1; q.depthWrite = true; } else if (q.transparent && q.opacity < .7) q.depthWrite = false; if (q.map) q.map.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); if (q.roughness !== undefined && q.metalness < .4 && q.opacity >= .7) q.roughness = Math.max(q.roughness, q.map ? .24 : .3); q.needsUpdate = true; }); });
}
/* The ceiling as built at 34 Bach Dang (the planner the renders come from): rooms have an exposed black soffit at 2.8 m with
   20 cm round spiral ducts along the long side every 3.2 m (a flange at each joint, hung on rods), a red sprinkler main beside each duct,
   square LED panels hung on wires on a 2.4 m grid, and every fifth grid point a red-framed air-conditioning cassette with a downlight.
   The corridor has a plain white ceiling with round downlights. Built from the walkable grid, one draw call per material. */
function mergeGeos(list) {
  let n = 0; list.forEach(g => n += g.attributes.position.count); const out = new T.BufferGeometry();
  ['position', 'normal', 'uv'].forEach(a => { const sz = list[0].attributes[a].itemSize, arr = new Float32Array(n * sz); let off = 0; list.forEach(g => { arr.set(g.attributes[a].array, off); off += g.attributes[a].array.length; }); out.setAttribute(a, new T.BufferAttribute(arr, sz)); });
  return out;
}
function buildCeiling(o, w2, H) {
  const { scene, root, occWall, GW, GH, GX0, GZ0, GC, zoneAt } = o, CORR = 2.7, cell = (x, z) => Math.floor((z - GZ0) / GC) * GW + Math.floor((x - GX0) / GC);
  const zone = new Array(GW * GH); for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const k = j * GW + i; if (w2[k]) zone[k] = (zoneAt && zoneAt(GX0 + (i + .5) * GC, GZ0 + (j + .5) * GC)) || 'c'; }
  /* the corridor is every large open area outside the rooms. Narrow cells outside the room outlines along walls and glass (window strips,
     column bays, the thickness of the slanted facades) belong to the room ceiling: as corridor they showed as stepped white patches along the glass */
  { const comp = new Uint8Array(GW * GH), big = new Uint8Array(GW * GH);
    for (let k = 0; k < GW * GH; k++) { if (zone[k] !== 'c' || occWall[k] || comp[k]) continue; comp[k] = 1; const q = [k], got = [k];
      while (q.length) { const c = q.pop(), i = c % GW; for (const n of [i > 0 ? c - 1 : -1, i < GW - 1 ? c + 1 : -1, c - GW, c + GW]) if (n >= 0 && n < GW * GH && !comp[n] && zone[n] === 'c' && !occWall[n]) { comp[n] = 1; q.push(n); got.push(n); } }
      if (got.length >= 400) got.forEach(c => { big[c] = 1; }); }
    const RR = 5; for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) { const k = j * GW + i; if (zone[k] !== 'c' || big[k]) continue; let near = false;
      if (occWall[k]) for (let b = -RR; b <= RR && !near; b++) for (let a = -RR; a <= RR; a++) { const ii = i + a, jj = j + b; if (ii >= 0 && ii < GW && jj >= 0 && jj < GH && big[jj * GW + ii]) { near = true; break; } }
      if (!near) zone[k] = 'r'; } }
  /* tall things the hanging panels must clear (soffits, cove lights, cladding, tall shelves) */
  const high = new Uint8Array(GW * GH), bb = new T.Box3();
  root.traverse(m => { if (!m.isMesh || (m.userData.kind && m.userData.kind !== 'item')) return; bb.setFromObject(m); if (bb.max.y < 2.15 || bb.max.y > 3.2 || bb.max.x - bb.min.x > 12 || bb.max.z - bb.min.z > 12) return;
    let e = .1; for (let p = m; p; p = p.parent) if (/^it_90_/.test(p.name || '')) { e = .6; break; } /* the showcase sign and spot track keep the space above them clear */
    for (let z = bb.min.z - e; z <= bb.max.z + e; z += GC) for (let x = bb.min.x - e; x <= bb.max.x + e; x += GC) { const k = cell(x, z); if (k >= 0 && k < GW * GH) high[k] = 1; } });
  /* soffit planes: run-length strips of 2 x 2 cells, black over rooms, white over the corridor */
  const strips = (want, y) => { const P = [], I = [], S = 2; for (let j = 0; j < GH - S; j += S) { let run = -1; for (let i = 0; i <= GW; i += S) { const z = i < GW ? zone[j * GW + i] : null, on = !!z && want(z); if (on && run < 0) run = i; if (!on && run >= 0) { const x0 = GX0 + run * GC, x1 = GX0 + i * GC, z0 = GZ0 + j * GC, z1 = z0 + S * GC, b = P.length / 3; P.push(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1); I.push(b, b + 1, b + 2, b, b + 2, b + 3); run = -1; } } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(P.map((v, i) => i % 3 === 1 ? -1 : 0), 3)); g.setIndex(I); return g; };
  const black = new T.MeshStandardMaterial({ color: lin('#121214'), roughness: .95, side: T.DoubleSide }), white = new T.MeshStandardMaterial({ color: lin('#f3f2ee'), roughness: .9, emissive: lin('#f3f2ee'), emissiveIntensity: .25, side: T.DoubleSide });
  const ceil = new T.Mesh(strips(z => z !== 'c', H), black); ceil.name = 'ceiling'; scene.add(ceil);
  const corr = new T.Mesh(strips(z => z === 'c', CORR), white); corr.name = 'ceilingCorridor'; scene.add(corr);
  const duct = new T.MeshStandardMaterial({ color: lin('#1c1d20'), roughness: .35, metalness: .2, envMapIntensity: 1.2 }), pipe = new T.MeshStandardMaterial({ color: lin('#a8231f'), roughness: .5 });
  const fr = new T.MeshStandardMaterial({ color: lin('#e8e6e2'), roughness: .6 }), redf = new T.MeshStandardMaterial({ color: lin('#b3262a'), roughness: .6 }), grille = new T.MeshStandardMaterial({ color: lin('#2a2a2c'), roughness: .8 });
  const ductG = [], pipeG = [], tube = (list, x0, z0, x1, z1, r, y, joints) => { const L = Math.hypot(x1 - x0, z1 - z0); if (L < .2) return; const ang = -Math.atan2(z1 - z0, x1 - x0);
    const cyl = (rr, len, cx, cz) => { const g = new T.CylinderGeometry(rr, rr, len, 16, 1, false); g.rotateZ(Math.PI / 2); g.rotateY(ang); g.translate(cx, y, cz); list.push(g.toNonIndexed()); };
    cyl(r, L, (x0 + x1) / 2, (z0 + z1) / 2);
    if (joints) { const ux = (x1 - x0) / L, uz = (z1 - z0) / L; /* spiral duct: a flange at every 1.3 m joint, a hanger rod to the soffit at every second one */
      for (let t = .65, i = 0; t < L - .1; t += 1.3, i++) { cyl(r + .012, .045, x0 + ux * t, z0 + uz * t); if (i % 2 === 0) { const h = new T.CylinderGeometry(.006, .006, joints - y - r, 6, 1, false); h.translate(x0 + ux * t, y + r + (joints - y - r) / 2, z0 + uz * t); list.push(h.toNonIndexed()); } } } };
  /* walk a line and lay a tube along every stretch that stays in the zone and clear of walls and columns */
  const lay = (list, zk, x0, z0, x1, z1, r, y) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(L / .05); let s = -1;
    for (let q = 0; q <= n; q++) { const x = x0 + (x1 - x0) * q / n, z = z0 + (z1 - z0) * q / n, k = cell(x, z), ok = q < n && zone[k] === zk && !occWall[k] && !high[k]; /* ducts and pipes stop short of soffits, cladding and hanging signs */
      if (ok && s < 0) s = q; if (!ok && s >= 0) { const a = (s + 6) / n, b = (q - 6) / n; if (b > a) tube(list, x0 + (x1 - x0) * a, z0 + (z1 - z0) * a, x0 + (x1 - x0) * b, z0 + (z1 - z0) * b, r, y, r > .1 ? H : 0); s = -1; } } };
  const panels = [], cassettes = [];
  ['z1a', 'z1b', 'z2', 'z3'].forEach(zk => {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) if (zone[j * GW + i] === zk) { const x = GX0 + i * GC, z = GZ0 + j * GC; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    if (x1 < x0) return; const W = x1 - x0, D = z1 - z0, along = W >= D, n = Math.max(1, Math.round((along ? D : W) / 3.2)), lines = [];
    for (let i = 0; i < n; i++) { const f = (i + .5) / n;
      if (along) { const z = z0 + D * f; lines.push(z); lay(ductG, zk, x0, z, x1, z, .2, 2.55); lay(pipeG, zk, x0, z + .6, x1, z + .6, .035, 2.62); }
      else { const x = x0 + W * f; lines.push(x); lay(ductG, zk, x, z0, x, z1, .2, 2.55); lay(pipeG, zk, x + .6, z0, x + .6, z1, .035, 2.62); } }
    const clear = (x, z, h) => { for (let a = -h; a <= h; a += .1) for (let b = -h; b <= h; b += .1) { const k = cell(x + a, z + b); if (zone[k] !== zk || occWall[k] || high[k]) return false; } return true; };
    let k = 0;
    for (let x = x0 + 1.2; x < x1 - .5; x += 2.4) for (let z = z0 + 1.2; z < z1 - .5; z += 2.4) {
      let px = x, pz = z; const d = lines.map(v => (along ? pz : px) - v), near = d.find(v => Math.abs(v) < .62); /* never under a duct: step aside */
      if (near !== undefined) { if (along) pz += (near >= 0 ? 1 : -1) * (.62 - Math.abs(near)); else px += (near >= 0 ? 1 : -1) * (.62 - Math.abs(near)); }
      k++; const cas = k % 5 === 3; if (!clear(px, pz, cas ? .65 : .4)) continue; (cas ? cassettes : panels).push([px, pz]); } });
  const add = (g, m) => { const o2 = new T.Mesh(g, m); o2.castShadow = o2.receiveShadow = false; scene.add(o2); return o2; };
  if (ductG.length) add(mergeGeos(ductG), duct); if (pipeG.length) add(mergeGeos(pipeG), pipe);
  const inst = (geo, mat, list, y, name) => { const m = new T.InstancedMesh(geo, mat, Math.max(1, list.length)), mt = new T.Matrix4(); list.forEach(([x, z], i) => { mt.makeTranslation(x, y, z); m.setMatrixAt(i, mt); }); m.count = list.length; m.frustumCulled = false; if (name) m.name = name; scene.add(m); return m; };
  const lampM = new T.MeshBasicMaterial({ color: new T.Color(5.2, 5.1, 4.85) });
  inst(new T.BoxGeometry(.62, .04, .62), fr, panels, 2.42);
  const lampG = new T.PlaneGeometry(.56, .56); lampG.rotateX(Math.PI / 2); inst(lampG, lampM, panels, 2.398, 'ceilingLeds');
  const wires = []; panels.forEach(([x, z]) => { wires.push([x - .28, z - .28], [x + .28, z + .28]); }); inst(new T.CylinderGeometry(.004, .004, H - 2.44, 4).translate(0, (H - 2.44) / 2, 0), fr, wires, 2.44);
  inst(new T.BoxGeometry(1.2, .04, 1.2), redf, cassettes, 2.5); inst(new T.BoxGeometry(1, .02, 1), grille, cassettes, 2.475);
  const dl = new T.CylinderGeometry(.1, .1, .02, 20), down = new T.MeshBasicMaterial({ color: new T.Color(4.6, 4.5, 4.3) });
  inst(dl, down, cassettes, 2.46, 'ceilingDown');
  /* corridor downlights */
  const cd = []; for (let x = -13; x < 13.5; x += 1.8) for (let z = -11; z < 10.5; z += 1.6) { const k = cell(x, z); if (zone[k] === 'c' && !occWall[k] && !high[k]) cd.push([x, z]); }
  inst(new T.CylinderGeometry(.09, .09, .015, 20), down, cd, CORR - .008, 'ceilingDown2');
  return ceil;
}
/* the street seen through the glass at eye level: low-rise buildings, trees and pavement (as in the planner and the renders) */
function backdrop() {
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const c = document.createElement('canvas'); c.width = 4096; c.height = 1024; const x = c.getContext('2d'), w = c.width, h = c.height, hz = h * .74;
  const sky = x.createLinearGradient(0, 0, 0, hz); sky.addColorStop(0, '#b9d3e8'); sky.addColorStop(1, '#eef3f5'); x.fillStyle = sky; x.fillRect(0, 0, w, hz);
  /* three rows of low-rise city blocks: painted facades, window grids, shopfronts at street level */
  const FAC = [[236, 226, 206], [222, 214, 200], [208, 220, 228], [240, 232, 214], [214, 206, 214], [226, 232, 222], [196, 204, 212]];
  for (let layer = 0; layer < 3; layer++) { let px = 0; const base = hz + layer * 8, shade = [0.78, 0.9, 1][layer]; while (px < w) {
      const bw = 90 + rnd() * 220, bh = (layer === 0 ? 170 : layer === 1 ? 270 : 360) * (.5 + rnd() * .75), f = FAC[Math.floor(rnd() * FAC.length)].map(v => Math.round(v * shade));
      x.fillStyle = `rgb(${f[0]},${f[1]},${f[2]})`; x.fillRect(px, base - bh, bw, bh);
      x.fillStyle = `rgba(${f[0] - 40},${f[1] - 40},${f[2] - 40},.9)`; x.fillRect(px, base - bh, bw, 5); /* parapet */
      const ww = 10 + Math.floor(rnd() * 6), wh = 12 + Math.floor(rnd() * 5), gx = ww + 8, gy = wh + 10;
      x.fillStyle = layer === 2 ? 'rgba(58,82,104,.78)' : 'rgba(70,92,112,.55)';
      for (let wy = base - bh + 14; wy < base - 34; wy += gy) for (let wx = px + 8; wx < px + bw - ww - 4; wx += gx) x.fillRect(wx, wy, ww, wh);
      if (layer === 2) { const sc = ['#2f6fd1', '#d94a3a', '#1f9c8c', '#e0a12c', '#6a4fb3', '#2a2a2a'][Math.floor(rnd() * 6)]; x.fillStyle = sc; x.fillRect(px + 6, base - 30, bw - 12, 12); x.fillStyle = 'rgba(40,50,60,.65)'; x.fillRect(px + 6, base - 18, bw - 12, 18); }
      px += bw + (layer === 2 ? 14 + rnd() * 60 : 2 + rnd() * 14); } }
  for (let i = 0; i < 160; i++) { const tx = rnd() * w, r = 26 + rnd() * 40, ty = hz + 12 - rnd() * 6; x.fillStyle = '#5b4a3a'; x.fillRect(tx - 3, ty - 4, 6, 26);
    for (let k = 0; k < 3; k++) { x.fillStyle = `rgb(${70 + rnd() * 35},${112 + rnd() * 40},${62 + rnd() * 25})`; x.beginPath(); x.arc(tx + (rnd() - .5) * r * .8, ty - r * .6 - rnd() * r * .4, r * (.55 + rnd() * .3), 0, 7); x.fill(); } }
  x.fillStyle = '#b9b6b0'; x.fillRect(0, hz + 18, w, h - hz - 18); x.fillStyle = '#6f6d6a'; x.fillRect(0, hz + 40, w, h - hz - 40); x.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < w; i += 120) x.fillRect(i, hz + 70, 60, 4);
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4;
  const m = new T.Mesh(new T.CylinderGeometry(45, 45, 40, 64, 1, true), new T.MeshBasicMaterial({ map: t, side: T.BackSide, toneMapped: false, fog: false }));
  m.position.y = 1.6 - .26 * 40 + 20; m.name = 'backdrop'; return m; /* writes depth, so the sky sphere behind it stays hidden */
}
function setup(o) {
  const { scene, R, root, occAll, occWall, GW, GH, GX0, GZ0, GC, TOUCH, seed } = o, H = 2.79;
  /* inside of the building: flood from a known inside point, walls stop it */
  /* every walkable area gets a ceiling (the corridor too); a flood that leaks to the edge of the grid is outside and is dropped */
  const inside = new Uint8Array(GW * GH), seen = new Uint8Array(GW * GH);
  (o.seeds || [seed]).forEach(s => {
    const k0 = Math.floor((s[1] - GZ0) / GC) * GW + Math.floor((s[0] - GX0) / GC); if (k0 < 0 || k0 >= GW * GH || seen[k0] || occWall[k0]) return;
    seen[k0] = 1; const q = [k0], got = [k0]; let leak = false;
    while (q.length) { const k = q.pop(), i = k % GW, j = (k - i) / GW; if (i === 0 || i === GW - 1 || j === 0 || j === GH - 1) leak = true; for (const n of [i > 0 ? k - 1 : -1, i < GW - 1 ? k + 1 : -1, k - GW, k + GW]) if (n >= 0 && n < GW * GH && !seen[n] && !occWall[n]) { seen[n] = 1; q.push(n); got.push(n); } }
    if (!leak) got.forEach(k => { inside[k] = 1; });
  });
  /* also everything inside the building outline: flood the outside from the grid edge with the walls slightly thickened to seal window
     mullions; whatever the outside flood cannot reach is under the roof (window strips, column bays, wall tops) */
  { const seal = new Uint8Array(GW * GH), R = 4; for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) if (occWall[j * GW + i]) for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const ii = i + a, jj = j + b; if (ii >= 0 && ii < GW && jj >= 0 && jj < GH && a * a + b * b <= R * R) seal[jj * GW + ii] = 1; }
    const out = new Uint8Array(GW * GH), q = []; for (let i = 0; i < GW; i++) for (const j of [0, GH - 1]) { const k = j * GW + i; if (!seal[k] && !out[k]) { out[k] = 1; q.push(k); } } for (let j = 0; j < GH; j++) for (const i of [0, GW - 1]) { const k = j * GW + i; if (!seal[k] && !out[k]) { out[k] = 1; q.push(k); } }
    while (q.length) { const k = q.pop(), i = k % GW; for (const n of [i > 0 ? k - 1 : -1, i < GW - 1 ? k + 1 : -1, k - GW, k + GW]) if (n >= 0 && n < GW * GH && !out[n] && !seal[n]) { out[n] = 1; q.push(n); } }
    /* a sealed wall cell touching the outside stays outside, so the ceiling stops at the glass line instead of overhanging it */
    for (let k = 0; k < GW * GH; k++) if (!out[k] && !(seal[k] && !occWall[k] && ((k % GW > 0 && out[k - 1]) || (k % GW < GW - 1 && out[k + 1]) || out[k - GW] || out[k + GW]))) inside[k] = 1; }
  const r = 4, w2 = new Uint8Array(inside); for (let j = r; j < GH - r; j++) for (let i = r; i < GW - r; i++) if (!inside[j * GW + i] && occWall[j * GW + i]) { if (inside[j * GW + i - r] || inside[j * GW + i + r] || inside[(j - r) * GW + i] || inside[(j + r) * GW + i]) w2[j * GW + i] = 1; }
  const ceil = buildCeiling(o, w2, H);

  /* contact shading */
  const all = blur(occAll, GW, GH, 4, 3), wall = blur(occWall, GW, GH, 6, 3), f = new Float32Array(GW * GH), cf = new Float32Array(GW * GH);
  for (let i = 0; i < GW * GH; i++) { if (!w2[i]) continue; f[i] = Math.min(1, Math.max(all[i] * .95, wall[i] * 1.2)); cf[i] = Math.min(1, wall[i] * 1.5); }
  const pw = GW * GC, ph = GH * GC, plane = (tex, y, up) => { const m = new T.Mesh(new T.PlaneGeometry(pw, ph), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.rotation.x = -Math.PI / 2; if (!up) { m.material.side = T.BackSide; } m.position.set(GX0 + pw / 2, y, GZ0 + ph / 2); m.renderOrder = 1; scene.add(m); return m; };
  plane(shadeTex(f, GW, GH, [4, 12, 16], .62), .022, true); plane(shadeTex(cf, GW, GH, [14, 18, 24], .4), H - .02, false);

  /* sky and ground outside the windows */
  const sky = new T.Mesh(new T.SphereGeometry(70, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;void main(){float h=normalize(d).y;vec3 c=mix(vec3(.80,.87,.93),vec3(.33,.55,.82),smoothstep(0.,.55,h));gl_FragColor=vec4(c,1.);}' })); scene.add(sky); scene.add(backdrop());

  /* lights: soft fill plus one shadow-casting key that stands in for the ceiling panels */
  const hemi = new T.HemisphereLight(0xffffff, 0xa3a9a6, .2); scene.add(hemi);
  const key = new T.DirectionalLight(0xfff3e2, 1.05); key.position.set(4.5, 15, 6); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); /* 4096 cost 64 MB of video memory for little visible gain */ Object.assign(key.shadow.camera, { left: -15, right: 15, top: 13, bottom: -13, near: 2, far: 34 }); key.shadow.bias = -.0004; key.shadow.normalBias = .03; key.shadow.radius = 3; scene.add(key, key.target);
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true; ceil.castShadow = false; ceil.receiveShadow = false;
  /* reflections and ambient light captured inside the lab */
  const tm = R.toneMapping; R.toneMapping = T.NoToneMapping; let env = null;
  try { const rt = new T.WebGLCubeRenderTarget(128, { format: T.RGBAFormat, type: T.HalfFloatType, generateMipmaps: false }), cc = new T.CubeCamera(.1, 80, rt); cc.position.set(-2.1, 1.7, 2.2); scene.add(cc); cc.update(R, scene); const pm = new T.PMREMGenerator(R); env = pm.fromCubemap(rt.texture).texture; rt.dispose(); scene.remove(cc); scene.environment = env; } catch (e) { console.warn('Reflection capture skipped', e); }
  R.toneMapping = tm; R.toneMappingExposure = 1;
  return { hemi, key, ceil };
}
/* soft shadow blobs under the feet of the avatar */
function footShadow() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 31); gr.addColorStop(0, 'rgba(0,0,0,.75)'); gr.addColorStop(.5, 'rgba(0,0,0,.28)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); const t = new T.CanvasTexture(c), grp = new T.Group(), mk = (w, h, op) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t, transparent: true, opacity: op, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; grp.add(m); return m; }; grp.userData = { L: mk(.3, .46, .8), R: mk(.3, .46, .8), B: mk(.95, .95, .5) }; const v = new T.Vector3(); grp.userData.update = (av, x0, z0, face) => { const b = av.userData.bones, u = grp.userData; u.B.position.set(x0, .03, z0); [['L', 'Bip01_L_Foot'], ['R', 'Bip01_R_Foot']].forEach(([k, n]) => { if (!b || !b[n]) { u[k].visible = false; return; } v.setFromMatrixPosition(b[n].matrixWorld); u[k].visible = true; u[k].position.set(v.x - Math.sin(face) * .07, .032, v.z - Math.cos(face) * .07); u[k].rotation.z = face; u[k].material.opacity = Math.max(0, .85 - (v.y - .08) * 3.2); }); }; return grp; }
window.LabLook = { prepare, setup, footShadow };
})();

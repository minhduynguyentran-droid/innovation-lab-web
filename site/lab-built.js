/*! Qualcomm × Arduino Innovation Lab website and simulator. Designed and built by Duy Nguyen (Daniel), Industry Liaison Officer, Swinburne Vietnam, Ho Chi Minh City, 2026. */
/* The lab as built (23 Dec 2026), from the owner's site photos and the floor plan they approved. LabMerge calls LabBuilt.apply(scene) after LabFixes and LabPCs.
   Walls: a large window (A) and one doorway (B) to the lobby, a corner doorway (C), one long solid wall (D) that stops short of the street windows (gap E),
   and a solid teal wall (G) beside the glass side (H). The room outline and the columns come from the original floor plan; openings are estimated from the photos.
   Seminar Room: closed off by a new wall parallel to the street windows (owner, 23 Dec 2026), which leaves a straight walkway from the lab, past gap E, to the exit door.
   Furniture: display wall along all of D, four group tables, three desks under the frosted window, four AI desks along H, tools and storage on G,
   student projects on a low counter by the street windows, robot test mat in the corner. */
(function () {
'use strict';
const T = THREE, H = 2.8;
/* sizes in metres, world coordinates (x east, z south) */
const N_Z = -2.41, TH = 0.16, D_X = 2.5;
const NW = [-5.62, -2.5], SW = [-7.76, 5.38], SE = [2.5, 8.61];
const PLAN = {
  glassEnd: -4.35, greyEnd: -3.13, win: [-2.5, -0.1, 0.9, 1.86], doorB: [0.55, 1.51], doorC: [-2.26, -1.24], doorTop: 2.1, dEnd: 6.32,
  tealFrom: 0.545, tables: [[-3.16, 0.85], [-0.49, 0.85], [-3.16, 3.75], [-0.49, 3.75]], desks: [-2.97, -1.64, -0.31]
};
const col = h => new T.Color(h).convertSRGBToLinear();
const std = (h, r, m, o) => new T.MeshStandardMaterial(Object.assign({ color: col(h), roughness: r == null ? 0.7 : r, metalness: m || 0 }, o || {}));
const bb = o => new T.Box3().setFromObject(o);
const mid = o => bb(o).getCenter(new T.Vector3());
const UP = new T.Vector3(0, 1, 0);
function apply(sc) {
  sc.updateMatrixWorld(true);
  const items = {}, drop = o => { if (o && o.parent) o.parent.remove(o); };
  sc.traverse(o => { const m = /^it_(\d+)_z1a/.exec(o.name || ''); if (m) (items[m[1]] = items[m[1]] || []).push(o); });
  if (!items[30] || !items[79]) return sc;
  const G = new T.Group(); G.name = 'as-built'; sc.add(G);
  const M = { white: std('#eceae5', 0.9), grey: std('#565860', 0.85), teal: std('#5f9a9b', 0.85), frame: std('#1d1f24', 0.5, 0.2), wood: std('#b98a57', 0.7), top: std('#f7f7f5', 0.45), body: std('#f1f2f1', 0.55), accent: std('#19a7ac', 0.5),
    groove: std('#a3a9b2', 0.7), metal: std('#cfd4da', 0.3, 0.6), mat: std('#0e6f78', 0.8), glass: null };
  sc.traverse(o => { if (!M.glass && o.isMesh && o.userData.kind === 'wall' && o.material.transparent && o.material.opacity < 0.4) M.glass = o.material; });
  /* helpers */
  const box = (w, h, d, m, x, y, z, name, kind, parent, ry) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); if (ry) o.rotation.y = ry; o.name = name || 'built'; if (kind) o.userData.kind = kind; o.castShadow = o.receiveShadow = true; (parent || G).add(o); return o; };
  const wall = (x0, x1, y0, y1, m, name) => box(x1 - x0, y1 - y0, TH, m, (x0 + x1) / 2, (y0 + y1) / 2, N_Z, name || 'wall_built', 'wall');
  const wallD = (z0, z1, y0, y1, m) => box(TH - 0.02, y1 - y0, z1 - z0, m, D_X, (y0 + y1) / 2, (z0 + z1) / 2, 'wall_built', 'wall');
  const lift = o => { o.updateMatrixWorld(true); const w = o.matrixWorld.clone(); drop(o); w.decompose(o.position, o.quaternion, o.scale); G.add(o); o.updateMatrixWorld(true); return o; }; /* same place, world coordinates */
  const copy = o => { const c = o.clone(); o.matrixWorld.decompose(c.position, c.quaternion, c.scale); G.add(c); c.updateMatrixWorld(true); return c; };
  const by = (o, dx, dz) => { o.position.x += dx; o.position.z += dz; o.updateMatrixWorld(true); return o; };
  const to = (o, x, z) => { const c = mid(o); return by(o, x - c.x, z - c.z); };
  const turn = (o, a, fx, fz, tx, tz) => { /* rotate by a about (fx, fz), then carry that point to (tx, tz) */
    const v = new T.Vector3(o.position.x - fx, o.position.y, o.position.z - fz).applyAxisAngle(UP, a); o.position.set(v.x + tx, v.y, v.z + tz); o.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(UP, a)); o.updateMatrixWorld(true); return o; };
  const remap = (o, f) => { const g = o.geometry = o.geometry.clone(), P = g.attributes.position, w = o.matrixWorld, inv = w.clone().invert(), v = new T.Vector3(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(w); f(v); v.applyMatrix4(inv); P.setXYZ(i, v.x, v.y, v.z); } P.needsUpdate = true; g.computeBoundingBox(); g.computeBoundingSphere(); };

  /* ---------- 1. walls and openings ---------- */
  const old = [];
  sc.traverse(o => { if (!o.isMesh) return; const k = o.userData.kind; if (k !== 'wall' && k !== 'door') return; const b = bb(o);
    if (b.min.x > -5.68 && b.max.x < 2.56 && b.min.z > -2.75 && b.max.z < -1.9) old.push(o); /* the old lobby wall, its window and the double door */
    else if (b.min.x > 2.4 && b.max.x < 2.6 && b.min.z > -2.45 && b.max.z < 8.62) old.push(o); }); /* the old display wall with its glass panel */
  old.filter(o => { const b = bb(o); return !(b.max.y > 2.7 && b.max.x - b.min.x < 0.12 && b.min.z > 8.5) && !(b.min.x < -5.5 && b.max.x - b.min.x < 0.12); }).forEach(drop); /* the mullions of the street windows stay */
  [73, 75, 76, 77, 78].forEach(t => { if (t !== 73 && t !== 75) (items[t] || []).forEach(drop); });
  const W = PLAN.win, B = PLAN.doorB, C = PLAN.doorC;
  /* glass panel in the corner */
  const gp = box(PLAN.glassEnd + 5.6, H, 0.03, M.glass, (PLAN.glassEnd - 5.6) / 2, H / 2, N_Z - 0.05, 'wall_built_glass', 'wall'); gp.castShadow = false;
  [[-5.6, 0.06], [-4.98, 0.04]].forEach(([x, w]) => box(w, H, 0.07, M.frame, x, H / 2, N_Z - 0.05, 'wall_built', 'wall')); box(PLAN.glassEnd + 5.6, 0.05, 0.07, M.frame, (PLAN.glassEnd - 5.6) / 2, 0.025, N_Z - 0.05, 'wall_built', 'wall');
  /* dark grey section (it encloses the column) */
  box(PLAN.greyEnd - PLAN.glassEnd, H, 0.46, M.grey, (PLAN.greyEnd + PLAN.glassEnd) / 2, H / 2, -2.535, 'wall_built', 'wall');
  box(PLAN.greyEnd - PLAN.glassEnd, 0.1, 0.014, M.wood, (PLAN.greyEnd + PLAN.glassEnd) / 2, 0.05, -2.298, 'skirting');
  /* white wall round the window, the doorway and the corner */
  wall(PLAN.greyEnd, W[0], 0, H, M.white); wall(W[0], W[1], 0, W[2], M.white); wall(W[0], W[1], W[3], H, M.white); wall(W[1], B[0], 0, H, M.white); wall(B[0], B[1], PLAN.doorTop, H, M.white); wall(B[1], D_X + 0.07, 0, H, M.white);
  /* thin dark frame round the window */
  const wm = (W[0] + W[1]) / 2, ym = (W[2] + W[3]) / 2, ww = W[1] - W[0], wh = W[3] - W[2];
  [[W[0] + 0.015, 0.03, wh], [W[1] - 0.015, 0.03, wh]].forEach(([x, w, h]) => box(w, h, TH + 0.03, M.frame, x, ym, N_Z, 'wall_built', 'wall')); [W[2] + 0.015, W[3] - 0.015].forEach(y => box(ww, 0.03, TH + 0.03, M.frame, wm, y, N_Z, 'wall_built', 'wall'));
  film(ww - 0.06, wh - 0.06, wm, ym);
  /* doorway frames */
  [B[0] + 0.02, B[1] - 0.02].forEach(x => box(0.04, PLAN.doorTop, TH + 0.02, M.frame, x, PLAN.doorTop / 2, N_Z, 'wall_built', 'wall')); box(B[1] - B[0], 0.04, TH + 0.02, M.frame, (B[0] + B[1]) / 2, PLAN.doorTop - 0.02, N_Z, 'wall_built', 'wall');
  wallD(N_Z + 0.08, C[0], 0, H, M.white); wallD(C[0], C[1], PLAN.doorTop, H, M.white); wallD(C[1], PLAN.dEnd, 0, H, M.white);
  [C[0] + 0.02, C[1] - 0.02].forEach(z => box(TH, PLAN.doorTop, 0.04, M.frame, D_X, PLAN.doorTop / 2, z, 'wall_built', 'wall')); box(TH, 0.04, C[1] - C[0], M.frame, D_X, PLAN.doorTop - 0.02, (C[0] + C[1]) / 2, 'wall_built', 'wall');
  /* teal wall inside the glass of the slanted side */
  const sl = Math.hypot(SW[0] - NW[0], SW[1] - NW[1]), dx = (SW[0] - NW[0]) / sl, dz = (SW[1] - NW[1]) / sl, nx = dz, nz = -dx, at = (t, n) => [NW[0] + dx * t + nx * n, NW[1] + dz * t + nz * n], ry = Math.atan2(nx, nz);
  const t0 = PLAN.tealFrom * sl, t1 = sl - 0.03, tc = (t0 + t1) / 2;
  { const p = at(tc, 0.12), q = at(tc, 0.187); box(t1 - t0, H, 0.12, M.teal, p[0], H / 2, p[1], 'wall_built', 'wall', G, ry); box(t1 - t0, 0.1, 0.014, M.wood, q[0], 0.05, q[1], 'skirting', null, G, ry); }
  /* the column by the street windows is plain dark grey */
  sc.traverse(o => { if (o.isMesh && /^column_(clad|stripe)/.test(o.name)) { const c = mid(o); if (c.x < -3 && c.z > 5) { if (/stripe/.test(o.name)) o.visible = false; else { o.material = M.grey; o.name = 'column_built'; } } } });
  const st = []; sc.traverse(o => { if (o.name === 'column_stripe' && !o.visible) st.push(o); }); st.forEach(drop);
  /* the grey section replaces the bare column behind it; the dark strip under the display wall ends with the wall */
  sc.traverse(o => { if (!o.isMesh) return; if (o.name === 'mesh_21') o.visible = false; if (o.name === 'mesh_1' || o.name === 'mesh_10') remap(o, v => { if (v.z > PLAN.dEnd) v.z = PLAN.dEnd; }); if (o.name === 'mesh_0') remap(o, v => { v.z = Math.max(-2.48, Math.min(-2.34, v.z)); }); });
  /* lobby side: the sign sits over the doorway, without the posts of the old double door; the exit sign follows the doorway */
  const door = (B[0] + B[1]) / 2, lobby = []; sc.traverse(o => { if (/^it_45_/.test(o.name || '')) lobby.push(o); });
  lobby.forEach(g => { const posts = [], sign = []; g.traverse(o => { if (!o.isMesh) return; const b = bb(o), w = b.max.x - b.min.x, h = b.max.y - b.min.y; if (h > 1.5 && w < 0.3) posts.push(o); else if (b.min.y > 1.9) sign.push(o); }); posts.forEach(drop);
    if (sign.length) { const b = new T.Box3(); sign.forEach(o => b.union(bb(o))); const d = door - (b.min.x + b.max.x) / 2; sign.forEach(o => { const p = o.getWorldPosition(new T.Vector3()); p.x += d; o.position.copy(o.parent.worldToLocal(p)); }); } });
  const exits = []; sc.traverse(o => { if (!o.isMesh) return; const b = bb(o); if (b.min.y > 2 && b.max.y < 2.6 && b.max.x - b.min.x < 0.6 && b.max.y - b.min.y < 0.3 && b.min.z > -2.6 && b.max.z < -2.2 && b.min.x > -1.2 && b.max.x < 1.6 && o.parent.name !== 'as-built') exits.push(o); });
  exits.forEach(o => { const p = o.getWorldPosition(new T.Vector3()), c = mid(o); p.x += door - c.x; o.position.copy(o.parent.worldToLocal(p)); });
  /* the notice and the fire extinguisher that would hang on the window or stand in the doorway move to the wall beside the doorway */
  const loose = []; sc.traverse(o => { if (!o.isMesh) return; const b = bb(o), c = mid(o), w = b.max.x - b.min.x; if (/^(wall|door|floor|block)$/.test(o.userData.kind || '') || w > 0.5 || o.name === 'built' || o.name === 'window_film' || c.z > -2.44 || c.z < -2.95 || b.max.y > 2.1 || c.x < W[0] || c.x > B[1] + 0.1) return; let p = o; while (p) { if (p === G) return; p = p.parent; } loose.push(o); });
  loose.forEach(o => { const c = mid(o), d = c.y > 0.8 ? 0.22 - c.x : c.x > 0.3 ? 1.85 - c.x : 0; if (!d) return; const p = o.getWorldPosition(new T.Vector3()); if (c.y <= 0.8) p.x += 1.85 - Math.round(c.x * 2) / 2; else p.x += d; o.position.copy(o.parent.worldToLocal(p)); });
  /* the Seminar Room is walled in; between its new wall and the street windows a walkway leads straight from the lab to the exit door */
  { const fk = (SE[1] - SW[1]) / (SE[0] - SW[0]), x0 = D_X - 0.05, x1 = 7.37, zAt = x => PLAN.dEnd - 0.06 + fk * (x - D_X), L = Math.hypot(x1 - x0, zAt(x1) - zAt(x0)), a = -Math.atan(fk);
    box(L, H, 0.12, M.white, (x0 + x1) / 2, H / 2, zAt((x0 + x1) / 2), 'wall_built', 'wall', G, a);
    /* end wall with the exit door (the wall of the stair core, from (7.62, 6.0) to (7.07, 10.05)) */
    const ex = z => 7.62 - (z - 6) * 0.1358, el = Math.hypot(1, 0.1358), na = Math.atan2(-1 / el, -0.1358 / el), put = (w, h, d, m, z, y, off, name, kind) => box(w, h, d, m, ex(z) - 0.07 - off, y, z - 0.1358 * (0.07 + off), name, kind, G, na);
    const pz = zAt(7.37) + 0.08, qz = 9.98, dz2 = 8.85; put((qz - pz) * el, H, 0.012, std('#a9cbd8', 0.85), (pz + qz) / 2, H / 2, 0.006, 'wall_built', 'wall');
    put(1.06, 2.14, 0.05, M.frame, dz2, 1.07, 0.02, 'exit_door'); put(0.94, 2.06, 0.05, std('#8b9298', 0.6, 0.1), dz2, 1.03, 0.035, 'exit_door'); put(0.8, 0.05, 0.05, M.metal, dz2, 1.0, 0.085, 'exit_door');
    /* exit signs: over the exit door, and at the start of the walkway, both seen from the lab */
    const sx = ex(dz2) - 0.17, src = exits.slice(); if (src.length) { const u = new T.Box3(); src.forEach(o => { o.updateMatrixWorld(true); u.union(bb(o)); }); const c = u.getCenter(new T.Vector3());
      src.forEach(o => { turn(copy(o), na, c.x, c.z, sx, dz2 - 0.02); turn(copy(o), na, c.x, c.z, D_X - 0.02, PLAN.dEnd + 0.75); }); box(0.02, 0.5, 0.02, M.frame, D_X, 2.6, PLAN.dEnd + 0.75, 'exit_rod'); }
    /* door leaf in the corner doorway, with a narrow glass panel */
    const cz = (C[0] + C[1]) / 2, cw = C[1] - C[0] - 0.1; box(0.045, 2.05, cw, std('#6b7079', 0.6), D_X, 1.03, cz, 'seminar_door', 'door').userData.leaf = { hinge: [D_X, C[1] - 0.05], strike: [D_X, C[0] + 0.05], room: 'Seminar Room' }; /* opens into the Seminar Room */ const gl = box(0.055, 1.1, 0.16, M.glass, D_X, 1.35, cz + 0.22, 'seminar_door', 'door'); gl.userData.onLeaf = true; gl.castShadow = false;
    [-0.05, 0.05].forEach(d => box(0.02, 0.02, 0.14, M.metal, D_X + d, 1.02, cz + 0.34, 'seminar_door', 'door'));
    /* the three rows of desks nearest the new wall move up, so all seats stay */
    sc.traverse(o => { if (/^it_27_z1b/.test(o.name || '') && bb(o).min.z > 2) { const q = o.getWorldPosition(new T.Vector3()); q.z -= 0.55; o.position.copy(o.parent.worldToLocal(q)); } }); }
  /* Seminar Room: the bookcase beside the corner doorway moves clear of it */
  sc.traverse(o => { if (/^it_68_z1b/.test(o.name || '') && bb(o).min.z < C[1] + 0.1) { const p = o.getWorldPosition(new T.Vector3()); p.z += 0.28; o.position.copy(o.parent.worldToLocal(p)); } });
  /* sage green floor, as in the photos */
  const fm = std('#6d8a79', 0.42); sc.traverse(o => { if (o.isMesh && o.userData.kind === 'floor') { const c = mid(o); if ((c.x < 2.5 && c.z > 0) || (c.x > 2.5 && c.z > 0)) o.material = fm; } });

  /* ---------- 2. display wall along all of wall D ---------- */
  const dw = by(lift(items[30][0]), 0, -0.57); /* now z -0.54 to 5.30 */
  { const z0 = C[1] + 0.02, z1 = -0.545, zc = (z0 + z1) / 2, L = z1 - z0; /* tall storage cabinet beside the corner doorway */
    box(0.31, 2.1, L, M.body, 2.275, 1.05, zc, 'display_storage'); box(0.004, 2.0, 0.006, M.groove, 2.118, 1.04, zc, 'display_storage'); [0.86, 1.48].forEach(y => box(0.004, 0.006, L, M.groove, 2.118, y, zc, 'display_storage'));
    [-0.05, 0.05].forEach(d => box(0.018, 0.2, 0.014, M.metal, 2.11, 1.15, zc + d, 'display_storage')); }
  /* circuit bay at the street end */
  const cb = lift(items[74][0]), gone = [];
  cb.children.forEach(o => { const c = mid(o); if (c.z < 7.5 || (o.isMesh && bb(o).max.z - bb(o).min.z > 1.5)) gone.push(o); }); gone.forEach(drop);
  by(cb, 0, PLAN.dEnd - 8.56); cb.children.forEach(o => { if (o.isMesh && bb(o).max.y > 2.3) remap(o, v => { v.y *= 2.18 / 2.6; }); }); box(0.02, 2.18, 1.0, M.body, 2.42, 1.09, PLAN.dEnd - 0.51, 'display_circuit');
  /* one lit header ties the bays together */
  const hd = drawHeader(); if (hd) G.add(hd);
  function drawHeader() { const z0 = C[1] + 0.02, z1 = PLAN.dEnd - 0.01, L = z1 - z0, zc = (z0 + z1) / 2; const g = new T.Group(); g.name = 'it_76_z1a_built'; box(0.4, 0.26, L, M.body, 2.235, 2.31, zc, 'header', null, g); const s = new T.Mesh(new T.BoxGeometry(0.012, 0.022, L), new T.MeshBasicMaterial({ color: col('#7af0fe'), toneMapped: false })); s.position.set(2.034, 2.192, zc); g.add(s); return g; }

  /* ---------- 3. group tables ---------- */
  items[35].forEach((o, i) => { lift(o); const c = mid(o.children[0]), p = PLAN.tables[i]; by(o, p[0] - c.x, p[1] - c.z); });

  /* ---------- 4. desks under the window ---------- */
  const desks = new T.Group(); desks.name = 'it_73_z1a_built'; G.add(desks);
  let chair = null, studio = null, gx = null;
  [items[73][0], items[75][0]].forEach(it => it.children.forEach(o => { if (o.isMesh) return; let k = ''; o.traverse(q => { if (/^it_80_/.test(q.name)) k = 's'; if (/^it_81_/.test(q.name)) k = 'g'; }); if (k === 's') studio = o; else if (k === 'g') gx = o; else if (!chair && o.children.length === 17) chair = o; }));
  const backZ = N_Z + TH / 2;
  PLAN.desks.forEach((x, i) => {
    const z = backZ + 0.34; box(1.26, 0.04, 0.64, M.top, x, 0.76, z, 'desk', null, desks); [-0.61, 0.61].forEach(k => box(0.04, 0.74, 0.58, M.body, x + k, 0.37, z, 'desk', null, desks));
    box(0.36, 0.62, 0.54, M.body, x + (i === 2 ? 0.41 : -0.41), 0.43, z, 'desk', null, desks); [0.3, 0.52].forEach(y => box(0.36, 0.014, 0.012, M.accent, x + (i === 2 ? 0.41 : -0.41), y, z + 0.272, 'desk', null, desks));
    const c = to(copy(chair), x + (i === 2 ? -0.08 : i ? 0.1 : 0.08), backZ + 0.98); c.name = 'desk_chair';
    if (i === 0 && studio) { const s = copy(studio), c2 = mon(s); by(s, x - c2, 0); }
    if (i === 2 && gx) { const s = copy(gx), c2 = mon(s); by(s, x - 0.1 - c2, 0); }
    if (i === 1) { /* Maker bench: cutting mat, tray of parts, two boards */
      box(0.6, 0.006, 0.4, M.mat, x + 0.02, 0.783, z + 0.06, 'maker', null, desks); box(0.22, 0.05, 0.16, M.body, x - 0.44, 0.805, z - 0.16, 'maker', null, desks); ['#19a7ac', '#13246b', '#f2a93b'].forEach((h, k) => box(0.05, 0.03, 0.12, std(h), x - 0.5 + k * 0.06, 0.825, z - 0.16, 'maker', null, desks));
      box(0.069, 0.012, 0.053, std('#0a8f97', 0.5), x - 0.1, 0.792, z + 0.05, 'maker', null, desks); box(0.085, 0.012, 0.053, std('#13246b', 0.5), x + 0.13, 0.792, z + 0.09, 'maker', null, desks); }
  });
  function mon(s) { let v = null; s.traverse(o => { if (o.isMesh && o.userData.machine && v === null) v = mid(o).x; }); return v === null ? mid(s).x : v; }
  drop(items[73][0]); drop(items[75][0]);

  /* ---------- 5. four AI desks along the glass side ---------- */
  const row = lift(items[79][0]), M1 = [-7.028, 3.9375], DD = [0.2606, -0.9654], sOf = c => (c.x - M1[0]) * DD[0] + (c.z - M1[1]) * DD[1], S = [2.76, 3.79, 4.82, 5.85];
  { const pairs = row.children.filter(o => !o.isMesh), flat = row.children.filter(o => o.isMesh), chairs = pairs.filter(o => o.children.length === 17).sort((a, b) => sOf(mid(a)) - sOf(mid(b))), sta = pairs.filter(o => o.children.length !== 17).sort((a, b) => sOf(mid(a)) - sOf(mid(b)));
    const slide = (o, d) => { const p = o.getWorldPosition(new T.Vector3()); p.x += DD[0] * d; p.z += DD[1] * d; o.position.copy(o.parent.worldToLocal(p)); o.updateMatrixWorld(true); };
    chairs.forEach((o, k) => k < 4 ? slide(o, S[k] - (-0.125 + 0.75 * k)) : drop(o)); sta.forEach((o, k) => k < 4 ? slide(o, S[k] - (-0.125 + 0.75 * k)) : drop(o));
    const legs = []; flat.forEach(o => { const b = bb(o); if (b.max.z - b.min.z < 1) { legs.push(o); return; } /* desk top and the panel under it: shortened */
      let a = 1e9, e = -1e9; const P = o.geometry.attributes.position, v = new T.Vector3(); for (let i = 0; i < P.count; i++) { const s = sOf(v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld)); a = Math.min(a, s); e = Math.max(e, s); }
      const q0 = S[0] - 0.515, q1 = S[3] + 0.515; remap(o, w => { const s = sOf(w), n = q0 + (s - a) / (e - a) * (q1 - q0); w.x += DD[0] * (n - s); w.z += DD[1] * (n - s); }); });
    legs.sort((p, q) => sOf(mid(p)) - sOf(mid(q))).forEach((o, k) => slide(o, S[0] - 0.49 + k * (S[3] - S[0] + 0.98) / (legs.length - 1) - sOf(mid(o)))); }

  /* ---------- 6. tools and storage on the teal wall ---------- */
  const tools = lift(items[72][0]); const tg = at(t0 + 0.98, 0.19), ta = Math.atan2(nz, -nx); turn(tools, ta, 2.43, -1.49, tg[0], tg[1]);
  /* where a point of the original tools wall is now (the simulator places prints and labels with it) */
  LabBuilt.tools = { turn: ta, at: (x, z) => { const v = new T.Vector3(x - 2.43, 0, z + 1.49).applyAxisAngle(UP, ta); return [v.x + tg[0], v.z + tg[1]]; } };
  const parts = new T.Group(); parts.name = 'it_72_z1a_parts'; { const p = at(t0 + 2.72, 0.19); parts.position.set(p[0], 0, p[1]); parts.rotation.y = ry; G.add(parts); }
  { const PW = 1.62, F = ['#19a7ac', '#13246b', '#f2a93b', '#9fdde0', '#3d9be9']; box(PW, 0.74, 0.5, M.body, 0, 0.39, 0.25, 'parts', null, parts); box(PW + 0.02, 0.04, 0.58, M.top, 0, 0.78, 0.29, 'parts', null, parts);
    [0.22, 0.42, 0.62].forEach(y => box(PW, 0.016, 0.01, M.accent, 0, y, 0.503, 'parts', null, parts)); [-0.27, 0.27].forEach(x => box(0.006, 0.74, 0.008, M.groove, x, 0.39, 0.502, 'parts', null, parts));
    box(PW, 1.02, 0.02, M.body, 0, 1.52, 0.012, 'parts', null, parts); for (let r = 0; r < 4; r++) { box(PW, 0.012, 0.17, M.metal, 0, 1.07 + r * 0.24, 0.1, 'parts', null, parts); for (let k = 0; k < 9; k++) box(0.15, 0.12, 0.14, std(F[(k + r) % 5], 0.55), -0.7 + k * 0.175, 1.136 + r * 0.24, 0.1, 'parts', null, parts); } }

  /* ---------- 7. student projects and robot mat by the street windows ---------- */
  const show = lift(items[90][0]), k = show.children[0], inv = show.matrixWorld.clone().invert(), lb = o => { const b = new T.Box3(), v = new T.Vector3(); o.updateMatrixWorld(true); o.traverse(q => { if (!q.isMesh) return; const m = inv.clone().multiply(q.matrixWorld), P = q.geometry.attributes.position; for (let i = 0; i < P.count; i++) b.expandByPoint(v.fromBufferAttribute(P, i).applyMatrix4(m)); }); return b; };
  k.children.slice().forEach(o => { const b = lb(o), c = b.getCenter(new T.Vector3());
    if (b.max.z < -0.4 && b.min.x > -0.75) return; /* the low counter and its four projects */
    if (b.min.z > 0.2 && b.max.z < 0.7 && b.max.x < 0.9 && b.min.x > -0.4 && b.max.y < 1.4) { o.position.x += c.x < 0.25 ? -1.5 : -1.75; o.position.z += -1.12; return; } /* two plinths join the counter */
    drop(o); });
  const fl = Math.hypot(SE[0] - SW[0], SE[1] - SW[1]), fx = (SE[0] - SW[0]) / fl, fz = (SE[1] - SW[1]) / fl, front = (t, n) => [SW[0] + fx * t + fz * n, SW[1] + fz * t - fx * n];
  { const b = bb(show), c = b.getCenter(new T.Vector3()), p = front(6.55, 0.42); by(show, p[0] - c.x, p[1] - c.z); }
  { const m44 = lift(items[44][0]), m65 = lift(items[65][0]), c = mid(m44), p = front(2.45, 0.5); by(m44, p[0] - c.x, p[1] - c.z); by(m65, p[0] - c.x, p[1] - c.z); }

  /* frosted film: plain white from inside, lab name and official logos towards the lobby */
  function film(w, h, x, y) {
    const inside = new T.Mesh(new T.PlaneGeometry(w, h), std('#eef4f6', 0.95, 0, { emissive: col('#dfe9ee'), emissiveIntensity: 0.25 })); inside.position.set(x, y, N_Z + 0.004); inside.name = 'window_film'; G.add(inside);
    const c = document.createElement('canvas'); c.width = 2048; c.height = Math.round(2048 * h / w); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8;
    const o = new T.Mesh(new T.PlaneGeometry(w, h), std('#ffffff', 0.9, 0, { map: t })); o.position.set(x, y, N_Z - 0.004); o.rotation.y = Math.PI; o.name = 'window_film'; G.add(o);
    const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = s; }), fonts = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('300 100px Barlow'), document.fonts.load('600 100px Barlow')]).catch(() => 0) : Promise.resolve();
    const g = c.getContext('2d'); g.fillStyle = '#f1f6f8'; g.fillRect(0, 0, c.width, c.height); t.needsUpdate = true;
    LabBuilt.ready = Promise.all([load('img/qc_blue.png'), load('img/ard_teal.png'), fonts]).then(([q, a]) => {
      g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillStyle = '#0B1640'; g.font = '300 210px Barlow, Arial, sans-serif'; g.fillText('Innovation Lab', c.width / 2, c.height * 0.33);
      const qs = q ? [523, 523, 3266, 601].map(v => v * q.naturalWidth / 4313) : null, qh = 92, qw = q ? qh * qs[2] / qs[3] : 0, ah = 184, aw = a ? ah * a.width / a.height : 0, gap = 80; let px = (c.width - qw - aw - 2 * gap) / 2; const cy = c.height * 0.7;
      if (q) g.drawImage(q, qs[0], qs[1], qs[2], qs[3], px, cy - qh / 2, qw, qh); px += qw + gap; g.fillStyle = '#c4ccd6'; g.fillRect(px - 2, cy - 90, 4, 180); px += gap; if (a) g.drawImage(a, px, cy - ah / 2, aw, ah); t.needsUpdate = true; });
  }
  sc.updateMatrixWorld(true); return sc;
}
const LabBuilt = window.LabBuilt = { apply, ready: Promise.resolve(), PLAN, tools: { turn: 0, at: (x, z) => [x, z] } };
})();

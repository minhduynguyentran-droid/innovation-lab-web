/*! Qualcomm × Arduino Innovation Lab website and simulator. Designed and built by Duy Nguyen (Daniel), Industry Liaison Officer, Swinburne Vietnam, Ho Chi Minh City, 2026. */
/* Innovation Lab Simulator: first / third person visitor mode for lab.json.
   Standalone: reads data.js (LAB) but does not modify any existing site file. */
(function () {
'use strict';
const T = THREE;
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const TOUCH = matchMedia('(pointer:coarse)').matches; /* phones and tablets; touchscreen laptops keep mouse controls */
if (TOUCH) document.body.classList.add('touch');

/* zone data (same polygons as the main site) */
const ZPOLY = {
  z1a: [[-5.625, -2.5], [2.5, -2.397], [2.5, 6.26], [7.37, 7.79], [7.075, 10.05], [2.5, 8.607], [-7.75, 5.375]],
  z1b: [[2.5, -2.397], [4.25, -2.375], [11.125, -2.375], [11.125, 5.7], [7.625, 6.0], [7.37, 7.79], [2.5, 6.26]],
  z2: [[4.75, -10.875], [13.25, -10.875], [13.25, -2.375], [4.25, -2.375], [4.25, -4.375], [4.75, -4.375]],
  z3: [[-13.25, -11], [-5.75, -11], [-5.75, -7.125], [-13.25, -7.125]]
};
const ZCOL = { z1a: '#19A7AC', z1b: '#7C8CF8', z2: '#F2A93B', z3: '#E0607E' };
const ZNAME = { z1a: 'Innovation Lab', z1b: 'Seminar Room', z2: 'Applied Research Room', z3: 'CS Lecturers Room' };
const inPoly = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if (((zi > z) !== (zj > z)) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const zoneAt = (x, z) => { for (const k in ZPOLY) if (inPoly(x, z, ZPOLY[k])) return k; return null; };
const TYPE_NAME = {2: 'Co-working counter, 6 stools', 3: 'Glass display cabinet', 4: 'Interactive display on a stand', 5: 'Lecturer desk', 15: '8-seat meeting table', 17: 'Wall shelf', 18: 'Tea and coffee counter', 20: 'Bean bag', 27: 'Two-seat seminar desk', 28: 'Lectern', 29: 'Lift doors', 30: 'Qualcomm × Arduino display wall: backlit board shelves, 65-inch TV', 35: 'Petal table cluster: 4 separable tables, 4 chairs', 39: 'Wall-mounted whiteboard', 44: 'Low component cabinet', 45: 'Qualcomm × Arduino Innovation Lab entrance sign', 46: 'Double-sided digital kiosk', 47: '6-seat team table with power and USB', 51: 'Lounge armchair', 52: 'Small round table', 56: 'Felt acoustic panel', 62: 'Wall art', 63: 'Rug', 64: 'Robot test zone floor marking', 90: 'Student project showcase', 65: 'Rubber robot test mat, rolled', 66: 'Wall-mounted 65-inch TV', 67: 'Tall bookshelf', 68: 'Low bookshelf', 69: 'Round armchair, green', 70: 'Round armchair, grey', 72: 'Tools wall: pegboards, safety signs, FDM and resin 3D printers', 73: 'Window desk: Mac Studio, printed film', 74: 'Arduino circuit wall: teal circuit panel, whiteboard, Smart Car Robot cabinet', 75: 'Window desks: low desk under the glass window, ASUS Ascent GX10', 76: '11 m LED cove light along the display wall', 77: 'LED cove light with Qualcomm sign, above the window', 78: 'White column cladding with teal stripes', 79: 'AI compute row of workstations'};
if (window.LabPCs) Object.assign(TYPE_NAME, LabPCs.NAMES); /* Mac Studio, ASUS Ascent GX10, Mac mini, Workstation PC */
const NO_COLLIDE = new Set([39, 45, 56, 62, 63, 64, 65, 66, 76, 77]);

/* stations: the website hotspots, with wording kept public-safe */
const STATION_TEXT = {
  ai: 'Workstation PCs with RTX graphics and Mac minis for training models. The Mac Studio and the ASUS Ascent GX10 at the window desks take larger models. Trained models run on the VENTUNO Q and UNO Q boards.',
  test: 'The rubber test mat rolls out here for robot cars. Today it is also your smart car workbench: choose real lab hardware, then road-test your build.'
};
const MINI_AT = { circuit: 'wire', demo: 'ai' }; /* stations that also host a lab challenge (play-mini.js) */
const MINI_NAME = { wire: 'Wire It Up', ai: 'Edge AI Trainer' };
const MACHINE_ID = { 'Workstation PC': 'pc', 'Mac mini': 'mini', 'Mac Studio': 'studio', 'ASUS Ascent GX10': 'gx10' };
const STATIONS = LAB.HOTSPOTS.map((h, i) => ({
  id: h.id, n: i + 1, t: h.id === 'test' ? 'Smart Car Workbench' : h.t, d: STATION_TEXT[h.id] || h.d, img: h.img, mini: MINI_AT[h.id] || null,
  x: (h.cam && h.id !== 'test' ? h.cam[0] : h.x), z: (h.cam && h.id !== 'test' ? h.cam[2] : h.z), hx: h.x, hz: h.z, game: h.id === 'test'
}));

/* persistent progress */
const SAVE_KEY = 'ilab-sim-v1';
let SAVE = { visited: [], seen: [], stars: 0, mini: {} };
try { const s = JSON.parse(localStorage.getItem(SAVE_KEY)); if (s && Array.isArray(s.visited)) SAVE = Object.assign(SAVE, s); } catch (e) {}
if (!SAVE.mini || typeof SAVE.mini !== 'object') SAVE.mini = {};
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); } catch (e) {} };

/* settings (saved per browser) */
const SET_KEY = 'ilab-sim-settings-v1';
const SET = { view: TOUCH ? 'tp' : 'fp', shoulder: 1, fov: TOUCH ? 82 : 78, sens: 1, inv: false, quality: 'auto', mini: true, goals: true, labels: true, names: !TOUCH, cross: true, fade: true };
try { Object.assign(SET, JSON.parse(localStorage.getItem(SET_KEY)) || {}); } catch (e) {}
if (!SET.v2) { if (SET.fov === 72) SET.fov = TOUCH ? 82 : 78; SET.v2 = 1; } /* players still on the old, narrower default get the wider one */
const saveSet = () => { try { localStorage.setItem(SET_KEY, JSON.stringify(SET)); } catch (e) {} };
if (!window.Avatar) { /* play-avatar.js failed to download: carry on without a visible body (first person still works) */
  window.Avatar = { stub: true, load: () => ({}), build: () => { const g = new THREE.Group(); g.userData.promise = Promise.resolve(false); return g; }, animate() {}, dispose() {}, normalise: c => c };
  console.warn('Avatar script missing: the visitor has no body this time');
}
let AV = Avatar.load();

/* ---------- renderer / scene ---------- */
const R = new T.WebGLRenderer({ antialias: !TOUCH, powerPreference: 'high-performance' });
const QUAL = { low: 0.75, medium: 1, high: Math.min(devicePixelRatio, 1.75), auto: Math.min(devicePixelRatio, TOUCH ? 1.3 : 1.5) };
const AUTO = { pr: QUAL.auto, acc: 0, n: 0 }; /* auto quality lowers the resolution when frames take too long */
const prFor = () => SET.quality === 'auto' ? AUTO.pr : (QUAL[SET.quality] || 1);
R.setPixelRatio(prFor());
R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.1;
$('#view').appendChild(R.domElement);
const scene = new T.Scene(); scene.background = new T.Color('#cdd8e6');
scene.environment = new T.PMREMGenerator(R).fromScene(new T.RoomEnvironment(), 0.04).texture;
const cam = new T.PerspectiveCamera(70, 1, 0.08, 110); cam.rotation.order = 'YXZ'; scene.add(cam);
const ground = new T.Mesh(new T.CircleGeometry(60, 48), new T.MeshBasicMaterial({ color: new T.Color('#8e8b86').convertSRGBToLinear() })); /* pavement round the building */
ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.08, 0); scene.add(ground);
function resize() { const w = innerWidth, h = innerHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

/* ---------- state ---------- */
const P = { x: 0, z: 0, yaw: 0, pitch: 0, tpPitch: 0.28, vx: 0, vz: 0, face: 0, walkT: 0, moving: false };
const S = { ready: false, playing: false, view: SET.view, modal: false, paused: false, card: null, near: null, zone: undefined, locked: false, movingFor: 0, idleFor: 0, seat: null, seatNear: null, sitK: 0, standFrom: null, sitMoveT: 0 };
const pickMeshes = [], ray = new T.Raycaster(); ray.far = 8;
/* occupancy grids rasterised from the real geometry (exact for diagonal walls and rotated furniture) */
const GX0 = -14.5, GZ0 = -11.6, GC = 0.05, GW = Math.ceil(29 / GC), GH = Math.ceil(23.2 / GC);
const occAll = new Uint8Array(GW * GH), occWall = new Uint8Array(GW * GH), blocked = new Uint8Array(GW * GH), camBlock = new Uint8Array(GW * GH), camWall = new Uint8Array(GW * GH), occDoor = new Uint8Array(GW * GH), camDoor = new Uint8Array(GW * GH), occTall = new Uint8Array(GW * GH);
function rasterTri(g, ax, az, bx, bz, cx, cz) {
  const x0 = Math.min(ax, bx, cx), x1 = Math.max(ax, bx, cx), z0 = Math.min(az, bz, cz), z1 = Math.max(az, bz, cz);
  const i0 = Math.max(0, Math.floor((x0 - GX0) / GC)), i1 = Math.min(GW - 1, Math.floor((x1 - GX0) / GC)), j0 = Math.max(0, Math.floor((z0 - GZ0) / GC)), j1 = Math.min(GH - 1, Math.floor((z1 - GZ0) / GC));
  const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
  if (Math.abs(d) > 1e-9) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    const px = GX0 + (i + 0.5) * GC, pz = GZ0 + (j + 0.5) * GC;
    const u = ((bz - cz) * (px - cx) + (cx - bx) * (pz - cz)) / d, v = ((cz - az) * (px - cx) + (ax - cx) * (pz - cz)) / d, w = 1 - u - v, e = -0.02;
    if (u >= e && v >= e && w >= e) g[j * GW + i] = 1;
  }
  const edge = (x, z, X, Z) => { const n = Math.ceil(Math.hypot(X - x, Z - z) / (GC * 0.5)) || 1; for (let k = 0; k <= n; k++) { const i = Math.floor((x + (X - x) * k / n - GX0) / GC), j = Math.floor((z + (Z - z) * k / n - GZ0) / GC); if (i >= 0 && i < GW && j >= 0 && j < GH) g[j * GW + i] = 1; } };
  edge(ax, az, bx, bz); edge(bx, bz, cx, cz); edge(cx, cz, ax, az);
}
function rasterMesh(o, yMin, yMax, grids) {
  const geo = o.geometry; if (!geo || !geo.attributes.position) return; const pos = geo.attributes.position, idx = geo.index, m = o.matrixWorld.elements;
  const n = idx ? idx.count : pos.count, V = new Float32Array(9);
  for (let t = 0; t < n; t += 3) {
    let miny = 1e9, maxy = -1e9;
    for (let k = 0; k < 3; k++) { const vi = idx ? idx.getX(t + k) : t + k, x = pos.getX(vi), y = pos.getY(vi), z = pos.getZ(vi); V[k * 3] = m[0] * x + m[4] * y + m[8] * z + m[12]; V[k * 3 + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; V[k * 3 + 2] = m[2] * x + m[6] * y + m[10] * z + m[14]; if (V[k * 3 + 1] < miny) miny = V[k * 3 + 1]; if (V[k * 3 + 1] > maxy) maxy = V[k * 3 + 1]; }
    if (maxy < yMin || miny > yMax) continue;
    for (const g of grids) rasterTri(g, V[0], V[2], V[3], V[5], V[6], V[8]);
  }
}
function dilate(src, dst, r) {
  const rc = Math.ceil(r / GC); const offs = []; for (let a = -rc; a <= rc; a++) for (let b = -rc; b <= rc; b++) if (Math.hypot(a, b) * GC <= r) offs.push([a, b]);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) if (src[j * GW + i]) for (const [a, b] of offs) { const ii = i + a, jj = j + b; if (ii >= 0 && ii < GW && jj >= 0 && jj < GH) dst[jj * GW + ii] = 1; }
}
let avatar = null, feet = null;

/* ---------- load the floor model ---------- */
const ldProg = p => { $('#ldbar').style.width = (p * 100) + '%'; $('#ldtxt').textContent = 'Loading the lab ' + Math.floor(p * 100) + '%'; };
const ldDone = sc => { $('#ldtxt').textContent = 'Preparing the lab'; $('#ldbar').style.width = '100%'; setTimeout(() => onLoad(sc), 40); };
LabMerge.load(ldProg).then(ldDone, err => { $('#ldtxt').textContent = 'Could not load the 3D model. Serve this folder over http (not file://).'; console.error(err); });

/* what the visitor can walk through: chairs and stools (found from their seat discs) and small things standing on desks and counters.
   Table tops, counters, cabinets, sofas, bean bags, walls and columns still block. */
function seatSpots(root) {
  const bb = new T.Box3(), spots = [];
  root.traverse(o => { if (!o.isMesh) return; bb.setFromObject(o); const sx = bb.max.x - bb.min.x, sz = bb.max.z - bb.min.z;
    if (bb.min.y > 0.38 && bb.max.y < 0.85 && bb.max.y - bb.min.y < 0.12 && sx > 0.28 && sx < 0.7 && sz > 0.28 && sz < 0.7) spots.push([(bb.min.x + bb.max.x) / 2, (bb.min.z + bb.max.z) / 2]); });
  return spots;
}
function walkThrough(o, spots) {
  const bb = new T.Box3().setFromObject(o), w = Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z), cx = (bb.min.x + bb.max.x) / 2, cz = (bb.min.z + bb.max.z) / 2;
  if (bb.min.y > 0.7 && w < 0.9) return true; /* on a desk or counter, out of reach of the visitor's legs */
  if (bb.max.y < 1.15 && w < 0.75) for (const s of spots) if (Math.hypot(s[0] - cx, s[1] - cz) < 0.38) return true; /* a chair or stool: seat, back, gas lift, base */
  return false;
}
function onLoad(root) {
  scene.add(root); root.updateMatrixWorld(true);
  const spots = seatSpots(root);
  root.traverse(o => {
    if (!o.isMesh) return;
    const kind = o.userData && o.userData.kind;
    if (kind === 'wall' || kind === 'block') rasterMesh(o, 0.05, 1.6, [occWall, occAll]);
    if (kind === 'door') rasterMesh(o, 0.05, 1.6, [occDoor]);
    let p = o, type = null; while (p) { const m = /^it_(\d+)_/.exec(p.name || ''); if (m) { type = +m[1]; break; } p = p.parent; }
    if (!kind && type === null) { const bb = new T.Box3().setFromObject(o); if (bb.max.y - bb.min.y > 2.0 && bb.min.y < 0.3 && Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) < 1.2) rasterMesh(o, 0.05, 1.6, [occWall, occAll]); } /* structural columns carry no kind in the model: they are walls */
    if (type !== null) { o.userData.type = type; pickMeshes.push(o); if (walkThrough(o, spots)) return; if (!NO_COLLIDE.has(type)) rasterMesh(o, 1.3, 1.95, [occTall]); /* tall furniture also stops the camera */ if (!NO_COLLIDE.has(type)) { if (type === 35 || type === 47 || type === 27 || type === 15) { const bb = new T.Box3().setFromObject(o); if (Math.max(bb.max.x - bb.min.x, bb.max.z - bb.min.z) >= 0.7) { if (type === 35) { rasterMesh(o, 0.28, 1.5, [occPet]); petColl.push(o); } else rasterMesh(o, 0.28, 1.5, [occAll]); } } else rasterMesh(o, 0.28, 1.5, [occAll]); } }
    });
  /* a slim header along the top of every glass wall, where the ceiling meets the glass: it hides the stepped ceiling edge on slanted facades */
  R.localClippingEnabled = true;
  { const heads = [], hm = new T.MeshStandardMaterial({ color: new T.Color('#e9ecef').convertSRGBToLinear(), roughness: 0.9, side: T.DoubleSide, clippingPlanes: [new T.Plane(new T.Vector3(0, 1, 0), -2.62)] });
    root.traverse(o => { if (o.isMesh && o.userData.kind === 'wall' && o.material && o.material.transparent && o.material.opacity < 0.5 && new T.Box3().setFromObject(o).max.y > 2.65) heads.push(o); });
    heads.forEach(o => { const m = new T.Mesh(o.geometry.clone(), hm); o.matrixWorld.decompose(m.position, m.quaternion, m.scale); m.receiveShadow = true; scene.add(m); }); }
  preparePetals(root); tintPrinters(root); findSeats(root); findScreens(root);
  dilate(occAll, blocked, 0.16); dilate(occWall, blocked, 0.22); /* shoulders never touch a wall; kept small so aisles feel open */ dilate(occPet, blockedPet, 0.16); for (let k = 0; k < occTall.length; k++) if (occWall[k]) occTall[k] = 1; dilate(occTall, camBlock, 0.15); dilate(occWall, camWall, 0.2); for (let k = 0; k < camBlock.length; k++) camBlock[k] |= camWall[k]; dilate(occDoor, camDoor, 0.28); /* above 2 m a doorway is wall (the door head), so the camera never slips over a door into the next room */ /* the camera keeps 28 cm from walls, a little less than the visitor, so the visitor never stands where the camera cannot be */
  root.traverse(o => { if (o.isMesh && o.userData.kind === 'floor') FLOORS.push(o); }); /* the polished floor, for reflections (play-world.js) */
  LabLook.prepare(root, R); buildDoors(root); /* door leaves leave the model before the merge, so they can turn */
  if (window.LabMerge) { scene.add(LabMerge.merge(root, inPetal)); CLUSTERS.forEach(cl => cl.units.forEach(u => LabMerge.mergeLocal(u))); } /* about 3,000 meshes become a few dozen draw calls; each petal table merges on its own so it can slide */
  const occShade = occAll.map((v, k) => v | occPet[k]);
  /* ceiling seeds: one point per metre; every enclosed area gets a ceiling, also those seen only through glass */
  const seeds = [[0, 0]]; for (let x = GX0 + 0.5; x < GX0 + GW * GC; x += 1) for (let z = GZ0 + 0.5; z < GZ0 + GH * GC; z += 1) seeds.push([x, z]);
  LabLook.setup({ scene, R, root, occAll: occShade, occWall, GW, GH, GX0, GZ0, GC, TOUCH, seed: [0, 0], seeds, zoneAt }); BASE_EXP = R.toneMappingExposure;
  const mc = document.createElement('canvas'); mc.width = GW; mc.height = GH; const mctx = mc.getContext('2d'), id = mctx.createImageData(GW, GH);
  for (let k = 0; k < GW * GH; k++) if (occAll[k] || occPet[k]) { id.data[k * 4] = id.data[k * 4 + 1] = id.data[k * 4 + 2] = 255; id.data[k * 4 + 3] = occWall[k] ? 190 : 90; }
  mctx.putImageData(id, 0, 0); occCanvas = mc;
  STATIONS.forEach(st => { let best = null, bd = 9; for (let dx = -16; dx <= 16; dx++) for (let dz = -16; dz <= 16; dz++) { const x = st.x + dx * 0.1, z = st.z + dz * 0.1, d = Math.hypot(dx, dz) * 0.1; if (d < bd && !hits(x, z)) { bd = d; best = [x, z]; } } if (best) { st.x = best[0]; st.z = best[1]; } });
  placeTools(); buildProps(root); buildMarkers(); buildCarSpot(); buildAvatar(); feet = LabLook.footShadow(); scene.add(feet); setView(S.view);
  spawn(); S.ready = true;
  if (window.Life) try { Life.init(API); } catch (e) { console.error('Life', e); } /* gestures, reactions and scripts for the people in the lab (play-life.js) */
  if (window.Interact) try { Interact.init(API); } catch (e) { console.error('Interact', e); } /* item interactions, quests, demos, VR, booking (play-interact.js) */
  if (window.World) try { World.init(API); } catch (e) { console.error('World', e); } /* time of day, weather, reflections, radar, GPS and missions (play-world.js) */
  if (window.NPC) setTimeout(() => NPC.init(API), 600); /* people load one by one after the lab is ready */
  $('#loading').classList.add('hide'); $('#menu').classList.remove('hide');
  renderObjectives(); renderBadges(); drawMini();
  requestAnimationFrame(loop);
}

/* ---------- seats, computers and screens, found in the geometry ---------- */
/* every office chair shares one seat (a 47 cm disc at 0.47 m); its backrest gives the facing.
   A chair within 1.1 m of a monitor is a computer seat. */
const SEATS = [], MONITORS = [], FLOORS = [], TOPS = [];
function findSeats(root) {
  const seatM = [], backM = [], bb = new T.Box3(), sz = new T.Vector3();
  root.traverse(o => {
    if (!o.isMesh) return; bb.setFromObject(o); bb.getSize(sz);
    const cx = (bb.min.x + bb.max.x) / 2, cy = (bb.min.y + bb.max.y) / 2, cz = (bb.min.z + bb.max.z) / 2, wide = Math.max(sz.x, sz.z);
    if (o.userData.type !== undefined && bb.max.y > 0.68 && bb.max.y < 0.82 && sz.y < 0.09 && sz.x * sz.z > 0.06) TOPS.push(o); /* table and desk tops, for pulling a chair out */
    if (Math.abs(bb.min.y - 0.435) < 0.02 && Math.abs(bb.max.y - 0.505) < 0.02 && sz.x > 0.4 && sz.x < 0.7 && sz.z > 0.4 && sz.z < 0.7) seatM.push({ x: cx, z: cz, y: bb.max.y, mesh: o, unit: petalUnit(o) });
    else if (Math.abs(bb.min.y - 0.62) < 0.035 && Math.abs(bb.max.y - 1.02) < 0.035 && wide < 0.7) backM.push([cx, cz]);
    else if (o.material && o.material.isMeshBasicMaterial && o.material.map && cy > 0.9 && cy < 1.3 && sz.y > 0.25 && sz.y < 0.45 && wide > 0.45 && wide < 0.7) MONITORS.push([cx, cz, o.userData.machine, o]);
  });
  seatM.forEach(s => {
    let m = null, md = 1.1; MONITORS.forEach(p => { const d = Math.hypot(p[0] - s.x, p[1] - s.z); if (d < md) { md = d; m = p; } });
    let b = null, bd = 0.45; backM.forEach(p => { const d = Math.hypot(p[0] - s.x, p[1] - s.z); if (d < bd) { bd = d; b = p; } });
    /* a monitor well off to the side belongs to the next desk (the desk under the window has none) */
    if (m && b) { const ux = s.x - b[0], uz = s.z - b[1], vx = m[0] - s.x, vz = m[1] - s.z; if ((ux * vx + uz * vz) / ((Math.hypot(ux, uz) * Math.hypot(vx, vz)) || 1) < 0.3) m = null; }
    if (m) s.face = Math.atan2(s.x - m[0], s.z - m[1]); /* computer seats face their monitor */
    else if (b) s.face = Math.atan2(b[0] - s.x, b[1] - s.z); /* other chairs face away from the backrest */
    else return;
    s.pc = !!m; if (m && m[2]) s.machine = m[2]; if (m) s.mon = m[3]; SEATS.push(s);
  });
}
/* nothing is offered through a wall: the straight line to it must not cross one (the last 0.4 m may touch the wall the thing hangs on) */
function inView(x, z) {
  const L = Math.hypot(x - P.x, z - P.z), n = Math.ceil(L / 0.05);
  for (let k = 1; k < n; k++) { const f = k / n; if (L * (1 - f) < 0.4) break; if (occWall[Math.floor((P.z + (z - P.z) * f - GZ0) / GC) * GW + Math.floor((P.x + (x - P.x) * f - GX0) / GC)]) return false; }
  return true;
}
function nearSeat() {
  let best = null, bd = 0.85;
  SEATS.forEach(s => { const d = Math.hypot(P.x - s.x, P.z - s.z); if (!s.npc && d < bd && inView(s.x, s.z)) { bd = d; best = s; } });
  if (best) best.d = bd; return best;
}
/* chairs are tucked under their tables: sitting pulls the chair out until it clears the top, standing pushes it back */
const _rc = new T.Raycaster(), _dn = new T.Vector3(0, -1, 0);
function chairPull(s) {
  const bx = Math.sin(s.face), bz = Math.cos(s.face); _rc.far = 0.8;
  for (let t = 0; t <= 0.9; t += 0.02) { _rc.set(new T.Vector3(s.x + bx * t, 1.4, s.z + bz * t), _dn); if (!_rc.intersectObjects(TOPS, false).length) return t < 0.03 ? 0 : t + 0.14; }
  return 0;
}
function moveChair(s, d) {
  const bx = Math.sin(s.face) * d, bz = Math.cos(s.face) * d, ch = s.mesh.parent;
  if (s.unit) { const u = s.unit, wp = u.getWorldPosition(new T.Vector3()); wp.x += bx; wp.z += bz; u.parent.worldToLocal(wp); const dl = wp.sub(u.position); u.position.add(dl); if (u.userData.p0) u.userData.p0.add(dl); u.updateMatrixWorld(true); }
  else if (ch && window.LabMerge && LabMerge.shift) { const list = []; ch.traverse(o => { if (o.isMesh) list.push(o); }); LabMerge.shift(list, bx, 0, bz); ch.position.x += bx; ch.position.z += bz; ch.updateMatrixWorld(true); }
  s.x += bx; s.z += bz; R.shadowMap.needsUpdate = true;
}
function sitDown(s) {
  const pd = chairPull(s); if (pd > 0) { moveChair(s, pd); s.pulled = pd; }
  S.seat = s; S.standFrom = { x: P.x, z: P.z }; S.sitK = S.sitK || 0; P.vx = P.vz = 0; P.face = s.face; P.yaw = s.face; P.pitch = -0.12; S.near = null; S.seatNear = null; S.sitMoveT = 0;
  toast(s.pc ? (s.machine ? 'Seated at the ' + s.machine : 'Seated at a computer') : 'Seated', s.pc ? (TOUCH ? 'Tap Use to log in. Move to stand up.' : 'Press E to use the computer. Move to stand up.') : (TOUCH ? 'Move the joystick to stand up.' : 'Press E or move to stand up.'), 2600);
  promptTick(); if (window.Interact) Interact.onSit(s);
}
function standUp() { if (!S.seat) return; const s = S.seat; S.seat = null; if (s.pulled) { moveChair(s, -s.pulled); s.pulled = 0; } P.x = S.standFrom.x; P.z = S.standFrom.z; P.vx = P.vz = 0; promptTick(); if (window.Interact) Interact.onStand(s); }

/* big screens play a slideshow of the lab renders and the Hanoi reference photos */
let slideTex = null;
function findScreens(root) {
  const bb = new T.Box3(), sz = new T.Vector3(), found = [];
  root.traverse(o => {
    const t = o.userData && o.userData.type;
    if (!o.isMesh || ![30, 4, 66, 46].includes(t) || !o.material || !o.material.isMeshBasicMaterial) return;
    if (!o.material.map && t !== 4) return;
    bb.setFromObject(o); bb.getSize(sz); if (sz.y < 0.5) return;
    let item = o; while (item && !/^it_\d+_/.test(item.name || '')) item = item.parent;
    const c = bb.getCenter(new T.Vector3()), w = Math.max(sz.x, sz.z), thinX = sz.x < sz.z;
    let n = new T.Vector3(0, 0, 1).transformDirection(item.matrixWorld); n.y = 0;
    if (t === 46) { const ic = new T.Box3().setFromObject(item).getCenter(new T.Vector3()); n.set(thinX ? Math.sign(c.x - ic.x) : 0, 0, thinX ? 0 : Math.sign(c.z - ic.z)); }
    else n.set(thinX ? Math.sign(n.x) || 1 : 0, 0, thinX ? 0 : Math.sign(n.z) || 1);
    found.push({ c, w: w * 0.98, h: sz.y * 0.98, n });
  });
  if (!found.length) return;
  slideTex = Slides.texture(T); const mat = new T.MeshBasicMaterial({ map: slideTex, toneMapped: false });
  found.forEach(f => {
    const g = new T.PlaneGeometry(f.w, f.h), a = (f.w / f.h) / (16 / 9), uv = g.attributes.uv; /* crop the 16:9 slides to the screen's shape */
    for (let i = 0; i < uv.count; i++) { if (a < 1) uv.setX(i, 0.5 + (uv.getX(i) - 0.5) * a); else uv.setY(i, 0.5 + (uv.getY(i) - 0.5) / a); }
    const m = new T.Mesh(g, mat); m.position.copy(f.c).addScaledVector(f.n, 0.015); m.lookAt(m.position.clone().add(f.n)); scene.add(m); });
}
/* slideshow drawn into one canvas shared by every screen; it only redraws during a fade */
const Slides = (() => {
  const W = 1024, H = 576, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d');
  const LIST = [
    ['title', 'Qualcomm × Arduino Innovation Lab', 'Level 1 · 34 Bach Dang · opening soon'],
    ['renders/2_lab_aerial.jpg', 'The Innovation Lab from above', 'HCMC lab · design visualisation'],
    ['renders/7_display_wall.jpg', 'Qualcomm × Arduino display wall', 'HCMC lab · design visualisation'],
    ['photos-hanoi/hn2.jpg', 'The Qualcomm alcove', 'Design reference · Swinburne Innovation Centre Hanoi'],
    ['renders/10_group_tables.jpg', 'Petal table clusters', 'HCMC lab · design visualisation'],
    ['photos-hanoi/hn6.jpg', 'Petal tables and workspace wall', 'Design reference · Swinburne Innovation Centre Hanoi'],
    ['renders/9_circuit_wall.jpg', 'Arduino circuit panel', 'HCMC lab · design visualisation'],
    ['photos-hanoi/hn7.jpg', 'The Arduino circuit wall', 'Design reference · Swinburne Innovation Centre Hanoi'],
    ['title', 'Try the lab challenges', 'Wire It Up at the circuit wall · Edge AI Trainer at the display wall']
  ];
  const imgs = []; /* loaded one slide ahead, so the screens cost nothing until they are seen */
  const img = k => { if (LIST[k][0] === 'title') return null; if (!imgs[k]) { imgs[k] = new Image(); imgs[k].onload = () => { settled = false; }; imgs[k].src = LIST[k][0]; } return imgs[k]; };
  let tex = null, t0 = 0, drawn = 0, settled = false, mode = 'slides', qr = null;
  const special = () => { /* the QR poster or a switched-off screen */
    if (mode === 'off') { const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#06080f'); g.addColorStop(.5, '#0d1220'); g.addColorStop(1, '#05070c'); x.fillStyle = g; x.fillRect(0, 0, W, H); return; }
    if (!qr) { qr = new Image(); qr.onload = () => { if (mode === 'qr') { special(); if (tex) tex.needsUpdate = true; } }; qr.src = 'img/led-qr.jpg'; }
    if (qr.complete && qr.naturalWidth) x.drawImage(qr, 0, 0, W, H); else { x.fillStyle = '#0B1640'; x.fillRect(0, 0, W, H); }
  };
  const draw = (k, a) => {
    const s = LIST[k], im = img(k); x.globalAlpha = a;
    if (!im) { const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#0B1640'); g.addColorStop(.55, '#13246B'); g.addColorStop(1, '#0E6F78'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      x.fillStyle = '#9FDDE0'; x.font = '600 22px Barlow, Arial'; x.fillText('SWINBURNE VIETNAM · HCMC', 70, 200); x.fillStyle = '#fff'; x.font = '300 58px Barlow, Arial'; x.fillText(s[1], 70, 280); x.fillStyle = 'rgba(255,255,255,.75)'; x.font = '400 26px Barlow, Arial'; x.fillText(s[2], 70, 335); }
    else if (im.complete && im.naturalWidth) { const r = Math.max(W / im.naturalWidth, H / im.naturalHeight), w = im.naturalWidth * r, h = im.naturalHeight * r; x.drawImage(im, (W - w) / 2, (H - h) / 2, w, h);
      x.fillStyle = 'rgba(9,17,48,.78)'; x.fillRect(0, H - 86, W, 86); x.fillStyle = '#fff'; x.font = '500 28px Barlow, Arial'; x.fillText(s[1], 36, H - 46); x.fillStyle = '#9FDDE0'; x.font = '600 17px Barlow, Arial'; x.fillText(s[2].toUpperCase(), 36, H - 18); }
    else { x.fillStyle = '#0B1640'; x.fillRect(0, 0, W, H); }
    x.globalAlpha = 1;
  };
  return {
    texture(THREE) { tex = new THREE.CanvasTexture(cv); tex.encoding = THREE.sRGBEncoding; draw(0, 1); return tex; },
    get mode() { return mode; },
    set mode(m) { mode = m; settled = false; t0 = 0; if (tex && m !== 'slides') { special(); tex.needsUpdate = true; } },
    tick(now) {
      if (!tex || mode !== 'slides') return; if (!t0) t0 = now;
      const e = (now - t0) / 1000, k = Math.floor(e / 7) % LIST.length, f = (e % 7) / 0.9; /* 7 s per slide, 0.9 s cross-fade */
      if (f < 1) { settled = false; if (now - drawn < 60) return; draw((k + LIST.length - 1) % LIST.length, 1); draw(k, f); tex.needsUpdate = true; drawn = now; }
      else if (!settled) { draw(k, 1); tex.needsUpdate = true; settled = true; img((k + 1) % LIST.length); }
    }
  };
})();

/* ---------- interactive props: things a visitor can use in the lab ---------- */
/* each prop: { x, z, r (reach in m), label() -> prompt text, act(), btn (touch button text), show() optional } */
const PROPS = [];
const occPet = new Uint8Array(GW * GH), blockedPet = new Uint8Array(GW * GH), petColl = [];
function nearProp() {
  let best = null, bd = 1e9;
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw); /* of two props in reach, prefer the one in front of the visitor */
  PROPS.forEach(p => { if (p.show && !p.show()) return; const dx = p.x - P.x, dz = p.z - P.z, d = Math.hypot(dx, dz); if (d >= p.r || !inView(p.x, p.z)) return; const sc = d * (1.6 - 0.6 * (d > 0.05 ? (dx * fx + dz * fz) / d : 1)); if (sc < bd) { bd = sc; best = p; best.d = d; } });
  return best;
}
const freeSpot = (x, z) => { for (let r = 0; r <= 2; r += 0.1) for (let a = 0; a < 6.28; a += 0.4) { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (!hits(px, pz)) return [px, pz]; } return [x, z]; };
const unstick = () => { if (hits(P.x, P.z)) { const f = freeSpot(P.x, P.z); P.x = f[0]; P.z = f[1]; } };

/* petal tables: each cluster splits into four tables that slide apart, like the real furniture */
const CLUSTERS = [];
const inPetal = o => { for (let q = o; q; q = q.parent) if (/^it_35_/.test(q.name || '')) return true; return false; };
const petalUnit = o => { for (let q = o; q; q = q.parent) { if (q.userData && q.userData.petalUnit) return q; if (/^it_35_/.test(q.name || '')) return null; } return null; };
function preparePetals(root) {
  const items = [], chairList = []; root.traverse(g => { if (/^it_35_/.test(g.name || '')) items.push(g); });
  items.forEach(g => {
    g.updateMatrixWorld(true); const ctr = new T.Box3().setFromObject(g).getCenter(new T.Vector3()), units = [];
    g.children.forEach(ch => { if (ch.children.length === 4 && ch.children.every(c => c.children.length > 2)) units.push(...ch.children); else units.push(ch); });
    const cl = { g, x: ctr.x, z: ctr.z, k: 0, target: 0, units: [] };
    units.forEach(u => {
      const c = new T.Box3().setFromObject(u).getCenter(new T.Vector3()), dirW = new T.Vector3(c.x - ctr.x, 0, c.z - ctr.z); if (dirW.lengthSq() < 1e-6) return; dirW.normalize();
      const Pn = u.parent, p0 = Pn.worldToLocal(c.clone()), p1 = Pn.worldToLocal(c.clone().add(dirW));
      u.userData.p0 = u.position.clone(); u.userData.dir = p1.sub(p0); u.userData.petalUnit = true; cl.units.push(u);
      chairList.push({ u, c, d: dirW, g, chair: new T.Box3().setFromObject(u).getSize(new T.Vector3()).y > 0.9 });
    });
    CLUSTERS.push(cl);
    PROPS.push({ x: cl.x, z: cl.z, r: 1.75, btn: 'Move', label: () => cl.target ? 'Join the petal tables' : 'Split the petal tables', act() { cl.target = cl.target ? 0 : 1; toast(cl.target ? 'Tables apart' : 'Tables together', cl.target ? 'Four tables for a class, a talk or a showcase.' : 'One team table for four.', 2200); } });
  });
  if (LabMerge.spreadChairs) LabMerge.spreadChairs(chairList, 0.42);
}
let shadowT = 0;
function petalTick(dt) {
  let moving = false;
  CLUSTERS.forEach(cl => {
    if (cl.k === cl.target) return; moving = true;
    cl.k = cl.target > cl.k ? Math.min(cl.target, cl.k + dt / 1.2) : Math.max(cl.target, cl.k - dt / 1.2);
    const e = cl.k * cl.k * (3 - 2 * cl.k); cl.units.forEach(u => u.position.copy(u.userData.p0).addScaledVector(u.userData.dir, e * 0.42));
    if (cl.k === cl.target) petalDone();
  });
  if (moving && (shadowT += dt) > 0.12) { shadowT = 0; R.shadowMap.needsUpdate = true; }
}
function petalDone() {
  CLUSTERS.forEach(cl => cl.g.updateMatrixWorld(true));
  occPet.fill(0); petColl.forEach(o => rasterMesh(o, 0.28, 1.5, [occPet])); /* petColl holds only table parts: chairs never enter it */ blockedPet.fill(0); dilate(occPet, blockedPet, 0.16);
  const bb = new T.Box3(); SEATS.forEach(s => { if (!s.unit) return; bb.setFromObject(s.mesh); s.x = (bb.min.x + bb.max.x) / 2; s.z = (bb.min.z + bb.max.z) / 2; });
  R.shadowMap.needsUpdate = true; unstick();
}

/* whiteboards: draw in a panel, the drawing appears on the board */
function findBoards(root) {
  const bb = new T.Box3(), sz = new T.Vector3(), list = [];
  root.traverse(o => { const t = o.userData && o.userData.type; if (o.isMesh && (t === 39 || t === 74) && o.material && o.material.color) list.push(o); });
  list.forEach(o => {
    bb.setFromObject(o); bb.getSize(sz); const w = Math.max(sz.x, sz.z), h = sz.y;
    if (o.material.color.getHex() < 0xd0d0d0 || h < 0.7 || h > 1.4 || w < 0.8 || w > 1.8 || Math.min(sz.x, sz.z) > 0.06) return;
    const c = bb.getCenter(new T.Vector3()), thinX = sz.x < sz.z; let nrm = null;
    let it = o; while (it && !/^it_\d+_/.test(it.name || '')) it = it.parent; const zn = it ? it.name.split('_')[2] : null; /* the board faces the room its item belongs to */
    for (const s of [1, -1]) { const v = new T.Vector3(thinX ? s : 0, 0, thinX ? 0 : s); if (zoneAt(c.x + v.x * 0.6, c.z + v.z * 0.6) === zn) { nrm = v; break; } }
    if (!nrm) return;
    const id = PROPS.filter(p => p.board).length, cv = document.createElement('canvas'); cv.width = 1024; cv.height = Math.round(1024 * h / w);
    const tex = new T.CanvasTexture(cv); tex.encoding = T.sRGBEncoding;
    const m = new T.Mesh(new T.PlaneGeometry(w * 0.96, h * 0.94), new T.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false }));
    m.position.copy(c).addScaledVector(nrm, 0.03); m.lookAt(m.position.clone().add(nrm)); scene.add(m);
    const key = 'ilab-sim-wb-' + id, board = { canvas: cv, changed() { tex.needsUpdate = true; try { localStorage.setItem(key, cv.toDataURL('image/png')); } catch (e) {} } };
    try { const d = localStorage.getItem(key); if (d) { const im = new Image(); im.onload = () => { cv.getContext('2d').drawImage(im, 0, 0); tex.needsUpdate = true; }; im.src = d; } } catch (e) {}
    const f = freeSpot(c.x + nrm.x * 0.8, c.z + nrm.z * 0.8);
    PROPS.push({ board: true, x: f[0], z: f[1], r: 1.3, btn: 'Draw', label: () => 'Draw on the whiteboard', act() { freeze(); Props.draw(board, () => { S.modal = false; updateHint(); promptTick(); }); } });
  });
}

/* board shelves on the display wall: pick a board up and turn it in your hands */
function addShelves() {
  [[0.38, 'a'], [4.38, 'q']].forEach(([z, k]) => { const f = freeSpot(1.45, z); PROPS.push({ x: f[0], z: f[1], r: 1.2, btn: 'Pick', label: () => k === 'q' ? 'Pick up a Qualcomm board' : 'Pick up an Arduino board', act() { if (!window.DeviceModels) return; freeze(); Props.shelf(() => { S.modal = false; updateHint(); promptTick(); }, k); } }); });
}

/* 3D printers on the tools wall: prints grow layer by layer on the bed.
   Places are in the tools wall's own frame (x into the wall, z along it); placeTools() puts them in the room once LabBuilt has set the wall up */
const PRINT = { fdm: { x: 2.15, y: 0.835, z: -2.01, s: null }, resin: { x: 2.15, y: 0.865, z: -1.51, s: null } };
const toolAt = (x, z) => LabBuilt.tools.at(x, z);
function placeTools() {
  for (const k in PRINT) { const p = PRINT[k], l = toolAt(p.x - 0.3, p.z), q = toolAt(p.x, p.z); p.label = l; p.x = q[0]; p.z = q[1]; }
  PRINT_SHELF.spots = PRINT_SHELF.z.map(z => toolAt(PRINT_SHELF.x, z)); for (const k in PRINT_SHELF.ready) PRINT_SHELF.ready[k] = toolAt(...PRINT_SHELF.ready[k]);
}
function printShape(kind, mat) {
  const g = new T.Group(), add = (geo, x, y, z, rx, ry) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); if (rx) m.rotation.x = rx; if (ry) m.rotation.y = ry; g.add(m); return m; };
  if (kind === 'chassis') { add(new T.BoxGeometry(0.15, 0.01, 0.09), 0, 0.005, 0); [[-0.045, 0.034], [0.045, 0.034], [-0.045, -0.034], [0.045, -0.034]].forEach(([x, z]) => add(new T.BoxGeometry(0.03, 0.025, 0.008), x, 0.0225, z)); add(new T.BoxGeometry(0.05, 0.02, 0.04), 0, 0.02, 0); }
  if (kind === 'stand') { const s = new T.Shape(); s.moveTo(0, 0); s.lineTo(0.1, 0); s.lineTo(0.1, 0.012); s.lineTo(0.035, 0.012); s.lineTo(0.06, 0.1); s.lineTo(0.048, 0.103); s.lineTo(0.02, 0.012); s.lineTo(0, 0.012); add(new T.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: false }), -0.05, 0, -0.035); }
  if (kind === 'tag') { const s = new T.Shape(); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 0.045, Math.sin(a) * 0.045); } const h = new T.Path(); h.absarc(0.028, 0, 0.007, 0, Math.PI * 2, true); s.holes.push(h); add(new T.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: false }), 0, 0, 0, -Math.PI / 2); }
  if (kind === 'clip') { add(new T.TorusGeometry(0.022, 0.006, 10, 30, Math.PI * 1.5), 0, 0.03, 0).rotation.z = Math.PI * 0.75; add(new T.BoxGeometry(0.05, 0.006, 0.02), 0, 0.003, 0); }
  return g;
}
function printLabel() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding;
  const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(0.7, 0.175, 1); s.renderOrder = 11;
  s.userData.set = txt => { const x = c.getContext('2d'); x.clearRect(0, 0, 512, 128); x.fillStyle = 'rgba(9,17,48,.86)'; x.beginPath(); x.roundRect ? x.roundRect(4, 20, 504, 88, 44) : x.rect(4, 20, 504, 88); x.fill(); x.strokeStyle = '#F2A93B'; x.lineWidth = 4; x.stroke(); x.fillStyle = '#fff'; x.font = '600 38px Barlow, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 256, 66); t.needsUpdate = true; };
  return s;
}
function startPrint(kind, pr, name) {
  const p = PRINT[pr]; if (p.s) return; R.localClippingEnabled = true;
  const plane = new T.Plane(new T.Vector3(0, -1, 0), p.y), mat = new T.MeshStandardMaterial({ color: new T.Color(pr === 'fdm' ? '#19A7AC' : '#b9c2cc').convertSRGBToLinear(), roughness: pr === 'fdm' ? 0.65 : 0.25, clippingPlanes: [plane] });
  const g = printShape(kind, mat); g.position.set(p.x, p.y, p.z); g.rotation.y = Math.PI / 2 + LabBuilt.tools.turn; g.scale.setScalar(1.3); scene.add(g); g.updateMatrixWorld(true);
  const h = new T.Box3().setFromObject(g).max.y - p.y, lab = printLabel(); lab.position.set(p.label[0], 1.5, p.label[1]); scene.add(lab);
  p.s = { g, plane, h, t: 0, dur: pr === 'fdm' ? 28 : 40, name, lab, pct: -1, done: false, mat, kind, pr };
  toast('Printing: ' + name, (pr === 'fdm' ? 'FDM' : 'Resin') + ' printer. You can walk around while it builds up layer by layer.', 2800);
}
function printTick(dt) {
  for (const k in PRINT) {
    const s = PRINT[k].s; if (!s || s.done) continue;
    s.t += dt; const f = Math.min(1, s.t / s.dur), pct = Math.floor(f * 100); s.plane.constant = PRINT[k].y + s.h * f + (f >= 1 ? 0.01 : 0);
    if (pct !== s.pct) { s.pct = pct; s.lab.userData.set(f >= 1 ? 'Ready: ' + s.name : 'Printing ' + pct + '%'); }
    if (f >= 1) { s.done = true; presentPrint(k, s); toast('Your print is ready', s.name + ' is waiting on the counter next to the printers.', 3200); }
  }
}
/* the printers are tinted enclosures: make them see-through before merging, so prints inside can be watched */
function tintPrinters(root) {
  const bb = new T.Box3(), sz = new T.Vector3();
  root.traverse(o => {
    if (!o.isMesh || o.userData.type !== 72 || !o.material || !o.material.color) return;
    bb.setFromObject(o); bb.getSize(sz); const hex = o.material.color.getHexString();
    const body = bb.min.y > 0.75 && bb.max.y < 1.3 && sz.x > 0.3 && sz.x < 0.62 && sz.y > 0.3 && sz.z > 0.3 && sz.z < 0.62, smoke = o.material.name === 'printerSmoke', glass = hex === '587a89' || smoke;
    if (!body && !glass) return;
    o.material = o.material.clone(); Object.assign(o.material, { transparent: true, opacity: smoke ? 0.35 : glass ? 0.12 : 0.62, depthWrite: false }); o.renderOrder = 2;
  });
}
function addPrinters(root) {
  const f = freeSpot(...toolAt(1.4, -1.76)), busy = () => ({ fdm: !!PRINT.fdm.s, resin: !!PRINT.resin.s }), ready = () => ['fdm', 'resin'].find(k => PRINT[k].s && PRINT[k].s.done);
  PROPS.push({
    x: f[0], z: f[1], r: 1.3, btn: 'Print',
    label() { const r = ready(); if (r) return 'Collect your print: ' + PRINT[r].s.name; const b = busy(); if (b.fdm && b.resin) return 'Both printers are busy'; return b.fdm || b.resin ? 'Start another 3D print' : 'Start a 3D print'; },
    act() {
      const r = ready(); if (r) { const s = PRINT[r].s; scene.remove(s.g); scene.remove(s.lab); if (s.ring) scene.remove(s.ring); PRINT[r].s = null; SAVE.prints = (SAVE.prints || []).concat([{ kind: s.kind, pr: s.pr, name: s.name }]).slice(-6); SAVE.made = true; persist(); showPrints(); renderObjectives(); renderBadges();
        const inHand = window.Interact && Interact.pickUp('x:print:' + s.kind + ':' + s.pr + ':' + s.name, true); toast('Collected: ' + s.name, inHand ? 'In your hand now. ' + (TOUCH ? 'Drop' : 'Q') + ' puts it down anywhere; a copy joins your prints on display.' : 'It joins your prints on display at the end of the counter.', 3000); if (window.Life) Life.event('print'); promptTick(); return; }
      const b = busy(); if (b.fdm && b.resin) { toast('Both printers are busy', 'Come back when a print is ready.', 2000); return; }
      freeze(); Props.printMenu((kind, pr, name) => { startPrint(kind, pr, name); }, b, () => { S.modal = false; updateHint(); promptTick(); });
    }
  });
}

/* light switch by the lab entrance: presentation mode dims the room, screens stay bright */
let BASE_EXP = 1, dimK = 0;
function addSwitch() {
  const x = 1.66, z = -1.9; let wz = null; /* on the wall beside the doorway */
  for (let d = 0; d < 1.2; d += GC) { const i = Math.floor((x - GX0) / GC), j = Math.floor((z - d - GZ0) / GC); if (occWall[j * GW + i]) { wz = z - d; break; } }
  if (wz === null) return;
  const plate = new T.Group(), M = c => new T.MeshStandardMaterial({ color: new T.Color(c).convertSRGBToLinear(), roughness: 0.5 });
  plate.add(new T.Mesh(new T.BoxGeometry(0.09, 0.13, 0.012), M('#f4f5f6'))); const tg = new T.Mesh(new T.BoxGeometry(0.03, 0.05, 0.016), M('#19A7AC')); tg.position.set(0, 0.018, 0.008); plate.add(tg);
  plate.position.set(x, 1.2, wz + GC + 0.01); scene.add(plate);
  S.setSwitch = () => { tg.position.y = S.dim ? -0.018 : 0.018; };
  PROPS.push({ x, z: wz + 0.7, r: 1.0, btn: 'Controls', label: () => window.Interact ? 'Room controls: lights, screens and LED wall' : (S.dim ? 'Turn the lights back on' : 'Dim the lights (presentation mode)'),
    act() { if (window.Interact) { Interact.roomPanel(); return; } S.dim = !S.dim; S.setSwitch(); toast(S.dim ? 'Presentation mode' : 'Lights on', S.dim ? 'The room dims and the screens stay bright.' : '', 1800); promptTick(); } });
}
function lightTick(dt) { const t = S.dim ? 1 : 0; if (dimK === t) return; dimK = t > dimK ? Math.min(t, dimK + dt * 1.5) : Math.max(t, dimK - dt * 1.5); R.toneMappingExposure = BASE_EXP * (1 - dimK * 0.68); ['ceilingLeds', 'ceilingDown', 'ceilingDown2'].forEach((n, i) => { const led = scene.getObjectByName(n); if (led) (i ? led.material.color.setRGB(4.6, 4.5, 4.3) : led.material.color.setRGB(5.2, 5.1, 4.85)).multiplyScalar(1 - dimK * 0.8); }); }

/* drive the smart car you built, with the joystick or WASD */
function startDrive() {
  if (!car3d || S.drive) return; closeCard();
  S.drive = { x: car3d.position.x, z: car3d.position.z, r: car3d.rotation.y, v: 0 };
  if (hits(S.drive.x, S.drive.z)) { const f = freeSpot(S.drive.x, S.drive.z); S.drive.x = f[0]; S.drive.z = f[1]; car3d.position.set(f[0], 0.01, f[1]); } /* never start stuck */ S.carParked = true; P.vx = P.vz = 0; P.moving = false;
  toast('Driving your car', TOUCH ? 'Use the joystick to drive. Tap Stop to finish.' : 'W and S to drive, A and D to steer. E to stop.', 3000); promptTick();
}
function stopDrive() { if (!S.drive) return; S.drive = null; setView(S.view); promptTick(); }
function driveStep(fx, fz, dt) {
  const d = S.drive, thr = clamp(fz, -1, 1), st = clamp(fx, -1, 1);
  d.v += (thr * 2.3 - d.v) * Math.min(1, dt * (thr ? 2.2 : 3.5));
  d.r -= st * dt * 2.6 * clamp(d.v / 0.7, -1, 1);
  const nx = d.x + Math.cos(d.r) * d.v * dt, nz = d.z - Math.sin(d.r) * d.v * dt;
  if (!hits(nx, nz)) { d.x = nx; d.z = nz; } else d.v *= -0.25;
  car3d.position.set(d.x, 0.01, d.z); car3d.rotation.y = d.r;
}

/* photo mode: a camera in front of the visitor, framed with the lab brand */
const SF = { yaw: 0, pitch: 0.08, dist: 1.7, wave: 0, close: false };
function startSelfie() {
  if (!S.playing || S.modal || S.drive || S.selfie || !avatar || !window.Props) return;
  S.selfie = true; SF.yaw = 0; SF.pitch = 0.08; SF.dist = S.seat ? 1.5 : 1.8; SF.wave = 0; SF.close = false; for (const k in keys) keys[k] = 0; joy.x = joy.y = 0;
  if (S.locked) { S.noPause = true; unlock(); }
  document.body.classList.add('selfie-on'); updateHint();
  Props.selfie({ touch: TOUCH, close: stopSelfie, pose() { SF.wave = 2.6; },
    mode(m) { SF.close = m === 'close'; SF.yaw = SF.close ? 0.25 : 0; SF.pitch = SF.close ? 0.2 : 0.08; SF.dist = SF.close ? 0.8 : (S.seat ? 1.5 : 1.8); }, /* close: an arm's-length selfie; wide: the whole visitor and the room */
    capture() { place(0, performance.now()); R.render(scene, cam); return R.domElement; },
    taken() { if (window.Interact) Interact.photo(cam); } });
}
function stopSelfie() { if (!S.selfie) return; S.selfie = false; Props.selfieOff(); document.body.classList.remove('selfie-on'); setView(S.view); updateHint(); }
addEventListener('wheel', e => { if (S.selfie) SF.dist = clamp(SF.dist + e.deltaY * 0.002, 0.6, 3.2); }, { passive: true });

function buildProps(root) { findBoards(root); addShelves(); addPrinters(root); addSwitch(); addDoorProps(); addGames(); addHunt(); showPrints(); }

/* ---------- doors: every glass door opens and closes (E or the round button); a closed door blocks the way ---------- */
/* each leaf turns about its hinge on a pivot; leaves start closed. Built after LabLook.prepare and before the merge, outside the merged model. */
const DOORS = [], DOORWAYS = [], occLeaf = new Uint8Array(GW * GH), doorBlocked = new Uint8Array(GW * GH);
const yAng = v => Math.atan2(v.x, v.z), rotY = (v, a) => new T.Vector3(v.x * Math.cos(a) + v.z * Math.sin(a), 0, -v.x * Math.sin(a) + v.z * Math.cos(a));
function buildDoors(root) {
  const bb = new T.Box3(), leaves = [], parts = [], jambs = [], handles = [];
  root.traverse(o => {
    if (!o.isMesh) return; bb.setFromObject(o); const sx = bb.max.x - bb.min.x, sz = bb.max.z - bb.min.z, h = bb.max.y - bb.min.y;
    if (o.userData.kind !== 'door') { let it = false; for (let q = o; q; q = q.parent) if (/^it_/.test(q.name || '')) it = true; if (!it && !o.userData.kind && Math.max(sx, sz, h) < 0.16 && bb.min.y > 0.9 && bb.max.y < 1.1) handles.push(o); return; }
    const op = o.material.opacity; if (op === 0) return;
    if (o.userData.leaf || (o.material.transparent && op < 0.5 && h > 1.5)) leaves.push(o); /* glass leaves, and the solid one of the Seminar Room corner door */
    else if (h > 1.9 && Math.max(sx, sz) < 0.2 && bb.min.y < 0.05) jambs.push(new T.Vector3((bb.min.x + bb.max.x) / 2, 0, (bb.min.z + bb.max.z) / 2));
    else parts.push(o);
  });
  leaves.forEach(L => {
    const g = L.geometry; g.computeBoundingBox(); const b = g.boundingBox, ax = (b.max.x - b.min.x) >= (b.max.z - b.min.z) ? 'x' : 'z';
    const c = b.getCenter(new T.Vector3()), p1 = c.clone(), p2 = c.clone(); p1[ax] = b.min[ax]; p2[ax] = b.max[ax]; p1.applyMatrix4(L.matrixWorld).setY(0); p2.applyMatrix4(L.matrixWorld).setY(0);
    const own = L.userData.leaf, at = q => new T.Vector3(q[0], 0, q[1]); /* a door that names its own hinge side and strike side */
    let j1 = null, d1 = 9; if (own) { j1 = at(own.hinge); d1 = 0; } else jambs.forEach(j => { const d = Math.min(j.distanceTo(p1), j.distanceTo(p2)); if (d < d1) { d1 = d; j1 = j; } }); if (!j1 || d1 > 0.35) return;
    let j2 = null, d2 = 9; if (own) { j2 = at(own.strike); d2 = 0; } else jambs.forEach(j => { const d = j.distanceTo(j1); if (j !== j1 && d > 0.5 && d < d2) { d2 = d; j2 = j; } }); if (!j2 || d2 > 2.3) return;
    const hinge = j1.distanceTo(p1) < j1.distanceTo(p2) ? p1 : p2, v = (hinge === p1 ? p2 : p1).clone().sub(hinge), dir = j2.clone().sub(j1).setY(0).normalize();
    let closed = yAng(dir) - yAng(v); closed = Math.atan2(Math.sin(closed), Math.cos(closed)); const open = closed - (Math.abs(closed) < 0.01 ? 1 : Math.sign(closed)) * Math.PI / 2;
    const lb = new T.Box3().setFromObject(L).expandByScalar(0.04), inLeaf = o => { const q = new T.Box3().setFromObject(o); return q.min.x >= lb.min.x && q.max.x <= lb.max.x && q.min.z >= lb.min.z && q.max.z <= lb.max.z; };
    const pivot = new T.Group(); pivot.position.copy(hinge); scene.add(pivot); pivot.updateMatrixWorld(true);
    [L, ...parts.filter(o => (new T.Box3().setFromObject(o).max.y - new T.Box3().setFromObject(o).min.y) < (o.userData.onLeaf ? 2 : 0.2) && inLeaf(o)), ...handles.filter(inLeaf)].forEach(m => { m.userData.doorLeaf = true; pivot.attach(m); });
    const d = { pivot, hinge, v, len: v.length(), closed, open, a: open, target: open }; pivot.rotation.y = open; DOORS.push(d); /* doors start open: the floor feels open; any door can be shut */
    const key = [j1, j2].map(j => j.x.toFixed(2) + ',' + j.z.toFixed(2)).sort().join('|'); let w = DOORWAYS.find(x => x.key === key);
    if (!w) { const mid = j1.clone().add(j2).multiplyScalar(0.5), n = new T.Vector3(-dir.z, 0, dir.x); w = { key, mid, n, leaves: [], open: true, room: (own && own.room) || ZNAME[zoneAt(mid.x + n.x * 0.9, mid.z + n.z * 0.9)] || ZNAME[zoneAt(mid.x - n.x * 0.9, mid.z - n.z * 0.9)] || '' }; DOORWAYS.push(w); }
    w.leaves.push(d);
  });
  doorRaster();
}
/* closed (or closing) leaves block the way: raster each leaf line, then keep 22 cm clear like any furniture */
function doorRaster() {
  occLeaf.fill(0); doorBlocked.fill(0);
  DOORS.forEach(d => { if (Math.abs(d.target - d.open) < 0.05) return; const e = rotY(d.v, d.target), n = Math.ceil(d.len / 0.025);
    for (let k = 0; k <= n; k++) { const x = d.hinge.x + e.x * k / n, z = d.hinge.z + e.z * k / n, i = Math.floor((x - GX0) / GC), j = Math.floor((z - GZ0) / GC); if (i >= 0 && i < GW && j >= 0 && j < GH) occLeaf[j * GW + i] = 1; } });
  dilate(occLeaf, doorBlocked, 0.16);
}
function toggleDoor(w) {
  w.open = !w.open; w.leaves.forEach(d => { d.target = w.open ? d.open : d.closed; }); doorRaster();
  if (hits(P.x, P.z)) { const f = freeSpot(P.x, P.z); P.x = f[0]; P.z = f[1]; } /* never shut a visitor inside the door */
  promptTick();
}
function doorTick(dt) { DOORS.forEach(d => { if (d.a === d.target) return; const s = Math.sign(d.target - d.a); d.a += s * dt * 2.4; if (Math.sign(d.target - d.a) !== s) d.a = d.target; d.pivot.rotation.y = d.a; }); }
function addDoorProps() {
  DOORWAYS.forEach(w => PROPS.push({ x: w.mid.x, z: w.mid.z, r: 1.45, door: w, get btn() { return w.open ? 'Close' : 'Open'; },
    label: () => (w.open ? 'Close' : 'Open') + ' the door' + (w.room ? ' · ' + w.room : ''), act() { toggleDoor(w); SAVE.doors = (SAVE.doors || 0) + 1; persist(); } }));
}

/* the height of whatever stands at (x, z): furniture tops, or the floor */
const downRay = new T.Raycaster();
function topAt(x, z, from) { downRay.set(new T.Vector3(x, from || 1.6, z), new T.Vector3(0, -1, 0)); const h = downRay.intersectObjects(pickMeshes, false)[0]; return h ? h.point.y : 0.005; }

/* ---------- finished 3D prints: out on the counter, then on display ---------- */
const PRINT_SHELF = { x: 1.97, z: [-1.02, -0.87, -0.72], ready: { fdm: [2.02, -1.2], resin: [2.28, -1.2] } }; /* the clear stretch of the tools-wall counter, past the resin printer (same frame as PRINT) */
function readyRing() { const m = new T.Mesh(new T.RingGeometry(0.07, 0.1, 32), new T.MeshBasicMaterial({ color: new T.Color('#F2A93B'), transparent: true, opacity: 0.8, depthWrite: false })); m.rotation.x = -Math.PI / 2; return m; }
function presentPrint(k, s) {
  const [x, z] = PRINT_SHELF.ready[k], y = topAt(x, z); s.mat.clippingPlanes = []; s.mat.needsUpdate = true; s.mat.emissive = s.mat.color.clone().multiplyScalar(0.25);
  s.g.position.set(x, y + 0.002, z); s.g.scale.setScalar(1.6); s.ring = readyRing(); s.ring.position.set(x, y + 0.004, z); scene.add(s.ring);
  s.lab.position.set(x + 0.1, y + (k === 'fdm' ? 0.4 : 0.62), z); /* two ready labels never overlap */
}
function showPrints() {
  scene.children.filter(o => o.userData.printShow).forEach(o => scene.remove(o));
  (SAVE.prints || []).slice(-3).forEach((q, i) => { const mat = new T.MeshStandardMaterial({ color: new T.Color(q.pr === 'fdm' ? '#19A7AC' : '#b9c2cc').convertSRGBToLinear(), roughness: q.pr === 'fdm' ? 0.65 : 0.25 });
    const g = printShape(q.kind, mat), [x, z] = PRINT_SHELF.spots[i]; g.position.set(x, topAt(x, z) + 0.002, z); g.rotation.y = Math.PI / 2 + LabBuilt.tools.turn; g.scale.setScalar(1.3); g.userData.printShow = true; scene.add(g); });
}

/* ---------- small objects made in the lab: coffee cups, and name tags kept from older saves ---------- */
window.__printShape = (k, m) => printShape(k, m); window.__nameTag = n => nameTag(n); /* for things carried in the hand (play-life.js) */
function cup(color) { const g = new T.Group(), w = new T.MeshStandardMaterial({ color: new T.Color('#f4f4f2').convertSRGBToLinear(), roughness: 0.4 });
  const body = new T.Mesh(new T.CylinderGeometry(0.04, 0.032, 0.1, 20, 1, true), w); body.position.y = 0.05; const base = new T.Mesh(new T.CircleGeometry(0.032, 20), w); base.rotation.x = -Math.PI / 2; base.position.y = 0.002;
  const top = new T.Mesh(new T.CircleGeometry(0.037, 20), new T.MeshStandardMaterial({ color: new T.Color(color).convertSRGBToLinear(), roughness: 0.2 })); top.rotation.x = -Math.PI / 2; top.position.y = 0.088; g.add(body, base, top); return g; }
function nameTag(name) { const c = document.createElement('canvas'); c.width = 512; c.height = 200; const x = c.getContext('2d'); x.fillStyle = '#d9b98c'; x.fillRect(0, 0, 512, 200); x.fillStyle = 'rgba(120,80,40,.12)'; for (let i = 0; i < 18; i++) x.fillRect(0, 6 + i * 11, 512, 2);
  x.strokeStyle = '#3b2410'; x.lineWidth = 3; x.beginPath(); x.arc(50, 100, 16, 0, 7); x.stroke(); x.fillStyle = '#5a3a1e'; x.font = '700 76px Barlow, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(name, 280, 104, 400);
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; const wood = new T.MeshStandardMaterial({ color: new T.Color('#c9a26c').convertSRGBToLinear(), roughness: 0.7 });
  const m = new T.Mesh(new T.BoxGeometry(0.16, 0.004, 0.0625), [wood, wood, new T.MeshStandardMaterial({ map: t, roughness: 0.7 }), wood, wood, wood]); return m; }

/* ---------- lab games and machines: props in every room ---------- */
const COUNTER = { x0: -7.85, x1: -6.2, z: -10.55 }, AI_ROW = { M1: [-7.028, 3.9375], D: [0.2606, -0.9654], N: [0.9654, 0.2606] };
const cups = [];
function openSpecs(id) { if (!window.Fun) return; freeze(); Fun.specs(id, { race: () => openRace(), onClose: unfreeze }); }
function openRace(back) { if (!window.Fun) return; freeze(); Fun.race({ onResult: st => gameResult('race', st), onClose: back || unfreeze }); }
function unfreeze() { S.modal = false; updateHint(); promptTick(); }
function gameResult(id, st) { if (st > (SAVE.mini[id] || 0)) { SAVE.mini[id] = st; persist(); } renderObjectives(); renderBadges(); }
function addGames() {
  const at = (x, z) => freeSpot(x, z), rowAt = (s, n) => [AI_ROW.M1[0] + AI_ROW.D[0] * s + AI_ROW.N[0] * n, AI_ROW.M1[1] + AI_ROW.D[1] * s + AI_ROW.N[1] * n];
  /* AI compute row and the window desks: the machines and Model Match */
  { const f = at(...rowAt(4.3, 1.55)); PROPS.push({ x: f[0], z: f[1], r: 1.2, btn: 'Look', label: () => 'Compare the AI computers', act() { openSpecs('pc'); } }); }
  [[-2.97, 'Mac Studio', 'studio'], [-0.31, 'ASUS Ascent GX10', 'gx10']].forEach(([x, n, id]) => { const f = at(x, -1.05); PROPS.push({ x: f[0], z: f[1], r: 0.9, btn: 'Look', label: () => 'Inspect: ' + n, act() { openSpecs(id); } }); });
  /* Seminar Room lectern: Edge AI Quiz */
  { const f = at(9.7, -0.9); PROPS.push({ x: f[0], z: f[1], r: 1.3, btn: 'Quiz', label: () => 'Run the Edge AI Quiz from the lectern', act() { if (!window.Fun) return; freeze(); Fun.quiz({ onResult: st => gameResult('quiz', st), onClose: unfreeze }); } }); }
  /* Applied Research kiosk: Sensor Tap */
  { const f = at(6.9, -3.8); PROPS.push({ x: f[0], z: f[1], r: 1.3, btn: 'Play', label: () => 'Play Sensor Tap on the kiosk', act() { if (!window.Fun) return; freeze(); Fun.reflex({ onResult: st => gameResult('tap', st), onClose: unfreeze }); } }); }
  /* Lecturers Room counter: coffee break, the cup appears on the counter */
  { const f = at(-7.0, -9.85); PROPS.push({ x: f[0], z: f[1], r: 1.3, btn: 'Brew', label: () => 'Make a coffee', act() { if (!window.Fun) return; freeze();
    Fun.coffee({ onResult(r) { SAVE.mini.coffee = 1; persist(); renderBadges(); if (window.Interact && Interact.pickUp('x:cup:' + (r.color || '#5a3a22'), true)) { setTimeout(() => toast('Your coffee', (TOUCH ? 'Tap Drink' : 'Press R') + ' to drink it, ' + (TOUCH ? 'Drop' : 'Q') + ' to put it down.', 3000), 600); if (window.Life) Life.event('coffee'); return; }
      const x = COUNTER.x0 + Math.random() * (COUNTER.x1 - COUNTER.x0), c = cup(r.color); c.position.set(x, topAt(x, COUNTER.z, 1.25), COUNTER.z); scene.add(c); cups.push(c); if (cups.length > 3) scene.remove(cups.shift()); }, onClose: unfreeze }); } }); }
}

/* ---------- lost Modulinos: eight hidden round the floor ---------- */
const HUNT = [['lab-mat', -4.5, 5.85], ['lab-row', ...[-7.028 + 0.2606 * 5.33 + 0.9654 * 0.3, 3.9375 - 0.9654 * 5.33 + 0.2606 * 0.3]], ['sem-lectern', 10.35, -0.9], ['sem-shelf', 2.75, 4.2], ['ar-beanbag', 12.5, -10.0], ['ar-counter', 5.15, -7.0], ['lec-table', -7.5, -8.75], ['corridor-lift', -0.7, -4.15]];
const huntItems = [];
function modulino() { const g = new T.Group(), pcb = new T.Mesh(new T.BoxGeometry(0.07, 0.008, 0.07), new T.MeshStandardMaterial({ color: new T.Color('#1d4fd1').convertSRGBToLinear(), roughness: 0.5 }));
  const qw = new T.MeshStandardMaterial({ color: new T.Color('#f2f2f2').convertSRGBToLinear(), roughness: 0.4 }); [-0.024, 0.024].forEach(x => { const q = new T.Mesh(new T.BoxGeometry(0.016, 0.01, 0.012), qw); q.position.set(x, 0.009, -0.028); g.add(q); });
  const chip = new T.Mesh(new T.BoxGeometry(0.02, 0.006, 0.02), new T.MeshStandardMaterial({ color: new T.Color('#111').convertSRGBToLinear() })); chip.position.y = 0.007; g.add(pcb, chip);
  const glow = new T.Mesh(new T.RingGeometry(0.06, 0.085, 32), new T.MeshBasicMaterial({ color: new T.Color('#9FDDE0'), transparent: true, opacity: 0.7, depthWrite: false, side: T.DoubleSide })); glow.rotation.x = -Math.PI / 2; glow.position.y = -0.003; g.add(glow); g.userData.glow = glow; return g; }
function addHunt() {
  SAVE.hunt = SAVE.hunt || [];
  HUNT.forEach(([id, x, z]) => { if (SAVE.hunt.includes(id)) return; const y = topAt(x, z, 1.4), m = modulino(); m.position.set(x, y + 0.03, z); m.userData.y0 = y + 0.03; scene.add(m); huntItems.push(m);
    const f = freeSpot(x, z), pr = { hunt: true, x: f[0], z: f[1], r: Math.max(1.2, Math.hypot(f[0] - x, f[1] - z) + 0.8), btn: 'Pick up', label: () => 'Pick up the lost Modulino',
      show: () => !SAVE.hunt.includes(id), act() { SAVE.hunt.push(id); persist(); scene.remove(m); const n = SAVE.hunt.length; toast(n >= HUNT.length ? 'All lost Modulinos found' : 'Lost Modulino found', n + ' of ' + HUNT.length + (n >= HUNT.length ? ': the parts box is complete.' : ' found. More are hidden in every room.'), 2600); renderObjectives(); renderBadges(); } };
    PROPS.push(pr); });
}
function huntTick(now) { huntItems.forEach((m, i) => { if (!m.parent) return; m.position.y = m.userData.y0 + Math.sin(now / 500 + i) * 0.01; m.rotation.y = now / 1400 + i; m.userData.glow.material.opacity = 0.45 + Math.sin(now / 300 + i) * 0.3; }); }

/* ---------- coach tips: one line at the top for new visitors, each one goes when it has been done ---------- */
const TIPS = [
  { d: '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> walk · <kbd>Shift</kbd> run', t: 'Left thumb to walk · push further to run', done: c => c.moved > 2.5 },
  { d: 'Click the view, then move the mouse to look around', t: 'Drag on the right half of the screen to look', done: c => c.turned > 0.9 },
  { d: 'Walk up to doors, machines and glowing rings · press <kbd>E</kbd>', t: 'Walk up to doors, machines and rings · tap the round button', done: c => c.used },
  { d: '<kbd>M</kbd> map · <kbd>G</kbd> goals · <kbd>V</kbd> camera · <kbd>Esc</kbd> settings', t: 'Map, photo, avatar and settings are the icons at the top right', done: c => c.shown > 7 },
  { d: 'Eight lost Modulinos are hidden round the floor: find them all', t: 'Eight lost Modulinos are hidden round the floor: find them all', done: c => c.shown > 7 }
];
const coach = { i: 0, moved: 0, turned: 0, used: false, shown: 0, lx: null, lz: null, lyaw: null };
function coachTick(dt) {
  const el = $('#coach'); if (!el) return; SAVE.tip = SAVE.tip || 0;
  if (!S.playing || S.modal || S.card || SAVE.tip >= TIPS.length || $('#toast').classList.contains('on')) { el.classList.remove('on'); return; } /* never under a message */
  if (coach.lx !== null) { coach.moved += Math.hypot(P.x - coach.lx, P.z - coach.lz); coach.turned += Math.abs(P.yaw - coach.lyaw); }
  coach.lx = P.x; coach.lz = P.z; coach.lyaw = P.yaw; coach.shown += dt;
  const tip = TIPS[SAVE.tip]; if (el.dataset.i !== String(SAVE.tip)) { el.dataset.i = SAVE.tip; el.innerHTML = TOUCH ? tip.t : tip.d; }
  el.classList.add('on');
  if (tip.done(coach)) { SAVE.tip++; persist(); coach.shown = 0; el.classList.remove('on'); el.dataset.i = ''; }
}

/* ---------- collision ---------- */
let occCanvas = null;
function hits(x, z) {
  if (x < -13.2 || x > 13.2 || z < -10.9 || z > 10.3) return true;
  const i = Math.floor((x - GX0) / GC), j = Math.floor((z - GZ0) / GC), k = j * GW + i; return blocked[k] === 1 || blockedPet[k] === 1 || doorBlocked[k] === 1;
}
let camThroughDoor = true; /* the third-person camera follows the visitor through a doorway only while the visitor stands in it */
const camHit = (x, z, y) => { const k = Math.floor((z - GZ0) / GC) * GW + Math.floor((x - GX0) / GC); return (y > 2.0 || !camThroughDoor ? camWall[k] || camDoor[k] || camBlock[k] : camBlock[k] || doorBlocked[k]) === 1; }; /* above 2 m only walls are in the way */
function spawn() {
  /* pick a free spot that is connected to most of the floor, never a pocket between tables */
  const reach = (x0, z0) => { const st = 0.15, seen = new Set(), q = [[Math.round(x0 / st), Math.round(z0 / st)]]; seen.add(q[0].join()); while (q.length && seen.size < 2500) { const [i, j] = q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (i + a) + ',' + (j + b); if (seen.has(k) || hits((i + a) * st, (j + b) * st)) continue; seen.add(k); q.push([i + a, j + b]); } } return seen.size; };
  const cands = [[0, 0], [-0.8, 1.0], [1, 2.5], [-3, 0], [-2, 3], [-1, 5], [-4, 2], [0, -1.5], [6, 1], [8, -6]];
  let best = [0, 0], bn = -1;
  for (const c of cands) { if (hits(c[0], c[1])) continue; const n = reach(c[0], c[1]); if (n > bn) { bn = n; best = c; } if (n >= 2500 && zoneAt(c[0], c[1]) === 'z1a') break; }
  const s = best;
  P.x = s[0]; P.z = s[1]; P.yaw = -Math.PI / 2 + 0.4; /* look towards the lab centre */
}

/* ---------- avatar (third person): built by play-avatar.js from the saved look ---------- */
function buildAvatar() {
  if (avatar) { scene.remove(avatar); Avatar.dispose(avatar); }
  avatar = Avatar.build(AV); avatar.visible = S.view === 'tp'; avatar.position.set(P.x, 0, P.z); avatar.rotation.y = P.face; scene.add(avatar);
  const me = avatar; me.userData.promise.then(() => me.traverse(o => { o.castShadow = false; })); /* room shadows are baked once; the avatar uses foot shadows */
}

/* ---------- station markers ---------- */
const markers = [];
function labelSprite(txt, col) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = 'rgba(9,17,48,.82)'; x.beginPath(); x.roundRect ? x.roundRect(4, 20, 504, 88, 44) : x.rect(4, 20, 504, 88); x.fill();
  x.strokeStyle = col; x.lineWidth = 4; x.stroke();
  x.fillStyle = '#fff'; x.font = '600 38px Barlow, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 256, 66);
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding;
  const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(0.9, 0.225, 1); s.renderOrder = 10; return s;
}
/* labels that overlap on screen: the nearer one stays, the farther one fades out */
const LV = new T.Vector3(), shown = [];
function declutter(dt) {
  const th = Math.tan(cam.fov * Math.PI / 360); shown.length = 0;
  markers.slice().sort((a, b) => a.dc - b.dc).forEach(m => {
    let free = m.o > 0.02;
    if (free) {
      LV.copy(m.sp.position).project(cam);
      const h = 0.225 / (m.dc * th), w = 0.9 / (m.dc * th * cam.aspect), r = { x: LV.x, y: LV.y, w, h };
      if (LV.z > 1) free = false; else if (shown.some(s => Math.abs(s.x - r.x) < (s.w + r.w) / 2 && Math.abs(s.y - r.y) < (s.h + r.h) / 2)) free = false; else shown.push(r);
    }
    m.k = m.k === undefined ? +free : m.k + ((free ? 1 : 0) - m.k) * Math.min(1, dt * 8);
    m.sp.material.opacity = m.o * m.k;
  });
}
function buildMarkers() {
  STATIONS.forEach(st => {
    const col = st.game || st.mini ? '#F2A93B' : '#19A7AC';
    const ring = new T.Mesh(new T.RingGeometry(0.42, 0.52, 40), new T.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, side: T.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(st.x, 0.04, st.z); scene.add(ring);
    const sp = labelSprite(st.n + ' · ' + st.t.replace('Qualcomm × Arduino display wall', 'Display wall').replace('Tools wall and 3D printers', 'Tools wall'), col); sp.position.set(st.x, 2.15, st.z); scene.add(sp);
    markers.push({ st, ring, sp });
  });
}

/* ---------- small 3D car that appears on the test mat after a successful build ---------- */
let car3d = null, carSpot = { x: -5.1, z: 3.95, r: 0.8 };
function buildCarSpot() {
  const t = STATIONS.find(s => s.game); if (!t) return; carSpot = { x: t.hx, z: t.hz, r: 0.8 };
  /* the parked car drives a circle: move the circle to the nearest spot where it touches no furniture */
  const free = (x, z, r) => { for (let a = 0; a < 6.28; a += 0.1) if (hits(x + Math.cos(a) * r, z + Math.sin(a) * r)) return false; return true; };
  let best = null; for (let dx = -1; dx <= 1.001; dx += 0.1) for (let dz = -1; dz <= 1.001; dz += 0.1) { const d = Math.hypot(dx, dz); if ((!best || d < best.d) && free(t.hx + dx, t.hz + dz, 0.8)) best = { d, x: t.hx + dx, z: t.hz + dz }; }
  if (best) { carSpot.x = best.x; carSpot.z = best.z; } else carSpot.r = 0.5;
}
function showCar3D(color) {
  if (car3d) scene.remove(car3d); S.carParked = false;
  const g = new T.Group(), M = (c, r = 0.5, m = 0) => new T.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
  const b = new T.Mesh(new T.BoxGeometry(0.34, 0.07, 0.2), M(color)); b.position.y = 0.09; g.add(b);
  const top = new T.Mesh(new T.BoxGeometry(0.14, 0.05, 0.12), M('#13246B')); top.position.set(-0.02, 0.15, 0); g.add(top);
  const eye = new T.Mesh(new T.BoxGeometry(0.03, 0.04, 0.1), M('#19A7AC', 0.3)); eye.position.set(0.17, 0.1, 0); g.add(eye);
  [[-0.11, -0.12], [0.11, -0.12], [-0.11, 0.12], [0.11, 0.12]].forEach(([x, z]) => { const w = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, 0.04, 14), M('#15151a', 0.8)); w.rotation.x = Math.PI / 2; w.position.set(x, 0.045, z); g.add(w); });
  car3d = g; scene.add(g);
}

/* ---------- input ---------- */
const keys = {}; const joy = { x: 0, y: 0, run: false };
addEventListener('keydown', e => {
  if (!S.playing || e.defaultPrevented) return;
  if (S.paused) { if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); closePause(true); } return; }
  if (S.modal) return;
  keys[e.code] = 1;
  if (S.selfie && !/^(KeyF|Escape|KeyP)$/.test(e.code)) { keys[e.code] = 0; return; }
  if (e.code === 'KeyV') toggleView(); else if (e.code === 'KeyM') $('#mini').classList.toggle('big'); else if (e.code === 'KeyE') interact();
  else if (e.code === 'KeyF') { if (S.selfie) stopSelfie(); else if (!S.vr) startSelfie(); }
  else if (e.code === 'KeyQ') { if (window.Interact) Interact.drop(); }
  else if (e.code === 'KeyG') toggleGoals(); else if (e.code === 'KeyC') openAvatar(); else if (e.code === 'KeyH') $('#hud').classList.toggle('hidden');
  else if (e.code === 'Escape' || e.code === 'KeyP') { if (S.vr) Interact.vrExit(); else if (S.selfie) stopSelfie(); else if (S.drive) stopDrive(); else if (S.card) closeCard(); else openPause(); }
  else if (e.code === 'Enter' && S.card && (S.card.game || S.card.mini)) { const c = S.card; closeCard(); c.game ? openGame() : openMini(c.mini); }
  if (/^(Arrow|Space)/.test(e.code)) e.preventDefault();
});
addEventListener('keyup', e => { keys[e.code] = 0; });
addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });

const dom = R.domElement;
let drag = null;
const look = (dx, dy) => {
  const k = SET.sens, iy = SET.inv ? -1 : 1;
  if (S.selfie) { SF.yaw -= dx * 0.006; SF.pitch = clamp(SF.pitch + dy * 0.004 * iy, -0.35, 0.9); return; }
  P.yaw -= dx * 0.0024 * k;
  if (S.view === 'fp') P.pitch = clamp(P.pitch - dy * 0.0022 * k * iy, -1.3, 1.3); else P.tpPitch = clamp(P.tpPitch + dy * 0.0022 * k * iy, -0.15, 1.1);
};
dom.addEventListener('pointerdown', e => {
  if (!S.playing || S.modal || TOUCH) return;
  if (S.card) closeCard();
  if (S.selfie) { drag = { x: e.clientX, y: e.clientY }; return; }
  if (!S.locked && dom.requestPointerLock) { try { const r = dom.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (_) {} }
  drag = { x: e.clientX, y: e.clientY };
});
addEventListener('pointermove', e => {
  if (!S.playing || S.modal) return;
  if (S.locked) look(e.movementX, e.movementY);
  else if (drag && e.pointerType === 'mouse') { look(e.clientX - drag.x, e.clientY - drag.y); drag = { x: e.clientX, y: e.clientY }; }
});
addEventListener('pointerup', () => { drag = null; });
document.addEventListener('pointerlockchange', () => {
  S.locked = document.pointerLockElement === dom; updateHint();
  if (!S.locked && S.playing && !S.modal && !S.cine && S.wasLocked && !S.noPause && !S.card) openPause(); /* Esc released the mouse: show the pause menu */
  S.noPause = false;
  S.wasLocked = S.locked;
});
const requestLock = () => { if (TOUCH || !dom.requestPointerLock) return; try { const r = dom.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (_) {} };
const unlock = () => { if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); };

/* touch: a floating joystick appears wherever the left thumb lands; the right half drags the camera.
   Both work at the same time (multi-touch). The action button only appears next to a station.
   Handlers are always attached; the touch layer is only shown on touch screens (body.touch). */
{
  const J = $('#joy'), knob = $('i', J), LZ = $('#touchL'), RZ = $('#look-pad'), RAD = 52;
  let jid = null, c0 = null;
  const home = () => { J.classList.remove('on'); J.style.left = ''; J.style.top = ''; knob.style.transform = ''; };
  LZ.addEventListener('pointerdown', e => {
    if (jid !== null || !S.playing || S.modal) return; e.preventDefault();
    jid = e.pointerId; try { LZ.setPointerCapture(jid); } catch (_) {}
    c0 = { x: e.clientX, y: e.clientY }; J.classList.add('on'); J.style.left = (c0.x - 60) + 'px'; J.style.top = (c0.y - 60) + 'px'; jmove(e);
  });
  const jmove = e => {
    if (e.pointerId !== jid) return;
    let dx = e.clientX - c0.x, dy = e.clientY - c0.y, l = Math.hypot(dx, dy);
    if (l > RAD * 1.6) { c0.x += dx * (1 - RAD * 1.6 / l); c0.y += dy * (1 - RAD * 1.6 / l); J.style.left = (c0.x - 60) + 'px'; J.style.top = (c0.y - 60) + 'px'; dx = e.clientX - c0.x; dy = e.clientY - c0.y; l = Math.hypot(dx, dy); } /* the base follows the thumb */
    const kl = Math.min(l, RAD); knob.style.transform = `translate(${l ? dx / l * kl : 0}px,${l ? dy / l * kl : 0}px)`;
    let m = clamp(l / RAD, 0, 1); m = m < 0.12 ? 0 : Math.pow((m - 0.12) / 0.88, 1.25); /* dead zone and a soft response curve */
    joy.x = l ? dx / l * m : 0; joy.y = l ? dy / l * m : 0; joy.run = l > RAD * 1.15;
    J.classList.toggle('run', joy.run);
  };
  LZ.addEventListener('pointermove', jmove);
  const jend = e => { if (e.pointerId !== jid) return; jid = null; joy.x = joy.y = 0; joy.run = false; home(); };
  LZ.addEventListener('pointerup', jend); LZ.addEventListener('pointercancel', jend);
  let lp = null;
  RZ.addEventListener('pointerdown', e => { if (lp || !S.playing || S.modal) return; e.preventDefault(); lp = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { RZ.setPointerCapture(e.pointerId); } catch (_) {} });
  RZ.addEventListener('pointermove', e => { if (!lp || e.pointerId !== lp.id) return; const dx = e.clientX - lp.x, dy = e.clientY - lp.y; lp.x = e.clientX; lp.y = e.clientY; look(dx * 1.25, dy * 1.05); });
  const lend = e => { if (lp && e.pointerId === lp.id) lp = null; };
  RZ.addEventListener('pointerup', lend); RZ.addEventListener('pointercancel', lend);
  $('#act').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (navigator.vibrate) navigator.vibrate(12); interact(); });
  document.addEventListener('gesturestart', e => e.preventDefault()); /* no pinch zoom of the page on iOS */
}

/* ---------- menu / HUD buttons ---------- */
function setView(v) {
  S.view = v; SET.view = v; saveSet(); $('#bViewT').textContent = v === 'fp' ? 'First person' : 'Third person';
  $('#cross').classList.toggle('hide', v !== 'fp' || !SET.cross); if (avatar) avatar.visible = v === 'tp'; if (feet) feet.visible = v === 'tp';
  $$('#pickView button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  if (v === 'tp') P.tpPitch = 0.14; applyFov();
}
function applyFov() { cam.fov = S.view === 'fp' ? SET.fov : SET.fov - 10; cam.updateProjectionMatrix(); }
function applySettings() {
  R.setPixelRatio(prFor()); resize(); applyFov();
  $('#mini').classList.toggle('hide', !SET.mini); $('#goalsBtn').classList.toggle('hide', !SET.goals); if (!SET.goals) $('#obj').classList.add('min');
  $('#cross').classList.toggle('hide', S.view !== 'fp' || !SET.cross);
  markers.forEach(m => { m.sp.visible = SET.labels; });
  if (!SET.names) $('#look').classList.remove('on');
  if (!SET.fade) $('#hud').classList.remove('fade');
  if (window.World) World.apply();
}
function toggleGoals() { if (SET.goals) $('#obj').classList.toggle('min'); }
function toggleView() { setView(S.view === 'fp' ? 'tp' : 'fp'); }
$$('#pickView button').forEach(b => b.onclick = () => setView(b.dataset.v));
$('#bView').onclick = toggleView; $('#bMap').onclick = () => { if (!SET.mini) { SET.mini = true; saveSet(); applySettings(); } $('#mini').classList.toggle('big'); };
$('#goalsBtn').onclick = toggleGoals; $('#bSelfie').onclick = () => S.selfie ? stopSelfie() : startSelfie(); $('#bSet').onclick = () => openPause(); $('#bAvatar').onclick = () => openAvatar();
$('#mAvatar').onclick = () => openAvatar();

/* ---------- pause menu with settings ---------- */
function openPause(tab) {
  if (!S.playing || S.modal) return;
  S.paused = true; S.modal = true; for (const k in keys) keys[k] = 0; joy.x = joy.y = 0; unlock();
  if (tab) pauseTab(tab); renderPause(); $('#pause').classList.remove('hide'); updateHint();
}
function closePause(relock) { S.paused = false; S.modal = false; $('#pause').classList.add('hide'); if (relock) requestLock(); updateHint(); }
function pauseTab(t) { $$('#pTabs button').forEach(b => b.classList.toggle('on', b.dataset.p === t)); $$('#pause .pg').forEach(g => g.classList.toggle('on', g.id === 'pg-' + t)); }
function renderPause() {
  $$('#pause .seg').forEach(sg => { const k = sg.dataset.set; $$('button', sg).forEach(b => b.classList.toggle('on', String(SET[k]) === b.dataset.v)); });
  $('#sFov').value = SET.fov; $('#vFov').textContent = SET.fov + '°'; $('#sSens').value = SET.sens; $('#vSens').textContent = (+SET.sens).toFixed(2) + '×';
  $('#sInv').checked = SET.inv; $('#sMini').checked = SET.mini; $('#sGoals').checked = SET.goals; $('#sLabels').checked = SET.labels; $('#sNames').checked = SET.names; $('#sCross').checked = SET.cross; $('#sFade').checked = SET.fade;
  renderObjectives(); renderBadges();
}
$('#pTabs').onclick = e => { const b = e.target.closest('button'); if (b) pauseTab(b.dataset.p); };
$('#pResume').onclick = () => closePause(true);
$('#pAvatar').onclick = () => { closePause(false); openAvatar(true); };
$$('#pause .seg').forEach(sg => sg.onclick = e => {
  const b = e.target.closest('button'); if (!b) return; const k = sg.dataset.set;
  if (k === 'view') setView(b.dataset.v); else { SET[k] = k === 'shoulder' ? +b.dataset.v : b.dataset.v; saveSet(); applySettings(); }
  renderPause();
});
$('#sFov').oninput = e => { SET.fov = +e.target.value; $('#vFov').textContent = SET.fov + '°'; saveSet(); applyFov(); };
$('#sSens').oninput = e => { SET.sens = +e.target.value; $('#vSens').textContent = SET.sens.toFixed(2) + '×'; saveSet(); };
[['sInv', 'inv'], ['sMini', 'mini'], ['sGoals', 'goals'], ['sLabels', 'labels'], ['sNames', 'names'], ['sCross', 'cross'], ['sFade', 'fade']].forEach(([id, k]) => { $('#' + id).onchange = e => { SET[k] = e.target.checked; saveSet(); applySettings(); }; });
$('#pReset').onclick = () => { if (!confirm('Reset all goals, badges and your best stars?')) return; SAVE = { visited: [], seen: [], stars: 0, mini: {} }; persist(); S.zone = undefined; renderPause(); promptTick(); };
$('#pause').addEventListener('click', e => { if (e.target.id === 'pause') closePause(true); });

/* ---------- avatar customiser ---------- */
function openAvatar(backToPause) {
  if (!window.Avatar || Avatar.stub) return;
  const wasPlaying = S.playing; if (wasPlaying) { S.modal = true; for (const k in keys) keys[k] = 0; unlock(); updateHint(); }
  Avatar.openCustomiser(AV, res => {
    if (res) { AV = res; if (S.ready) buildAvatar(); toast('Look saved', 'Switch to third person (V) to see your visitor.'); }
    S.modal = false; if (wasPlaying && backToPause) openPause(); updateHint();
  });
}
/* the simulator is always played in landscape: fullscreen + orientation lock where supported, otherwise a rotate prompt */
async function landscape() {
  if (!TOUCH) return;
  const el = document.documentElement;
  try { if (!document.fullscreenElement && !document.webkitFullscreenElement) { const f = el.requestFullscreen || el.webkitRequestFullscreen; if (f) await f.call(el, { navigationUI: 'hide' }); } } catch (e) {}
  try { if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); } catch (e) {}
}
$('#rotBtn').onclick = landscape;
addEventListener('pagehide', () => { try { if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock(); } catch (e) {} });
$('#go').onclick = () => {
  document.body.classList.add('playing'); landscape();
  $('#menu').classList.add('hide'); $('#hud').classList.remove('hide'); S.playing = true; setView(S.view); applySettings();
  requestLock();
  toast('Welcome, visitor', 'Walk up to a glowing ring and press E. Esc opens settings.'); updateHint();
};
$('#cardX').onclick = closeCard; $('#prompt').onclick = interact;
function updateHint() { $('#lockhint').classList.toggle('hide', !S.playing || TOUCH || S.locked || S.modal); }

/* ---------- toast ---------- */
let toastT = 0;
function toast(t, s, ms) { const el = $('#toast'); $('b', el).textContent = t; $('span', el).textContent = s || ''; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), ms || 3000); }

/* ---------- stations ---------- */
function nearest() {
  let best = null, bd = 1e9;
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
  STATIONS.forEach(st => {
    const d = Math.min(Math.hypot(P.x - st.x, P.z - st.z), Math.hypot(P.x - st.hx, P.z - st.hz) - 0.4); if (d > 2.0 || !inView(st.hx, st.hz)) return;
    const dx = st.hx - P.x, dz = st.hz - P.z, L = Math.hypot(dx, dz) || 1, face = (fx * dx + fz * dz) / L, score = d + 1.4 * (1 - face);
    if (score < bd) { bd = score; best = st; st._d = d; }
  });
  return best;
}
/* what E (or the round button) does right now, in priority order */
function choice() {
  if (S.selfie) return null; if (S.vr) return 'vr';
  if (S.card) return 'card'; if (S.drive) return 'drive'; if (S.seat) return 'seat';
  const sn = S.seatNear, pr = S.prop, st = S.near;
  if (pr && pr.hunt && (!sn || pr.d <= sn.d + 0.35)) return 'prop'; /* a lost Modulino next to a chair: picking it up wins */
  if (sn && sn.d < 0.6) return 'sit';
  if (pr && (!st || pr.d <= (st._d === undefined ? 9 : st._d))) return 'prop';
  if (st) return 'station'; if (sn) return 'sit'; return null;
}
function interact() {
  if (!S.playing || S.modal) return;
  const c = choice(); if (c) coach.used = true;
  if (c === 'card') { const g = S.card.game && !car3d; closeCard(); if (g) openGame(); return; }
  if (c === 'drive') return stopDrive();
  if (c === 'vr') return Interact.vrExit();
  if (c === 'seat') { if (S.seat.pc) openPC(); else standUp(); return; }
  if (c === 'sit') return sitDown(S.seatNear);
  if (c === 'prop') { S.prop.act(); promptTick(); return; }
  if (c !== 'station') return;
  if (S.near.game) { markSeen(S.near); if (car3d) openStation(S.near); else openGame(); return; }
  openStation(S.near);
}
function markSeen(st) { if (!SAVE.seen.includes(st.id)) { SAVE.seen.push(st.id); persist(); renderObjectives(); if (SAVE.seen.length === STATIONS.length) toast('All stations inspected', 'You have seen every feature of the lab.'); } }
function openStation(st) {
  S.card = st; $('#cardImg').src = st.img; $('#cardK').textContent = 'Station ' + st.n + ' of ' + STATIONS.length;
  $('#cardT').textContent = st.t; $('#cardD').textContent = st.d; $('#cardGo').classList.toggle('hide', !st.game && !st.mini && st.id !== 'ai');
  if (st.game || st.mini) $('#cardGo').textContent = st.game ? 'Open the workbench' : 'Play ' + MINI_NAME[st.mini];
  if (st.id === 'ai') $('#cardGo').textContent = 'Compare the AI computers';
  $('#cardDrive').classList.toggle('hide', !(st.game && car3d));
  $('#card').classList.add('on');
  markSeen(st); promptTick();
  if (S.locked) { S.noPause = true; unlock(); } /* free the cursor so the card can be clicked; Esc or E closes it */
}
function closeCard() { S.card = null; $('#card').classList.remove('on'); promptTick(); }
$('#cardDrive').onclick = e => { e.stopPropagation(); startDrive(); };
$('#cardGo').onclick = e => { e.stopPropagation(); const c = S.card; closeCard(); if (c && c.id === 'ai') openSpecs('pc'); else if (c && c.mini) openMini(c.mini); else openGame(); };
$('#cardX').addEventListener('pointerdown', e => e.stopPropagation());
function openGame() {
  if (!window.CarGame) return; S.modal = true; for (const k in keys) keys[k] = 0; unlock(); updateHint();
  window.CarGame.open({
    onClose() { S.modal = false; updateHint(); if (!TOUCH && dom.requestPointerLock) { /* user clicks to relock */ } },
    onResult(res) {
      if (res.stars > SAVE.stars) { SAVE.stars = res.stars; persist(); }
      if (window.World) World.event('car', res.stars);
      showCar3D(res.color); renderObjectives(); renderBadges();
    }
  });
}

/* ---------- lab challenges and the computer desktop (play-mini.js) ---------- */
function freeze() { S.modal = true; for (const k in keys) keys[k] = 0; joy.x = joy.y = 0; unlock(); updateHint(); }
function miniResult(id, stars) { if (stars > (SAVE.mini[id] || 0)) { SAVE.mini[id] = stars; persist(); } renderObjectives(); renderBadges(); }
function openMini(id, back) {
  if (!window.MiniGames) return; freeze();
  MiniGames.open(id, { onResult: stars => miniResult(id, stars), onClose() { if (back) back(); else { S.modal = false; updateHint(); } } });
}
function openPC() {
  if (!window.LabOS) return; freeze();
  LabOS.open({
    machine: S.seat && S.seat.machine,
    best: () => ({ wire: SAVE.mini.wire || 0, ai: SAVE.mini.ai || 0, car: SAVE.stars || 0, race: SAVE.mini.race || 0 }),
    onApp(id, back) { if (id === 'race') { if (window.Fun) Fun.race({ onResult: st => gameResult('race', st), onClose: back }); return; } if (id === 'about') { if (window.Fun) Fun.specs(MACHINE_ID[S.seat && S.seat.machine] || 'pc', { onClose: back }); return; } if (id === 'car') { window.CarGame && CarGame.open({ onClose: back, onResult(res) { if (res.stars > SAVE.stars) { SAVE.stars = res.stars; persist(); } showCar3D(res.color); renderObjectives(); renderBadges(); } }); } else MiniGames.open(id, { onResult: stars => miniResult(id, stars), onClose: back }); },
    onClose() { S.modal = false; updateHint(); promptTick(); }
  });
}

/* ---------- objectives & badges ---------- */
function renderObjectives() {
  const v = SAVE.visited.length, s = SAVE.seen.length, N = STATIONS.length;
  const goals = [
    ['Visit all four spaces', v + ' of 4 visited', v >= 4], ['Inspect every station', s + ' of ' + N + ' inspected', s >= N],
    ['Build and road-test a smart car', 'At the Smart Car Workbench', SAVE.stars >= 1], ['Earn three stars on the test run', 'Best: ' + SAVE.stars + ' of 3', SAVE.stars >= 3],
    ['Complete both lab challenges', 'Wire It Up ' + (SAVE.mini.wire || 0) + '★ · Edge AI Trainer ' + (SAVE.mini.ai || 0) + '★', SAVE.mini.wire >= 1 && SAVE.mini.ai >= 1],
    ['Play the room games', ['race', 'quiz', 'tap'].filter(k => SAVE.mini[k] >= 1).length + ' of 3: Model Match, Edge AI Quiz, Sensor Tap', ['race', 'quiz', 'tap'].every(k => SAVE.mini[k] >= 1)],
    ['Find the lost Modulinos', (SAVE.hunt || []).length + ' of ' + HUNT.length + ' found', (SAVE.hunt || []).length >= HUNT.length],
    ['Make something', 'Collect a 3D print from the printers', !!SAVE.made && ((SAVE.prints || []).length > 0 || SAVE.tags > 0)]
  ].concat(window.Interact && Interact.goals ? Interact.goals() : []);
  const html = goals.map(g => `<li class="${g[2] ? 'done' : ''}"><i>${g[2] ? '✓' : ''}</i><div>${g[0]}<small>${g[1]}</small></div></li>`).join('');
  $('#objL').innerHTML = html; $('#pGoals').innerHTML = html;
  $('#objN').textContent = goals.filter(g => g[2]).length + '/' + goals.length;
  if (window.Interact && Interact.refresh) Interact.refresh();
}
function renderBadges() {
  const b = [];
  if (SAVE.visited.length >= 4 && SAVE.seen.length >= STATIONS.length) b.push('Lab Explorer');
  if (SAVE.stars >= 1) b.push('Smart Car Engineer' + (SAVE.stars >= 3 ? ' ★★★' : ''));
  if (SAVE.mini.wire >= 1) b.push('Circuit Maker' + (SAVE.mini.wire >= 3 ? ' ★★★' : ''));
  if (SAVE.mini.ai >= 1) b.push('Edge AI Trainer' + (SAVE.mini.ai >= 3 ? ' ★★★' : ''));
  if (SAVE.mini.race >= 1) b.push('Compute Matchmaker' + (SAVE.mini.race >= 3 ? ' ★★★' : ''));
  if (SAVE.mini.quiz >= 1) b.push('Quiz Champion' + (SAVE.mini.quiz >= 3 ? ' ★★★' : ''));
  if (SAVE.mini.tap >= 1) b.push('Fast Fingers' + (SAVE.mini.tap >= 3 ? ' ★★★' : ''));
  if ((SAVE.hunt || []).length >= HUNT.length) b.push('Parts Hunter');
  if ((SAVE.prints || []).length || SAVE.tags) b.push('Maker');
  if (SAVE.mini.coffee) b.push('Coffee Break');
  if (window.Interact && Interact.badges) b.push(...Interact.badges());
  $('#badges').innerHTML = b.map(t => `<span class="chip" style="display:inline-flex;align-items:center;gap:8px;padding:0 14px"><i style="width:8px;height:8px;border-radius:50%;background:var(--amber)"></i>${t}</span>`).join('');
}

/* ---------- minimap ---------- */
const mcv = $('#miniCv'), mx = mcv.getContext('2d');
const MB = { x0: -14.5, x1: 14, z0: -11.5, z1: 11 };
function drawMini() {
  if (window.World && World.drawMini(mx, mcv, $('#mini').classList.contains('big'))) return; /* radar minimap with GPS (play-world.js) */
  const W = mcv.width, H = mcv.height, sx = W / (MB.x1 - MB.x0), sz = H / (MB.z1 - MB.z0), s = Math.min(sx, sz), ox = (W - (MB.x1 - MB.x0) * s) / 2, oz = (H - (MB.z1 - MB.z0) * s) / 2;
  const X = x => ox + (x - MB.x0) * s, Z = z => oz + (z - MB.z0) * s;
  mx.clearRect(0, 0, W, H);
  for (const k in ZPOLY) { mx.beginPath(); ZPOLY[k].forEach(([x, z], i) => i ? mx.lineTo(X(x), Z(z)) : mx.moveTo(X(x), Z(z))); mx.closePath(); mx.fillStyle = ZCOL[k] + '40'; mx.fill(); mx.strokeStyle = ZCOL[k]; mx.lineWidth = 2; mx.stroke(); }
  if (occCanvas) mx.drawImage(occCanvas, X(GX0), Z(GZ0), GW * GC * s, GH * GC * s);
  STATIONS.forEach(st => { mx.beginPath(); mx.arc(X(st.x), Z(st.z), 7, 0, 7); mx.fillStyle = SAVE.seen.includes(st.id) ? '#3DDC84' : (st.game || st.mini ? '#F2A93B' : '#19A7AC'); mx.fill(); mx.strokeStyle = '#fff'; mx.lineWidth = 2; mx.stroke(); });
  const px = X(P.x), pz = Z(P.z); mx.save(); mx.translate(px, pz); mx.rotate(-P.yaw); mx.beginPath(); mx.moveTo(0, -13); mx.lineTo(9, 9); mx.lineTo(0, 4); mx.lineTo(-9, 9); mx.closePath(); mx.fillStyle = '#fff'; mx.fill(); mx.strokeStyle = '#0B1640'; mx.lineWidth = 3; mx.stroke(); mx.restore();
}

/* ---------- main loop ---------- */
let last = performance.now(), tMini = 0, tLook = 0, tZone = 0;
function step(dt) {
  let fx = 0, fz = 0;
  if (S.cine) { P.vx = P.vz = 0; P.moving = false; return; } /* a cutscene is playing */
  if (!S.modal && S.playing) {
    fz = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - joy.y; fx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + joy.x;
    if (keys.ArrowLeft) P.yaw += 1.8 * dt; if (keys.ArrowRight) P.yaw -= 1.8 * dt;
  }
  if (S.drive) { driveStep(fx, fz, dt); P.vx = P.vz = 0; P.moving = false; return; }
  if (S.vr) { window.Interact && Interact.vrStep(fx, fz, dt, keys.ShiftLeft || keys.ShiftRight || joy.run); P.vx = P.vz = 0; P.moving = false; return; }
  if (S.selfie) { P.vx = P.vz = 0; P.moving = false; if (S.seat) S.sitK = Math.min(1, S.sitK + dt * 3.5); return; }
  if (S.seat) { /* seated: any push on the stick or keys stands the visitor up */
    S.sitMoveT = Math.hypot(fx, fz) > 0.35 ? S.sitMoveT + dt : 0;
    if (S.sitMoveT > 0.12) standUp(); else { P.vx = P.vz = 0; P.moving = false; S.sitK = Math.min(1, S.sitK + dt * 3.5); return; }
  }
  S.sitK = Math.max(0, S.sitK - dt * 5);
  const L = Math.hypot(fx, fz); if (L > 1) { fx /= L; fz /= L; }
  const sp = keys.ShiftLeft || keys.ShiftRight || joy.run ? 3.4 : 2.0;
  const sy = Math.sin(P.yaw), cy = Math.cos(P.yaw);
  const tvx = (-sy * fz + cy * fx) * sp, tvz = (-cy * fz - sy * fx) * sp;
  const a = 1 - Math.exp(-12 * dt); P.vx = lerp(P.vx, tvx, a); P.vz = lerp(P.vz, tvz, a);
  const nx = P.x + P.vx * dt, nz = P.z + P.vz * dt;
  if (!hits(nx, P.z)) P.x = nx; else P.vx = 0; if (!hits(P.x, nz)) P.z = nz; else P.vz = 0; /* people in the lab step aside (play-npc.js) */
  const spd = Math.hypot(P.vx, P.vz); P.moving = spd > 0.2; if (P.moving) P.walkT += dt * (4 + spd * 1.8);
  if (S.view === 'tp' && P.moving) { const target = Math.atan2(-P.vx, -P.vz); let d = target - P.face; d = Math.atan2(Math.sin(d), Math.cos(d)); P.face += d * (1 - Math.exp(-12 * dt)); }
  else if (S.view === 'fp') P.face = P.yaw;
}
/* where the body is: on the seat (hips slightly back) or standing */
const seatPos = () => { const s = S.seat, k = S.sitK, bx = Math.sin(s.face) * 0.06, bz = Math.cos(s.face) * 0.06; return { x: lerp(S.standFrom.x, s.x + bx, k), z: lerp(S.standFrom.z, s.z + bz, k) }; };
function place(dt, now) {
  const sp = S.seat ? seatPos() : { x: P.x, z: P.z }, eyeY = lerp(1.62, 1.2, S.sitK);
  if (S.drive || S.selfie) {
    const face = S.seat ? S.seat.face : P.face; avatar.visible = true; feet.visible = true;
    avatar.position.set(sp.x, 0, sp.z); avatar.rotation.y = face; Avatar.animate(avatar, dt, 0, now / 1000);
    if (S.seat && Avatar.sit) Avatar.sit(avatar, S.sitK, S.seat.pc, S.seat.y);
    if (SF.wave > 0 && Avatar.wave) { SF.wave -= dt; Avatar.wave(avatar, Math.min(1, SF.wave * 2, (2.6 - SF.wave) * 3), now / 1000); }
    if (window.Life) Life.visitorPose(avatar, dt, now);
    feet.userData.update(avatar, sp.x, sp.z, face);
    if (S.drive) {
      const d = S.drive, bx = -Math.cos(d.r), bz = Math.sin(d.r); let t = 1.5;
      for (let k = 0.1; k <= 1.5; k += 0.08) if (camHit(d.x + bx * k, d.z + bz * k)) { t = Math.max(0.35, k - 0.15); break; }
      cam.position.set(d.x + bx * t, 1.2, d.z + bz * t); cam.lookAt(d.x - bx * 0.9, 0.1, d.z - bz * 0.9); /* above table height, so tables never cut across the view */
      /* the visitor stays where they stood: if the chase camera comes close or the visitor stands between camera and car, hide them */
      { const cx = cam.position.x, cz = cam.position.z, vx = sp.x - cx, vz = sp.z - cz, lx = d.x - cx, lz = d.z - cz, L = Math.hypot(lx, lz) || 1, along = (vx * lx + vz * lz) / L, off = Math.abs(vx * lz - vz * lx) / L;
        const block = Math.hypot(vx, vz) < 0.9 || (along > -0.2 && Math.hypot(vx, vz) < 1.8) || (along > 0 && along < L + 0.6 && off < 0.45); avatar.visible = !block; feet.visible = !block; }
    } else {
      const a = face + SF.yaw, hy = (S.seat ? 1.1 : 1.45) + (SF.close ? 0.13 : 0), cp = Math.cos(SF.pitch); let t = SF.dist;
      for (let k = 0.3; k <= SF.dist; k += 0.08) if (camHit(sp.x - Math.sin(a) * k * cp, sp.z - Math.cos(a) * k * cp)) { t = Math.max(0.5, k - 0.15); break; }
      cam.position.set(sp.x - Math.sin(a) * t * cp, hy + Math.sin(SF.pitch) * t, sp.z - Math.cos(a) * t * cp); cam.lookAt(sp.x, hy - 0.05, sp.z);
    }
    return;
  }
  if (S.view === 'fp') {
    cam.position.set(sp.x, eyeY + (P.moving ? Math.sin(P.walkT * 2) * 0.018 : 0), sp.z); cam.rotation.set(P.pitch, P.yaw, 0);
  } else {
    /* third-person camera. Normally over the right shoulder, behind and a little above. In a tight spot it looks for the best free view:
       the other shoulder, a higher angle looking down, or a small swing to the side, and eases there, so it never presses into a wall */
    const hy = lerp(1.5, 1.15, S.sitK), e = P.tpPitch, sh = SET.shoulder ? 0.42 : 0;
    const shoulder = (yaw, side) => { const cx = Math.cos(yaw), cz = -Math.sin(yaw); let k = 0; while (k < sh && !camHit(sp.x + cx * side * (k + 0.06), sp.z + cz * side * (k + 0.06), hy)) k += 0.06; const o = Math.min(sh, k) * side; return [sp.x + cx * o, sp.z + cz * o]; };
    const wallAt = (x, z) => camWall[Math.floor((z - GZ0) / GC) * GW + Math.floor((x - GX0) / GC)] === 1;
    camThroughDoor = camDoor[Math.floor((sp.z - GZ0) / GC) * GW + Math.floor((sp.x - GX0) / GC)] === 1;
    const under = camHit(sp.x, sp.z, hy); /* standing under a wall shelf: only walls count until the camera is clear of it */
    const reach = (yaw, side, el) => { const h = shoulder(yaw, side), bx = Math.sin(yaw), bz = Math.cos(yaw); let clear = !under; for (let d = 0.08; d <= 3.0; d += 0.08) { const x = h[0] + bx * Math.cos(el) * d, y = hy + Math.sin(el) * d, z = h[1] + bz * Math.cos(el) * d; if (!clear && !camHit(x, z, y)) clear = true; if (y < 0.15 || y > 2.02 || (clear ? camHit(x, z, y) : wallAt(x, z))) return Math.max(0, d - 0.16); } return 2.5; }; /* stays under the 2.09 m LED soffits */
    let W = { side: 1, yo: 0, el: e }, wt = reach(P.yaw, 1, e), best = Math.min(wt, 2.7);
    if (wt < 1.9) for (const side of [1, -1]) for (const yo of [0, 0.35, -0.35, 0.7, -0.7]) for (let k = 0; k <= 4; k++) {
      const el = Math.min(0.9, e + k * 0.16), r = reach(P.yaw + yo, side, el), sc = Math.min(r, 2.7) - Math.abs(yo) * 0.6 - k * 0.12 - (side < 0 ? 0.1 : 0);
      if (sc > best + 0.05) { W = { side, yo, el }; wt = r; best = sc; }
    }
    const C = S.cam3 || (S.cam3 = { side: W.side, yo: W.yo, el: W.el, t: wt }), q = Math.min(1, dt * 5);
    C.side += (W.side - C.side) * q; C.yo += (W.yo - C.yo) * q; C.el += (W.el - C.el) * q;
    const cy = P.yaw + C.yo, el = Math.max(e, C.el), h = shoulder(cy, C.side), t0 = reach(cy, C.side, el);
    C.t = Math.min(t0, C.t + dt * 2.5); const t = C.t; /* pull in at once, ease back out */
    const bx = Math.sin(cy), bz = Math.cos(cy);
    cam.position.set(h[0] + bx * Math.cos(el) * t, hy + Math.sin(el) * t, h[1] + bz * Math.cos(el) * t); if (wallAt(cam.position.x, cam.position.z)) cam.position.set(sp.x, 1.55, sp.z);
    camThroughDoor = true;
    cam.rotation.set(-el * 0.94 + 0.02, cy, 0); /* by angle, so it stays steady when a wall pushes it close */
    const face = S.seat ? S.seat.face : P.face; avatar.position.set(sp.x, 0, sp.z); avatar.rotation.y = face;
    Avatar.animate(avatar, dt, Math.hypot(P.vx, P.vz), now / 1000);
    if (S.seat && Avatar.sit) Avatar.sit(avatar, S.sitK, S.seat.pc, S.seat.y);
    if (window.Life) Life.visitorPose(avatar, dt, now);
    const dh = Math.hypot(cam.position.x - sp.x, cam.position.z - sp.z, cam.position.y - hy); feet.userData.update(avatar, sp.x, sp.z, face); feet.visible = dh > 0.55;
    avatar.visible = dh > 0.55; /* camera squeezed against a wall: hide the avatar instead of filling the screen with it */
  }
}
function loop(now) {
  requestAnimationFrame(loop);
  const real = Math.min(1.5, (now - last) / 1000), dt = Math.min(0.05, real); last = now;
  if (S.playing) step(dt);
  if (S.ready) place(dt, now);
  if (S.ready && window.World) World.camera(dt, now); /* cutscenes take over the camera */
  if (S.playing && !S.modal && SET.fade) { if (P.moving) { S.movingFor += real; S.idleFor = 0; } else { S.idleFor += real; S.movingFor = 0; } const h = $('#hud'); if (S.movingFor > 0.8) h.classList.add('fade'); else if (S.idleFor > 0.6) h.classList.remove('fade'); }
  const pulse = 0.55 + Math.sin(now / 350) * 0.3; markers.forEach(m => { m.ring.material.opacity = pulse; m.ring.scale.setScalar(1 + Math.sin(now / 350) * 0.05); const d = Math.hypot(P.x - m.st.x, P.z - m.st.z); m.dc = cam.position.distanceTo(m.sp.position); m.o = clamp((d - 1.2) / 1.5, 0, 1) * clamp((7.5 - d) / 2, 0, 1) * clamp((m.dc - 2.4) / 1.2, 0, 1); });
  declutter(dt);
  Slides.tick(now); if (S.ready) { petalTick(dt); printTick(dt); lightTick(dt); doorTick(dt); huntTick(now); coachTick(real); if (window.NPC) NPC.tick(dt, now); if (window.Life) Life.tick(dt, now); if (window.Interact) Interact.tick(dt, now); if (window.World) World.tick(dt, now); }
  markers.forEach(m => { m.ring.visible = !S.selfie; m.sp.visible = SET.labels && !S.selfie; }); /* photos without the game markers */
  if (car3d && !S.carParked) { const a = now / 1600; car3d.position.set(carSpot.x + Math.cos(a) * carSpot.r, 0.01, carSpot.z + Math.sin(a) * carSpot.r); car3d.rotation.y = -a - Math.PI / 2; }
  if (S.modal && S.frozen && !(S.paused && now - (S.lastR || 0) > 120)) return;
  S.lastR = now; /* a full-screen menu covers the view: keep the last frame, save battery */
  if (S.playing && !S.modal) {
    if (now - tZone > 200) { tZone = now; zoneTick(); const busy = S.seat || S.drive || S.selfie; S.near = busy ? null : nearest(); S.seatNear = busy ? null : nearSeat(); S.prop = busy ? null : nearProp(); promptTick(); }
    if (now - tLook > 140) { tLook = now; lookTick(); }
    if (now - tMini > 90) { tMini = now; drawMini(); }
  }
  if (window.World && !S.vr) World.beforeRender(); /* floor reflection pass */
  if (!(S.vr && window.Interact && Interact.renderVR(R, dt))) R.render(scene, cam);
  S.frozen = S.modal;
  if (SET.quality === 'auto' && S.playing && !S.modal) {
    AUTO.acc += dt; AUTO.n++;
    if (AUTO.n >= 90) { const ms = AUTO.acc / AUTO.n * 1000; AUTO.acc = 0; AUTO.n = 0; if (ms > 26 && AUTO.pr > 0.6) { AUTO.pr = Math.max(0.6, +(AUTO.pr - 0.15).toFixed(2)); R.setPixelRatio(AUTO.pr); resize(); } }
  }
}
function zoneTick() {
  const z = zoneAt(P.x, P.z) || 'out'; if (z === S.zone) return; S.zone = z;
  const el = $('#zone'); $('i', el).style.background = ZCOL[z] || '#9FDDE0'; $('#zname').textContent = ZNAME[z] || 'Corridor';
  if (ZNAME[z]) {
    const info = LAB.ZONES.find(q => q.k === z);
    if (!SAVE.visited.includes(z)) { SAVE.visited.push(z); persist(); renderObjectives(); toast(info ? info.n : ZNAME[z], info ? info.d : '', 3600); if (SAVE.visited.length === 4) setTimeout(() => toast('All four spaces visited', 'You have walked the whole of Level 1.'), 3800); }
    else toast(info ? info.n : ZNAME[z], '', 1800);
  }
}
let promptKey = '';
function promptTick() {
  const el = $('#prompt'), act = $('#act'), c = choice(), K = `<kbd>${TOUCH ? 'Tap' : 'E'}</kbd>`;
  let btn = 'E', txt = '', small = '';
  if (c === 'card') btn = 'Close';
  else if (c === 'vr') { btn = 'Exit'; txt = 'Take off the headset'; small = TOUCH ? 'joystick to move' : 'W A S D to move'; }
  else if (c === 'drive') { btn = 'Stop'; txt = 'Stop driving'; small = TOUCH ? 'joystick to drive' : 'W A S D to drive'; }
  else if (c === 'seat') { btn = S.seat.pc ? 'Use' : 'Stand'; txt = S.seat.pc ? 'Use the computer' : 'Stand up'; small = S.seat.pc ? 'move to stand' : ''; }
  else if (c === 'sit') { btn = 'Sit'; txt = S.seatNear.pc ? 'Sit at the computer' : 'Sit down'; }
  else if (c === 'prop') { btn = S.prop.btn || 'Use'; txt = S.prop.label(); }
  else if (c === 'station') { const st = S.near; btn = st.game ? 'Build' : 'Look'; txt = st.game ? (car3d ? 'Workbench or drive your car' : 'Open the Smart Car Workbench') : 'Inspect: ' + st.t; small = SAVE.seen.includes(st.id) ? 'seen' : ''; }
  const key = c + btn + txt + small; if (key === promptKey) return; promptKey = key;
  act.classList.toggle('on', !!c); act.innerHTML = btn;
  if (!txt) { el.classList.remove('on'); return; }
  el.innerHTML = `${K}<span>${txt}</span>${small ? `<small>${small}</small>` : ''}`; el.classList.add('on');
}
function lookTick() {
  const el = $('#look'); if (S.view !== 'fp' || S.card || !SET.names) { el.classList.remove('on'); return; }
  ray.setFromCamera({ x: 0, y: 0 }, cam); const h = ray.intersectObjects(pickMeshes, false)[0];
  if (h && h.distance < 6 && TYPE_NAME[h.object.userData.type]) { el.textContent = TYPE_NAME[h.object.userData.type]; el.classList.add('on'); } else el.classList.remove('on');
}

/* everything play-interact.js needs from the world */
const API = { T, scene, cam, R, P, S, SET, get SAVE() { return SAVE; }, persist, TOUCH, PROPS, SEATS, STATIONS, MONITORS, keys, joy, toast, freeze, unfreeze, promptTick, renderObjectives, renderBadges, topAt, freeSpot, hits, inView, zoneAt, ZNAME,
  get avatar() { return avatar; }, get LabLook() { return window.LabLook; }, get occCanvas() { return occCanvas; }, MB, ZPOLY, ZCOL, FLOORS, saveSet, drawMini,
  walkable: (x, z) => { if (x < -13.2 || x > 13.2 || z < -10.9 || z > 10.3) return false; const k = Math.floor((z - GZ0) / GC) * GW + Math.floor((x - GX0) / GC); return blocked[k] !== 1 && blockedPet[k] !== 1; }, lowPower: () => SET.quality === 'auto' && AUTO.pr < 0.95, DOORWAYS, toggleDoor, Slides, blocked, GX0, GZ0, GC, GW, GH, HUNT, unlock, requestLock, updateHint, standUp, setView, startSelfie };
/* test hooks (read-only helpers for automated checks) */
if (/[?&]debug\b/.test(location.search)) window.__sim = { Slides, DOORS, DOORWAYS, toggleDoor, doorBlocked, topAt, HUNT, huntItems, coach, SAVE, openSpecs, nearest, inView, pickMeshes, occWall, blocked, camBlock, camWall, GW, GH, GX0, GZ0, GC, P, S, SET, STATIONS, SEATS, MONITORS, TOPS, chairPull, sitDown, standUp, PROPS, CLUSTERS, PRINT, interact, promptTick, nearSeat, nearProp, choice, startDrive, stopDrive, startSelfie, stopSelfie, showCar3D, petalTick, printTick, lightTick, get car3d() { return car3d; }, R, scene, cam, setView, hits, camHit, get avatar() { return avatar; }, frame(dt = 0.016) { step(dt); avatar.updateMatrixWorld(true); place(dt, performance.now()); R.render(scene, cam); } }; /* play.html?debug only */
})();

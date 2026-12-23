/*! Qualcomm × Arduino Innovation Lab website and simulator. Designed and built by Duy Nguyen (Daniel), Industry Liaison Officer, Swinburne Vietnam, Ho Chi Minh City, 2026. */
/* Merges the static meshes of lab.json into one mesh per material, so the floor renders in a few dozen draw calls
   instead of about 3,000. Originals stay in the scene but hidden: raycasting (picking) still works on them.
   window.LabMerge.merge(root, keep) -> THREE.Group of merged meshes (world space). keep(mesh) = true leaves a mesh unmerged. */
(function () {
'use strict';
/* materials that look identical are merged together even when the exporter made separate copies */
function matKey(m) {
  const c = x => x && x.isColor ? x.getHexString() : '';
  return [m.type, c(m.color), c(m.emissive), m.emissiveIntensity, m.roughness, m.metalness, m.map ? m.map.uuid : '', m.emissiveMap ? m.emissiveMap.uuid : '', m.normalMap ? m.normalMap.uuid : '',
    m.transparent, m.opacity, m.side, m.alphaTest, m.vertexColors, m.depthWrite, m.polygonOffset, m.alphaMap ? m.alphaMap.uuid : '', m.flatShading].join('|');
}
/* clear acrylic (the showcase covers) lets the light through: no dark box shadows under it */
const NO_SHADOW = /^showcaseAcrylic/;
function merge(root, keep, parent) {
  const T = THREE; root.updateMatrixWorld(true);
  const inv = parent ? new T.Matrix4().copy(parent.matrixWorld).invert() : null, tmp = new T.Matrix4();
  const groups = new Map();
  root.traverse(o => {
    if (!o.isMesh || !o.visible || Array.isArray(o.material) || (keep && keep(o))) return;
    const g = o.geometry; if (!g || !g.attributes.position) return;
    if (g.morphAttributes && Object.keys(g.morphAttributes).length) return;
    const hasN = !!g.attributes.normal, hasUV = !!g.attributes.uv;
    const key = matKey(o.material) + '|' + hasN + hasUV;
    let G = groups.get(key); if (!G) groups.set(key, G = { mat: o.material, hasN, hasUV, list: [] });
    G.list.push(o);
  });
  const out = new T.Group(); out.name = 'lab-merged';
  const v = new T.Vector3(), nm = new T.Matrix3();
  groups.forEach(G => {
    if (G.list.length < 2) return;
    let vc = 0, ic = 0;
    G.list.forEach(o => { const g = o.geometry; vc += g.attributes.position.count; ic += g.index ? g.index.count : g.attributes.position.count; });
    const pos = new Float32Array(vc * 3), nor = G.hasN ? new Float32Array(vc * 3) : null, uv = G.hasUV ? new Float32Array(vc * 2) : null;
    const idx = vc > 65535 ? new Uint32Array(ic) : new Uint16Array(ic);
    let vo = 0, io = 0;
    G.list.forEach(o => {
      const g = o.geometry, m = inv ? tmp.multiplyMatrices(inv, o.matrixWorld) : o.matrixWorld, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
      nm.getNormalMatrix(m); const flip = m.determinant() < 0;
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(m); const k = (vo + i) * 3; pos[k] = v.x; pos[k + 1] = v.y; pos[k + 2] = v.z;
        if (nor) { v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); nor[k] = v.x; nor[k + 1] = v.y; nor[k + 2] = v.z; }
        if (uv) { uv[(vo + i) * 2] = U.getX(i); uv[(vo + i) * 2 + 1] = U.getY(i); }
      }
      const n = g.index ? g.index.count : P.count, get = g.index ? (i => g.index.getX(i)) : (i => i);
      for (let i = 0; i < n; i += 3) {
        const a = get(i) + vo, b = get(i + 1) + vo, c = get(i + 2) + vo;
        idx[io++] = a; if (flip) { idx[io++] = c; idx[io++] = b; } else { idx[io++] = b; idx[io++] = c; }
      }
      o.userData.mrg = [vo, P.count]; vo += P.count; o.visible = false;
    });
    const mg = new T.BufferGeometry();
    mg.setAttribute('position', new T.BufferAttribute(pos, 3)); if (nor) mg.setAttribute('normal', new T.BufferAttribute(nor, 3)); if (uv) mg.setAttribute('uv', new T.BufferAttribute(uv, 2));
    mg.setIndex(new T.BufferAttribute(idx, 1)); mg.computeBoundingSphere(); mg.computeBoundingBox();
    const mesh = new T.Mesh(mg, G.mat); G.list.forEach(o => { o.userData.mrgMesh = mesh; }); mesh.castShadow = !NO_SHADOW.test(G.mat.name || ''); mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.userData.merged = G.list.length;
    out.add(mesh);
  });
  if (parent) { out.children.slice().forEach(c => { c.matrixAutoUpdate = true; parent.add(c); }); }
  return out;
}
/* The floor model is served as three text parts (lab.1.json to lab.3.json) because CDNs such as Amplify and CloudFront
   only compress files under 10 MB: in one 13.6 MB file it would travel uncompressed. The parts download in parallel,
   are joined and parsed as one glTF. onProgress(0..1) counts real bytes received. Falls back to lab.json if parts are missing. */
const PARTS = ['lab.1.json', 'lab.2.json', 'lab.3.json'], RAW = 14419071;
/* the wall art sits flush with the wall, so frame and wall flicker into each other: lift it 3 cm into the room */
function fixScene(sc) {
  sc.updateMatrixWorld(true); const arts = [];
  sc.traverse(o => { if (/^it_62_/.test(o.name || '')) arts.push(o); });
  arts.forEach(g => {
    const bb = new THREE.Box3().setFromObject(g), sz = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3()); let face = null;
    g.traverse(m => { if (m.isMesh && m.material && m.material.map) face = new THREE.Box3().setFromObject(m).getCenter(new THREE.Vector3()); });
    if (!face) return;
    const n = sz.x < sz.z ? new THREE.Vector3(Math.sign(face.x - c.x) || 1, 0, 0) : new THREE.Vector3(0, 0, Math.sign(face.z - c.z) || 1);
    const P = g.parent, a = P.worldToLocal(c.clone()), b = P.worldToLocal(c.clone().addScaledVector(n, 0.03)); g.position.add(b.sub(a));
  });
  sc.updateMatrixWorld(true);
  if (window.LabFixes) LabFixes.apply(sc); /* architecture fixes (lab-fixes.js) */
  if (window.LabPCs) LabPCs.add(sc); /* the lab's AI computers (lab-pcs.js) */
  if (window.LabBuilt) LabBuilt.apply(sc); /* the lab as built, 23 Dec 2026 (lab-built.js) */
  return sc;
}
function load(onProgress) {
  const got = PARTS.map(() => 0), tick = () => onProgress && onProgress(Math.min(1, got.reduce((a, b) => a + b, 0) / RAW));
  const one = (url, i) => fetch(url).then(r => {
    if (!r.ok) throw new Error(url + ' ' + r.status);
    if (!r.body || !r.body.getReader) return r.text().then(t => { got[i] = t.length; tick(); return t; });
    const rd = r.body.getReader(), dec = new TextDecoder(); let s = '';
    const pump = () => rd.read().then(({ done, value }) => { if (done) { s += dec.decode(); return s; } got[i] += value.length; s += dec.decode(value, { stream: true }); tick(); return pump(); });
    return pump();
  });
  const parse = json => new Promise((res, rej) => new THREE.GLTFLoader().parse(json, '', g => res(g.scene), rej));
  return Promise.all(PARTS.map(one)).then(t => parse(t.join(''))).then(fixScene).catch(err => {
    console.warn('Model parts unavailable, falling back to lab.json', err);
    return new Promise((res, rej) => new THREE.GLTFLoader().load('lab.json', g => res(fixScene(g.scene)), e => { if (onProgress) onProgress(Math.min(1, e.loaded / RAW)); }, rej));
  });
}
/* petal tables: the corner chairs of neighbouring clusters face each other, so when both split they would collide.
   list: [{ u, c (rest centre, world), d (outward unit dir, world), g (cluster), chair }]. Shortens each chair's slide (u.userData.dir) until chairs stay 0.75 m apart. */
function spreadChairs(list, dist) {
  const ch = list.filter(a => a.chair), A = new THREE.Vector3(), B = new THREE.Vector3();
  ch.forEach(a => {
    let s = 1;
    ch.forEach(b => { if (b.g === a.g) return; while (s > 0.2 && A.copy(a.c).addScaledVector(a.d, dist * s).distanceTo(B.copy(b.c).addScaledVector(b.d, dist * s)) < 0.75) s -= 0.05; });
    a.u.userData.dir.multiplyScalar(s);
  });
}
/* moves already-merged meshes (a chair pulled out from its table): shifts their vertices inside the merged geometry */
function shift(list, dx, dy, dz) {
  const touched = new Set();
  list.forEach(o => { const m = o.userData.mrgMesh, r = o.userData.mrg; if (!m || !r) return; const a = m.geometry.attributes.position.array;
    for (let i = r[0]; i < r[0] + r[1]; i++) { a[i * 3] += dx; a[i * 3 + 1] += dy; a[i * 3 + 2] += dz; } touched.add(m); });
  touched.forEach(m => { m.geometry.attributes.position.needsUpdate = true; m.geometry.computeBoundingSphere(); m.geometry.computeBoundingBox(); });
}
window.LabMerge = { merge, mergeLocal: g => merge(g, null, g), load, spreadChairs, shift };
})();

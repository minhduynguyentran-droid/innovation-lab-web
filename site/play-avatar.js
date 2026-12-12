/*! Qualcomm × Arduino Innovation Lab website and simulator. Designed and built by Duy Nguyen (Daniel), Industry Liaison Officer, Swinburne Vietnam, Ho Chi Minh City, 2026. */
/* Innovation Lab Simulator: realistic visitor avatars and the customiser.
   People, clothing and motion capture come from the Microsoft Rocketbox library (MIT, see avatars/LICENSE.txt).
   Heads, tops and bottoms from different models are combined on one skeleton; fabric is recoloured in a canvas
   and skin is matched to the head. Accessories are fitted to the body surface by raycasting in the bind pose. */
(function () {
'use strict';
const T = THREE, DIR = 'avatars/';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lin = c => new T.Color(c).convertSRGBToLinear();

/* ---------- catalogue ---------- */
/* uv rectangles are fractions of the texture, y down. torso: never counts as legs. dye: fabric that can be recoloured. skin: arms and hands */
const mir = r => [r, [1 - r[2], r[1], 1 - r[0], r[3]]];
const SRC = {
  m10: { sex: 'm', torso: [[.32, 0, .68, 1]], dye: [[.32, 0, .68, .845], ...mir([0, .43, .3, .845])], skin: mir([0, .83, .28, 1]), legs: mir([0, 0, .31, .43]) },
  m09: { sex: 'm', print: [.40, .42, .64, .72], torso: [[.31, 0, .69, .9]], dye: [[.31, 0, .69, .9], ...mir([0, .42, .31, .59])], skin: mir([0, .56, .31, 1]), legs: mir([0, 0, .31, .42]) },
  m01: { sex: 'm', torso: [[.30, 0, .70, .92]], dye: [[.31, .02, .69, .87], ...mir([0, .425, .31, .625])], skin: mir([0, .58, .31, 1]), legs: mir([0, 0, .31, .26]), polo: 1 },
  m17: { sex: 'm', noHair: 1, torso: [[.31, 0, .69, 1]], dye: [], skin: mir([0, .82, .27, 1]), legs: mir([0, 0, .31, .42]) },
  f05: { sex: 'f', torso: [[0, .26, 1, .52], [.3, 0, .7, .95]], dye: [[0, .26, 1, .5], [.3, 0, .7, .78]], hue: 1, skin: mir([0, 0, .3, .28]), legs: mir([0, .57, .3, 1]) },
  f08: { sex: 'f', print: [.36, .47, .64, .66], torso: [[.33, 0, .67, .93]], dye: [[.33, 0, .67, .79]], skin: mir([0, 0, .34, .53]), legs: mir([0, .57, .31, 1]) },
  f12: { sex: 'f', torso: [[.28, 0, .72, 1]], dye: [], skin: [...mir([0, 0, .18, .28]), ...mir([0, .74, .32, 1])], legs: mir([0, .48, .3, .76]) },
  /* added 26 Nov 2026: twelve more Rocketbox people (regions read from each body texture) */
  m03: { sex: 'm', torso: [[.30, 0, .70, 1]], dye: [], skin: mir([0, .85, .30, 1]), legs: mir([0, 0, .31, .41]) },
  m04: { sex: 'm', torso: [[.30, 0, .70, 1]], dye: [[.31, .42, .69, .84], ...mir([0, .42, .30, .83])], skin: mir([0, .84, .30, 1]), legs: mir([0, 0, .31, .42]) },
  m08: { sex: 'm', torso: [[.31, 0, .69, 1]], dye: [[.32, 0, .68, .92], ...mir([0, .42, .31, .71])], skin: mir([0, .71, .31, 1]), legs: mir([0, 0, .31, .41]) },
  m12: { sex: 'm', noHair: 1, torso: [[.30, 0, .70, 1]], dye: [], skin: mir([0, .84, .30, 1]), legs: mir([0, 0, .31, .40]) },
  m16: { sex: 'm', noHair: 1, print: [.40, .50, .62, .82], torso: [[.31, 0, .69, 1]], dye: [[.32, 0, .68, .86], ...mir([0, .42, .31, .53])], skin: mir([0, .53, .31, 1]), legs: mir([0, 0, .31, .41]) },
  m20: { sex: 'm', noHair: 1, torso: [[.33, 0, .67, 1]], dye: [[.34, 0, .66, .88], ...mir([0, .43, .31, .70])], skin: mir([0, .70, .31, 1]), legs: mir([0, 0, .31, .43]) },
  f03: { sex: 'f', torso: [[.30, 0, .70, 1]], dye: [[.30, 0, .70, .27], [.30, .50, .70, .82]], skin: mir([0, 0, .34, .53]), legs: mir([0, .55, .30, 1]) },
  f06: { sex: 'f', fixed: 1, hue: 1, torso: [[0, .28, 1, .55], [.30, 0, .70, 1]], dye: [[0, .28, 1, 1], [.30, 0, .70, .28]], skin: mir([0, 0, .20, .28]), legs: mir([0, .55, .30, 1]) },
  f07: { sex: 'f', torso: [[0, .27, 1, .55], [.30, 0, .70, .90]], dye: [[0, .27, 1, .55], [.30, 0, .70, .90]], skin: mir([0, 0, .20, .28]), legs: mir([0, .55, .30, .88]) },
  f13: { sex: 'f', torso: [[.30, 0, .70, .90]], dye: [[.31, 0, .69, .88]], skin: mir([0, 0, .34, .53]), legs: mir([0, .55, .30, 1]) },
  f15: { sex: 'f', torso: [[0, .28, 1, .53], [.30, 0, .70, 1]], dye: [[0, .28, 1, .53], [.30, 0, .70, .95]], skin: [...mir([0, 0, .20, .28]), ...mir([0, .78, .30, .88])], legs: mir([0, .55, .30, .77]) },
  f17: { sex: 'f', torso: [[.30, 0, .70, .93]], dye: [[.33, 0, .67, .88]], skin: mir([0, 0, .34, .53]), legs: mir([0, .55, .30, 1]) }
};
const OPTIONS = {
  person: [['m10', 'Kai'], ['m09', 'Minh'], ['m01', 'Tom'], ['m17', 'Arjun'], ['m08', 'Ben'], ['m04', 'Marcus'], ['m12', 'Kwame'], ['m16', 'Lukas'], ['m20', 'Daniel'], ['m03', 'David'],
    ['f05', 'Linh'], ['f08', 'Mai'], ['f12', 'Anna'], ['f03', 'Thu'], ['f06', 'Aisha'], ['f07', 'Clara'], ['f13', 'Emma'], ['f15', 'Elena'], ['f17', 'Sophie']],
  top: { m: [['m01', 'Polo shirt'], ['m09', 'T-shirt'], ['m16', 'Print T-shirt'], ['m08', 'Oxford shirt'], ['m10', 'Track jacket'], ['m17', 'Zip hoodie'], ['m20', 'Hoodie'], ['m04', 'Bomber jacket'], ['m12', 'Denim jacket'], ['m03', 'Tweed blazer']],
    f: [['f08', 'T-shirt'], ['f17', 'Scoop T-shirt'], ['f03', 'Camisole top'], ['f15', 'Blouse'], ['f13', 'Waistcoat'], ['f05', 'Blazer'], ['f07', 'Leather jacket'], ['f12', 'Dark hoodie']] },
  topColor: [['#B3151F', 'Swinburne red'], ['#1B2552', 'Navy'], ['#E9E9E6', 'White'], ['#17181C', 'Black'], ['#0E6F78', 'Teal'], ['#5B6270', 'Grey'], ['', 'Original']],
  bottom: { m: [['m09', 'Jeans'], ['m16', 'Faded jeans'], ['m12', 'Stonewash jeans'], ['m08', 'Indigo jeans'], ['m17', 'Dark jeans'], ['m20', 'Black jeans'], ['m10', 'Dark trousers'], ['m03', 'Suit trousers'], ['m04', 'Cargo trousers'], ['m01', 'Shorts']],
    f: [['f05', 'Jeans'], ['f17', 'Light jeans'], ['f13', 'Bootcut jeans'], ['f08', 'Dark jeans'], ['f03', 'Black trousers'], ['f07', 'Jeans and boots'], ['f15', 'Skirt and boots'], ['f12', 'Denim shorts']] },
  bottomColor: [['', 'Original'], ['#1C2438', 'Navy'], ['#16171A', 'Black'], ['#8C7A58', 'Khaki'], ['#4A4F58', 'Grey']],
  hairColor: [['', 'Natural'], ['#0c0b0d', 'Black'], ['#3a2416', 'Brown'], ['#6b4426', 'Chestnut']],
  glasses: [['rect', 'Rectangular'], ['round', 'Round'], ['none', 'No glasses']],
  glassColor: [['#0d0e11', 'Black'], ['#B58B3A', 'Gold'], ['#8B95A8', 'Silver'], ['#5a1d26', 'Burgundy']],
  acc: [['lanyard', 'Visitor lanyard'], ['watch', 'Watch'], ['backpack', 'Backpack'], ['cap', 'Cap'], ['headphones', 'Headphones'], ['mask', 'Face mask']],
  build: [['slim', 'Slim'], ['regular', 'Regular'], ['broad', 'Broad']]
};
const DEFAULT = { name: 'Visitor', person: 'm10', top: 'm01', topColor: '#B3151F', bottom: 'm10', bottomColor: '#1C2438', hairColor: '', glasses: 'rect', glassColor: '#0d0e11', acc: ['lanyard', 'watch'], build: 'regular', height: 1 };
const KEY = 'ilab-sim-avatar-v2';
const has = (list, v) => list.some(o => o[0] === v);
function normalise(c) {
  const o = Object.assign({}, DEFAULT, c || {});
  if (!SRC[o.person]) o.person = DEFAULT.person;
  const sex = SRC[o.person].sex;
  if (!has(OPTIONS.top[sex], o.top)) o.top = OPTIONS.top[sex][0][0];
  if (!has(OPTIONS.bottom[sex], o.bottom)) o.bottom = OPTIONS.bottom[sex][0][0];
  ['topColor', 'bottomColor', 'hairColor', 'glasses', 'glassColor', 'build'].forEach(k => { if (!has(OPTIONS[k], o[k])) o[k] = DEFAULT[k]; });
  if (SRC[o.person].fixed) { o.top = o.person; o.bottom = o.person; } /* a one-piece outfit (Aisha's long tunic) stays with its person */
  o.acc = (Array.isArray(o.acc) ? o.acc : DEFAULT.acc).filter(a => has(OPTIONS.acc, a));
  o.height = clamp(+o.height || 1, 0.92, 1.08); o.name = String(o.name || 'Visitor').slice(0, 18);
  return o;
}
function load() { try { return normalise(JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { return normalise({}); } }
function save(c) { try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {} }

/* ---------- asset loading (cached) ---------- */
const cache = {};
const memo = (k, f) => cache[k] || (cache[k] = f().catch(e => { delete cache[k]; throw e; }));
const buffer = id => memo('b' + id, () => fetch(DIR + id + '.glb').then(r => { if (!r.ok) throw new Error(id + ' ' + r.status); return r.arrayBuffer(); }));
const parse = id => buffer(id).then(b => new Promise((res, rej) => new T.GLTFLoader().parse(b.slice(0), '', g => res(g.scene), rej)));
const image = src => memo('i' + src, () => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error(src)); i.src = src; }));
const ANIM = {};
const anims = () => memo('anims', () => fetch(DIR + 'anims.json').then(r => r.json()).then(j => {
  const s = atob(j.data), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  ANIM.q = new Int16Array(u.buffer); ANIM.clips = j.clips; return ANIM;
}));
function tex(img, srgb) { const t = img instanceof HTMLCanvasElement ? new T.CanvasTexture(img) : new T.Texture(img); t.encoding = srgb ? T.sRGBEncoding : T.LinearEncoding; t.anisotropy = 4; t.needsUpdate = true; return t; }
function canvasOf(img, max) { const k = Math.min(1, (max || 1024) / img.width), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d', { willReadFrequently: true }).drawImage(img, 0, 0, c.width, c.height); return c; }
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const isSkin = (r, g, b) => { const mx = Math.max(r, g, b), mn = Math.min(r, g, b); return r > 70 && r > g && g >= b * 0.92 && (mx - mn) / mx > 0.16 && (mx - mn) / mx < 0.72 && r - b > 18; };
function meanSkin(ctx, rects) {
  let R = 0, G = 0, B = 0, n = 0; const W = ctx.canvas.width, H = ctx.canvas.height;
  rects.forEach(([a, b, c, d]) => { const x = Math.round(a * W), y = Math.round(b * H), w = Math.max(1, Math.round((c - a) * W)), h = Math.max(1, Math.round((d - b) * H)); const p = ctx.getImageData(x, y, w, h).data; for (let i = 0; i < p.length; i += 16) if (isSkin(p[i], p[i + 1], p[i + 2])) { R += p[i]; G += p[i + 1]; B += p[i + 2]; n++; } });
  return n > 40 ? [R / n, G / n, B / n] : null;
}
/* dye fabric: keep the photographed folds, replace the colour */
function dye(ctx, rects, colour, o) {
  const W = ctx.canvas.width, H = ctx.canvas.height, [cr, cg, cb] = rgb(colour);
  rects.forEach(([a, b, c, d]) => {
    const x = Math.round(a * W), y = Math.round(b * H), w = Math.round((c - a) * W), h = Math.round((d - b) * H);
    const im = ctx.getImageData(x, y, w, h), p = im.data, L = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) L[i] = (p[i * 4] * .3 + p[i * 4 + 1] * .59 + p[i * 4 + 2] * .11) / 255;
    let S = L;
    if (o.polo) { /* remove the printed stripes: brightest value in a short vertical window, then smooth */
      const M = new Float32Array(w * h), r = Math.round(H * .009); S = new Float32Array(w * h);
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let m = 0; for (let k = Math.max(0, j - r); k <= Math.min(h - 1, j + r); k++) { const v = L[k * w + i]; if (v > m) m = v; } M[j * w + i] = m; }
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let s = 0, n = 0; for (let k = -4; k <= 4; k += 2) for (let q = -4; q <= 4; q += 2) { const J = j + k, I = i + q; if (J >= 0 && J < h && I >= 0 && I < w) { s += M[J * w + I]; n++; } } S[j * w + i] = s / n; }
    }
    if (o.print) { /* soften a printed graphic so it does not show through the dye */
      const [pa, pb, pc, pd] = o.print, B = new Float32Array(L), r = Math.round(W * .03), at = (u, v) => (u - x / W) * W | 0;
      const i0 = Math.max(0, Math.round(pa * W) - x), i1 = Math.min(w, Math.round(pc * W) - x), j0 = Math.max(0, Math.round(pb * H) - y), j1 = Math.min(h, Math.round(pd * H) - y);
      let m = 0, n = 0; for (let j = j0; j < j1; j += 2) for (let i = i0; i < i1; i += 2) { m += L[j * w + i]; n++; } m = n ? m / n : .5;
      let e = 0, en = 0; for (let i = i0; i < i1; i++) for (const j of [j0, j1 - 1]) if (j >= 0 && j < h) { e += L[j * w + i]; en++; } e = en ? e / en : m;
      for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) { const f = Math.min(1, Math.min(i - i0, i1 - i, j - j0, j1 - j) / r); B[j * w + i] = L[j * w + i] * (1 - f) + (e + (L[j * w + i] - m) * .06) * f; }
      S = B;
    }
    const use = i => { const r = p[i * 4], g = p[i * 4 + 1], bb = p[i * 4 + 2]; if (r + g + bb < 14) return false; if (o.hue) return r - bb > 14 && r > 60; if (o.keepSkin && isSkin(r, g, bb)) return false; return true; };
    let s = 0, n = 0; for (let i = 0; i < w * h; i += 3) if (use(i) && S[i] > .03) { s += S[i]; n++; }
    const mean = n ? s / n : .5, gam = o.polo ? 1.1 : mean < .2 ? .55 : .9;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const q = j * w + i; if (!use(q)) continue;
      const U = (x + i) / W, V = (y + j) / H, k = clamp(Math.pow(S[q] / mean, gam), .35, 1.45);
      if (o.polo && U > .41 && U < .59 && V > .395 && V < .535 && S[q] < .47) { const z = 14 + 26 * L[q]; p[q * 4] = z; p[q * 4 + 1] = z; p[q * 4 + 2] = z + 2; continue; } /* collar and placket stay black */
      p[q * 4] = Math.min(255, cr * k); p[q * 4 + 1] = Math.min(255, cg * k); p[q * 4 + 2] = Math.min(255, cb * k);
    }
    ctx.putImageData(im, x, y);
  });
}
function matchSkin(ctx, rects, to) {
  const from = meanSkin(ctx, rects); if (!from || !to) return; const k = to.map((v, i) => clamp(v / from[i], .55, 1.6)), W = ctx.canvas.width, H = ctx.canvas.height;
  rects.forEach(([a, b, c, d]) => { const x = Math.round(a * W), y = Math.round(b * H), w = Math.round((c - a) * W), h = Math.round((d - b) * H), im = ctx.getImageData(x, y, w, h), p = im.data; for (let i = 0; i < p.length; i += 4) if (isSkin(p[i], p[i + 1], p[i + 2])) for (let q = 0; q < 3; q++) p[i + q] = Math.min(255, p[i + q] * k[q]); ctx.putImageData(im, x, y); });
}
function tintHair(ctx, colour, all) {
  if (!colour) return; const c = rgb(colour), im = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height), p = im.data, H = ctx.canvas.height, W = ctx.canvas.width;
  for (let i = 0; i < p.length; i += 4) { const L = (p[i] + p[i + 1] + p[i + 2]) / 3, y = (i / 4 / W) / H; const m = all ? 1 : y < .5 ? clamp((78 - L) / 40, 0, 1) : 0; if (!m) continue; const k = .45 + L / 60; for (let q = 0; q < 3; q++) p[i + q] = p[i + q] * (1 - m) + Math.min(255, c[q] * k) * m; }
  ctx.putImageData(im, 0, 0);
}

/* ---------- geometry ---------- */
const LEG = /Thigh|Calf|Foot|Toe|Pelvis|Spine$/;
function pick(mesh, id, part) { /* keep only the triangles that belong to the top or the bottom */
  const g = mesh.geometry, S = SRC[id], idx = g.index.array, uv = g.attributes.uv, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, B = mesh.skeleton.bones, out = [];
  const leg = v => { let b = 0, w = -1; for (let k = 0; k < 4; k++) { const q = sw.array[v * 4 + k]; if (q > w) { w = q; b = si.array[v * 4 + k]; } } return LEG.test(B[b].name); };
  for (let i = 0; i < idx.length; i += 3) {
    const a = idx[i], b = idx[i + 1], c = idx[i + 2], u = (uv.getX(a) + uv.getX(b) + uv.getX(c)) / 3, v = 1 - (uv.getY(a) + uv.getY(b) + uv.getY(c)) / 3;
    const tor = S.torso.some(r => u >= r[0] && u <= r[2] && v >= r[1] && v <= r[3]);
    const isLeg = !tor && leg(a) + leg(b) + leg(c) >= 2;
    const shoe = leg(a) && /Foot|Toe|Calf/.test(domName(a)); /* shoe islands can sit inside the torso rectangle */
    if ((isLeg || shoe) === (part === 'bottom')) out.push(a, b, c);
  }
  function domName(v) { let b = 0, w = -1; for (let k = 0; k < 4; k++) { const q = sw.array[v * 4 + k]; if (q > w) { w = q; b = si.array[v * 4 + k]; } } return B[b].name; }
  const ng = new T.BufferGeometry(); for (const k in g.attributes) ng.setAttribute(k, g.attributes[k]); ng.setIndex(out); return ng;
}
function rebind(geo, from, bones, material, name) { /* put a mesh on another skeleton, keeping its own bind pose */
  const sk = new T.Skeleton(from.skeleton.bones.map(b => bones[b.name] || bones.Bip01), from.skeleton.boneInverses.map(m => m.clone()));
  material.skinning = true; const m = new T.SkinnedMesh(geo, material); m.name = name; m.bind(sk, new T.Matrix4()); m.frustumCulled = false; m.castShadow = true; m.receiveShadow = true; return m;
}
const std = (o) => new T.MeshStandardMaterial(Object.assign({ roughness: .8, metalness: 0, envMapIntensity: .8 }, o));
const LOGO = () => image('img/swin_white.png');
function badge(name) { const c = document.createElement('canvas'); c.width = 256; c.height = 360; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 256, 360); x.fillStyle = '#B3151F'; x.fillRect(0, 0, 256, 78); x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '700 32px Barlow,Arial'; x.fillText('INNOVATION LAB', 128, 50, 236); x.fillStyle = '#0B1640'; x.font = '700 46px Barlow,Arial'; x.fillText('VISITOR', 128, 180); x.fillStyle = '#5B6685'; x.font = '500 34px Barlow,Arial'; x.fillText(name, 128, 240, 230); x.fillStyle = '#19A7AC'; x.fillRect(40, 290, 176, 10); return c; }
function strapTex() { const c = document.createElement('canvas'); c.width = 64; c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#2f9d45'; x.fillRect(0, 0, 64, 512); x.save(); x.translate(32, 256); x.rotate(-Math.PI / 2); x.fillStyle = '#0c1a0f'; x.font = '700 40px Barlow,Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('VISITOR', -125, 2); x.fillText('VISITOR', 125, 2); x.restore(); return tex(c, true); }

/* attach an object given in bind-pose (centimetre) space rigidly to a bone */
function attach(obj, bone, inverse) { const h = new T.Group(); h.matrixAutoUpdate = false; h.matrix.copy(inverse); h.add(obj); bone.add(h); }
function ribbon(pts, width, normal) { /* flat strap following a list of points, facing outwards */
  const P = [], U = [], I = []; let len = 0;
  pts.forEach((p, i) => { const d = (pts[i + 1] || p).clone().sub(pts[i - 1] || p).normalize(), n = normal[i], s = d.clone().cross(n).normalize().multiplyScalar(width / 2); if (i) len += p.distanceTo(pts[i - 1]); P.push(p.x - s.x, p.y - s.y, p.z - s.z, p.x + s.x, p.y + s.y, p.z + s.z); U.push(0, len / 24, 1, len / 24); if (i) { const k = i * 2; I.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function frameShape(kind) {
  const s = new T.Shape(), h = new T.Path();
  if (kind === 'round') { s.absarc(0, 0, 2.25, 0, 6.2832, false); h.absarc(0, 0, 2.02, 0, 6.2832, true); }
  else { const rr = (p, w, t, b, r) => { p.moveTo(-w + r, b); p.lineTo(w - r - .25, b); p.quadraticCurveTo(w - .2, b, w - .1, b + r); p.lineTo(w, t - r); p.quadraticCurveTo(w, t, w - r, t); p.lineTo(-w + r, t); p.quadraticCurveTo(-w, t, -w, t - r); p.lineTo(-w + .1, b + r); p.quadraticCurveTo(-w + .2, b, -w + r, b); }; rr(s, 2.6, 1.6, -1.7, .7); rr(h, 2.32, 1.3, -1.45, .55); }
  s.holes.push(h); return s;
}

/* ---------- build ---------- */
async function assemble(root, c, isLive, lite) { /* lite: people in the lab get 512 px skin and cloth and no normal maps */
  const px = lite ? 512 : 1024, nmap = i => i ? tex(i) : null;
  const [H, TP, BT] = await Promise.all([parse(c.person), parse(c.top), parse(c.bottom), anims()]);
  const imgs = await Promise.all([c.person + '_head.jpg', c.person + '_head_normal.jpg', c.top + '_body.jpg', c.top + '_body_normal.jpg', c.bottom + '_body.jpg', c.bottom + '_body_normal.jpg'].map(f => lite && /normal/.test(f) ? null : image(DIR + f)));
  const hairImg = SRC[c.person].noHair ? null : await Promise.all([image(DIR + c.person + '_hair.jpg'), image(DIR + c.person + '_hair_a.png')]).catch(() => null), logo = await LOGO().catch(() => null);
  if (!isLive()) return false;
  const bones = {}; H.traverse(o => { if (/^Bip01/.test(o.name)) bones[o.name] = o; }); /* the root is a plain node in the file */
  const part = (g, n) => { let m = null; g.traverse(o => { if (o.isSkinnedMesh && o.name === n) m = o; }); return m; };
  const headM = part(H, 'head'), opM = part(H, 'opacity'), topM = part(TP, 'body'), botM = part(BT, 'body');
  const rig = new T.Group(); rig.add(bones.Bip01);

  /* textures */
  const hc = canvasOf(imgs[0], px).getContext('2d'); const tone = meanSkin(hc, [[.40, .18, .60, .36]]); tintHair(hc, c.hairColor, false);
  const tc = canvasOf(imgs[2], px).getContext('2d'), ts = SRC[c.top]; matchSkin(tc, ts.skin, tone);
  if (c.topColor && ts.dye.length) dye(tc, ts.dye, c.topColor, { polo: ts.polo, hue: ts.hue, print: ts.print, keepSkin: !ts.polo && !ts.hue && c.top !== 'm10' });
  const bc = canvasOf(imgs[4], px).getContext('2d'), bs = SRC[c.bottom]; matchSkin(bc, c.bottom === 'm01' ? mir([0, .25, .31, .45]) : bs.skin, tone);
  if (c.bottomColor) dye(bc, bs.legs, c.bottomColor, { keepSkin: c.bottom === 'm01' || c.bottom === 'f12' });

  const topG = pick(topM, c.top, 'top'), botG = pick(botM, c.bottom, 'bottom');
  /* chest logo, painted into the shirt texture where the chest surface is */
  const cast = (geo, x, y, z0, dz) => { const m = new T.Mesh(geo, new T.MeshBasicMaterial({ side: T.DoubleSide })); m.geometry.boundingSphere = null; const r = new T.Raycaster(new T.Vector3(x, y, z0), new T.Vector3(0, 0, dz)); return r.intersectObject(m, false)[0] || null; };
  if (logo && c.topColor && (c.top === 'm01' || c.top === 'm09' || c.top === 'f08')) {
    const fem = c.top[0] === 'f', y = fem ? 128 : 134, lx = fem ? 7.5 : 9, a = cast(topG, lx, y, 80, -1), b = cast(topG, lx + 2, y, 80, -1), d = cast(topG, lx, y + 2, 80, -1);
    if (a && b && d) { const W = tc.canvas.width, Hh = tc.canvas.height, px = h => [h.uv.x * W, (1 - h.uv.y) * Hh], A = px(a), X = px(b), Y = px(d); tc.save(); tc.setTransform((X[0] - A[0]) / 2, (X[1] - A[1]) / 2, -(Y[0] - A[0]) / 2, -(Y[1] - A[1]) / 2, A[0], A[1]); const lw = 7.4, lh = lw * logo.naturalHeight / logo.naturalWidth; tc.globalAlpha = .96; if (c.topColor === '#E9E9E6') { tc.fillStyle = '#B3151F'; tc.fillRect(-lw / 2 - .4, -lh / 2 - .4, lw + .8, lh + .8); } tc.drawImage(logo, -lw / 2, -lh / 2, lw, lh); tc.restore(); }
  }
  const ns = new T.Vector2(.9, .9);
  rig.add(rebind(headM.geometry, headM, bones, std({ map: tex(hc.canvas, true), normalMap: nmap(imgs[1]), normalScale: ns, roughness: .58, envMapIntensity: .6 }), 'head'));
  rig.add(rebind(topG, topM, bones, std({ map: tex(tc.canvas, true), normalMap: nmap(imgs[3]), normalScale: ns, roughness: .82 }), 'top'));
  rig.add(rebind(botG, botM, bones, std({ map: tex(bc.canvas, true), normalMap: nmap(imgs[5]), normalScale: ns, roughness: .85 }), 'bottom'));
  if (c.person !== c.top) { /* the neck and chest seen inside this collar belong to the top's own model */
    const nM = part(TP, 'head'), nI = await Promise.all([image(DIR + c.top + '_head.jpg'), lite ? null : image(DIR + c.top + '_head_normal.jpg')]); if (!isLive()) return false;
    const g = nM.geometry, p = g.attributes.position, ix = g.index.array, lim = new T.Vector3().setFromMatrixPosition(nM.skeleton.boneInverses[nM.skeleton.bones.findIndex(b => b.name === 'Bip01_Head')].clone().invert()).y - 1.5, I = [];
    for (let i = 0; i < ix.length; i += 3) if (p.getY(ix[i]) < lim && p.getY(ix[i + 1]) < lim && p.getY(ix[i + 2]) < lim) I.push(ix[i], ix[i + 1], ix[i + 2]);
    if (I.length) { const ng = new T.BufferGeometry(); for (const k in g.attributes) ng.setAttribute(k, g.attributes[k].clone()); ng.setIndex(I); const P = ng.attributes.position, N = ng.attributes.normal; for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) - N.getX(i) * .3, P.getY(i) - N.getY(i) * .3, P.getZ(i) - N.getZ(i) * .3); const nc = canvasOf(nI[0], px).getContext('2d'); matchSkin(nc, [[0, 0, 1, .95]], tone); rig.add(rebind(ng, nM, bones, std({ map: tex(nc.canvas, true), normalMap: nmap(nI[1]), normalScale: ns, roughness: .58, envMapIntensity: .6 }), 'neck')); }
  }
  if (c.top !== c.bottom) { /* lift the hem slightly so it sits over trousers from another model */
    const P = topG.attributes.position.clone(), N = topG.attributes.normal; for (let i = 0; i < P.count; i++) if (P.getY(i) < 112 && P.getY(i) > 70 && Math.abs(P.getX(i)) < 24) { const k = clamp((112 - P.getY(i)) / 8, 0, 1) * 1.1; P.setXYZ(i, P.getX(i) + N.getX(i) * k, P.getY(i), P.getZ(i) + N.getZ(i) * k); } topG.setAttribute('position', P);
  }
  if (opM && hairImg && !c.acc.includes('cap')) {
    /* hair: colour and coverage come as two images. Two passes give soft natural edges: a solid core (alpha test), then the fine
       strands blended on top without writing depth. Normals are bent outwards from the head so the cards light as one volume. */
    const oc = canvasOf(hairImg[0], px).getContext('2d'); tintHair(oc, c.hairColor, true);
    const g = opM.geometry.clone(), P = g.attributes.position, N = g.attributes.normal; g.computeBoundingBox();
    const ctr = g.boundingBox.getCenter(new T.Vector3()); ctr.y -= (g.boundingBox.max.y - g.boundingBox.min.y) * 0.25;
    const v = new T.Vector3(), r = new T.Vector3();
    for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(N, i); r.fromBufferAttribute(P, i).sub(ctr).normalize(); if (v.dot(r) < 0) v.negate(); v.lerp(r, 0.7).normalize(); N.setXYZ(i, v.x, v.y, v.z); }
    const map = tex(oc.canvas, true), am = tex(hairImg[1], false), look = { map, alphaMap: am, side: T.DoubleSide, roughness: .8, metalness: 0, envMapIntensity: .12 };
    /* three.js flips the normal on the back of a double-sided card, so the two sides of each card lit differently (grey patches):
       both sides keep the outward normal */
    const oneSide = m => { m.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace(/#ifdef DOUBLE_SIDED[\s\S]*?#endif/, '')); }; m.customProgramCacheKey = () => 'hair1'; return m; };
    rig.add(rebind(g, opM, bones, oneSide(std(Object.assign({ alphaTest: .55 }, look))), 'hair'));
    const soft = rebind(g, opM, bones, oneSide(std(Object.assign({ alphaTest: .03, transparent: true, depthWrite: false }, look))), 'hairSoft'); soft.renderOrder = 3; rig.add(soft);
  }

  /* accessories, in bind-pose space (cm, facing +Z) */
  const invOf = (m, n) => { const i = m.skeleton.bones.findIndex(b => b.name === n); return m.skeleton.boneInverses[i]; };
  const posOf = (m, n) => new T.Vector3().setFromMatrixPosition(invOf(m, n).clone().invert());
  const hb = new T.Box3().setFromBufferAttribute(headM.geometry.attributes.position), eL = posOf(headM, 'Bip01_LEye'), eR = posOf(headM, 'Bip01_REye'), hp = posOf(headM, 'Bip01_Head');
  const headInv = invOf(headM, 'Bip01_Head'), acc = { head: new T.Group(), chest: new T.Group(), arm: new T.Group() };
  const skull = (() => { const p = headM.geometry.attributes.position, b = new T.Box3(), v = new T.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); if (v.y > eL.y - 1) b.expandByPoint(v); } return b; })();
  if (c.glasses !== 'none') {
    const gm = std({ color: lin(c.glassColor), roughness: .28, metalness: /B58B3A|8B95A8/.test(c.glassColor) ? .85 : .05, envMapIntensity: 1.2 }), lm = std({ color: lin('#dfeaff'), transparent: true, opacity: .16, roughness: .04, envMapIntensity: 1.6, depthWrite: false });
    const front = cast(headM.geometry, 0, eL.y - .2, 60, -1), z = (front ? front.point.z : eL.z + 2) + .25, sh = frameShape(c.glasses), fg = new T.ExtrudeGeometry(sh, { depth: .28, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 1, curveSegments: 14 }), half = Math.max(3.1, (Math.abs(eL.x) + Math.abs(eR.x)) / 2);
    let earX = 0; { const p = headM.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i) - eL.y) < 1.6 && p.getZ(i) > eL.z - 6 && p.getZ(i) < eL.z - 2.5) earX = Math.max(earX, Math.abs(p.getX(i))); } earX = Math.max(half + 2.3, (earX || 7) + .15);
    for (const s of [-1, 1]) {
      const f = new T.Mesh(fg, gm); f.position.set(s * half, eL.y - .15, z - .75); f.rotation.y = s * .1; f.scale.x = s; gm.side = T.DoubleSide; acc.head.add(f);
      const hole = new T.Mesh(c.glasses === 'round' ? new T.CircleGeometry(2.05, 24) : new T.PlaneGeometry(4.7, 2.9), lm); hole.position.set(s * half, eL.y - .2, z - .6); hole.rotation.y = s * .1; acc.head.add(hole);
      const ear = earX, x0 = half + 2.45, tz = z - 1, te = Math.max(hp.z - 1, skull.min.z + 8);
      const t = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(s * x0, eL.y + .7, tz), new T.Vector3(s * Math.max(x0 + .2, ear), eL.y + .7, (tz + te) / 2), new T.Vector3(s * ear, eL.y + .4, te + 1), new T.Vector3(s * (ear - .3), eL.y - 2, te - 1.2)]), 14, .16, 6), gm); acc.head.add(t);
    }
    const br = new T.Mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(new T.Vector3(-half + 2.35, eL.y + .4, z - .55), new T.Vector3(0, eL.y + 1.1, z - .25), new T.Vector3(half - 2.35, eL.y + .4, z - .55)), 8, .16, 6), gm); acc.head.add(br);
  }
  if (c.acc.includes('mask')) { /* real face surface, pushed out 4 mm */
    const g = headM.geometry, p = g.attributes.position, n = g.attributes.normal, ix = g.index.array, I = [], v = new T.Vector3(), y1 = eL.y - 2.1, y0 = hb.min.y, chin = eL.y - 11.8, ok = k => { v.fromBufferAttribute(p, k); return v.y < y1 - Math.abs(v.x) * .12 && v.y > chin && v.z > hp.z + 2 && Math.abs(v.x) < 7.2; };
    for (let i = 0; i < ix.length; i += 3) if (ok(ix[i]) && ok(ix[i + 1]) && ok(ix[i + 2])) I.push(ix[i], ix[i + 1], ix[i + 2]);
    const P = new Float32Array(p.count * 3); for (let k = 0; k < p.count; k++) for (let q = 0; q < 3; q++) P[k * 3 + q] = p.array[k * 3 + q] + n.array[k * 3 + q] * .7 + (q === 2 ? .35 : 0);
    { const nb = new Map(), key = k => Math.round(p.getX(k) * 50) + ',' + Math.round(p.getY(k) * 50) + ',' + Math.round(p.getZ(k) * 50), rep = {}, R = k => rep[key(k)] ?? (rep[key(k)] = k); for (let i = 0; i < I.length; i++) I[i] = R(I[i]); const ad = (a, b) => { if (!nb.has(a)) nb.set(a, new Set()); nb.get(a).add(b); }; for (let i = 0; i < I.length; i += 3) { const [a, b, d] = [I[i], I[i + 1], I[i + 2]]; ad(a, b); ad(a, d); ad(b, a); ad(b, d); ad(d, a); ad(d, b); } for (let t = 0; t < 14; t++) { const Q = P.slice(); nb.forEach((S, k) => { for (let q = 0; q < 3; q++) { let m = 0; S.forEach(j => { m += Q[j * 3 + q]; }); P[k * 3 + q] = Q[k * 3 + q] * .4 + m / S.size * .6; } }); } nb.forEach((S, k) => { P[k * 3 + 2] += .9; }); }
    const mg = new T.BufferGeometry(); mg.setAttribute('position', new T.BufferAttribute(P, 3)); mg.setIndex(I); mg.computeVertexNormals(); acc.head.add(new T.Mesh(mg, std({ color: lin('#b9d4e8'), roughness: .9, side: T.DoubleSide })));
  }
  const sc = skull.getCenter(new T.Vector3()), ss = skull.getSize(new T.Vector3());
  if (c.acc.includes('cap')) {
    const cm = std({ color: lin('#14235a'), roughness: .85, side: T.DoubleSide }), d = new T.Mesh(new T.SphereGeometry(1, 36, 18, 0, 6.2832, 0, 1.62), cm), y = eL.y + 3.4; d.position.set(0, y, sc.z - .3); d.scale.set(ss.x / 2 + .5, Math.max(6.5, skull.max.y - y + .5), ss.z / 2 + .5); acc.head.add(d);
    const zf = sc.z - .3 + ss.z / 2, bp = [], bi = [], nA = 20, nR = 5; /* curved brim: a fan of points from the dome edge outwards */
    for (let i = 0; i <= nA; i++) { const a = (i / nA - .5) * 2.1, sx = Math.sin(a) * (ss.x / 2 + .5), sz = sc.z - .3 + Math.cos(a) * (ss.z / 2 + .5); for (let r = 0; r <= nR; r++) { const k = r / nR, L = 7.2 * Math.pow(Math.max(0, Math.cos(a * 1.42)), .6) * k, X = sx * (1 + .06 * k); bp.push(X, y - .1 - k * 1.1 - X * X * .022 * (.35 + k), sz + L); } }
    for (let i = 0; i < nA; i++) for (let r = 0; r < nR; r++) { const a = i * (nR + 1) + r; bi.push(a, a + nR + 1, a + 1, a + 1, a + nR + 1, a + nR + 2); }
    const bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute(bp, 3)); bg.setIndex(bi); bg.computeVertexNormals(); const b = new T.Mesh(bg, cm); acc.head.add(b);
  }
  if (c.acc.includes('headphones')) {
    const m = std({ color: lin('#15171c'), roughness: .4 }), a = std({ color: lin('#19A7AC'), roughness: .35 }), r = ss.x / 2 + 1.3, hgt = skull.max.y + 1 - eL.y + 1.5;
    const band = new T.Mesh(new T.TorusGeometry(1, .07, 8, 36, Math.PI), m); band.scale.set(r, hgt, 8); band.position.set(0, eL.y - 1.5, hp.z + 1); acc.head.add(band);
    for (const s of [-1, 1]) { const q = new T.Mesh(new T.CylinderGeometry(3.6, 3.9, 2.2, 28), m); q.rotation.z = Math.PI / 2; q.position.set(s * (r - .2), eL.y - 2, hp.z + 1); acc.head.add(q); const w = new T.Mesh(new T.CylinderGeometry(2.6, 2.6, .3, 28), a); w.rotation.z = Math.PI / 2; w.position.set(s * (r + 1), eL.y - 2, hp.z + 1); acc.head.add(w); }
  }
  attach(acc.head, bones.Bip01_Head, headInv);
  const spineInv = invOf(topM, 'Bip01_Spine2'), nk = posOf(topM, 'Bip01_Neck');
  const surf = (x, y, off) => { const h = cast(topG, x, y, 80, -1); return new T.Vector3(x, y, (h ? h.point.z : nk.z + 2) + off); };
  if (c.acc.includes('lanyard')) {
    const sm = std({ map: strapTex(), side: T.DoubleSide, roughness: .75 }), ye = nk.y - 30;
    for (const s of [-1, 1]) { const pts = [], nor = []; for (let i = 0; i <= 16; i++) { const t = i / 16, y = nk.y + 1.5 - t * 31.5, x = s * ((c.top[0] === 'f' ? 6 : 7.6) * Math.pow(1 - t, .8) + .25); pts.push(surf(x, y, 0)); nor.push(new T.Vector3(x * .06, .1, 1).normalize()); }
      for (let k = 0; k < 2; k++) for (let i = 1; i < 16; i++) pts[i].z = Math.max(pts[i].z, (pts[i - 1].z + pts[i + 1].z) / 2); pts.forEach(p => { p.z += .6; });
      const wx = c.top[0] === 'f' ? 4.6 : 6.2, bk = [new T.Vector3(s * 1.5, nk.y + 2.6, nk.z - (c.top[0] === 'f' ? 4.6 : 6.6)), new T.Vector3(s * wx, nk.y + 2.8, nk.z - 2)], nb = [new T.Vector3(0, .4, -1).normalize(), new T.Vector3(s, .5, 0).normalize()];
      acc.chest.add(new T.Mesh(ribbon(bk.concat(pts), 1.5, nb.concat(nor)), sm)); }
    const b = new T.Vector3(0, 0, Math.max(...[-2.8, 0, 2.8].flatMap(x => [0, -3, -6, -10].map(y => surf(x, ye + y, 0).z))) + 1.2), clip = new T.Mesh(new T.BoxGeometry(1.2, 2, .4), std({ color: lin('#b8bec8'), metalness: .9, roughness: .3 })); clip.position.set(0, ye - .2, b.z); acc.chest.add(clip);
    const hold = new T.Mesh(new T.BoxGeometry(6.2, 9, .35), std({ color: lin('#111318'), roughness: .4 })); hold.position.set(0, ye - 5.6, b.z); acc.chest.add(hold);
    const card = new T.Mesh(new T.PlaneGeometry(5.5, 7.8), std({ map: tex(badge(c.name), true), roughness: .35 })); card.position.set(0, ye - 5.6, b.z + .2); acc.chest.add(card);
  }
  if (c.acc.includes('backpack')) {
    const m = std({ color: lin('#20252f'), roughness: .88 }), back = cast(topG, 0, nk.y - 22, -80, 1), z = (back ? back.point.z : -12);
    const box = (w, h, d, r) => { const s = new T.Shape(), a = w / 2, b = h / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r * 1.6); s.quadraticCurveTo(a, b, a - r * 1.6, b); s.lineTo(-a + r * 1.6, b); s.quadraticCurveTo(-a, b, -a, b - r * 1.6); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b); return new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: 1.6, bevelThickness: 2, bevelSegments: 4, curveSegments: 8 }); };
    const main = new T.Mesh(box(27, 40, 9, 5), m); main.position.set(0, nk.y - 24, z - 11.5); acc.chest.add(main);
    const pk = new T.Mesh(box(20, 16, 3, 3), m); pk.position.set(0, nk.y - 34, z - 17); acc.chest.add(pk);
    const zip = new T.Mesh(new T.BoxGeometry(19, .5, .5), std({ color: lin('#19A7AC') })); zip.position.set(0, nk.y - 25.5, z - 18.6); acc.chest.add(zip);
    for (const s of [-1, 1]) { const pts = [], nor = []; pts.push(new T.Vector3(s * 9, nk.y - 5, z - 1.5), new T.Vector3(s * 10, nk.y + .5, nk.z - 3)); nor.push(new T.Vector3(0, .6, -1).normalize(), new T.Vector3(0, 1, 0)); for (let i = 0; i <= 9; i++) { pts.push(surf(s * (10.5 + i * .35), nk.y - 1.5 - i * 3.4, 1)); nor.push(new T.Vector3(0, .2, 1).normalize()); } acc.chest.add(new T.Mesh(ribbon(pts, 4.2, nor), std({ color: lin('#20252f'), roughness: .9, side: T.DoubleSide }))); }
  }
  attach(acc.chest, bones.Bip01_Spine2, spineInv);
  if (c.acc.includes('watch')) {
    const fa = posOf(topM, 'Bip01_L_Forearm'), ha = posOf(topM, 'Bip01_L_Hand'), w = new T.Group(), p = fa.clone().lerp(ha, .87), d = ha.clone().sub(fa).normalize();
    const band = new T.Mesh(new T.TorusGeometry(1, .16, 8, 28), std({ color: lin('#1b1614'), roughness: .6 })); band.scale.set(3.5, 2.75, 5.5); w.add(band);
    const f = new T.Mesh(new T.CylinderGeometry(2, 2.1, .9, 28), std({ color: lin('#c3c8d0'), metalness: .95, roughness: .22 })); f.position.y = 3.1; w.add(f);
    const g = new T.Mesh(new T.CylinderGeometry(1.7, 1.7, .1, 28), std({ color: lin('#0b0d12'), roughness: .12, envMapIntensity: 1.4 })); g.position.y = 3.6; w.add(g);
    w.position.copy(p); w.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), d); acc.arm.add(w); attach(acc.arm, bones.Bip01_L_Forearm, invOf(topM, 'Bip01_L_Forearm'));
  }
  rig.traverse(o => { if (o.isMesh) { o.castShadow = !(o.material.transparent); o.receiveShadow = true; o.frustumCulled = false; } });
  const bw = { slim: .94, regular: 1, broad: 1.07 }[c.build] || 1;
  rig.scale.set(.01 * c.height * bw, .01 * c.height, .01 * c.height * bw); rig.rotation.y = Math.PI; root.add(rig);
  const rest = {}; for (const k in bones) rest[k] = { q: bones[k].quaternion.clone(), p: bones[k].position.clone() };
  Object.assign(root.userData, { rig, bones, rest, sex: SRC[c.person].sex, ready: true, headBox: hb });
  animate(root, 0, 0, 0); return true;
}
function build(cfg, opt) {
  const c = normalise(cfg), root = new T.Group(); root.name = 'avatar'; let live = true;
  root.userData = { cfg: c, phase: 0, idle: Math.random() * 2, w: [1, 0, 0], ready: false, kill: () => { live = false; } };
  root.userData.promise = assemble(root, c, () => live, !!(opt && opt.lite)).catch(e => { console.error('Avatar could not load', e); return false; });
  return root;
}

/* ---------- animation: motion-captured idle, walk and run, blended by speed ---------- */
const qa = new T.Quaternion(), qb = new T.Quaternion(), qr = new T.Quaternion(), ex = new T.Euler();
function sample(clip, bi, t, out) { const n = clip.n - 1, f = (((t % 1) + 1) % 1) * n, i = Math.floor(f), k = f - i, o = clip.off + bi * clip.n * 4, Q = ANIM.q; qb.set(Q[o + i * 4], Q[o + i * 4 + 1], Q[o + i * 4 + 2], Q[o + i * 4 + 3]); const j = o + Math.min(n, i + 1) * 4; out.set(Q[j], Q[j + 1], Q[j + 2], Q[j + 3]).normalize(); qb.normalize(); out.copy(qb.slerp(out, k)); }
function animate(g, dt, speed, t) {
  const u = g.userData; if (!u.ready || !ANIM.clips) return;
  const x = u.sex, C = [ANIM.clips[x + '_idle'], ANIM.clips[x + '_walk'], ANIM.clips[x + '_run']];
  const vw = C[1].p[C[1].n - 1][2] / 100 / C[1].duration, vr = C[2].p[C[2].n - 1][2] / 100 / C[2].duration;
  const run = clamp((speed - vw * 1.35) / (vr - vw * 1.35), 0, 1), mv = clamp(speed / .7, 0, 1), tw = [1 - mv, mv * (1 - run), mv * run], a = dt ? 1 - Math.exp(-10 * dt) : 1;
  for (let i = 0; i < 3; i++) u.w[i] += (tw[i] - u.w[i]) * a;
  const stride = (vw * C[1].duration) * (1 - run) + (vr * C[2].duration) * run; /* metres per cycle, so feet do not slide */
  u.phase += speed * dt / (stride * u.cfg.height); u.idle += dt / C[0].duration;
  const tm = [u.idle, u.phase, u.phase];
  C[0].bones.forEach((name, bi0) => {
    const b = u.bones[name]; if (!b) return; let sum = 0;
    for (let i = 0; i < 3; i++) { if (u.w[i] < .004) continue; const bi = i ? (C[i]._ix || (C[i]._ix = Object.fromEntries(C[i].bones.map((n, k) => [n, k]))))[name] : bi0; if (bi === undefined) continue; sample(C[i], bi, tm[i], qa); if (!sum) qr.copy(qa); else qr.slerp(qa, u.w[i] / (sum + u.w[i])); sum += u.w[i]; }
    if (sum) b.quaternion.copy(qr);
  });
  const r = u.rest.Bip01; if (r) { const bob = Math.abs(Math.sin(u.phase * Math.PI * 2)); u.bones.Bip01.position.copy(r.p); u.bones.Bip01.position.y += (-.8 * u.w[1] - 3.2 * u.w[2]) + bob * (1.1 * u.w[1] + 2.2 * u.w[2]); }
}
/* ---------- seated pose: posed on top of the idle clip by aiming limbs in world space ---------- */
const sq = new T.Quaternion(), sq2 = new T.Quaternion(), sv = new T.Vector3(), sw = new T.Vector3(), sTarget = new T.Vector3(), sFwd = new T.Vector3(), sRot = new T.Quaternion(), sId = new T.Quaternion();
function aim(b, child, dir, k) {
  if (!b || !child) return;
  b.getWorldPosition(sv); child.getWorldPosition(sw); sw.sub(sv).normalize();
  sRot.setFromUnitVectors(sw, sTarget.copy(dir).normalize()); sId.set(0, 0, 0, 1).slerp(sRot, k); /* world-space rotation, blended by k */
  b.parent.getWorldQuaternion(sq); sq2.copy(sq).invert().multiply(sId).multiply(sq); b.quaternion.premultiply(sq2); b.updateMatrixWorld(true);
}
/* k: 0 standing to 1 seated; typing: hands forward on a desk; seatY: top of the seat in metres */
function sit(g, k, typing, seatY) {
  const u = g.userData; if (!u.ready || k <= 0) return;
  const B = u.bones; g.updateMatrixWorld(true);
  sFwd.set(-Math.sin(g.rotation.y), 0, -Math.cos(g.rotation.y));
  const thigh = new T.Vector3().copy(sFwd).multiplyScalar(1).add(new T.Vector3(0, -0.08, 0)), shin = new T.Vector3().copy(sFwd).multiplyScalar(0.12).add(new T.Vector3(0, -1, 0));
  for (const s of ['L', 'R']) { aim(B['Bip01_' + s + '_Thigh'], B['Bip01_' + s + '_Calf'], thigh, k); aim(B['Bip01_' + s + '_Calf'], B['Bip01_' + s + '_Foot'], shin, k); }
  if (typing) {
    const up = new T.Vector3().copy(sFwd).multiplyScalar(0.55).add(new T.Vector3(0, -0.85, 0)), fore = new T.Vector3().copy(sFwd).add(new T.Vector3(0, -0.05, 0));
    for (const s of ['L', 'R']) { aim(B['Bip01_' + s + '_UpperArm'], B['Bip01_' + s + '_Forearm'], up, k); aim(B['Bip01_' + s + '_Forearm'], B['Bip01_' + s + '_Hand'], fore, k); }
  }
  /* lower the body so the hips rest on the seat */
  const hip = B.Bip01_L_Thigh; if (hip) { hip.getWorldPosition(sv); g.position.y += ((seatY || 0.5) + 0.08 - sv.y) * k; }
}
/* a friendly wave with the right arm, k: 0 to 1 blend */
function wave(g, k, t) {
  const u = g.userData; if (!u.ready || k <= 0) return; const B = u.bones; g.updateMatrixWorld(true);
  const f = g.rotation.y, right = new T.Vector3(Math.cos(f), 0, -Math.sin(f)), fwd = new T.Vector3(-Math.sin(f), 0, -Math.cos(f));
  const up = new T.Vector3(0, 1, 0), s = Math.sin(t * 9) * 0.35;
  aim(B.Bip01_R_UpperArm, B.Bip01_R_Forearm, right.clone().multiplyScalar(0.75).add(up.clone().multiplyScalar(0.35)).add(fwd.clone().multiplyScalar(0.15)), k);
  aim(B.Bip01_R_Forearm, B.Bip01_R_Hand, up.clone().add(right.clone().multiplyScalar(s)).add(fwd.clone().multiplyScalar(0.1)), k);
}
function dispose(g) { const u = g.userData; if (u.kill) u.kill(); g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => { ['map', 'normalMap', 'alphaMap'].forEach(k => m[k] && m[k].dispose()); m.dispose(); }); if (o.skeleton && o.skeleton.boneTexture) o.skeleton.dispose(); } }); }

/* =====================================================================
   CUSTOMISER
   ===================================================================== */
const TABS = [['person', 'Person'], ['top', 'Top'], ['bottom', 'Bottoms'], ['face', 'Glasses'], ['hair', 'Hair'], ['acc', 'Accessories'], ['id', 'Badge and body']];
const Cust = { open: false, R: null, cfg: null, tab: 'person', yaw: .35, zoom: 0, z: 0, walk: false };
const swatches = (key, list, cur) => `<div class="cs-sw">${list.map(([v, n]) => `<button data-k="${key}" data-v="${v}" class="${v === cur ? 'on' : ''}"><i style="background:${v || 'conic-gradient(#888,#ddd,#666,#bbb,#888)'}"></i><span>${n}</span></button>`).join('')}</div>`;
const tiles = (key, list, cur) => `<div class="cs-tiles">${list.map(([v, n]) => `<button data-k="${key}" data-v="${v}" class="${(Array.isArray(cur) ? cur.includes(v) : v === cur) ? 'on' : ''}"><span>${n}</span></button>`).join('')}</div>`;
function panel() {
  const c = Cust.cfg, sx = SRC[c.person].sex;
  switch (Cust.tab) {
    case 'person': return `<h4>Choose a person</h4><div class="cs-people">${OPTIONS.person.map(([v, n]) => `<button data-k="person" data-v="${v}" class="${v === c.person ? 'on' : ''}"><img src="${DIR}${v}_thumb.jpg" alt=""><span>${n}</span></button>`).join('')}</div>`;
    case 'top': if (SRC[c.person].fixed) return `<h4>Outfit</h4><p class="pnote">This long tunic is one piece with its trousers, so it stays with this person. You can still change its colour.</p><h4>Colour</h4>${swatches('topColor', OPTIONS.topColor, c.topColor)}`;
      return `<h4>Top</h4>${tiles('top', OPTIONS.top[sx], c.top)}${SRC[c.top].dye.length ? `<h4>Colour</h4>${swatches('topColor', OPTIONS.topColor, c.topColor)}` : ''}`;
    case 'bottom': if (SRC[c.person].fixed) return `<h4>Bottoms and shoes</h4><p class="pnote">Part of the long tunic outfit.</p><h4>Colour</h4>${swatches('bottomColor', OPTIONS.bottomColor, c.bottomColor)}`;
      return `<h4>Bottoms and shoes</h4>${tiles('bottom', OPTIONS.bottom[sx], c.bottom)}<h4>Colour</h4>${swatches('bottomColor', OPTIONS.bottomColor, c.bottomColor)}`;
    case 'face': return `<h4>Glasses</h4>${tiles('glasses', OPTIONS.glasses, c.glasses)}<h4>Frame colour</h4>${swatches('glassColor', OPTIONS.glassColor, c.glassColor)}`;
    case 'hair': return `<h4>Hair colour</h4>${swatches('hairColor', OPTIONS.hairColor, c.hairColor)}<p class="pnote">The hairstyle belongs to the person you choose.</p>`;
    case 'acc': return `<h4>Accessories <small>pick any</small></h4>${tiles('acc', OPTIONS.acc, c.acc)}`;
    default: return `<h4>Name on your badge</h4><input class="cs-in" id="csName" maxlength="18"><h4>Height</h4><div class="cs-range"><input type="range" id="csH" min="0.92" max="1.08" step="0.01" value="${c.height}"><b>${Math.round((sx === 'm' ? 178 : 170) * c.height)} cm</b></div><h4>Build</h4>${tiles('build', OPTIONS.build, c.build)}`;
  }
}
const $c = s => document.querySelector('#cust ' + s);
function renderUI() { $c('.cs-tabs').innerHTML = TABS.map(([k, n]) => `<button data-t="${k}" class="${k === Cust.tab ? 'on' : ''}">${n}</button>`).join(''); $c('.cs-panel').innerHTML = panel(); const n = document.getElementById('csName'); if (n) n.value = Cust.cfg.name; }
function rebuild() {
  const next = build(Cust.cfg); Cust.pending && Cust.pending !== Cust.model && dispose(Cust.pending); Cust.pending = next; $c('.cs-stage').classList.add('busy');
  next.userData.promise.then(ok => { if (Cust.pending !== next) return; $c('.cs-stage').classList.remove('busy'); if (!ok) return; if (Cust.model) { Cust.S.remove(Cust.model); dispose(Cust.model); } Cust.model = next; Cust.S.add(next); });
}
function setupPreview() {
  const host = $c('.cs-stage'), R = Cust.R = new T.WebGLRenderer({ antialias: true, alpha: true }); R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; host.prepend(R.domElement);
  const S = Cust.S = new T.Scene(); S.environment = new T.PMREMGenerator(R).fromScene(new T.RoomEnvironment(), .04).texture;
  S.add(new T.HemisphereLight(0xdfe9ff, 0x26304f, .25));
  const k = new T.DirectionalLight(0xfff1e0, 1.5); k.position.set(1.6, 3.2, -2.6); k.target.position.set(0, 1, 0); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); Object.assign(k.shadow.camera, { left: -1.2, right: 1.2, top: 1.4, bottom: -1.4, near: .5, far: 8 }); k.shadow.bias = -.0006; k.shadow.normalBias = .012; k.shadow.radius = 4; S.add(k, k.target);
  const rim = new T.DirectionalLight(0x8fd6ff, 1.1); rim.position.set(-2.4, 2.6, 2.6); S.add(rim);
  const disc = new T.Mesh(new T.CylinderGeometry(.8, .84, .06, 72), std({ color: lin('#1a2a63'), roughness: .5 })); disc.position.y = -.03; disc.receiveShadow = true; S.add(disc);
  const ring = new T.Mesh(new T.TorusGeometry(.81, .008, 6, 96), new T.MeshBasicMaterial({ color: lin('#19A7AC') })); ring.rotation.x = Math.PI / 2; S.add(ring);
  Cust.cam = new T.PerspectiveCamera(26, 1, .05, 50);
  new ResizeObserver(() => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; R.setSize(w, h, false); Cust.cam.aspect = w / h; Cust.cam.updateProjectionMatrix(); }).observe(host);
  let d = null; const E = R.domElement;
  E.addEventListener('pointerdown', e => { d = { x: e.clientX, y: Cust.yaw }; E.setPointerCapture(e.pointerId); }); E.addEventListener('pointermove', e => { if (d) Cust.yaw = d.y + (e.clientX - d.x) * .01; }); E.addEventListener('pointerup', () => { d = null; }); E.addEventListener('pointercancel', () => { d = null; });
  E.addEventListener('wheel', e => { e.preventDefault(); Cust.zoom = clamp(Cust.zoom - e.deltaY * .0015, 0, 1); }, { passive: false });
  let last = performance.now();
  Cust.frame = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; Cust.z += (Cust.zoom - Cust.z) * (1 - Math.exp(-8 * dt)); if (Cust.model) { Cust.model.rotation.y = Cust.yaw; animate(Cust.model, dt, Cust.walk ? 1.4 : 0, now / 1000); } const z = Cust.z, h = (Cust.cfg.person[0] === 'm' ? 1.80 : 1.72) * Cust.cfg.height, ty = .9 * (1 - z) + (h - .16) * z, dist = 4.5 * (1 - z) + 1.35 * z; Cust.cam.position.set(0, ty + .12 * (1 - z), -dist); Cust.cam.lookAt(0, ty, 0); R.render(S, Cust.cam); };
  const loop = now => { if (!Cust.open) return; requestAnimationFrame(loop); Cust.frame(now); }; Cust.loop = loop;
  $c('.cs-tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; Cust.tab = b.dataset.t; Cust.zoom = ['hair', 'face'].includes(Cust.tab) ? 1 : 0; renderUI(); });
  $c('.cs-panel').addEventListener('click', e => { const b = e.target.closest('button[data-k]'); if (!b) return; const { k, v } = b.dataset; if (k === 'acc') { const i = Cust.cfg.acc.indexOf(v); if (i >= 0) Cust.cfg.acc.splice(i, 1); else { if (v === 'cap') Cust.cfg.acc = Cust.cfg.acc.filter(a => a !== 'headphones'); if (v === 'headphones') Cust.cfg.acc = Cust.cfg.acc.filter(a => a !== 'cap'); Cust.cfg.acc.push(v); } } else Cust.cfg[k] = v; Cust.cfg = normalise(Cust.cfg); rebuild(); renderUI(); });
  $c('.cs-panel').addEventListener('input', e => { if (e.target.id === 'csH') { Cust.cfg.height = +e.target.value; e.target.nextElementSibling.textContent = Math.round((SRC[Cust.cfg.person].sex === 'm' ? 178 : 170) * Cust.cfg.height) + ' cm'; } if (e.target.id === 'csName') Cust.cfg.name = e.target.value.slice(0, 18); clearTimeout(Cust._t); Cust._t = setTimeout(rebuild, 300); });
  const pickR = a => a[Math.floor(Math.random() * a.length)][0];
  $c('#csRand').onclick = () => { const p = pickR(OPTIONS.person), sx = SRC[p].sex; Cust.cfg = normalise({ name: Cust.cfg.name, person: p, top: pickR(OPTIONS.top[sx]), topColor: pickR(OPTIONS.topColor), bottom: pickR(OPTIONS.bottom[sx]), bottomColor: pickR(OPTIONS.bottomColor), hairColor: pickR(OPTIONS.hairColor), glasses: pickR(OPTIONS.glasses), glassColor: pickR(OPTIONS.glassColor), build: pickR(OPTIONS.build), height: +(.95 + Math.random() * .1).toFixed(2), acc: ['lanyard', 'watch', 'backpack'].filter(() => Math.random() < .5) }); rebuild(); renderUI(); };
  $c('#csReset').onclick = () => { Cust.cfg = normalise({ name: Cust.cfg.name }); rebuild(); renderUI(); };
  $c('#csWalk').onclick = e => { Cust.walk = !Cust.walk; e.currentTarget.classList.toggle('on', Cust.walk); };
  $c('#csFace').onclick = () => { Cust.zoom = Cust.zoom > .5 ? 0 : 1; };
  $c('#csCancel').onclick = () => close(false); $c('#csSave').onclick = () => close(true);
  addEventListener('keydown', e => { if (!Cust.open) return; e.stopImmediatePropagation(); if (e.code === 'Escape') { e.preventDefault(); close(false); } }, true);
}
function openCustomiser(cfg, onDone) { Cust.cfg = normalise(cfg); Cust.onDone = onDone; Cust.open = true; Cust.tab = 'person'; Cust.zoom = 0; document.getElementById('cust').classList.remove('hide'); if (!Cust.R) setupPreview(); rebuild(); renderUI(); requestAnimationFrame(Cust.loop); }
function close(saveIt) { if (!Cust.open) return; Cust.open = false; document.getElementById('cust').classList.add('hide'); if (saveIt) save(Cust.cfg); if (Cust.onDone) Cust.onDone(saveIt ? normalise(Cust.cfg) : null); }

window.Avatar = { build, animate, sit, wave, aim, dispose, load, save, normalise, openCustomiser, OPTIONS, DEFAULT, _cust: Cust };
})();

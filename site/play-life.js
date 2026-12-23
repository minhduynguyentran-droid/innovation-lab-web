/* Innovation Lab Simulator: life in the lab, added 29 Nov 2026.
   Gestures for everyone (the visitor and the people in the lab), built on the motion-captured idle and walk
   by aiming limbs: two-bone reach (IK) for hands, finger curls, head and spine turns.
   Life.pose(g, list, t)   apply gestures to an avatar after Avatar.animate (and Avatar.sit)
   Life.visitorPose(...)   the visitor: holding, drinking, greetings, photo poses
   The behaviour of the people (jobs, reactions, groups, tours) is further down. */
(function () {
'use strict';
const T = THREE;
const V = () => new T.Vector3();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ang = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const sm = x => x * x * (3 - 2 * x);

/* ---------- body frame ---------- */
const _s = V(), _e = V(), _h = V(), _d = V(), _p = V(), _t = V(), _u = V();
function frame(g) { const f = g.rotation.y; return { f, right: new T.Vector3(Math.cos(f), 0, -Math.sin(f)), fwd: new T.Vector3(-Math.sin(f), 0, -Math.cos(f)), up: new T.Vector3(0, 1, 0) }; }
/* a point in front of the body: (r right, y up from the floor, f forward), in metres, scaled to this avatar's height */
function local(g, r, y, f, out) { const F = frame(g), hs = (g.userData.cfg && g.userData.cfg.height) || 1; return (out || V()).set(g.position.x, g.position.y, g.position.z).addScaledVector(F.right, r * hs).addScaledVector(F.fwd, f * hs).add(_u.set(0, y * hs, 0)); }
function bone(g, side, name) { return g.userData.bones['Bip01_' + (side ? side + '_' : '') + name]; }

/* aim a bone so its child lies along dir (world space), blended by k. A copy of Avatar.aim, so poses never depend on another file's version */
const _av = V(), _aw = V(), _at = V(), _aq = new T.Quaternion(), _ar = new T.Quaternion(), _ai = new T.Quaternion(), _aq2 = new T.Quaternion();
function aim(b, child, dir, k) { if (!b || !child || !b.parent) return; b.getWorldPosition(_av); child.getWorldPosition(_aw); _aw.sub(_av); if (_aw.lengthSq() < 1e-10 || dir.lengthSq() < 1e-10) return; _aw.normalize();
  _ar.setFromUnitVectors(_aw, _at.copy(dir).normalize()); _ai.set(0, 0, 0, 1).slerp(_ar, k); b.parent.getWorldQuaternion(_aq); _aq2.copy(_aq).invert().multiply(_ai).multiply(_aq); b.quaternion.premultiply(_aq2); b.updateMatrixWorld(true); }
/* two-bone reach: put the hand (wrist) at P, elbow towards the pole direction. k blends from the current pose */
function reach(g, side, P, pole, k) {
  if (k <= 0.001) return; const B = g.userData.bones, up = B['Bip01_' + side + '_UpperArm'], fo = B['Bip01_' + side + '_Forearm'], ha = B['Bip01_' + side + '_Hand']; if (!up || !fo || !ha) return;
  g.updateMatrixWorld(true); up.getWorldPosition(_s); fo.getWorldPosition(_e); ha.getWorldPosition(_h);
  const L1 = _s.distanceTo(_e), L2 = _e.distanceTo(_h); _d.copy(P).sub(_s); let d = _d.length(); if (d < 1e-4) return; _d.divideScalar(d); d = clamp(d, Math.abs(L1 - L2) + 1e-3, L1 + L2 - 1e-3);
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  _p.copy(pole).addScaledVector(_d, -pole.dot(_d)); if (_p.lengthSq() < 1e-6) _p.set(0, -1, 0); _p.normalize();
  _t.copy(_s).addScaledVector(_d, a).addScaledVector(_p, h).sub(_s); aim(up, fo, _t, k);
  fo.getWorldPosition(_e); _t.copy(P).sub(_e); aim(fo, ha, _t, k);
}
/* two-bone chain to a point (legs) */
function chain(a, b, c, P, pole, k) { if (!a || !b || !c || k <= 0.001) return; a.getWorldPosition(_s); b.getWorldPosition(_e); c.getWorldPosition(_h);
  const L1 = _s.distanceTo(_e), L2 = _e.distanceTo(_h); _d.copy(P).sub(_s); let d = _d.length(); if (d < 1e-4) return; _d.divideScalar(d); d = clamp(d, Math.abs(L1 - L2) + 1e-3, L1 + L2 - 1e-3);
  const x = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - x * x)); _p.copy(pole).addScaledVector(_d, -pole.dot(_d)); if (_p.lengthSq() < 1e-6) return; _p.normalize();
  _t.copy(_s).addScaledVector(_d, x).addScaledVector(_p, h).sub(_s); aim(a, b, _t, k); b.getWorldPosition(_e); _t.copy(P).sub(_e); aim(b, c, _t, k); }
/* lower the body by c metres and bend the knees so the feet stay on the floor */
const _f1 = V(), _f2 = V(), _kp = V();
function crouch(g, c) { if (c < 0.005) return; const B = g.userData.bones, lf = B.Bip01_L_Foot, rf = B.Bip01_R_Foot; if (!lf || !rf) return; g.updateMatrixWorld(true); lf.getWorldPosition(_f1); rf.getWorldPosition(_f2);
  g.position.y -= c; g.updateMatrixWorld(true); const F = frame(g); _kp.copy(F.fwd);
  chain(B.Bip01_L_Thigh, B.Bip01_L_Calf, lf, _f1, _kp, 1); chain(B.Bip01_R_Thigh, B.Bip01_R_Calf, rf, _f2, _kp, 1); }
/* pull a target in towards the shoulder so it is never more than max metres away (scaled by height) */
function within(g, side, P, max) { const sh = g.userData.bones['Bip01_' + side + '_UpperArm']; if (!sh) return P; g.updateMatrixWorld(true); sh.getWorldPosition(_wv); const hs = (g.userData.cfg && g.userData.cfg.height) || 1, d = P.distanceTo(_wv), m = max * hs; if (d > m) P.sub(_wv).multiplyScalar(m / d).add(_wv); return P; }
const _wv = V();
/* aim a whole arm straight along a direction (pointing, arms up) */
function straight(g, side, dir, k) { const B = g.userData.bones; aim(B['Bip01_' + side + '_UpperArm'], B['Bip01_' + side + '_Forearm'], dir, k); aim(B['Bip01_' + side + '_Forearm'], B['Bip01_' + side + '_Hand'], dir, k); }
/* fingers: 0 thumb, 1 index, 2 middle, 3 ring, 4 little; amt 0 open to 1 fist */
const CURL = [[0.35, 0.5, 0.5], [1.1, 1.45, 0.9], [1.1, 1.45, 0.9], [1.1, 1.45, 0.9], [1.1, 1.45, 0.9]];
function fingers(g, side, amts, k) {
  const B = g.userData.bones, sg = SIGN.curl * (side === 'L' ? SIGN.curlL : 1);
  for (let i = 0; i < 5; i++) { const a = amts[i] * k; if (Math.abs(a) < 0.01) continue; const n = 'Bip01_' + side + '_Finger' + i;
    [n, n + '1', n + '2'].forEach((nm, j) => { const b = B[nm]; if (b) b.rotateZ(sg * CURL[i][j] * a); }); }
}
const HANDS = { open: [0, 0, 0, 0, 0], relax: [0.15, 0.25, 0.3, 0.35, 0.4], fist: [0.6, 1, 1, 1, 1], point: [0.6, 0, 1, 1, 1], thumb: [-0.4, 1, 1, 1, 1], peace: [0.7, 0, 0, 1, 1], grip: [0.35, 0.55, 0.6, 0.65, 0.7], phone: [0.3, 0.45, 0.5, 0.55, 0.6] };
/* head and neck towards a world point (or yaw/pitch numbers), shared 40 / 60 */
function look(g, P, k, maxYaw) {
  const B = g.userData.bones, hd = B.Bip01_Head, nk = B.Bip01_Neck; if (!hd || k <= 0.001) return;
  let yaw, pitch;
  if (P.isVector3) { g.updateMatrixWorld(true); hd.getWorldPosition(_h); const dx = P.x - _h.x, dz = P.z - _h.z; yaw = ang(g.rotation.y, Math.atan2(-dx, -dz)); pitch = Math.atan2(P.y - _h.y, Math.hypot(dx, dz)); }
  else { yaw = P.yaw || 0; pitch = P.pitch || 0; }
  const my = maxYaw || 1.25; yaw = clamp(yaw, -my, my) * k; pitch = clamp(pitch, -0.7, 0.55) * k;
  if (nk) { nk.rotateX(SIGN.yaw * yaw * 0.4); nk.rotateZ(SIGN.pitch * pitch * 0.4); }
  hd.rotateX(SIGN.yaw * yaw * (nk ? 0.6 : 1)); hd.rotateZ(SIGN.pitch * pitch * (nk ? 0.6 : 1));
  return yaw;
}
/* spine: bend forward (+) or back, twist left or right, lean sideways */
function spine(g, bend, twist, lean) {
  const B = g.userData.bones; ['Bip01_Spine1', 'Bip01_Spine2'].forEach(n => { const b = B[n]; if (!b) return; if (bend) b.rotateZ(SIGN.bend * bend * 0.5); if (twist) b.rotateX(SIGN.yaw * twist * 0.5); if (lean) b.rotateY(SIGN.lean * lean * 0.5); });
}
function shrugK(g, k) { const B = g.userData.bones; ['L', 'R'].forEach(s => { const c = B['Bip01_' + s + '_Clavicle']; if (c) c.rotateZ(SIGN.shrug * (s === 'L' ? SIGN.shrugL : 1) * 0.28 * k); }); }
/* axis signs of the Biped rig, checked by eye on the Rocketbox people */
const SIGN = { yaw: -1, pitch: -1, bend: 1, lean: 1, curl: 1, curlL: 1, shrug: 1, shrugL: 1 };

/* where the mouth and the ear are, for drinking and phone calls */
function headPoint(g, f, y, r, out) { const hd = g.userData.bones.Bip01_Head; g.updateMatrixWorld(true); hd.getWorldPosition(out); const F = frame(g); return out.addScaledVector(F.fwd, f).addScaledVector(F.right, r).add(_u.set(0, y, 0)); }

/* ---------- gestures: each is (g, k, t, o) with k the blend 0..1, t time in seconds, o options ---------- */
const POLE = (g, side, out, down = 1, outw = 0.45, back = 0.25) => { const F = frame(g); return (out || V()).copy(F.up).multiplyScalar(-down).addScaledVector(F.right, side === 'R' ? outw : -outw).addScaledVector(F.fwd, -back); };
const _P = V(), _Q = V(), _O = V();
const G = {
  /* arms bent, the hand in front of the body at chest height: carrying a cup or a part */
  hold(g, k, t, o) { const s = (o && o.side) || 'R', sx = s === 'R' ? 1 : -1; reach(g, s, local(g, 0.13 * sx, 1.08, 0.3, _P), POLE(g, s, _O, 1, 0.3, 0.5), k); fingers(g, s, HANDS.grip, k); },
  holdBox(g, k) { ['L', 'R'].forEach(s => { const sx = s === 'R' ? 1 : -1; reach(g, s, local(g, 0.17 * sx, 1.0, 0.32, _P), POLE(g, s, _O, 1, 0.6, 0.3), k); fingers(g, s, HANDS.grip, k); }); },
  drink(g, k, t, o) { const s = (o && o.side) || 'R', sx = s === 'R' ? 1 : -1; headPoint(g, 0.13, -0.11, 0.03 * sx, _P); reach(g, s, _P, POLE(g, s, _O, 1, 0.7, 0.1), k); fingers(g, s, HANDS.grip, k); look(g, { pitch: 0.22 }, k); },
  wave(g, k, t, o) { const s = (o && o.side) || 'R', sx = s === 'R' ? 1 : -1, w = Math.sin(t * 9) * 0.09; reach(g, s, local(g, 0.38 * sx + w, 1.62, 0.12, _P), POLE(g, s, _O, 0.4, 1, 0.3), k); fingers(g, s, HANDS.open, k); },
  beckon(g, k, t, o) { const s = 'R', w = (Math.sin(t * 7) * 0.5 + 0.5) * 0.12; reach(g, s, local(g, 0.26, 1.28, 0.42 - w, _P), POLE(g, s, _O, 1, 0.5, 0.3), k); fingers(g, s, [0.2, w * 6, w * 6, w * 6, w * 6], k); },
  point(g, k, t, o) { const s = (o && o.side) || 'R', F = frame(g); let dir; if (o && o.at) { g.updateMatrixWorld(true); bone(g, s, 'UpperArm').getWorldPosition(_Q); dir = _P.copy(o.at).sub(_Q).normalize(); dir.y = Math.max(dir.y, -0.4); } else dir = _P.copy(F.fwd).addScaledVector(F.up, 0.1); straight(g, s, dir, k); fingers(g, s, HANDS.point, k); },
  /* talking hands: both forearms forward, palms open, moving with the words */
  talk(g, k, t, o) { const p = (o && o.ph) || 0;
    ['L', 'R'].forEach((s, i) => { const sx = i ? 1 : -1, w = Math.sin(t * 2.3 + i * 2.1 + p) * 0.5 + Math.sin(t * 3.7 + i + p) * 0.5, lift = Math.max(0, w);
      reach(g, s, local(g, (0.2 + 0.06 * w) * sx, 0.98 + lift * 0.16, 0.28 + lift * 0.08, _P), POLE(g, s, _O, 1, 0.55, 0.35), k * (0.55 + 0.45 * lift)); fingers(g, s, HANDS.relax, k); }); },
  clap(g, k, t) { const c = Math.abs(Math.sin(t * 7.5)) * 0.07; ['L', 'R'].forEach(s => { const sx = s === 'R' ? 1 : -1; reach(g, s, local(g, (0.03 + c) * sx, 1.24, 0.3, _P), POLE(g, s, _O, 1, 0.8, 0.2), k); fingers(g, s, HANDS.open, k); }); },
  cheer(g, k, t) { const b = Math.sin(t * 8) * 0.05; ['L', 'R'].forEach(s => { const sx = s === 'R' ? 1 : -1; reach(g, s, local(g, 0.32 * sx, 2.0 + b, 0.08, _P), POLE(g, s, _O, 0.2, 1, 0.2), k); fingers(g, s, HANDS.fist, k); }); look(g, { pitch: 0.2 }, k); },
  highfive(g, k, t, o) { const P = o && o.at ? within(g, 'R', _Q.copy(o.at), 0.5) : local(g, 0.22, 1.72, 0.42, _Q); reach(g, 'R', P, POLE(g, 'R', _O, 0.6, 0.9, 0.2), k); fingers(g, 'R', HANDS.open, k); },
  shake(g, k, t, o) { const pump = Math.sin(t * 9) * 0.035 * clamp((o && o.pump) || 0, 0, 1), P = (o && o.at) ? within(g, 'R', _Q.copy(o.at), 0.5) : local(g, 0.1, 1.0, 0.42, _Q); P.y += pump; reach(g, 'R', P, POLE(g, 'R', _O, 1, 0.4, 0.4), k); fingers(g, 'R', HANDS.grip, k); },
  thumb(g, k) { reach(g, 'R', local(g, 0.24, 1.25, 0.34, _P), POLE(g, 'R', _O, 1, 0.6, 0.3), k); fingers(g, 'R', HANDS.thumb, k); },
  peace(g, k) { reach(g, 'R', local(g, 0.22, 1.68, 0.18, _P), POLE(g, 'R', _O, 0.6, 1, 0.1), k); fingers(g, 'R', HANDS.peace, k); },
  crossed(g, k) { reach(g, 'R', local(g, -0.12, 1.2, 0.17, _P), POLE(g, 'R', _O, 1, 0.9, -0.3), k); reach(g, 'L', local(g, 0.12, 1.17, 0.15, _P), POLE(g, 'L', _O, 1, 0.9, -0.3), k); fingers(g, 'R', HANDS.relax, k); fingers(g, 'L', HANDS.relax, k); },
  hips(g, k) { ['L', 'R'].forEach(s => { const sx = s === 'R' ? 1 : -1; reach(g, s, local(g, 0.2 * sx, 0.98, 0.0, _P), POLE(g, s, _O, 0.1, 1, 0.3), k); fingers(g, s, HANDS.relax, k); }); },
  shrug(g, k) { ['L', 'R'].forEach(s => { const sx = s === 'R' ? 1 : -1; reach(g, s, local(g, 0.32 * sx, 1.02, 0.25, _P), POLE(g, s, _O, 1, 0.5, 0.4), k); fingers(g, s, HANDS.open, k); }); shrugK(g, k); look(g, { yaw: 0, pitch: 0.06 }, k); },
  stretch(g, k, t) { ['L', 'R'].forEach(s => { const sx = s === 'R' ? 1 : -1; reach(g, s, local(g, 0.1 * sx, 2.1, -0.02, _P), POLE(g, s, _O, -0.3, 1, 0.3), k); fingers(g, s, HANDS.open, k); }); spine(g, -0.18 * k, 0, 0); look(g, { pitch: 0.3 }, k); },
  yawn(g, k) { headPoint(g, 0.12, -0.09, 0.0, _P); reach(g, 'R', _P, POLE(g, 'R', _O, 1, 0.8, 0), k); fingers(g, 'R', HANDS.relax, k); look(g, { pitch: 0.3 }, k); },
  phone(g, k, t) { reach(g, 'R', local(g, 0.05, 1.18, 0.3, _P), POLE(g, 'R', _O, 1, 0.5, 0.4), k); reach(g, 'L', local(g, -0.02, 1.16, 0.3, _P), POLE(g, 'L', _O, 1, 0.5, 0.4), k * 0.85); fingers(g, 'R', HANDS.phone, k); look(g, { pitch: -0.5, yaw: 0 }, k); },
  call(g, k) { headPoint(g, 0.0, 0.0, 0.1, _P); reach(g, 'R', _P, POLE(g, 'R', _O, 1, 0.9, 0), k); fingers(g, 'R', HANDS.phone, k); },
  raise(g, k, t) { reach(g, 'R', local(g, 0.2, 2.05, 0.05, _P), POLE(g, 'R', _O, -0.2, 1, 0.3), k); fingers(g, 'R', HANDS.open, k); },
  laugh(g, k, t) { spine(g, -0.08 * k + Math.sin(t * 14) * 0.03 * k, 0, 0); look(g, { pitch: 0.28 + Math.sin(t * 14) * 0.04 }, k); ['L', 'R'].forEach(s => { const sx = s === 'R' ? 1 : -1; reach(g, s, local(g, 0.14 * sx, 0.98, 0.2, _P), POLE(g, s, _O, 1, 0.5, 0.3), k * 0.7); }); },
  nod(g, k, t) { look(g, { pitch: -Math.abs(Math.sin(t * 6)) * 0.28 }, k); },
  no(g, k, t) { look(g, { yaw: Math.sin(t * 8) * 0.35 }, k); },
  lean(g, k) { spine(g, 0.45 * k, 0, 0); },
  write(g, k, t) { const w = Math.sin(t * 9) * 0.015, v = Math.sin(t * 4.3) * 0.02; reach(g, 'R', local(g, 0.08 + w, 0.8, 0.42 + v, _P), POLE(g, 'R', _O, 1, 0.7, 0.3), k); fingers(g, 'R', HANDS.grip, k); reach(g, 'L', local(g, -0.15, 0.79, 0.4, _P), POLE(g, 'L', _O, 1, 0.6, 0.3), k * 0.8); look(g, { pitch: -0.55 }, k); },
  mouse(g, k, t) { const w = Math.sin(t * 1.7) * 0.03, v = Math.sin(t * 2.3) * 0.02; reach(g, 'R', local(g, 0.24 + w, 0.79, 0.42 + v, _P), POLE(g, 'R', _O, 1, 0.6, 0.3), k); fingers(g, 'R', HANDS.relax, k); },
  ftest(g, k, t, o) { reach(g, 'R', local(g, 0.12, 1.5, 0.38, _P), POLE(g, 'R', _O, 1, 0.5, 0.3), k); fingers(g, 'R', (o && o.f) || HANDS.fist, k); },
  pick(g, k, t, o) { /* reach to a table, bin or the floor: bend the knees for low things, lean in, the hand opens on the way and closes on the item */
    const P = (o && o.at) ? _Q.copy(o.at) : local(g, 0.12, 0.85, 0.45, _Q), hs = (g.userData.cfg && g.userData.cfg.height) || 1, low = clamp((1.0 * hs - P.y) / (0.8 * hs), 0, 1);
    crouch(g, 0.42 * hs * low * low * k); spine(g, (0.3 + 0.4 * low) * k, 0, 0); g.updateMatrixWorld(true); within(g, 'R', P, 0.62); P.y = Math.max(P.y, 0.05);
    reach(g, 'R', P, POLE(g, 'R', _O, 1, 0.2, 0.35), k); look(g, P, k * 0.8, 1.0); fingers(g, 'R', (o && o.t0 && performance.now() - o.t0 > 330) ? HANDS.grip : HANDS.open, k); },
  give(g, k, t, o) { const P = o && o.at ? within(g, 'R', _Q.copy(o.at), 0.52) : local(g, 0.1, 1.08, 0.5, _Q); reach(g, 'R', P, POLE(g, 'R', _O, 1, 0.4, 0.3), k); fingers(g, 'R', HANDS.grip, k); }
};
function pose(g, list, t) {
  if (!g || !g.userData.ready) return;
  for (const p of list) { if (!p || p.k <= 0.001) continue; const fn = G[p.n]; if (fn) fn(g, p.k, t + (p.ph || 0), p.o); }
}

/* =====================================================================
   LIFE IN THE LAB
   ===================================================================== */
let A = null; const SV = () => { const s = A.SAVE; return s.life || (s.life = { visits: 0, helped: 0, chose: {}, toured: false, high5: 0, crowd: false }); };
const persist = () => A && A.persist && A.persist();
const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const NPCs = () => (window.NPC ? NPC.list : []);
const byId = id => NPCs().find(n => n.r.id === id);
const head = (n, out) => { out = out || V(); const h = n.g.userData.bones && n.g.userData.bones.Bip01_Head; if (h) { n.g.updateMatrixWorld(true); h.getWorldPosition(out); } else out.set(n.x, n.sitK > 0.5 ? 1.2 : 1.6, n.z); return out; };
const vhead = out => { out = out || V(); if (A.S.view === 'fp' && !A.S.selfie) return out.copy(A.cam.position); const av = A.avatar, h = av && av.userData.bones && av.userData.bones.Bip01_Head; if (h && av.visible) { av.updateMatrixWorld(true); return h.getWorldPosition(out); } return out.set(A.P.x, A.S.seat ? 1.2 : 1.6, A.P.z); };
const free = n => !n.job && !(n.say > 0) && !n.gone;

/* ---------- gesture layers on a person: { n, k, kt, life, o, ph } ---------- */
function gest(n, name, dur, o, extra) {
  let e = n.G.find(q => q.n === name); if (!e) { e = { n: name, k: 0, ph: Math.random() * 6 }; n.G.push(e); }
  Object.assign(e, { kt: 1, life: dur === undefined ? 2 : dur, o: o || null, fade: 0.35 }, extra || {}); return e;
}
function ungest(n, name) { n.G.forEach(q => { if (!name || q.n === name) q.kt = 0; }); }
function layers(list, dt) {
  for (let i = list.length - 1; i >= 0; i--) { const q = list[i]; if (q.life !== Infinity) { q.life -= dt; if (q.life <= 0) q.kt = 0; }
    const r = dt / (q.fade || 0.35); q.k = q.kt > q.k ? Math.min(q.kt, q.k + r) : Math.max(q.kt, q.k - r); if (q.kt === 0 && q.k === 0) list.splice(i, 1); }
}

/* ---------- small things people hold ---------- */
const MAT = {}; const mat = (c, r, m) => MAT[c + r + m] || (MAT[c + r + m] = new T.MeshStandardMaterial({ color: new T.Color(c).convertSRGBToLinear(), roughness: r === undefined ? 0.5 : r, metalness: m || 0 }));
function cupMesh(color) { const g = new T.Group(), w = mat('#f4f4f2', 0.4);
  const body = new T.Mesh(new T.CylinderGeometry(0.04, 0.032, 0.1, 18, 1, true), w); body.position.y = 0.05; const base = new T.Mesh(new T.CircleGeometry(0.032, 18), w); base.rotation.x = -Math.PI / 2; base.position.y = 0.002;
  const sleeve = new T.Mesh(new T.CylinderGeometry(0.0405, 0.036, 0.04, 18, 1, true), mat('#19A7AC', 0.6)); sleeve.position.y = 0.05;
  const top = new T.Mesh(new T.CircleGeometry(0.037, 18), mat(color || '#5a3a22', 0.2)); top.rotation.x = -Math.PI / 2; top.position.y = 0.088; g.add(body, base, sleeve, top); g.userData.fill = top; return g; }
function phoneMesh() { const g = new T.Group(); const b = new T.Mesh(new T.BoxGeometry(0.072, 0.15, 0.008), mat('#1b1d22', 0.3, 0.4)); g.add(b);
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'); const gr = x.createLinearGradient(0, 0, 64, 128); gr.addColorStop(0, '#19A7AC'); gr.addColorStop(1, '#13246B'); x.fillStyle = gr; x.fillRect(0, 0, 64, 128); x.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 6; i++) x.fillRect(8, 14 + i * 18, 20 + (i * 13) % 30, 8);
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; const s = new T.Mesh(new T.PlaneGeometry(0.064, 0.138), new T.MeshBasicMaterial({ map: t, toneMapped: false })); s.position.z = 0.0042; g.add(s); return g; }
function tabletMesh() { const g = phoneMesh(); g.scale.set(2.4, 1.55, 1); return g; }
function notebookMesh() { const g = new T.Group(); const b = new T.Mesh(new T.BoxGeometry(0.15, 0.012, 0.21), mat('#13246B', 0.7)); b.position.y = 0.006; const p = new T.Mesh(new T.BoxGeometry(0.14, 0.004, 0.2), mat('#f6f4ee', 0.9)); p.position.y = 0.013; g.add(b, p); return g; }
function boxMesh() { const g = new T.Group(); const b = new T.Mesh(new T.BoxGeometry(0.34, 0.18, 0.24), mat('#c9a26c', 0.85)); b.position.y = 0.09; const tp = new T.Mesh(new T.BoxGeometry(0.345, 0.004, 0.06), mat('#d8c39a', 0.7)); tp.position.y = 0.181; const lb = new T.Mesh(new T.PlaneGeometry(0.12, 0.07), mat('#19A7AC', 0.5)); lb.position.set(0, 0.1, 0.1205); g.add(b, tp, lb); return g; }
function sandwichMesh() { const g = new T.Group(); const br = mat('#e3c28b', 0.8); [0, 0.022].forEach(y => { const m = new T.Mesh(new T.CylinderGeometry(0.055, 0.055, 0.012, 3), br); m.position.y = y + 0.006; m.rotation.y = 0.5; g.add(m); }); const f = new T.Mesh(new T.CylinderGeometry(0.057, 0.057, 0.01, 3), mat('#6aa84f', 0.7)); f.position.y = 0.017; f.rotation.y = 0.5; g.add(f); return g; }
/* items the visitor can carry (ids start with x:): x:cup:#hex, x:print:kind:pr:name, x:tag:NAME */
function item(id) {
  const p = id.split(':'), k = p[1];
  if (k === 'cup') return cupMesh(p[2]);
  if (k === 'print' && window.__printShape) { const m = new T.MeshStandardMaterial({ color: new T.Color(p[3] === 'fdm' ? '#19A7AC' : '#b9c2cc').convertSRGBToLinear(), roughness: p[3] === 'fdm' ? 0.65 : 0.25 }); const g = window.__printShape(p[2], m); g.scale.setScalar(1.3); return g; }
  if (k === 'tag' && window.__nameTag) { const g = new T.Group(), m = window.__nameTag(p.slice(2).join(':')); m.position.y = 0.002; g.add(m); return g; }
  return boxMesh();
}
function itemName(id) { const p = id.split(':'), k = p[1]; if (k === 'cup') return 'Coffee'; if (k === 'print') return p.slice(4).join(':') || '3D print'; if (k === 'tag') return 'Name tag: ' + p.slice(2).join(':'); return 'Item'; }
/* place a held thing at a hand, upright and turned with the body; tilt for drinking or reading */
const _hp = V();
function attach(m, g, side, kind, tilt) {
  const B = g.userData.bones, h = B && (B['Bip01_' + side + '_Hand'] || B['Bip01_' + side + '_Forearm']); if (!h) return false;
  const F = frame(g); g.updateMatrixWorld(true);
  if (kind === 'box') { const l = B.Bip01_L_Hand, r = B.Bip01_R_Hand; l.getWorldPosition(_hp); r.getWorldPosition(_p); _hp.add(_p).multiplyScalar(0.5); m.position.copy(_hp).addScaledVector(F.fwd, 0.04).add(_u.set(0, -0.13, 0)); m.rotation.set(0, F.f, 0); return true; }
  h.getWorldPosition(_hp); const sx = side === 'R' ? 1 : -1;
  if (kind === 'phone' || kind === 'tablet') { m.position.copy(_hp).addScaledVector(F.fwd, 0.07).addScaledVector(F.right, -0.03 * sx).add(_u.set(0, 0.02, 0)); m.rotation.set(0, F.f, 0); m.rotateX(-1.0 + (tilt || 0)); return true; }
  if (kind === 'call') { m.position.copy(_hp).addScaledVector(F.fwd, 0.03).add(_u.set(0, 0.06, 0)); m.rotation.set(0, F.f + sx * Math.PI / 2, 0); return true; }
  m.position.copy(_hp).addScaledVector(F.fwd, 0.055).addScaledVector(F.right, -0.015 * sx).add(_u.set(0, -0.085, 0)); m.rotation.set(0, F.f, 0); if (tilt) m.rotateX(-tilt);
  return true;
}
function holdItem(n, side, mesh, kind) { dropItem(n, side); mesh.userData.kind = kind || 'cup'; mesh.traverse(o => { if (o.isMesh) { o.castShadow = false; o.frustumCulled = false; } }); A.scene.add(mesh); n.items[side] = mesh; return mesh; }
function dropItem(n, side) { const m = n.items[side]; if (m) A.scene.remove(m); n.items[side] = null; return m; }
/* a cup or notebook on the desk in front of a seated person */
function deskSpot(n, along, side) { const s = n.seat, f = s.face, x = s.x - Math.sin(f) * along + Math.cos(f) * side, z = s.z - Math.cos(f) * along - Math.sin(f) * side, y = A.topAt(x, z, 1.3); return y > 0.55 && y < 1.15 ? [x, y, z] : null; }

/* ---------- speech bubbles in the world (short remarks, not the talk panel) ---------- */
function bubble() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding;
  const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: true })); s.renderOrder = 21; s.visible = false;
  s.userData.set = txt => { const x = c.getContext('2d'); x.clearRect(0, 0, 512, 128); x.font = '600 34px Barlow, Arial'; const w = Math.min(492, x.measureText(txt).width + 48), x0 = (512 - w) / 2;
    x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); if (x.roundRect) x.roundRect(x0, 14, w, 72, 36); else x.rect(x0, 14, w, 72); x.fill(); x.beginPath(); x.moveTo(236, 84); x.lineTo(256, 110); x.lineTo(270, 84); x.fill();
    x.fillStyle = '#0B1640'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 256, 51, 470); t.needsUpdate = true; };
  s.scale.set(0.95, 0.24, 1); A.scene.add(s); return s;
}
let barkN = 0;
function bark(n, text, dur) {
  if (!n || !n.g || n.gone) return; const dV = Math.hypot(A.P.x - n.x, A.P.z - n.z); if (dV > 10) return;
  if (window.NPC && NPC.talking === n) return; /* their words are already in the panel */
  if (!n.bub) n.bub = bubble(); n.bub.userData.set(text); n.bub.visible = true; n.bubT = dur || Math.max(2.4, text.split(' ').length * 0.35 + 1.2); n.moodT = 0;
}
/* ---------- moods: a small icon over a head for a few seconds when it changes ---------- */
const ICON = {};
function icon(kind) {
  if (ICON[kind]) return ICON[kind];
  const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d');
  x.fillStyle = 'rgba(9,17,48,.88)'; x.beginPath(); x.arc(48, 48, 44, 0, 7); x.fill(); x.strokeStyle = '#19A7AC'; x.lineWidth = 4; x.stroke(); x.fillStyle = x.strokeStyle = '#fff'; x.lineWidth = 5; x.lineCap = 'round';
  if (kind === 'idea') { x.fillStyle = '#F2C94C'; x.beginPath(); x.arc(48, 42, 18, 0, 7); x.fill(); x.fillStyle = '#fff'; x.fillRect(40, 60, 16, 12); }
  else if (kind === 'coffee') { x.beginPath(); x.moveTo(30, 40); x.lineTo(34, 70); x.lineTo(58, 70); x.lineTo(62, 40); x.closePath(); x.fill(); x.beginPath(); x.arc(64, 52, 8, -1.3, 1.3); x.stroke(); }
  else if (kind === 'focus') { x.beginPath(); x.arc(48, 52, 22, Math.PI, 0); x.stroke(); x.fillRect(22, 50, 10, 18); x.fillRect(64, 50, 10, 18); }
  else if (kind === 'happy') { x.fillStyle = '#F2A93B'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 11 : 26; x.lineTo(48 + Math.cos(a) * r, 48 + Math.sin(a) * r); } x.fill(); }
  else if (kind === 'chat') { [32, 48, 64].forEach(px => { x.beginPath(); x.arc(px, 48, 6, 0, 7); x.fill(); }); }
  else if (kind === 'music') { x.beginPath(); x.moveTo(40, 66); x.lineTo(40, 30); x.lineTo(62, 26); x.lineTo(62, 60); x.stroke(); x.beginPath(); x.arc(36, 66, 7, 0, 7); x.fill(); x.beginPath(); x.arc(58, 60, 7, 0, 7); x.fill(); }
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return (ICON[kind] = new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false }));
}
function mood(n, kind, dur) { if (!n.g) return; if (n.moodK === kind && n.moodT > 0) return; n.moodK = kind; n.moodT = dur || 3.5;
  if (!n.moodS) { n.moodS = new T.Sprite(icon(kind)); n.moodS.scale.set(0.16, 0.16, 1); n.moodS.renderOrder = 20; A.scene.add(n.moodS); } n.moodS.material = icon(kind); }

/* ---------- jobs: a person's little script, written as a generator that yields seconds or a condition ---------- */
function run(n, gen, prio) { prio = prio || 1; if (!n || n.gone) return false; if (n.job && (n.jobP || 1) >= prio) return false; stop(n); n.job = gen; n.jobP = prio; n.jobW = null; n.busy = true; n.jobTalk = prio >= 2; return true; }
function stop(n) { if (n.job && n.job.return) try { n.job.return(); } catch (e) {} n.job = null; n.busy = false; n.faceTo = null; n.lookP = null; n.posing = false; if (n.goal) n.goal = null; n.path = null; }
function wait(v) { if (typeof v === 'function') return v; let left = v; return dt => (left -= dt) <= 0; }
function* walkTo(n, x, z, o) { const t0 = performance.now(); n.goal = Object.assign({ x, z, near: 0.15 }, o || {}); n.path = null; yield () => !n.goal || n.goal.done || performance.now() - t0 > 45000; n.goal = null; }
function* standUp(n) { if (!n.seat || n.up) return; n.up = true; yield () => n.sitK <= 0.001; }
function* sitBack(n) { if (!n.seat) return; if (n.up) { const st = NPC.standSpot(n); yield* walkTo(n, st[0], st[1], { near: 0.12 }); n.up = false; n.faceTo = null; yield () => n.sitK >= 1; } }
function* goHome(n) { if (n.seat) { yield* sitBack(n); return; } if (n.homeX !== undefined) { yield* walkTo(n, n.homeX, n.homeZ); n.faceTo = n.home; yield 0.6; n.faceTo = null; } }
const faceTo = (n, x, z) => { n.faceTo = Math.atan2(n.x - x, n.z - z); };
const towards = (n, x, z, d) => { const L = Math.hypot(x - n.x, z - n.z) || 1; return [x + (n.x - x) / L * d, z + (n.z - z) / L * d]; };
function think(n, dt, t) {
  layers(n.G, dt);
  if (n.bubT > 0) { n.bubT -= dt; if (n.bubT <= 0 && n.bub) n.bub.visible = false; }
  if (n.moodT > 0) n.moodT -= dt;
  if (!n.job) return;
  if (n.say > 0 && !n.jobTalk) return; /* the visitor is talking to them: the job waits */
  for (let guard = 0; guard < 6; guard++) {
    if (n.jobW && !n.jobW(dt)) return; dt = 0; let r;
    try { r = n.job.next(); } catch (e) { console.warn('Life job', n.r.id, e); r = { done: true }; }
    if (r.done) { const was = n.job; if (n.job === was) { n.job = null; n.busy = false; n.faceTo = null; n.lookP = null; n.posing = false; n.goal = null; } return; }
    n.jobW = wait(r.value || 0);
  }
}

/* ---------- the head: eye contact, glances, looking at whoever a job says; called after the body pose ---------- */
const _hv = V(), _hq = V();
function headLook(n, step, t, c) {
  const g = n.g, seated = n.sitK > 0.5, P = A.P, dV = c.dV;
  let tgt = null;
  if ((n.say > 0 && !n.busy) || n.posing) tgt = vhead(_hq);
  else if (n.lookP) tgt = typeof n.lookP === 'function' ? n.lookP(_hq) : n.lookP;
  else if (n.glanceT > 0) { n.glanceT -= step; tgt = n.glanceP; }
  else {
    /* eye contact: the visitor comes close and in front of them; people at work look up for a moment, then back to the screen */
    const yawTo = ang(n.face, Math.atan2(c.gx - P.x, c.gz - P.z)), near = dV < 4.2 && Math.abs(yawTo) < 1.75 && !n.busy && !A.S.modal;
    if (near) { n.eyeT = (n.eyeT || 0) + step; const moving = Math.hypot(P.vx || 0, P.vz || 0) > 0.3; if (!(seated && n.eyeT > 3 && (moving || dV > 2.2)) && !(n.eyeCool > 0)) tgt = vhead(_hq); else if (n.eyeT > 3) { n.eyeCool = 8; n.eyeT = 0; } }
    else n.eyeT = 0;
    if (n.eyeCool > 0) n.eyeCool -= step;
    if (near && dV < 2.2 && !n.nodded) { n.nodded = true; gest(n, 'nod', 0.9, null, { hands: false }); } if (dV > 3.5) n.nodded = false;
  }
  n.eyeK = (n.eyeK || 0) + ((tgt ? 1 : 0) - (n.eyeK || 0)) * Math.min(1, step * 4);
  if (tgt) { if (!n.lastT) n.lastT = V(); n.lastT.copy(tgt); }
  if (tgt && n.eyeK > 0.01) { look(g, n.lastT, n.eyeK, 1.2); return; }
  if (n.eyeK > 0.01 && n.lastT) look(g, n.lastT, n.eyeK, 1.2);
  /* idle: glance round, nod while chatting or teaching, eyes down on a laptop at work */
  n.lookT -= step; if (n.lookT < 0 && n.act !== 'glance') { n.look = (Math.random() - 0.5) * (seated ? 0.25 : 0.9); n.lookT = 2 + Math.random() * 4; }
  n.cur = (n.cur || 0) + (n.look - (n.cur || 0)) * Math.min(1, step * 3);
  let yaw = seated && n.act !== 'glance' ? n.cur * 0.4 : n.cur, nod = 0;
  if (seated && n.act !== 'glance' && !n.G.some(q => q.k > 0.3 && q.hands !== false)) nod = n.lap ? 0.55 : (n.seat.pc ? 0.15 : 0.1);
  if (n.r.role === 'chat' || n.r.role === 'teach') nod += Math.sin((t + n.t) * (n.r.role === 'teach' ? 2.2 : 3.1)) * 0.06;
  n.nod = (n.nod || 0) + (nod - (n.nod || 0)) * Math.min(1, step * 4);
  look(g, { yaw: yaw, pitch: -n.nod }, 1 - n.eyeK, 1.2);
}
const KIND_TILT = { cup: 1, part: 0 };
function npcPose(n, step, t, c) {
  const g = n.g; if (!g.userData.ready) return;
  const seated = n.sitK > 0.5, list = n.G.slice();
  const handsBusy = n.G.some(q => q.k > 0.2 && q.hands !== false);
  if (n.say > 0 && !handsBusy && !n.items.R) list.push({ n: 'talk', k: seated ? 0.45 : 0.85, ph: n.t }); /* talking to the visitor: hands move with the words */
  if (list.length) pose(g, list, t + n.t);
  headLook(n, step, t, c);
  for (const side of ['R', 'L']) { const m = n.items[side]; if (!m) continue; const kind = m.userData.kind; let tilt = 0;
    if (kind === 'cup') { const d = n.G.find(q => q.n === 'drink'); tilt = d ? d.k * 1.0 : 0; }
    m.visible = g.visible; attach(m, g, side, kind, tilt); }
  const hy = seated ? 1.55 : 2.0;
  if (n.bub && n.bub.visible) n.bub.position.set(c.gx, hy + 0.2, c.gz);
  if (n.moodS) { n.moodS.visible = n.moodT > 0 && !(n.bub && n.bub.visible) && c.dV < 8 && !n.mark.visible && g.visible; if (n.moodS.visible) n.moodS.position.set(c.gx, hy + 0.08, c.gz); }
}

/* ---------- the visitor: holding, drinking, greetings ---------- */
const VG = []; let drinkK = 0, sips = 0; const dbg = {};
function vgest(name, dur, o) { let e = VG.find(q => q.n === name); if (!e) { e = { n: name, k: 0 }; VG.push(e); } Object.assign(e, { kt: 1, life: dur, o: o || null, fade: 0.3 }); return e; }
/* the visitor reaches for something (picking up) or to a spot (putting down). Returns the seconds until the hand gets there, 0 when no body is shown */
function reachFor(at) {
  const av = A.avatar; if (!av || !av.visible || !av.userData.ready || A.S.view !== 'tp' || A.S.seat || A.S.drive || A.S.selfie) return 0;
  vgest('pick', 0.8, { at: at ? at.clone() : null, t0: performance.now() }); return 0.33;
}
function topItem() { const c = window.Interact && Interact._carry; return c && c.length ? c[c.length - 1] : null; }
function visitorPose(av, dt, now) {
  if (!av || !av.userData.ready) return; layers(VG, dt);
  const t = now / 1000, list = VG.slice(), top = topItem(), d = VG.find(q => q.n === 'drink');
  drinkK = d ? d.k : 0;
  if (dbg.pose) list.push({ n: dbg.pose, k: 1, o: dbg.o });
  if (top && !A.S.seat && !A.S.drive && !VG.some(q => q.k > 0.2 && q.n !== 'drink')) list.unshift({ n: 'hold', k: 1 - drinkK, o: { side: 'R' } });
  if (list.length) pose(av, list, t);
  if (window.NPC && NPC.talking && !A.S.selfie && A.S.view === 'tp') look(av, head(NPC.talking, _hq), 0.8, 1.1);
}
function attachVisitor(m, id) {
  const av = A.avatar; if (!av || !av.visible || !av.userData.ready) return false;
  const kind = /^x:cup/.test(id || '') ? 'cup' : 'part'; return attach(m, av, 'R', kind, kind === 'cup' ? drinkK * 1.0 : 0);
}
function drink() {
  const top = topItem(); if (!top || !/^x:cup/.test(top)) { A.toast('Nothing to drink', 'Make a coffee in the Lecturers Room first.', 1800); return false; }
  if (VG.some(q => q.n === 'drink' && q.kt > 0)) return false;
  vgest('drink', 2.0); sips++;
  if (A.S.view === 'fp' && !A.S.selfie) {} /* the first-person cup moves to the camera (play-interact.js) */
  const near = NPCs().filter(n => n.seen && Math.hypot(n.x - A.P.x, n.z - A.P.z) < 5 && free(n));
  if (near.length && Math.random() < 0.35) bark(pick(near), pick(['Good coffee?', 'Clara makes it strong.', 'Save some for me!']));
  if (sips === 3) setTimeout(() => A.toast('Last sip', 'Put the cup down with ' + (A.TOUCH ? 'Drop' : 'Q') + ' when you are done.', 2200), 1800);
  return true;
}

/* =====================================================================
   BEHAVIOUR
   ===================================================================== */
const ENTRY = [1.2, -3.9];                       /* the corridor by the lab door: where people arrive and leave */
const TV = new T.Vector3(2.4, 1.6, 2.38);        /* the display wall screen */
const KEEP = ['minh', 'thu', 'ben', 'elena', 'clara', 'lukas', 'aisha', 'david', 'marcus', 'kwame']; /* quest givers and their partners never leave */
const HOUR = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };
const LUNCH = () => { const h = HOUR(); return h >= 11.5 && h < 13.5; };
const EVENING = () => { const h = HOUR(); return h >= 18 || h < 7; };

/* who arrives on foot at the start (always a couple, more in the morning) */
function plan(roster) {
  const h = HOUR(), cand = ['marcus', 'sam', 'jun', 'quan', 'hugo'].filter(id => roster.some(r => r.id === id)), n = /Mobi|Android|iPhone|iPad/.test(navigator.userAgent) ? 1 : h < 10 ? 3 : 2, from = {};
  cand.sort(() => Math.random() - 0.5).slice(0, n).forEach(id => { from[id] = ENTRY; });
  return { from };
}

/* ---------- conversations: pairs and groups take turns; listeners look at the speaker and nod ---------- */
const GROUPS = [
  { ids: ['sophie', 'daniel'], lines: ['Line sensors or a camera?', 'Camera. The UNO Q can run a small model.', 'We should test it on the robot mat.', 'Did you book the printer for Friday?', 'Two motors or four?', 'Four. It has to climb the ramp.'] },
  { ids: ['hana', 'quan', 'sam'], lines: ['So what does the learning rate do?', 'Too big and you overshoot.', 'Can I copy that diagram?', 'Next one: overfitting.', 'Break after this question?', 'Explain it like I am five.', 'The model memorised the answers.'] },
  { ids: ['vy', 'kai'], lines: ['Wheels.', 'Legs!', 'Wheels, final answer.', 'Fine, tracks then.', 'Want the rest of my sandwich?', 'Print a test leg tonight?'] },
  { ids: ['jun', 'priya'], lines: ['Is the Wi-Fi slow for you too?', 'Fine for me. Restart the router in your head.', 'Coffee later?', 'After this commit.'] },
  { ids: ['lina', 'aisha', 'kwame'], lines: ['The app shows the reading now.', 'Is it live or cached?', 'Live. Watch it change.', 'Kwame, the firmware rebooted again.', 'Not my fault this time.'] }
];
function groupTick(G, dt) {
  const ms = G.ids.map(byId).filter(n => n && !n.gone && free(n) && !n.up); if (ms.length < 2) { G.sp = null; return; }
  G.t = (G.t || rnd(1, 3)) - dt; G.laugh = (G.laugh === undefined ? rnd(30, 60) : G.laugh) - dt;
  if (G.laugh < 0) { G.laugh = rnd(40, 80); ms.forEach(n => gest(n, 'laugh', 1.6, null, { hands: false })); if (Math.random() < 0.6) bark(pick(ms), pick(['Ha, true.', 'Haha!', 'No way!'])); return; }
  if (G.t > 0) return;
  const prev = G.sp, sp = pick(ms.filter(n => n !== prev)) || ms[0]; G.sp = sp; const dur = rnd(2.5, 4.5); G.t = dur + rnd(0.3, 1.2);
  const ls = ms.filter(n => n !== sp), to = pick(ls);
  gest(sp, 'talk', dur, null, sp.sitK > 0.5 ? { kt: 0.55 } : null); sp.lookP = q => head(to, q);
  ls.forEach(n => { n.lookP = q => head(sp, q); if (Math.random() < 0.5) setTimeout(() => !n.gone && gest(n, 'nod', 0.9, null, { hands: false }), rnd(600, 1800)); });
  if (Math.hypot(A.P.x - sp.x, A.P.z - sp.z) < 7 && Math.random() < 0.55) bark(sp, pick(G.lines));
  if (Math.random() < 0.3) mood(sp, 'chat');
}
function groupRelease() { GROUPS.forEach(G => G.ids.map(byId).forEach(n => { if (n && !n.job) n.lookP = null; })); }

/* ---------- the class in the Seminar Room: notes, a raised hand, a question and an answer ---------- */
const CLASS = { t: 20, qs: [['Does it run without Wi-Fi?', 'Yes. Everything runs on the board.'], ['How big can the model be?', 'Small. That is why we quantise it.'], ['Can we use our own camera?', 'Any USB camera works. Try the one on the display wall.'], ['Is this on the exam?', 'Everything is on the exam.']] };
function classTick(dt) {
  const el = byId('elena'), st = ['nam', 'chi', 'ravi'].map(byId).filter(n => n && free(n)); if (!el || !st.length) return;
  st.forEach(n => { n.cT = (n.cT || rnd(1, 4)) - dt; if (n.cT > 0) return;
    if (n.cMode === 'write') { n.cMode = 'listen'; n.lookP = q => head(el, q); n.cT = rnd(4, 8); }
    else { n.cMode = 'write'; n.lookP = null; gest(n, 'write', (n.cT = rnd(3, 5)), { desk: n.deskY }); } });
  if (!free(el)) return; CLASS.t -= dt; if (CLASS.t > 0) return; CLASS.t = rnd(25, 40);
  const s = pick(st), qa = pick(CLASS.qs);
  run(el, (function* () {
    gest(s, 'raise', 3.2); s.lookP = q => head(el, q); s.cT = 9; yield 0.8;
    faceTo(el, s.x, s.z); gest(el, 'point', 1.4, { at: head(s) }); yield 0.6; bark(s, qa[0]); yield 2.2;
    el.lookP = q => head(s, q); gest(el, 'talk', 3.2); bark(el, qa[1]); yield 3.4; gest(s, 'nod', 1, null, { hands: false }); mood(s, 'idea');
    el.lookP = null; el.faceTo = null; s.lookP = null;
  })());
}

/* ---------- small scripts between people ---------- */
const TIMERS = { help: rnd(60, 110), coffee: rnd(50, 90), cheer: rnd(80, 140), visit: rnd(120, 200), lukas: 0, leave: 150 };
/* one person walks over to another's desk, leans in, points at the screen, and walks back */
function* deskHelp(a, b, lines) {
  yield* standUp(a);
  const s = b.seat, f = s.face, bx = s.x + Math.sin(f) * 0.5 + Math.cos(f) * 0.4, bz = s.z + Math.cos(f) * 0.5 - Math.sin(f) * 0.4;
  yield* walkTo(a, bx, bz, { near: 0.25 });
  const mon = s.mon ? s.mon.getWorldPosition(V()) : (b.lap ? b.lap.position.clone().add(_u.set(0, 0.15, 0)) : new T.Vector3(s.x - Math.sin(f) * 0.6, 1.0, s.z - Math.cos(f) * 0.6));
  faceTo(a, mon.x, mon.z); yield 0.6; b.lookP = q => head(a, q); b.busy = true;
  gest(a, 'lean', 7, null, { hands: false }); gest(a, 'point', 2.4, { at: mon }); a.lookP = mon; bark(a, lines[0]); yield 2.8;
  gest(b, 'talk', 2.4, null, { kt: 0.6 }); bark(b, lines[1]); yield 2.8; a.lookP = q => head(b, q); gest(a, 'nod', 1, null, { hands: false }); mood(b, 'idea'); yield 1.4;
  b.lookP = null; b.busy = false; a.lookP = null; ungest(a, 'lean');
  yield* sitBack(a);
}
/* a coffee break: one walks to the counter, both hold a cup, chat and sip, then back to work with the cup */
function* coffeeBreak(a, b) {
  yield* standUp(a);
  const bx = b.x, bz = b.z, sp = towards(a, bx, bz, 0.85); yield* walkTo(a, sp[0], sp[1], { near: 0.3 });
  faceTo(a, b.x, b.z); run(b, (function* () { faceTo(b, a.x, a.z); holdItem(b, 'R', cupMesh('#5a3a22'), 'cup'); yield () => !a.job; yield 4; dropItem(b, 'R'); b.faceTo = null; })(), 2);
  b.jobTalk = false; holdItem(a, 'R', cupMesh('#6b4426'), 'cup'); mood(a, 'coffee'); mood(b, 'coffee');
  a.lookP = q => head(b, q); b.lookP = q => head(a, q);
  const talk = [[a, 'Long day of marking.'], [b, 'Coffee helps.'], [a, 'Any good capstone projects?'], [b, 'A robot that sorts recycling. Brilliant.'], [a, 'I will try it after lunch.']];
  for (const [who, line] of talk) { gest(who, 'talk', 2.4, null, null); bark(who, line); yield 2.0; const other = who === a ? b : a; gest(other, 'drink', 1.6, { side: 'R' }); yield 1.2; }
  a.lookP = null; b.lookP = null;
  yield* sitBack(a); const ds = deskSpot(a, 0.45, 0.28); dropItem(a, 'R'); if (ds) setDeskCup(a, ds);
}
function setDeskCup(n, ds) { if (n.deskCup) A.scene.remove(n.deskCup); const c = cupMesh('#5a3a22'); c.position.set(ds[0], ds[1] + 0.002, ds[2]); A.scene.add(c); n.deskCup = c; }
/* Lukas delivers a box of parts from the cart to the research team, then carries on round the floor */
function* lukasRoute(n) {
  const R = n.r.route; let loop = 0;
  for (;;) {
    for (let i = 1; i <= R.length; i++) { const p = R[i % R.length]; yield* walkTo(n, p[0], p[1], { near: 0.3 }); yield rnd(2, 4.5); }
    loop++;
    const k = byId('kwame');
    if (k && loop % 2 === 1 && !k.gone) {
      const cart = A.freeSpot(-5.7, 4.25); yield* walkTo(n, cart[0], cart[1], { near: 0.3 }); faceTo(n, -6.2, 4.65); yield 0.5;
      gest(n, 'lean', 1.2, null, { hands: false }); yield 0.8; holdItem(n, 'R', boxMesh(), 'box'); gest(n, 'holdBox', Infinity); bark(n, 'Sensors for the research team.'); yield 0.6;
      const s = k.seat, f = s.face, hx = s.x + Math.sin(f) * 0.6 + Math.cos(f) * 0.25, hz = s.z + Math.cos(f) * 0.6 - Math.sin(f) * 0.25;
      yield* walkTo(n, hx, hz, { near: 0.3 }); faceTo(n, k.x, k.z); k.lookP = q => head(n, q); yield 0.6;
      bark(n, 'Delivery, Kwame!'); yield 1.2;
      if (!k.gone && free(k)) { dropItem(n, 'R'); ungest(n, 'holdBox'); holdItem(k, 'R', boxMesh(), 'box'); gest(k, 'holdBox', 1.4); bark(k, 'Thanks, Lukas!'); mood(k, 'happy'); yield 1.6;
        const ds = deskSpot(k, 0.5, -0.4); dropItem(k, 'R'); if (ds) { const b = boxMesh(); b.position.set(ds[0], ds[1], ds[2]); b.rotation.y = f; A.scene.add(b); if (k.deskBox) A.scene.remove(k.deskBox); k.deskBox = b; } }
      else { dropItem(n, 'R'); ungest(n, 'holdBox'); }
      k.lookP = null; yield 1;
    }
  }
}
/* the research team gets something working and cheers */
function cheer() {
  const lead = byId('aisha'); if (!lead || !free(lead) || Math.hypot(A.P.x - lead.x, A.P.z - lead.z) > 13) return;
  bark(lead, 'It works!'); gest(lead, 'cheer', 2.2); mood(lead, 'happy');
  ['kwame', 'lina', 'anna', 'hugo'].map(byId).filter(n => n && free(n)).forEach((n, i) => setTimeout(() => { if (n.gone) return; gest(n, i % 2 ? 'cheer' : 'clap', 2); mood(n, 'happy'); if (i === 0) bark(n, 'Finally!'); }, 300 + i * 250));
}
/* one quick thing on their own: a stretch, the phone, a sip from the cup on the desk, a yawn, the mouse */
function* micro(n, kind) {
  if (kind === 'phone') { holdItem(n, 'R', phoneMesh(), 'phone'); gest(n, 'phone', 1e9); mood(n, pick(['music', 'chat'])); yield n.r.tags && n.r.tags.includes('phone') ? rnd(10, 18) : rnd(4, 8); ungest(n, 'phone'); yield 0.4; dropItem(n, 'R'); return; }
  if (kind === 'call') { holdItem(n, 'R', phoneMesh(), 'call'); gest(n, 'call', 1e9); yield 1; bark(n, pick(['Yes, I am in the lab now.', 'Can you hear me? I am by the printers.', 'Five minutes, I promise.'])); yield 5; ungest(n, 'call'); yield 0.4; dropItem(n, 'R'); return; }
  if (kind === 'sip') { const c = n.deskCup; if (c) c.visible = false; holdItem(n, 'R', cupMesh('#5a3a22'), 'cup'); gest(n, 'hold', 3.4); yield 0.7; gest(n, 'drink', 1.6); mood(n, 'coffee'); yield 2.4; dropItem(n, 'R'); if (c) c.visible = true; return; }
  if (kind === 'stretch') { gest(n, 'stretch', 2.4); yield 2.6; return; }
  if (kind === 'yawn') { gest(n, 'yawn', 1.8); yield 2; return; }
  if (kind === 'mouse') { gest(n, 'mouse', rnd(5, 9), null, { kt: 0.9 }); mood(n, 'focus'); yield 6; return; }
  if (kind === 'lean') { gest(n, 'lean', 3.5, null, { hands: false }); mood(n, 'idea'); yield 3.5; return; }
  if (kind === 'crossed' || kind === 'hips') { gest(n, kind, rnd(5, 9)); yield 6; return; }
  if (kind === 'sandwich') { holdItem(n, 'R', sandwichMesh(), 'cup'); gest(n, 'drink', 1.4); yield 1.6; gest(n, 'hold', 3); yield 3; dropItem(n, 'R'); return; }
}
function ambient(n, dt) {
  n.ambT = (n.ambT === undefined ? rnd(8, 30) : n.ambT) - dt; if (n.ambT > 0 || !free(n) || n.up || n.G.some(q => q.k > 0.2 && q.hands !== false)) return;
  const tags = n.r.tags || [], seated = n.sitK > 0.5, opts = [];
  if (tags.includes('reader')) return;
  if (seated) { opts.push(['stretch', 2], ['phone', 2.5], ['yawn', 0.5]); if (n.deskCup) opts.push(['sip', 3]); if (n.seat.pc) opts.push(['mouse', 2]); if (n.lap) opts.push(['lean', 1.5]); if (LUNCH() && n.r.group === 'pair') opts.push(['sandwich', 3]); if (tags.includes('phone')) opts.push(['phone', 12]); }
  else if (n.r.role !== 'walk' && n.r.role !== 'teach') opts.push(['phone', 3], ['crossed', 2], ['hips', 1.2], ['call', 0.8]);
  if (!opts.length) { n.ambT = 30; return; }
  let r = Math.random() * opts.reduce((a, o) => a + o[1], 0), k = opts[0][0]; for (const o of opts) { r -= o[1]; if (r <= 0) { k = o[0]; break; } }
  run(n, micro(n, k), 0.5); n.ambT = rnd(18, 45);
}

/* ---------- reactions to what the visitor does ---------- */
const REACT = {
  build: { g: 'clap', lines: ['Nice build!', 'That works!', 'Great job!'] }, print: { g: 'clap', lines: ['That came out well!', 'Nice print!'] },
  coffee: { g: 'thumb', lines: ['Enjoy the coffee!', 'Careful, it is hot.'] }, badge: { g: 'thumb', lines: ['Well done!', 'Nice one!'] },
  quest: { g: 'cheer', lines: ['Quest done!', 'You are a natural.'] }, tag: { g: 'thumb', lines: ['Nice name tag!', 'Very smart.'] }, car: { g: 'clap', lines: ['Fast car!', 'Nice driving!'] }
};
let reactT = 0, pendingEv = null;
function event(kind) {
  const R = REACT[kind]; if (!R || !A) return; if (A.S.modal) { pendingEv = kind; return; } if (reactT > 0) return; reactT = 3;
  const near = NPCs().filter(n => n.g.visible && Math.hypot(n.x - A.P.x, n.z - A.P.z) < 7 && free(n)).sort((a, b) => Math.hypot(a.x - A.P.x, a.z - A.P.z) - Math.hypot(b.x - A.P.x, b.z - A.P.z)).slice(0, 3);
  near.forEach((n, i) => setTimeout(() => { if (n.gone) return; n.glanceP = vhead(V()); n.glanceT = 2.5; gest(n, i === 0 ? R.g : (R.g === 'thumb' ? 'nod' : R.g), 2, null, R.g === 'thumb' && i ? { hands: false } : null); mood(n, 'happy'); if (i === 0) bark(n, pick(R.lines)); }, 250 + i * 300));
}

/* ---------- someone asks the visitor to fetch a part ---------- */
const ASKERS = ['kwame', 'ben', 'hana', 'jun', 'lina', 'sam'], ASK_PARTS = ['m_dist', 'm_btn', 'm_buzz', 'm_thermo', 'm_px', 'r4wifi', 'unoq2', 'nanoesp'];
let REQ = null; const pname = id => (window.Interact && Interact.short ? Interact.short(id) : id);
function requestTick(dt) {
  if (REQ) { REQ.t += dt; if (REQ.t > 300 || REQ.n.gone) { REQ = null; A.renderObjectives(); } return; }
  if ((TIMERS.help -= dt) > 0) return; TIMERS.help = rnd(70, 120);
  const c = ASKERS.map(byId).filter(n => n && n.seen && free(n) && Math.hypot(n.x - A.P.x, n.z - A.P.z) < 10); if (!c.length) return;
  const n = pick(c), id = pick(ASK_PARTS.filter(p => !(n.got || []).includes(p))); REQ = { n, id, t: 0 };
  gest(n, 'beckon', 2.6); bark(n, 'Could you bring me a ' + pname(id) + '?', 3.2); mood(n, 'idea'); A.renderObjectives();
}
function giveToAsker(n) {
  const id = REQ.id; if (!window.Interact || !Interact.give(id)) return;
  REQ = null; const S = SV(); S.helped = (S.helped || 0) + 1; persist();
  run(n, (function* () {
    const at = A.S.view === 'fp' ? A.cam.position.clone().add(new T.Vector3(-Math.sin(A.P.yaw), 0, -Math.cos(A.P.yaw)).multiplyScalar(0.45)).add(_u.set(0, -0.35, 0)) : new T.Vector3((n.x + A.P.x) / 2, n.sitK > 0.5 ? 0.85 : 1.05, (n.z + A.P.z) / 2);
    n.lookP = q => vhead(q); gest(n, 'give', 1.2, { at }); vgest('give', 1.0, { at }); yield 0.7;
    const m = Interact.partModel(id); holdItem(n, 'R', m, 'part'); yield 0.6;
    NPC.say(n, pick(['Thank you! That is exactly what I needed.', 'Brilliant, thanks. You saved my afternoon.', 'Perfect. I owe you one.'])); gest(n, 'clap', 1.6); mood(n, 'happy'); yield 1.8;
    const r = dropItem(n, 'R'); const ds = n.seat ? deskSpot(n, 0.5, 0.3) : null; if (ds && r) { r.position.set(ds[0], ds[1] + 0.002, ds[2]); A.scene.add(r); if (n.deskPart) A.scene.remove(n.deskPart); n.deskPart = r; }
    (n.got || (n.got = [])).push(id); n.lookP = null;
  })(), 3);
  n.jobTalk = true; A.renderObjectives(); A.renderBadges();
  A.toast('Thank you', 'You helped ' + n.name + ' with a ' + pname(id) + '.', 2400);
}

/* ---------- Minh's guided tour: walk together, Minh waits if the visitor falls behind ---------- */
const TOUR = [
  { x: 1.35, z: 1.7, at: [2.4, 1.5, 1.9], text: 'The display wall runs the whole length of the room: VENTUNO Q and UNO Q boards in the backlit shelves, with live demos on the counter.' },
  { x: -4.3, z: -0.6, at: [-6.0, 1.0, -0.3], text: 'The AI compute row, along the glass. Workstation PCs with RTX cards and Mac minis, all bookable at the terminal in the corridor.' },
  { x: -1.55, z: -0.75, at: [-1.55, 1.1, -2.2], text: 'The window desks. The middle one is the Maker bench: bring parts here and build.' },
  { x: -5.1, z: 2.6, at: [-6.6, 1.0, 2.9], text: 'The teal wall is for tools and storage: an FDM and a resin 3D printer. Start a print and come back when it is done.' },
  { x: -1.85, z: 2.3, at: [-3.0, 0.8, 3.4], text: 'The petal tables. They split into four for a class, or join up for a team.' }
];
function* tour(n) {
  n.jobTalk = true; SV().touring = true;
  NPC.say(n, 'Great, follow me. I will wait if you fall behind.');
  yield 1.5;
  for (const st of TOUR) {
    n.goal = { x: st.x, z: st.z, near: 0.35, speed: 0.95, busy: true }; n.path = null; let lost = 0, beck = 0;
    while (n.goal && !n.goal.done) {
      const d = Math.hypot(A.P.x - n.x, A.P.z - n.z);
      if (d > 4.2) { n.goal.hold = true; faceTo(n, A.P.x, A.P.z); lost += 0.25; if ((beck -= 0.25) <= 0) { gest(n, 'beckon', 1.6); bark(n, pick(['This way!', 'Over here!', 'Come on, it is just here.'])); beck = 5; } }
      else { n.goal.hold = false; n.faceTo = null; lost = 0; }
      if (lost > 30) { bark(n, 'Find me by the lab door for the tour.'); SV().touring = false; yield* goHome(n); return; }
      yield 0.25;
    }
    n.goal = null; const at = new T.Vector3(st.at[0], st.at[1], st.at[2]); faceTo(n, at.x, at.z); yield 0.5;
    let w = 0; while (Math.hypot(A.P.x - n.x, A.P.z - n.z) > 3.5 && w < 8) { faceTo(n, A.P.x, A.P.z); gest(n, 'beckon', 1); yield 1; w++; }
    faceTo(n, at.x, at.z); gest(n, 'point', 2.4, { at }); n.lookP = at; yield 0.8; n.lookP = null; faceTo(n, A.P.x, A.P.z);
    NPC.say(n, st.text); gest(n, 'talk', 4); yield 5.5;
  }
  NPC.say(n, 'That is the lab. The Seminar Room, the Applied Research Room and the Lecturers Room are along the corridor, and the walkway by the street windows leads straight to the exit. Enjoy!');
  gest(n, 'wave', 2); const S = SV(); S.toured = true; S.touring = false; persist(); A.renderObjectives(); A.renderBadges();
  yield 3; yield* goHome(n);
}

/* ---------- high five and handshake ---------- */
function* greet(n, kind) {
  n.jobTalk = true; const near = 0.8, sat = n.seat && !n.up;
  if (sat) { yield* standUp(n); } /* people at a table get up and come over: no arms stretched across the desk */
  { const d = Math.hypot(A.P.x - n.x, A.P.z - n.z); if (d > 1.15) { const sp = towards(n, A.P.x, A.P.z, -0) ; const L = d || 1, tx = A.P.x + (n.x - A.P.x) / L * near, tz = A.P.z + (n.z - A.P.z) / L * near; yield* walkTo(n, tx, tz, { near: 0.12, busy: true }); } }
  faceTo(n, A.P.x, A.P.z); n.lookP = q => vhead(q); yield 0.3;
  const fp = A.S.view === 'fp' && !A.S.selfie, hy = kind === 'highfive' ? (A.S.seat ? 1.3 : 1.62) : (A.S.seat ? 0.85 : 1.02);
  const at = fp ? A.cam.position.clone().add(new T.Vector3(-Math.sin(A.P.yaw), 0, -Math.cos(A.P.yaw)).multiplyScalar(0.42)).setY(hy - (kind === 'highfive' ? 0.05 : 0.15)) : new T.Vector3((n.x + A.P.x) / 2, hy, (n.z + A.P.z) / 2);
  if (!fp) A.P.face = Math.atan2(A.P.x - n.x, A.P.z - n.z);
  const pump = { at, pump: 0 };
  gest(n, kind, kind === 'highfive' ? 1.3 : 2.2, pump); vgest(kind, kind === 'highfive' ? 1.3 : 2.2, pump);
  if (kind === 'shake') { yield 0.5; pump.pump = 1; yield 1.2; pump.pump = 0; } else yield 0.9;
  mood(n, 'happy'); const S = SV(); S.high5 = (S.high5 || 0) + 1; persist(); A.renderBadges();
  NPC.say(n, kind === 'highfive' ? pick(['Up top!', 'Nice one!', 'Yes!']) : pick(['Nice to meet you.', 'Welcome to the lab.', 'Good to meet you.']));
  yield 1.4; n.lookP = null; if (sat) { yield* sitBack(n); return; } if (!n.seat && n.homeX !== undefined && Math.hypot(n.x - n.homeX, n.z - n.homeZ) > 0.6) yield* goHome(n);
}

/* ---------- photo mode: people nearby pose, and one comes over to be in the picture ---------- */
const POSES = ['peace', 'wave', 'thumb', 'crossed', 'hips'];
let selfieOn = false;
function selfieTick() {
  const on = !!A.S.selfie;
  if (on && !selfieOn) {
    const c = NPCs().filter(n => free(n) && !n.seat && n.r.role !== 'walk' && Math.hypot(n.x - A.P.x, n.z - A.P.z) < 9).sort((a, b) => Math.hypot(a.x - A.P.x, a.z - A.P.z) - Math.hypot(b.x - A.P.x, b.z - A.P.z))[0];
    if (c) run(c, (function* () {
      c.jobTalk = true; const f = A.P.face; let sx = A.P.x + Math.cos(f) * 0.72, sz = A.P.z - Math.sin(f) * 0.72; if (A.hits(sx, sz)) { sx = A.P.x - Math.cos(f) * 0.72; sz = A.P.z + Math.sin(f) * 0.72; }
      bark(c, pick(['Wait for me!', 'Photo? I am in!', 'Room for one more?'])); yield* walkTo(c, sx, sz, { near: 0.15, speed: 1.3, busy: true });
      c.posing = true; const p = pick(POSES); gest(c, p, Infinity);
      yield () => { const C = A.cam.position; c.faceTo = Math.atan2(c.x - C.x, c.z - C.z); return !A.S.selfie; };
      ungest(c, p); c.posing = false; yield 0.5; bark(c, 'Send me that one!'); yield* goHome(c);
    })(), 2);
  }
  if (on) NPCs().forEach(n => { if (n.job || n.gone) return; const d = Math.hypot(n.x - A.P.x, n.z - A.P.z); if (d < 5 && n.seen) { n.glanceP = A.cam.position; n.glanceT = 0.3; if (!n.pose) n.pose = pick(POSES); gest(n, n.pose, 0.4); } });
  if (!on && selfieOn) NPCs().forEach(n => { n.pose = null; });
  selfieOn = on;
}

/* ---------- the room changes: people look up at the screens ---------- */
let roomKey = null;
function roomTick() {
  const key = (A.S.dim ? 1 : 0) + ':' + (A.Slides ? A.Slides.mode : ''); if (roomKey === null) { roomKey = key; return; } if (key === roomKey) return;
  const [d0, m0] = roomKey.split(':'), [d1, m1] = key.split(':'); roomKey = key;
  const near = NPCs().filter(n => Math.hypot(n.x - A.P.x, n.z - A.P.z) < 13 && A.zoneAt && A.zoneAt(n.x, n.z) === A.zoneAt(A.P.x, A.P.z) && !n.job);
  near.forEach(n => { n.glanceP = d0 !== d1 ? new T.Vector3(n.x, 2.6, n.z - 0.5) : TV; n.glanceT = rnd(2.5, 4); });
  const line = d0 !== d1 ? (d1 === '1' ? pick(['Presentation time.', 'Lights down, everyone.']) : pick(['Lights back on.', 'Ah, I can see my keyboard again.'])) : m1 === 'qr' ? pick(['That QR code opens this game.', 'Scan it, it is the lab simulator.']) : m1 === 'off' ? 'Screens off? Must be the end of the demo.' : 'Back to the slides.';
  const who = near.filter(n => n.seen).sort(() => Math.random() - 0.5).slice(0, 2); who.forEach((n, i) => setTimeout(() => bark(n, i ? pick(['Nice.', 'Oh!', 'Look at that.']) : line), 400 + i * 900));
}

/* ---------- end of the day: some people pack up and go home ---------- */
function leaveTick(dt) {
  if (!EVENING() || (TIMERS.leave -= dt) > 0) return; TIMERS.leave = rnd(120, 200);
  const all = NPCs(), gone = SV()._left || 0; if (gone >= Math.floor(all.length * 0.4)) return;
  const c = all.filter(n => n.seat && !KEEP.includes(n.r.id) && free(n) && !(n.r.tags || []).includes('crowd')); if (!c.length) return;
  const n = pick(c); SV()._left = gone + 1;
  run(n, (function* () { yield* standUp(n); if (Math.hypot(A.P.x - n.x, A.P.z - n.z) < 7) { faceTo(n, A.P.x, A.P.z); gest(n, 'wave', 1.8); bark(n, pick(['See you tomorrow!', 'Night, everyone.', 'Home time.'])); yield 2; }
    yield* walkTo(n, ENTRY[0], ENTRY[1], { near: 0.5 }); n.gone = true; NPC.remove(n); })(), 2);
}

/* ---------- open day: a guide leads a small group of visitors round the lab ---------- */
const CROWD_LOOKS = [
  { id: 'od1', name: 'Grace', look: { person: 'f03', top: 'f15', bottom: 'f03', topColor: '#19A7AC' }, who: 'Student ambassador', guide: 1, say: ['Welcome to the open day! We are on the lab tour. Join us if you like.', 'Next stop is the AI compute row. Keep up!'] },
  { id: 'od2', name: 'Peter', look: { person: 'm01', top: 'm08', bottom: 'm03', topColor: '#7A5C2E' }, who: 'Open day visitor', say: ['My daughter wants to study AI. This place is amazing.', 'Did you see the 3D printers? I want one at home.'] },
  { id: 'od3', name: 'Lan', look: { person: 'f17', top: 'f08', bottom: 'f17', topColor: '#C05A8A' }, who: 'Open day visitor', say: ['I am starting in March. Computer science.', 'The petal tables are so clever.'] },
  { id: 'od4', name: 'Arjun', look: { person: 'm16', top: 'm03', bottom: 'm16', topColor: '' }, who: 'Open day visitor', say: ['Is the VR headset real? I want a go.', 'Robotics is why I came.'] },
  { id: 'od5', name: 'Sofia', look: { person: 'f07', top: 'f12', bottom: 'f07', topColor: '#2E7A5C' }, who: 'Open day visitor', say: ['We came from Da Nang for the open day.', 'I am taking photos for my brother.'] }
];
const CROWD_STOPS = [[0.6, -3.5, null], [1.2, 1.9, [2.4, 1.5, 1.9]], [-1.85, 2.3, [-3.0, 0.8, 3.4]], [-4.9, 2.5, [-6.6, 1.0, 2.9]], [-4.2, -0.6, [-6.0, 1.0, -0.3]], [3.3, -3.0, null], [8.3, 2.2, [10.35, 1.3, -0.9]], [3.3, -3.0, null]];
const CROWD = { on: false, ns: [] };
function crowd(on) {
  if (!window.NPC || !A) return; CROWD.on = on; SV().crowd = on; persist();
  if (!on) { CROWD.ns.forEach(n => { if (n.gone) return; if (Math.hypot(A.P.x - n.x, A.P.z - n.z) > 9) { n.gone = true; NPC.remove(n); } else run(n, (function* () { yield* walkTo(n, ENTRY[0], ENTRY[1], { near: 0.6 }); n.gone = true; NPC.remove(n); })(), 4); }); CROWD.ns = []; return; }
  const looks = CROWD_LOOKS.slice(0, A.TOUCH ? 3 : 5);
  looks.forEach((r0, i) => { const r = Object.assign({ role: 'stand', at: [ENTRY[0] - 0.5 + (i % 3) * 0.5, ENTRY[1] - 0.4 * Math.floor(i / 3)], touch: 1, tags: ['crowd'] }, r0); NPC.add(r, null, 999); });
}
function crowdTick(dt) {
  if (!CROWD.on) return;
  const mine = NPCs().filter(n => (n.r.tags || []).includes('crowd') && !n.gone); CROWD.ns = mine; const guide = mine.find(n => n.r.guide); if (!guide) return;
  if (!guide.job) run(guide, (function* () {
    for (let i = 0; ; i = (i + 1) % CROWD_STOPS.length) { const [x, z, at] = CROWD_STOPS[i]; yield* walkTo(guide, x, z, { near: 0.4, speed: 0.8 });
      const others = CROWD.ns.filter(n => n !== guide); yield () => others.every(n => Math.hypot(n.x - guide.x, n.z - guide.z) < 2.6 || n.job === null);
      if (at) { const p = new T.Vector3(at[0], at[1], at[2]); faceTo(guide, p.x, p.z); gest(guide, 'point', 2.2, { at: p }); yield 1; guide.faceTo = Math.atan2(guide.x - others.reduce((a, n) => a + n.x, 0) / Math.max(1, others.length), guide.z - others.reduce((a, n) => a + n.z, 0) / Math.max(1, others.length)); gest(guide, 'talk', 5); bark(guide, pick(['This is where the magic happens.', 'Everything here is open to students.', 'Questions? Ask away.', 'Students build their capstone projects here.']));
        others.forEach((n, k) => { n.lookP = p; if (k === 0) setTimeout(() => !n.gone && (holdItem(n, 'R', phoneMesh(), 'phone'), gest(n, 'phone', 3)), 600); if (k === 1 && Math.random() < 0.5) setTimeout(() => !n.gone && (gest(n, 'raise', 2.4), bark(n, pick(['Can first years use it?', 'Is it open at weekends?']))), 2200); });
        yield 6; others.forEach(n => { n.lookP = null; dropItem(n, 'R'); }); }
      else yield 1.5;
    } })(), 1.5);
  /* the others follow a step behind the guide, in a loose cluster */
  mine.filter(n => n !== guide).forEach((n, k) => {
    if (n.job && n.jobP > 1) return; if (!n.job) run(n, (function* () { for (;;) { const f = guide.face, ox = [-0.7, 0.7, 0, -1.1, 1.1][k % 5], oz = 1.0 + Math.floor(k / 2) * 0.55, tx = guide.x + Math.cos(f) * ox + Math.sin(f) * oz, tz = guide.z - Math.sin(f) * ox + Math.cos(f) * oz;
      if (Math.hypot(tx - n.x, tz - n.z) > 0.5) { n.goal = { x: tx, z: tz, near: 0.3, speed: guide.speed > 0.1 ? 1.15 : 0.8 }; n.path = null; }
      if (guide.speed < 0.05) n.faceTo = guide.faceTo !== null && guide.lookP ? null : Math.atan2(n.x - guide.x, n.z - guide.z); else n.faceTo = null;
      yield 0.8; } })(), 1);
  });
}

/* ---------- the talk panel: lines, answer choices, memory ---------- */
let CH = [];
function visitorName() { const b = window.Interact && Interact._state && Interact._state().book; return b && b.name && b.name !== 'Visitor' ? b.name : ''; }
function lines(n, base) {
  let out = base.slice(); const S = SV(), met = S.met || (S.met = {});
  if (REQ && REQ.n === n) out = ['Could you bring me a ' + pname(REQ.id) + ' from the parts cart, in the corner by the tools wall? I am stuck without it.'].concat(out);
  if (!n.metNow) { n.metNow = true;
    if (met[n.r.id] && met[n.r.id] < S.visits) { const nm = visitorName(), nb = document.querySelectorAll('#badges .chip').length;
      out = ['Welcome back' + (nm ? ', ' + nm : '') + '! ' + (nb ? 'You have ' + nb + ' badge' + (nb > 1 ? 's' : '') + ' already. ' : '') + 'Good to see you again.'].concat(out); }
    met[n.r.id] = S.visits; persist(); }
  return out;
}
function choices(n) {
  const c = [], top = window.Interact ? Interact._carry : [];
  if (REQ && REQ.n === n && top.includes(REQ.id)) c.push({ t: 'Here is your ' + pname(REQ.id), f: () => giveToAsker(n) });
  if (n.r.id === 'minh' && !SV().touring) c.push({ t: SV().toured ? 'Show me round again' : 'Show me around', f: () => { run(n, tour(n), 3); } });
  if (!n.r.guide) c.push({ t: 'High five', f: () => run(n, greet(n, 'highfive'), 3) }, { t: 'Shake hands', f: () => run(n, greet(n, 'shake'), 3) });
  c.push({ t: 'Bye', f: () => { NPC.endTalk(); gest(n, 'wave', 1.6); bark(n, pick(['See you!', 'Bye for now.', 'Enjoy the lab!'])); } });
  return c.slice(0, 4);
}
function talking(n, text, nav, reply) {
  if (!nav) return; CH = reply ? [] : choices(n);
  nav.innerHTML = CH.map((c, i) => `<button data-i="${i}">${A.TOUCH ? '' : '<kbd>' + (i + 1) + '</kbd> '}${c.t.replace(/[&<>]/g, '')}</button>`).join('');
  nav.querySelectorAll('button').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); choose(+b.dataset.i); }));
  if (!reply && !(n.G.some(q => q.n === 'point'))) { const at = pointAt(text); if (at) gest(n, 'point', 1.6, { at }); }
  n.lookP = null; mood(n, 'chat', 1);
}
function choose(i) { const n = window.NPC && NPC.talking, c = CH[i]; if (!n || !c) return; CH = []; const nav = NPC.panel && NPC.panel.querySelector('.ch'); if (nav) nav.innerHTML = ''; c.f(); }
/* people point at what they talk about */
const SPOTS = [[/printer/i, [-6.5, 1.0, 2.6]], [/lectern|quiz/i, [10.35, 1.2, -0.9]], [/kiosk|sensor tap/i, [6.9, 1.2, -3.8]], [/coffee/i, [-7.0, 1.0, -10.6]], [/display wall|ventuno|qualcomm/i, [2.4, 1.5, 1.95]], [/workbench|smart car/i, [-5.1, 0.3, 3.95]], [/terminal|booking/i, [2.2, 1.2, -2.9]], [/parts cart/i, [-6.2, 0.9, 4.65]], [/maker bench/i, [-1.64, 0.9, -1.95]]];
function pointAt(text) { for (const [re, p] of SPOTS) if (re.test(text)) return new T.Vector3(p[0], p[1], p[2]); return null; }
function label(n) {
  if (REQ && REQ.n === n) return (window.Interact && Interact._carry.includes(REQ.id) ? 'Give the ' + pname(REQ.id) + ' to ' : 'Talk to ') + n.name + (window.Interact && Interact._carry.includes(REQ.id) ? '' : ' (needs a hand)');
  if (n.r.id === 'minh' && !SV().toured) return 'Talk to Minh (guided tour)';
  return null;
}
function goals() {
  if (!A) return []; const S = SV(), g = [];
  if (REQ) g.push(['Help ' + REQ.n.name, 'Bring a ' + pname(REQ.id) + ' from the parts cart', false]);
  g.push(['Take the guided tour', S.toured ? 'Done with Minh' : 'Ask Minh by the lab door', !!S.toured]);
  return g;
}
function badges() { if (!A) return []; const S = SV(), b = []; if (S.helped >= 1) b.push('Helping Hand'); if (S.helped >= 3) b.push('Lab Hero'); if (S.toured) b.push('Guided Tour'); if (S.high5 >= 1) b.push('High Five'); if (S.visits >= 3) b.push('Regular'); return b; }

/* ---------- people appear and go ---------- */
function spawned(n) {
  const r = n.r;
  if (n.seat) { const d = deskSpot(n, 0.42, 0); n.deskY = d ? d[1] : 0.75; if (r.cup) { const ds = deskSpot(n, 0.45, 0.28); if (ds) setDeskCup(n, ds); }
    if (r.group === 'class') { const ds = deskSpot(n, 0.42, 0.05); if (ds) { const nb = notebookMesh(); nb.position.set(ds[0], ds[1] + 0.001, ds[2]); nb.rotation.y = n.seat.face; A.scene.add(nb); n.deskNote = nb; } } }
  if ((r.tags || []).includes('reader')) { holdItem(n, 'R', tabletMesh(), 'tablet'); gest(n, 'phone', Infinity); }
  if (r.role === 'walk') run(n, lukasRoute(n), 1);
  if (n.arrive) { const a = n.arrive; n.arrive = null; run(n, (function* () { yield* walkTo(n, a[0], a[1], { near: 0.2 }); yield* sitBack(n); bark(n, HOUR() < 12 ? pick(['Morning!', 'Morning, all.']) : pick(['Hi, all.', 'Made it!'])); const g = GROUPS.find(G => G.ids.includes(n.r.id)); if (g) g.ids.map(byId).filter(m => m && m !== n && free(m)).forEach(m => { m.glanceP = head(n); m.glanceT = 2; gest(m, 'wave', 1.4); }); })(), 2); }
}
function removed(n) { [n.bub, n.moodS, n.deskCup, n.deskNote, n.deskPart, n.deskBox].forEach(o => o && A.scene.remove(o)); if (REQ && REQ.n === n) REQ = null; }

/* ---------- every frame ---------- */
let greetT = 0, bumpT = 0, carryT = 0, lastBadges = -1;
function tick(dt, now) {
  if (!A || !window.NPC || !A.S.ready) return; const P = A.P, list = NPCs(), playing = A.S.playing && !A.S.modal;
  greetT -= dt; bumpT -= dt; carryT -= dt; reactT -= dt;
  const spd = Math.hypot(P.vx || 0, P.vz || 0), carry = window.Interact && Interact._carry.length ? Interact._carry[Interact._carry.length - 1] : null;
  for (const n of list) {
    if (n.gone) continue; const d = Math.hypot(P.x - n.x - n.ox, P.z - n.z - n.oz);
    /* a wave the first time the visitor comes near */
    if (!n.greeted && n.seen && d < 6.5 && free(n) && greetT < 0 && playing && !n.r.noGreet) { n.greeted = true; greetT = 2.5; n.glanceP = vhead(V()); n.glanceT = 1.8; gest(n, 'wave', 1.7); const S = SV(); bark(n, S.visits > 1 && (S.met || {})[n.r.id] ? pick(['Welcome back!', 'Oh, hello again!']) : pick(['Hi there!', 'Hello!', 'Welcome to the lab!', 'Hi!'])); }
    /* walking into someone */
    if (d < 0.42 && spd > 0.9 && bumpT < 0 && n.sitK < 0.5) { bumpT = 12; gest(n, 'laugh', 1.5, null, { hands: false }); bark(n, pick(['Oops! Sorry!', 'Whoa, careful!', 'After you!'])); }
    /* carrying something past them */
    if (carry && d < 1.4 && spd > 0.5 && carryT < 0 && free(n) && Math.random() < 0.02) { carryT = 45; bark(n, /^x:cup/.test(carry) ? 'Mind the coffee!' : /^x:/.test(carry) ? 'Oh, nice! Did you make that?' : pick(['Careful with that ' + pname(carry) + '!', 'Is that for the Maker bench?'])); n.glanceP = vhead(V()); n.glanceT = 1.5; }
    ambient(n, dt);
  }
  GROUPS.forEach(G => groupTick(G, dt)); classTick(dt);
  if ((TIMERS.cheer -= dt) < 0) { TIMERS.cheer = rnd(150, 240); cheer(); }
  if ((TIMERS.visit -= dt) < 0) { TIMERS.visit = rnd(140, 220); const pairs = [['thu', 'marcus', ['Try a smaller batch size.', 'Oh, that fixed it!']], ['kwame', 'anna', ['Can you add a hole for the USB cable?', 'Easy. Give me two minutes.']], ['quan', 'hana', ['Look, your loss curve is going up.', 'Oh no. Learning rate again.']]].map(p => [byId(p[0]), byId(p[1]), p[2]]).filter(p => p[0] && p[1] && free(p[0]) && free(p[1]) && Math.hypot(P.x - p[0].x, P.z - p[0].z) > 1.5);
    if (pairs.length) { const p = pick(pairs); run(p[0], deskHelp(p[0], p[1], p[2]), 1.5); } }
  if ((TIMERS.coffee -= dt) < 0) { TIMERS.coffee = rnd(160, 260) * (LUNCH() ? 0.5 : 1); const a = byId('david'), b = byId('clara'); if (a && b && free(a) && free(b)) run(a, coffeeBreak(a, b), 1.5); }
  if (pendingEv && !A.S.modal) { const k = pendingEv; pendingEv = null; setTimeout(() => event(k), 500); }
  requestTick(dt); selfieTick(); roomTick(); leaveTick(dt); crowdTick(dt);
  if (!list.some(n => n.job && n.jobP >= 1.5)) {} 
  const nb = document.querySelectorAll('#badges .chip').length; if (lastBadges >= 0 && nb > lastBadges) event('badge'); lastBadges = nb;
}

/* ---------- start ---------- */
function init(api) {
  A = api; const S = SV(); S.visits = (S.visits || 0) + 1; S._left = 0; S.touring = false; persist();
  addEventListener('keydown', e => {
    if (!A.S.playing || A.S.paused) return;
    if (/^Digit[1-4]$/.test(e.code) && window.NPC && NPC.talking && CH.length) { e.preventDefault(); choose(+e.code.slice(5) - 1); }
    else if (e.code === 'KeyR' && !A.S.modal && !A.S.selfie && window.Interact) Interact.drink();
  });
  const pg = document.getElementById('pg-settings'), rows = pg && pg.querySelectorAll('.srow');
  if (rows && rows.length && !document.getElementById('sCrowd')) {
    rows[rows.length - 1].insertAdjacentHTML('afterend', '<div class="srow"><span>Open day crowd (a guided group walks round)</span><label class="tg"><input type="checkbox" id="sCrowd"><i></i></label></div>');
    const cb = document.getElementById('sCrowd'); cb.checked = !!S.crowd; cb.addEventListener('change', () => crowd(cb.checked));
  }
  if (S.crowd) setTimeout(() => crowd(true), 4000);
}

window.Life = { G, pose, reach, look, fingers, spine, local, frame, SIGN, HANDS, init, tick, plan, think, npcPose, spawned, removed, unseen() {}, label, lines, talking, choose, goals, badges, event, crowd,
  visitorPose, attachVisitor, reachFor, drink, item, itemName, get drinkK() { return drinkK; }, run, gest, bark, mood, holdItem, dropItem, cupMesh, phoneMesh, boxMesh, _req: () => REQ, _groups: GROUPS, _timers: TIMERS, TOUR,
  set debug(v) { dbg.pose = v; }, get debug() { return dbg.pose; }, set debugO(v) { dbg.o = v; } };
})();

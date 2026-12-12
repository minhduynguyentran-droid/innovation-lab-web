/*! Qualcomm × Arduino Innovation Lab website and simulator. Designed and built by Duy Nguyen (Daniel), Industry Liaison Officer, Swinburne Vietnam, Ho Chi Minh City, 2026. */
/* Innovation Lab Simulator: the open world layer, added 30 Nov 2026.
   play.js owns the world and calls World.init(api) once the lab is ready, World.tick(dt, now) every frame,
   World.camera(dt, now) after the visitor's camera is placed (cutscenes take over here) and World.beforeRender() just before drawing.
   - Time of day: a live day and night cycle seen through the windows (sky, sun glow, the street, lit windows and shop signs at night),
     plus fixed presets (morning, midday, golden hour, night). Weather: clear, rain (streaks outside the glass, grey sky) or changeable.
   - Floor reflections: a soft planar reflection on the polished floor (desktop by default, a setting on phones).
   - Radar minimap: round, centred on the visitor and turning with them, zone icons, people, mission and quest markers, a GPS route
     to the current objective (also drawn as arrows on the floor) and a beacon in the world. The large map (M) is north up; tap it to set a waypoint.
   - Missions: five short story missions with an intro cutscene (letterbox, title card, subtitles, skippable) and a mission complete screen.
     They use the existing systems (quests, Maker bench, room controls, booking, car workbench) and add their own points and badges.
   Everything here is original: the lab's own colours and type (Barlow), no music, no third-party game names or artwork. */
(function () {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t);
const TOUCH = matchMedia('(pointer:coarse)').matches;
let A = null, T = null;

/* ---------- settings (kept in the game's own settings object) ---------- */
const DEF = { tod: 'cycle', wx: 'auto', refl: !TOUCH, route: true };
const set = k => (A && A.SET[k] !== undefined ? A.SET[k] : DEF[k]);

/* ================================================================== */
/* TIME OF DAY AND WEATHER                                             */
/* ================================================================== */
/* key colours through the day (sky top, horizon, street tint, sun colour and strength, ambient) */
const C = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
const KEYS = [
  [0, { top: C('#050a1c'), hor: C('#17213f'), back: [0.13, 0.15, 0.25], sun: C('#000000'), sunI: 0, hemi: 0.11, night: 1 }],
  [5.2, { top: C('#0b1430'), hor: C('#2a2f55'), back: [0.18, 0.19, 0.3], sun: C('#000000'), sunI: 0, hemi: 0.12, night: 1 }],
  [6.0, { top: C('#29407a'), hor: C('#f0a07c'), back: [0.55, 0.5, 0.55], sun: C('#ff9a5c'), sunI: 0.18, hemi: 0.15, night: 0.35 }],
  [7.0, { top: C('#4f7cc0'), hor: C('#ffd2a0'), back: [0.9, 0.84, 0.78], sun: C('#ffc890'), sunI: 0.26, hemi: 0.18, night: 0 }],
  [9.0, { top: C('#5f8fd0'), hor: C('#cddcea'), back: [1, 1, 1], sun: C('#fff3e0'), sunI: 0.22, hemi: 0.2, night: 0 }],
  [15.5, { top: C('#5a8ace'), hor: C('#d6e0ea'), back: [1, 0.98, 0.95], sun: C('#fff0d8'), sunI: 0.24, hemi: 0.2, night: 0 }],
  [17.2, { top: C('#4a6aae'), hor: C('#ffb36a'), back: [1, 0.8, 0.6], sun: C('#ff9d4a'), sunI: 0.5, hemi: 0.19, night: 0 }],
  [18.1, { top: C('#2a2f63'), hor: C('#e8706a'), back: [0.62, 0.46, 0.48], sun: C('#ff6a4a'), sunI: 0.25, hemi: 0.16, night: 0.3 }],
  [18.9, { top: C('#0f1736'), hor: C('#3b3463'), back: [0.24, 0.22, 0.34], sun: C('#000000'), sunI: 0, hemi: 0.13, night: 0.9 }],
  [19.6, { top: C('#050a1c'), hor: C('#17213f'), back: [0.13, 0.15, 0.25], sun: C('#000000'), sunI: 0, hemi: 0.11, night: 1 }],
  [24, { top: C('#050a1c'), hor: C('#17213f'), back: [0.13, 0.15, 0.25], sun: C('#000000'), sunI: 0, hemi: 0.11, night: 1 }]
];
const PRESET = { morning: 7.6, day: 12.5, golden: 17.3, night: 21.5 };
const W = { hour: 10.0, rain: 0, rainT: 0, wxNext: 160, force: null, forceWx: null, flash: 0, flashT: 12, lastKey: '' };
function sample(h) {
  h = ((h % 24) + 24) % 24; let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] <= h) i++;
  const [h0, a] = KEYS[i], [h1, b] = KEYS[i + 1], t = ease(clamp((h - h0) / (h1 - h0), 0, 1)), o = {};
  for (const k in a) o[k] = Array.isArray(a[k]) ? a[k].map((v, j) => lerp(v, b[k][j], t)) : lerp(a[k], b[k], t);
  return o;
}
const L = { sky: null, back: null, nightLayer: null, ground: null, hemi: null, key: null, sun: null, rain: null, hemiI: 0.2, keyI: 1.05 };
function skyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { uTop: { value: new THREE.Vector3() }, uHor: { value: new THREE.Vector3() }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Vector3() }, uNight: { value: 0 }, uFlash: { value: 0 } },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 uTop,uHor,uSun,uSunCol;uniform float uNight,uFlash;varying vec3 d;
      float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      void main(){vec3 n=normalize(d);float h=n.y;vec3 c=mix(uHor,uTop,smoothstep(0.,.55,h));
        float s=max(dot(n,uSun),0.);c+=uSunCol*(pow(s,90.)*2.2+pow(s,8.)*.35+pow(s,2.)*.08);
        vec3 q=floor(n*260.);float st=step(.9975,hash(q))*smoothstep(.05,.3,h)*uNight;c+=vec3(st*.9);
        c+=vec3(.55,.6,.75)*uFlash*smoothstep(-.1,.4,h);
        gl_FragColor=vec4(c,1.);}`
  });
}
/* the lit windows, shop signs and street lights of the street at night, traced from the street picture itself */
function nightLayer(back) {
  const src = back.material.map && back.material.map.image; if (!src || !src.getContext) return null;
  const w = 2048, h = 512, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.drawImage(src, 0, 0, w, h);
  const im = x.getImageData(0, 0, w, h), d = im.data, out = x.createImageData(w, h), o = out.data, hz = Math.round(h * 0.74);
  const rnd = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
  const WARM = [[255, 214, 150], [255, 236, 200], [255, 196, 120], [210, 230, 255], [255, 226, 170]];
  for (let y = 0; y < h; y++) for (let i = 0; i < w; i++) {
    const k = (y * w + i) * 4, r = d[k], g = d[k + 1], b = d[k + 2], lum = (r + g + b) / 3, mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (y < hz && b > r + 10 && lum < 150 && lum > 40) { /* a window */
      const cell = rnd(Math.floor(i / 9), Math.floor(y / 11)); if (cell > 0.42) { const col = WARM[Math.floor(cell * 97) % WARM.length], a = 0.55 + 0.45 * rnd(Math.floor(i / 9) + 3, Math.floor(y / 11)); o[k] = col[0]; o[k + 1] = col[1]; o[k + 2] = col[2]; o[k + 3] = 255 * a; }
    } else if (y > hz - 22 && y < hz + 6 && mx - mn > 80) { /* a shop sign: keep its colour, brighter */
      o[k] = Math.min(255, r * 1.5 + 40); o[k + 1] = Math.min(255, g * 1.5 + 40); o[k + 2] = Math.min(255, b * 1.5 + 40); o[k + 3] = 255;
    }
  }
  x.clearRect(0, 0, w, h); x.putImageData(out, 0, 0);
  /* street lights and moving car lights along the road */
  for (let i = 40; i < w; i += 150) { const gr = x.createRadialGradient(i, hz + 6, 0, i, hz + 6, 22); gr.addColorStop(0, 'rgba(255,214,150,.95)'); gr.addColorStop(1, 'rgba(255,214,150,0)'); x.fillStyle = gr; x.fillRect(i - 22, hz - 16, 44, 44); }
  for (let i = 0; i < 70; i++) { const px = rnd(i, 9) * w, red = rnd(i, 4) > 0.5; x.fillStyle = red ? 'rgba(255,70,60,.9)' : 'rgba(255,245,220,.95)'; x.fillRect(px, hz + 30 + rnd(i, 2) * 8, 4, 2); }
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
  const m = new THREE.Mesh(new THREE.CylinderGeometry(44.85, 44.85, 40, 64, 1, true), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, fog: false, opacity: 0 }));
  m.position.copy(back.position); m.renderOrder = -2; m.name = 'backdropNight'; return m;
}
/* rain outside the glass: falling streaks moved in the vertex shader, so it costs one draw call */
function buildRain() {
  const n = TOUCH ? 1800 : 5200, pos = new Float32Array(n * 6), top = new Float32Array(n * 2), seed = new Float32Array(n * 2);
  let i = 0; while (i < n) { const x = (Math.random() - 0.5) * 64, z = (Math.random() - 0.5) * 60; if (x > -13.8 && x < 13.8 && z > -11.5 && z < 10.9) continue; const y = Math.random() * 14, s = Math.random();
    pos.set([x, y, z, x, y, z], i * 6); top[i * 2] = 0; top[i * 2 + 1] = 1; seed[i * 2] = seed[i * 2 + 1] = s; i++; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('top', new THREE.BufferAttribute(top, 1)); g.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: { value: 0 }, uA: { value: 0 }, uCol: { value: new THREE.Vector3(0.8, 0.84, 0.9) } },
    vertexShader: `attribute float top;attribute float seed;uniform float uT;varying float vA;void main(){vec3 p=position;float sp=9.+seed*5.;p.y=mod(p.y-uT*sp,14.)-1.;p.y+=top*(.32+seed*.2);p.x+=top*.05;vA=.35+.65*top;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader: 'uniform float uA;uniform vec3 uCol;varying float vA;void main(){gl_FragColor=vec4(uCol,uA*vA*.5);}' });
  const r = new THREE.LineSegments(g, m); r.frustumCulled = false; r.visible = false; r.name = 'rain'; return r;
}
function setupSky() {
  A.scene.traverse(o => {
    if (o.isMesh && o.geometry && o.geometry.type === 'SphereGeometry' && o.geometry.parameters.radius === 70 && o.material.isShaderMaterial) { o.material = skyMaterial(); L.sky = o; }
    if (o.isMesh && o.name === 'backdrop') L.back = o;
    if (o.isMesh && o.geometry && o.geometry.type === 'CircleGeometry' && o.geometry.parameters.radius === 60) L.ground = o;
    if (o.isHemisphereLight) L.hemi = o;
    if (o.isDirectionalLight && o.castShadow) L.key = o;
  });
  if (L.hemi) L.hemiI = L.hemi.intensity; if (L.key) L.keyI = L.key.intensity;
  if (L.back) { L.back.material.color = new THREE.Color(1, 1, 1); setTimeout(() => { try { L.nightLayer = nightLayer(L.back); if (L.nightLayer) A.scene.add(L.nightLayer); W.lastKey = ''; } catch (e) { console.warn('Night street skipped', e); } }, 900); }
  if (L.ground) L.ground.userData.base = L.ground.material.color.clone();
  L.sun = new THREE.DirectionalLight(0xffffff, 0); L.sun.position.set(20, 10, 0); A.scene.add(L.sun, L.sun.target); /* daylight through the glass, no shadows */
  L.rain = buildRain(); A.scene.add(L.rain);
}
function hourNow() { if (W.force !== null) return W.force; const t = set('tod'); return PRESET[t] !== undefined ? PRESET[t] : W.hour; }
function wantRain() { if (W.forceWx !== null) return W.forceWx; const w = set('wx'); return w === 'rain' ? 1 : w === 'clear' ? 0 : W.autoRain ? 1 : 0; }
function weatherTick(dt) {
  if (set('tod') === 'cycle' && W.force === null && !A.S.modal) W.hour = (W.hour + dt / 40) % 24; /* one game hour every 40 seconds */
  if (set('wx') === 'auto' && (W.wxNext -= dt) < 0) { W.autoRain = !W.autoRain; W.wxNext = W.autoRain ? 70 + Math.random() * 60 : 150 + Math.random() * 150; }
  const tr = wantRain(); W.rain += clamp(tr - W.rain, -dt * 0.25, dt * 0.25); W.rainT += dt;
  const h = hourNow(), s = sample(h), r = W.rain;
  /* lightning now and then in heavy rain after dark */
  if (r > 0.8 && s.night > 0.5) { if ((W.flashT -= dt) < 0) { W.flash = 1; W.flashT = 8 + Math.random() * 14; } }
  W.flash = Math.max(0, W.flash - dt * 3.2); const fl = W.flash > 0.6 ? 1 : W.flash > 0.3 ? 0.2 : W.flash;
  const grey = (c, g) => c.map((v, i) => lerp(v, g[i], r * 0.72));
  const top = grey(s.top, s.night > 0.5 ? [0.06, 0.07, 0.1] : [0.42, 0.46, 0.52]), hor = grey(s.hor, s.night > 0.5 ? [0.12, 0.13, 0.17] : [0.6, 0.64, 0.68]);
  const key = h.toFixed(3) + '|' + r.toFixed(3) + '|' + fl.toFixed(2); if (key === W.lastKey) { if (L.rain && L.rain.visible) L.rain.material.uniforms.uT.value = W.rainT; return; } W.lastKey = key;
  const sunA = (h - 6) / 12 * Math.PI, sd = new THREE.Vector3(Math.cos(sunA), Math.max(-0.3, Math.sin(sunA)) * 0.8, -0.35).normalize();
  if (L.sky) { const u = L.sky.material.uniforms; u.uTop.value.set(...top); u.uHor.value.set(...hor); u.uSun.value.copy(sd); u.uSunCol.value.set(...s.sun.map(v => v * (1 - r) * Math.min(1, s.sunI * 3))); u.uNight.value = s.night * (1 - r); u.uFlash.value = fl; }
  if (L.back) { const b = s.back.map(v => Math.pow(lerp(v, v * 0.62 + 0.04, r), 2) + fl * 0.4); /* the street picture is in sRGB: square the tint so night is really dark */ L.back.material.color.setRGB(b[0], b[1], b[2]); }
  if (L.nightLayer) L.nightLayer.material.opacity = clamp(s.night * 1.15, 0, 1) * (1 - r * 0.25);
  if (L.ground && L.ground.userData.base) { const g = L.ground.userData.base, k = Math.pow((0.2 + 0.8 * s.back[1]) * (1 - r * 0.3), 2); L.ground.material.color.setRGB(g.r * k, g.g * k, g.b * k); }
  A.scene.background && A.scene.background.setRGB(...hor);
  if (L.hemi) { L.hemi.intensity = s.hemi * (L.hemiI / 0.2) * (1 - r * 0.2); L.hemi.color.setRGB(lerp(1, s.sun[0] || 0.7, s.sunI), lerp(1, s.sun[1] || 0.75, s.sunI * 0.6), lerp(1, s.sun[2] || 0.9, s.sunI * 0.4)); }
  if (L.key) L.key.intensity = L.keyI * (0.94 + 0.06 * (1 - s.night));
  if (L.sun) { L.sun.intensity = s.sunI * (1 - r * 0.8) + fl * 0.8; L.sun.color.setRGB(...(fl > 0 ? [0.8, 0.85, 1] : s.sun)); L.sun.position.copy(sd).multiplyScalar(30); }
  if (L.rain) { L.rain.visible = r > 0.01; L.rain.material.uniforms.uA.value = r; L.rain.material.uniforms.uT.value = W.rainT; const c = s.night > 0.5 ? [0.45, 0.5, 0.6] : [0.85, 0.88, 0.93]; L.rain.material.uniforms.uCol.value.set(...c); }
}
const clock = h => { h = ((h % 24) + 24) % 24; const hh = Math.floor(h), mm = Math.floor((h - hh) * 60 / 10) * 10; return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0'); };
const ICON = {
  sun: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  moon: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/></svg>',
  rain: '<svg viewBox="0 0 24 24"><path d="M7 15a4 4 0 01-.5-8A5.5 5.5 0 0117 6.5 4 4 0 0117 15z"/><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3"/></svg>',
  dusk: '<svg viewBox="0 0 24 24"><path d="M3 18h18M7 18a5 5 0 0110 0"/><path d="M12 6v3M5 11l2 1.5M19 11l-2 1.5"/></svg>'
};
function clockHud() {
  const el = $('#wClock'); if (!el) return; const h = hourNow(), s = sample(h);
  const ic = W.rain > 0.5 ? 'rain' : s.night > 0.6 ? 'moon' : (h > 16.8 && h < 18.6) || (h > 5.6 && h < 7.2) ? 'dusk' : 'sun';
  const txt = clock(h); if (el.dataset.k === txt + ic) return; el.dataset.k = txt + ic; el.innerHTML = ICON[ic] + '<b>' + txt + '</b>';
}

/* ================================================================== */
/* FLOOR REFLECTIONS                                                   */
/* ================================================================== */
const RF = { mesh: null, rt: null, vcam: null, tm: new THREE.Matrix4(), on: false, skip: 0, y: 0.006 };
function buildReflector() {
  const floors = A.FLOORS || []; if (!floors.length) return;
  const geos = [];
  floors.forEach(f => { const g = f.geometry.index ? f.geometry.toNonIndexed() : f.geometry.clone(); g.applyMatrix4(f.matrixWorld); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, Math.max(p.getY(i), 0) + RF.y); geos.push(p.array); });
  let n = 0; geos.forEach(a => n += a.length); const arr = new Float32Array(n); let o = 0; geos.forEach(a => { arr.set(a, o); o += a.length; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(arr, 3)); g.computeBoundingSphere();
  RF.rt = new THREE.WebGLRenderTarget(256, 256, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, encoding: THREE.sRGBEncoding }); RF.rt.texture.encoding = THREE.sRGBEncoding;
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2,
    uniforms: { tMap: { value: RF.rt.texture }, uTM: { value: RF.tm }, uK: { value: 0.42 }, uTex: { value: new THREE.Vector2(1 / 256, 1 / 256) } },
    vertexShader: 'uniform mat4 uTM;varying vec4 vUv;varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vUv=uTM*w;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `uniform sampler2D tMap;uniform float uK;uniform vec2 uTex;varying vec4 vUv;varying vec3 vW;
      void main(){vec2 uv=vUv.xy/vUv.w;vec3 c=texture2D(tMap,uv).rgb*.4+texture2D(tMap,uv+vec2(uTex.x*1.5,0.)).rgb*.15+texture2D(tMap,uv-vec2(uTex.x*1.5,0.)).rgb*.15+texture2D(tMap,uv+vec2(0.,uTex.y*1.5)).rgb*.15+texture2D(tMap,uv-vec2(0.,uTex.y*1.5)).rgb*.15;
        vec3 v=normalize(cameraPosition-vW);float f=.18+.82*pow(1.-clamp(v.y,0.,1.),3.);float lum=dot(c,vec3(.3,.59,.11));
        gl_FragColor=vec4(c,uK*f*(.35+.65*smoothstep(.05,.6,lum)));}` });
  RF.mesh = new THREE.Mesh(g, mat); RF.mesh.renderOrder = -1; RF.mesh.frustumCulled = false; RF.mesh.name = 'floorReflection'; A.scene.add(RF.mesh);
  RF.vcam = new THREE.PerspectiveCamera();
}
const _v = new THREE.Vector3(), _t = new THREE.Vector3(), _l = new THREE.Vector3(), _rm = new THREE.Matrix4(), _q = new THREE.Vector4(), _pl = new THREE.Plane(), _c4 = new THREE.Vector4(), _n = new THREE.Vector3(0, 1, 0);
function renderReflection() {
  const R = A.R, cam = A.cam, on = RF.mesh && set('refl') && !A.S.vr;
  if (RF.mesh) RF.mesh.visible = !!on; if (!on) return;
  if (A.lowPower && A.lowPower() && (RF.skip++ & 1)) return; /* auto quality has lowered the resolution: refresh every other frame */
  const size = R.getDrawingBufferSize(new THREE.Vector2()), w = Math.max(64, Math.round(size.x * 0.5)), h = Math.max(64, Math.round(size.y * 0.5));
  if (RF.rt.width !== w || RF.rt.height !== h) { RF.rt.setSize(w, h); RF.mesh.material.uniforms.uTex.value.set(1 / w, 1 / h); }
  cam.updateMatrixWorld(); const cp = _v.setFromMatrixPosition(cam.matrixWorld), y = RF.y;
  if (cp.y <= y + 0.01) return;
  const vc = RF.vcam; vc.position.set(cp.x, 2 * y - cp.y, cp.z);
  _rm.extractRotation(cam.matrixWorld); _l.set(0, 0, -1).applyMatrix4(_rm).add(cp); _t.set(_l.x, 2 * y - _l.y, _l.z);
  vc.up.set(0, 1, 0).applyMatrix4(_rm); vc.up.y = -vc.up.y; vc.lookAt(_t); vc.near = cam.near; vc.far = cam.far; vc.updateMatrixWorld(); vc.projectionMatrix.copy(cam.projectionMatrix);
  RF.tm.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1); RF.tm.multiply(vc.projectionMatrix); RF.tm.multiply(vc.matrixWorldInverse);
  /* oblique near plane: nothing below the floor is drawn into the reflection */
  _pl.setFromNormalAndCoplanarPoint(_n, _t.set(0, y, 0)); _pl.applyMatrix4(vc.matrixWorldInverse); _c4.set(_pl.normal.x, _pl.normal.y, _pl.normal.z, _pl.constant);
  const e = vc.projectionMatrix.elements; _q.x = (Math.sign(_c4.x) + e[8]) / e[0]; _q.y = (Math.sign(_c4.y) + e[9]) / e[5]; _q.z = -1; _q.w = (1 + e[10]) / e[14];
  _c4.multiplyScalar(2 / _c4.dot(_q)); e[2] = _c4.x; e[6] = _c4.y; e[10] = _c4.z + 1 - 0.003; e[14] = _c4.w;
  RF.mesh.visible = false; const hide = []; [L.rain, BEAM.g, CHEV.m].forEach(o => { if (o && o.visible) { o.visible = false; hide.push(o); } });
  const prev = R.getRenderTarget(), xr = R.xr && R.xr.enabled, sh = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false;
  R.setRenderTarget(RF.rt); R.clear(); R.render(A.scene, vc); R.setRenderTarget(prev); R.shadowMap.autoUpdate = sh;
  RF.mesh.visible = true; hide.forEach(o => { o.visible = true; });
}

/* ================================================================== */
/* ROUTE FINDING (A* on a 20 cm grid) AND THE GPS                      */
/* ================================================================== */
const NAV = { c: 0.2, w: 0, h: 0, x0: 0, z0: 0, free: null };
function buildNav() {
  NAV.x0 = A.GX0; NAV.z0 = A.GZ0; NAV.w = Math.floor(A.GW * A.GC / NAV.c); NAV.h = Math.floor(A.GH * A.GC / NAV.c); NAV.free = new Uint8Array(NAV.w * NAV.h);
  for (let j = 0; j < NAV.h; j++) for (let i = 0; i < NAV.w; i++) { const x = NAV.x0 + (i + 0.5) * NAV.c, z = NAV.z0 + (j + 0.5) * NAV.c; NAV.free[j * NAV.w + i] = A.walkable(x, z) ? 1 : 0; }
}
const cellOf = (x, z) => [clamp(Math.floor((x - NAV.x0) / NAV.c), 0, NAV.w - 1), clamp(Math.floor((z - NAV.z0) / NAV.c), 0, NAV.h - 1)];
function nearFree(i, j) { if (NAV.free[j * NAV.w + i]) return [i, j]; for (let r = 1; r < 14; r++) for (let a = -r; a <= r; a++) for (const [di, dj] of [[a, -r], [a, r], [-r, a], [r, a]]) { const ii = i + di, jj = j + dj; if (ii >= 0 && jj >= 0 && ii < NAV.w && jj < NAV.h && NAV.free[jj * NAV.w + ii]) return [ii, jj]; } return null; }
function findPath(x0, z0, x1, z1) {
  const s = nearFree(...cellOf(x0, z0)), g = nearFree(...cellOf(x1, z1)); if (!s || !g) return null;
  const Wd = NAV.w, N = Wd * NAV.h, gs = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), closed = new Uint8Array(N);
  const heap = [], push = (k, f) => { heap.push([f, k]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, r = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  const sk = s[1] * Wd + s[0], gk = g[1] * Wd + g[0], hx = g[0], hz = g[1], H = k => { const dx = Math.abs(k % Wd - hx), dz = Math.abs(((k / Wd) | 0) - hz); return (dx + dz) + (1.4142 - 2) * Math.min(dx, dz); };
  gs[sk] = 0; push(sk, H(sk)); let it = 0;
  while (heap.length && it++ < 40000) {
    const [, k] = pop(); if (closed[k]) continue; closed[k] = 1; if (k === gk) break;
    const i = k % Wd, j = (k / Wd) | 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const ii = i + di, jj = j + dj; if (ii < 0 || jj < 0 || ii >= Wd || jj >= NAV.h) continue; const n = jj * Wd + ii; if (!NAV.free[n] || closed[n]) continue;
      if (di && dj && (!NAV.free[j * Wd + ii] || !NAV.free[jj * Wd + i])) continue; const c = gs[k] + (di && dj ? 1.4142 : 1); if (c < gs[n]) { gs[n] = c; from[n] = k; push(n, c + H(n)); } }
  }
  if (from[gk] < 0 && gk !== sk) return null;
  const pts = []; for (let k = gk; k >= 0; k = from[k]) { pts.push([NAV.x0 + (k % Wd + 0.5) * NAV.c, NAV.z0 + (((k / Wd) | 0) + 0.5) * NAV.c]); if (k === sk) break; }
  pts.reverse(); pts[0] = [x0, z0]; pts.push([x1, z1]);
  /* string pulling: keep only the corners */
  const los = (a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 0.1); for (let q = 1; q < n; q++) { const [i, j] = cellOf(lerp(a[0], b[0], q / n), lerp(a[1], b[1], q / n)); if (!NAV.free[j * Wd + i]) return false; } return true; };
  const out = [pts[0]]; let a = 0; while (a < pts.length - 1) { let b = pts.length - 1; while (b > a + 1 && !los(pts[a], pts[b])) b--; out.push(pts[b]); a = b; }
  return out;
}
const GPS = { target: null, path: null, at: 0, px: 1e9, pz: 1e9, tk: '', custom: null };
function gpsTick(now) {
  const t = currentTarget(); GPS.target = t;
  if (!t) { GPS.path = null; return; }
  const key = t.key + '|' + t.x.toFixed(1) + '|' + t.z.toFixed(1), P = A.P, moved = Math.hypot(P.x - GPS.px, P.z - GPS.pz);
  if (key !== GPS.tk || moved > 0.5 || now - GPS.at > 2500) {
    if (now - GPS.at < 300 && key === GPS.tk) return; GPS.tk = key; GPS.at = now; GPS.px = P.x; GPS.pz = P.z; GPS.path = findPath(P.x, P.z, t.x, t.z);
  } else if (GPS.path && GPS.path.length) GPS.path[0] = [P.x, P.z];
  if (GPS.custom && Math.hypot(P.x - GPS.custom.x, P.z - GPS.custom.z) < 1.2) { GPS.custom = null; A.toast('Waypoint reached', '', 1600); }
}
const pathLen = p => { let s = 0; if (p) for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };

/* a beam of light over the objective, and arrows on the floor along the first metres of the route */
const BEAM = { g: null }, CHEV = { m: null, n: 22, off: 0 };
function buildGuides() {
  const c = document.createElement('canvas'); c.width = 4; c.height = 128; const x = c.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.7, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,.9)'); x.fillStyle = gr; x.fillRect(0, 0, 4, 128);
  const tex = new THREE.CanvasTexture(c), g = new THREE.Group();
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 2.3, 20, 1, true), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: false })); beam.position.y = 1.15; g.add(beam);
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.3, 40), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; g.add(ring);
  const lc = document.createElement('canvas'); lc.width = 256; lc.height = 72; const lab = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(lc), depthTest: false, transparent: true })); lab.scale.set(0.62, 0.175, 1); lab.position.y = 2.45; lab.renderOrder = 10; g.add(lab);
  g.userData = { beam, ring, lab, lc, txt: '' }; g.visible = false; A.scene.add(g); BEAM.g = g;
  const ac = document.createElement('canvas'); ac.width = 64; ac.height = 64; const ax = ac.getContext('2d'); ax.fillStyle = '#fff'; ax.beginPath(); ax.moveTo(32, 8); ax.lineTo(56, 40); ax.lineTo(44, 40); ax.lineTo(32, 24); ax.lineTo(20, 40); ax.lineTo(8, 40); ax.closePath(); ax.fill();
  const ag = new THREE.PlaneGeometry(0.26, 0.26); ag.rotateX(-Math.PI / 2);
  const am = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(ac), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, vertexColors: false, opacity: 0.85 });
  const m = new THREE.InstancedMesh(ag, am, CHEV.n); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CHEV.n * 3), 3); m.count = 0; m.frustumCulled = false; m.renderOrder = 2; A.scene.add(m); CHEV.m = m;
}
const COL = { mission: '#9FDDE0', quest: '#F2A93B', way: '#ffffff', start: '#9FDDE0' };
function guidesTick(dt, now) {
  const t = GPS.target, g = BEAM.g, P = A.P, hideAll = !t || A.S.selfie || A.S.vr || A.S.cine || A.S.drive;
  if (g) { const d = t ? Math.hypot(t.x - P.x, t.z - P.z) : 0; g.visible = !hideAll && d > 1.4;
    if (g.visible) { g.position.set(t.x, 0, t.z); const c = new THREE.Color(COL[t.kind] || '#fff'); g.userData.beam.material.color.copy(c); g.userData.ring.material.color.copy(c); g.userData.ring.scale.setScalar(1 + Math.sin(now / 300) * 0.12); g.userData.beam.material.opacity = 0.55 + Math.sin(now / 420) * 0.15;
      const txt = Math.round(pathLen(GPS.path) || d) + ' m'; if (txt !== g.userData.txt) { g.userData.txt = txt; const x = g.userData.lc.getContext('2d'); x.clearRect(0, 0, 256, 72); x.fillStyle = 'rgba(9,17,48,.78)'; x.beginPath(); x.roundRect ? x.roundRect(48, 8, 160, 56, 28) : x.rect(48, 8, 160, 56); x.fill(); x.fillStyle = COL[t.kind] || '#fff'; x.font = '600 34px Barlow, Arial'; x.textAlign = 'center'; x.fillText(txt, 128, 48); g.userData.lab.material.map.needsUpdate = true; }
      const s = clamp(d / 6, 0.7, 2.2); g.userData.lab.scale.set(0.62 * s, 0.175 * s, 1); } }
  const m = CHEV.m; if (!m) return; m.count = 0; if (hideAll || !set('route') || !GPS.path || GPS.path.length < 2) return;
  CHEV.off = (CHEV.off + dt * 1.2) % 0.6; const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color(COL[t.kind] || '#fff');
  let along = 0.9 + CHEV.off, seg = 1, segStart = 0; const p = GPS.path; let acc = 0; const total = Math.min(pathLen(p) - 0.6, 9);
  while (along < total && m.count < CHEV.n) {
    while (seg < p.length && acc + Math.hypot(p[seg][0] - p[seg - 1][0], p[seg][1] - p[seg - 1][1]) < along) { acc += Math.hypot(p[seg][0] - p[seg - 1][0], p[seg][1] - p[seg - 1][1]); seg++; }
    if (seg >= p.length) break; const a = p[seg - 1], b = p[seg], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = (along - acc) / L, x = lerp(a[0], b[0], k), z = lerp(a[1], b[1], k);
    q.setFromAxisAngle(up, Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]))); M4.compose(new THREE.Vector3(x, 0.018, z), q, new THREE.Vector3(1, 1, 1)); m.setMatrixAt(m.count, M4);
    const f = clamp(1 - (along - 0.9) / 9, 0, 1) * clamp((along - 0.6) / 0.6, 0, 1); m.setColorAt(m.count, col.clone().multiplyScalar(f)); m.count++; along += 0.6; void segStart;
  }
  m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
}

/* ================================================================== */
/* RADAR MINIMAP                                                       */
/* ================================================================== */
const ZICON = { z1a: 'chip', z1b: 'screen', z2: 'flask', z3: 'cup' };
let zoneMid = {};
function glyph(x, kind, cx, cy, r, col) {
  x.save(); x.translate(cx, cy); x.beginPath(); x.arc(0, 0, r, 0, 7); x.fillStyle = 'rgba(9,17,48,.9)'; x.fill(); x.lineWidth = Math.max(1.5, r * 0.16); x.strokeStyle = col; x.stroke();
  x.strokeStyle = '#fff'; x.fillStyle = '#fff'; x.lineWidth = Math.max(1.2, r * 0.13); const s = r * 0.5; x.beginPath();
  if (kind === 'chip') { x.rect(-s * 0.7, -s * 0.7, s * 1.4, s * 1.4); for (let i = -1; i <= 1; i++) { x.moveTo(-s, i * s * 0.45); x.lineTo(-s * 0.7, i * s * 0.45); x.moveTo(s, i * s * 0.45); x.lineTo(s * 0.7, i * s * 0.45); } x.stroke(); }
  else if (kind === 'screen') { x.rect(-s, -s * 0.7, s * 2, s * 1.2); x.moveTo(0, s * 0.5); x.lineTo(0, s); x.moveTo(-s * 0.5, s); x.lineTo(s * 0.5, s); x.stroke(); }
  else if (kind === 'flask') { x.moveTo(-s * 0.3, -s); x.lineTo(-s * 0.3, -s * 0.2); x.lineTo(-s, s); x.lineTo(s, s); x.lineTo(s * 0.3, -s * 0.2); x.lineTo(s * 0.3, -s); x.stroke(); }
  else if (kind === 'cup') { x.moveTo(-s * 0.8, -s * 0.5); x.lineTo(-s * 0.6, s); x.lineTo(s * 0.5, s); x.lineTo(s * 0.7, -s * 0.5); x.closePath(); x.moveTo(s * 0.7, -s * 0.2); x.arc(s * 0.85, s * 0.15, s * 0.32, -1.4, 1.4); x.stroke(); }
  else if (kind === 'mission') { x.moveTo(-s * 0.45, -s * 0.75); x.lineTo(s * 0.8, 0); x.lineTo(-s * 0.45, s * 0.75); x.closePath(); x.fill(); }
  else if (kind === 'quest') { x.font = `700 ${Math.round(r * 1.25)}px Barlow, Arial`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('!', 0, r * 0.06); }
  else if (kind === 'way') { x.moveTo(-s * 0.5, s); x.lineTo(-s * 0.5, -s); x.lineTo(s * 0.8, -s * 0.5); x.lineTo(-s * 0.5, 0); x.stroke(); }
  x.restore();
}
function drawMini(x, cv, big) {
  if (!A || !NAV.free) return false;
  const Wc = cv.width, Hc = cv.height, P = A.P, occ = A.occCanvas, MB = A.MB;
  x.clearRect(0, 0, Wc, Hc);
  let s, rot, cx, cy, toS;
  if (big) { /* the whole floor, north up */
    s = Math.min(Wc / (MB.x1 - MB.x0), Hc / (MB.z1 - MB.z0)); rot = 0; const ox = (Wc - (MB.x1 - MB.x0) * s) / 2, oz = (Hc - (MB.z1 - MB.z0) * s) / 2;
    toS = (wx, wz) => [ox + (wx - MB.x0) * s, oz + (wz - MB.z0) * s]; x.save(); x.fillStyle = 'rgba(9,17,48,.55)'; x.fillRect(0, 0, Wc, Hc);
    x.translate(ox - MB.x0 * s, oz - MB.z0 * s); x.scale(s, s);
  } else { /* radar: the visitor in the middle, the view turning with them */
    const R = Wc / 2; s = R / 9.5; rot = P.yaw; cx = Wc / 2; cy = Hc / 2;
    toS = (wx, wz) => { const dx = wx - P.x, dz = wz - P.z, c = Math.cos(rot), sn = Math.sin(rot); return [cx + (dx * c - dz * sn) * s, cy + (dx * sn + dz * c) * s]; };
    x.save(); x.beginPath(); x.arc(cx, cy, R - 1, 0, 7); x.clip(); const bg = x.createRadialGradient(cx, cy, R * 0.1, cx, cy, R); bg.addColorStop(0, 'rgba(14,32,74,.92)'); bg.addColorStop(1, 'rgba(6,12,36,.95)'); x.fillStyle = bg; x.fillRect(0, 0, Wc, Hc);
    x.translate(cx, cy); x.rotate(rot); x.scale(s, s); x.translate(-P.x, -P.z);
  }
  /* zones and walls in world units */
  for (const k in A.ZPOLY) { x.beginPath(); A.ZPOLY[k].forEach(([wx, wz], i) => i ? x.lineTo(wx, wz) : x.moveTo(wx, wz)); x.closePath(); x.fillStyle = A.ZCOL[k] + (big ? '38' : '30'); x.fill(); x.strokeStyle = A.ZCOL[k] + 'aa'; x.lineWidth = 2 / s; x.stroke(); }
  if (occ) { x.globalAlpha = big ? 1 : 0.9; x.drawImage(occ, A.GX0, A.GZ0, A.GW * A.GC, A.GH * A.GC); x.globalAlpha = 1; }
  /* the route */
  if (GPS.path && GPS.path.length > 1 && GPS.target) {
    x.lineJoin = x.lineCap = 'round'; x.beginPath(); GPS.path.forEach(([wx, wz], i) => i ? x.lineTo(wx, wz) : x.moveTo(wx, wz));
    x.strokeStyle = 'rgba(9,17,48,.85)'; x.lineWidth = (big ? 9 : 11) / s; x.stroke(); x.strokeStyle = COL[GPS.target.kind] || '#fff'; x.lineWidth = (big ? 5 : 6.5) / s; x.stroke();
  }
  x.restore();
  const R = Wc / 2, inRadar = (p, pad) => big || Math.hypot(p[0] - cx, p[1] - cy) < R - pad;
  const clampEdge = (p, pad) => { if (big) return p; const dx = p[0] - cx, dy = p[1] - cy, d = Math.hypot(dx, dy); if (d < R - pad) return p; return [cx + dx / d * (R - pad), cy + dy / d * (R - pad)]; };
  const ui = big ? 0.62 : Wc / 360; /* icon size in canvas pixels */
  /* people: small dots */
  if (window.NPC && NPC.list) NPC.list.forEach(n => { if (!n.g || !n.g.visible) return; const p = toS(n.x + (n.ox || 0), n.z + (n.oz || 0)); if (!inRadar(p, 6)) return; x.beginPath(); x.arc(p[0], p[1], 5 * ui + 1, 0, 7); x.fillStyle = '#c9d3e6'; x.fill(); x.lineWidth = 1.5; x.strokeStyle = 'rgba(9,17,48,.9)'; x.stroke(); });
  /* stations: dots, like before */
  A.STATIONS.forEach(st => { const p = toS(st.x, st.z); if (!inRadar(p, 8)) return; x.beginPath(); x.arc(p[0], p[1], 6 * ui + 1, 0, 7); x.fillStyle = A.SAVE.seen.includes(st.id) ? '#3DDC84' : (st.game || st.mini ? '#F2A93B' : '#19A7AC'); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 2; x.stroke(); });
  /* zone icons */
  for (const k in zoneMid) { const p = toS(zoneMid[k][0], zoneMid[k][1]); if (!inRadar(p, 14)) continue; glyph(x, ZICON[k], p[0], p[1], 15 * ui + 4, A.ZCOL[k]); }
  /* quest givers with something to offer */
  questGivers().forEach(q => { const p = toS(q.x, q.z), e = clampEdge(p, 16 * ui + 4); glyph(x, 'quest', e[0], e[1], 13 * ui + 3, COL.quest); });
  /* mission start markers */
  missionMarkers().forEach(m => { const p = toS(m.x, m.z), e = clampEdge(p, 16 * ui + 4); glyph(x, 'mission', e[0], e[1], (m.done ? 12 : 16) * ui + 3, m.done ? '#7d8aa8' : COL.mission); });
  /* the objective */
  if (GPS.target && GPS.target.kind !== 'start') { const p = toS(GPS.target.x, GPS.target.z), e = clampEdge(p, 16 * ui + 4); glyph(x, GPS.target.kind === 'way' ? 'way' : GPS.target.kind === 'quest' ? 'quest' : 'mission', e[0], e[1], 15 * ui + 4, COL[GPS.target.kind] || '#fff');
    x.beginPath(); x.arc(e[0], e[1], 19 * ui + 6 + Math.sin(performance.now() / 260) * 2, 0, 7); x.strokeStyle = (COL[GPS.target.kind] || '#fff'); x.lineWidth = 2; x.stroke(); }
  /* the visitor */
  const pp = big ? toS(P.x, P.z) : [cx, cy]; x.save(); x.translate(pp[0], pp[1]); x.rotate(big ? -P.yaw : 0); const a = 15 * ui + 4;
  x.beginPath(); x.moveTo(0, -a); x.lineTo(a * 0.68, a * 0.68); x.lineTo(0, a * 0.3); x.lineTo(-a * 0.68, a * 0.68); x.closePath(); x.fillStyle = '#fff'; x.fill(); x.strokeStyle = '#0B1640'; x.lineWidth = 3; x.stroke(); x.restore();
  if (!big) { /* rim with north marker */
    x.beginPath(); x.arc(cx, cy, R - 2, 0, 7); x.strokeStyle = 'rgba(159,221,224,.55)'; x.lineWidth = 3; x.stroke();
    const na = -Math.PI / 2 + rot, nx = cx + Math.cos(na) * (R - 16 * ui - 4), ny = cy + Math.sin(na) * (R - 16 * ui - 4);
    x.beginPath(); x.arc(nx, ny, 11 * ui + 3, 0, 7); x.fillStyle = '#0B1640'; x.fill(); x.fillStyle = '#9FDDE0'; x.font = `600 ${Math.round(14 * ui + 5)}px Barlow, Arial`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('N', nx, ny + 1);
  } else {
    x.fillStyle = 'rgba(255,255,255,.8)'; x.font = '600 13px Barlow, Arial'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; x.fillText(TOUCH ? 'TAP THE MAP TO SET A WAYPOINT' : 'CLICK THE MAP TO SET A WAYPOINT', 14, Hc - 14);
    BIG.toWorld = (px, py) => { const ox = (Wc - (MB.x1 - MB.x0) * s) / 2, oz = (Hc - (MB.z1 - MB.z0) * s) / 2; return [MB.x0 + (px - ox) / s, MB.z0 + (py - oz) / s]; };
  }
  return true;
}
const BIG = { toWorld: null };
function mapClick(e) {
  const mini = $('#mini'); if (!mini.classList.contains('big') || !BIG.toWorld) return; e.preventDefault(); e.stopPropagation();
  const cv = $('#miniCv'), r = cv.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * cv.width, py = (e.clientY - r.top) / r.height * cv.height, [wx, wz] = BIG.toWorld(px, py);
  if (GPS.custom && Math.hypot(GPS.custom.x - wx, GPS.custom.z - wz) < 1.2) { GPS.custom = null; A.toast('Waypoint cleared', '', 1400); }
  else { const c = nearFree(...cellOf(wx, wz)); if (!c) return; GPS.custom = { x: NAV.x0 + (c[0] + 0.5) * NAV.c, z: NAV.z0 + (c[1] + 0.5) * NAV.c }; A.toast('Waypoint set', (A.zoneAt(wx, wz) ? A.ZNAME[A.zoneAt(wx, wz)] : 'Corridor') + ' · follow the route', 1800); }
  GPS.tk = ''; A.drawMini();
}

/* ================================================================== */
/* MISSIONS                                                            */
/* ================================================================== */
const npc = id => { const n = window.NPC && NPC.list.find(k => (k.id || (k.r && k.r.id) || (k.name || '').toLowerCase()) === id || (k.name || '').toLowerCase() === id); return n ? { x: n.x + (n.ox || 0), z: n.z + (n.oz || 0), n } : null; };
const ROSTER_AT = id => { const r = window.NPC && NPC.ROSTER && NPC.ROSTER.find(k => k.id === id); if (!r) return null; const p = r.at || r.seatAt || (r.perch && [r.perch.x, r.perch.z]) || (r.route && r.route[0]); return p ? { x: p[0], z: p[1] } : null; };
const who = id => npc(id) || ROSTER_AT(id) || { x: 0.6, z: -3.2 };
const st = id => { const s = A.STATIONS.find(k => k.id === id); return s ? { x: s.x, z: s.z } : { x: 0, z: 0 }; };
const carry = () => (window.Interact && Interact._carry) || [];
const IX = () => (window.Interact && Interact._state ? Interact._state() : {});
const near = (p, r) => p && Math.hypot(A.P.x - p.x, A.P.z - p.z) < r;
const zone = () => A.zoneAt(A.P.x, A.P.z);
const cup = () => carry().some(i => /^x:cup/.test(i));
const free = (x, z) => { const c = nearFree(...cellOf(x, z)); return c ? { x: NAV.x0 + (c[0] + 0.5) * NAV.c, z: NAV.z0 + (c[1] + 0.5) * NAV.c } : { x, z }; };
const seatOf = m => { const s = A.SEATS.find(k => k.machine === m); return s ? free(s.x, s.z) : st('ai'); };
const CONTROLS = () => free(0.95, -1.35), CART = () => free(-5.15, 4.55), COFFEE = () => free(-7.0, -9.7), PRINTERS = () => free(1.75, -1.75), BENCH = () => { const b = window.Interact && Interact._bench && Interact._bench(); return b ? free(b.x, b.z) : st('work'); };
const huntLeft = () => A.HUNT.filter(h => !(A.SAVE.hunt || []).includes(h[0]));

const MISSIONS = [
  { id: 'first', n: 'First day in the lab', by: 'minh', at: () => free(0.2, -3.25), tod: 8.4, wx: 0,
    brief: 'Minh, the lab guide, shows you round before the morning class.',
    say: [['Minh', 'Morning! You must be the new visitor. I am Minh, I look after the lab.'], ['Minh', 'Have a look round, pick up a part and bring it back. I will show you how things work here.']],
    steps: [
      { t: 'Walk into the Innovation Lab', at: () => free(-0.6, 0.4), ok: () => zone() === 'z1a' },
      { t: 'Inspect the brand display wall', at: () => st('demo'), ok: () => A.S.card && A.S.card.id === 'demo' },
      { t: 'Pick up a part from the parts cart', at: CART, ok: () => carry().some(i => !/^x:/.test(i)) },
      { t: 'Show it to Minh by the lab door', at: () => who('minh'), ok: () => carry().length > 0 && near(who('minh'), 1.9) }],
    end: ['Minh', 'Nice pick. You will fit right in here.'] },
  { id: 'demo', n: 'Demo day', by: 'thu', at: () => free(-4.9, 2.2), tod: 13.4, wx: 0, after: 'first',
    brief: 'Industry partners visit this afternoon. Get the lab ready for the AI demo.',
    say: [['Thu', 'Our industry partners arrive at two. We need the lab ready for the AI demo.'], ['Thu', 'QR poster on the LED wall, the big model running on the GX10, and a coffee for our guest in the Seminar Room.']],
    steps: [
      { t: 'Put the QR poster on the LED wall (room controls)', at: CONTROLS, ok: () => A.Slides.mode === 'qr' },
      { t: 'Start the large model demo on the ASUS Ascent GX10', at: () => seatOf('ASUS Ascent GX10'), ok: () => A.S.seat && A.S.seat.machine === 'ASUS Ascent GX10' },
      { t: 'Make a coffee in the CS Lecturers Room', at: COFFEE, ok: cup },
      { t: 'Bring the coffee to Elena in the Seminar Room', at: () => who('elena'), ok: () => cup() && near(who('elena'), 2.2) }],
    end: ['Elena', 'Perfect timing. The partners are on their way up.'] },
  { id: 'rush', n: 'Rush order', by: 'ben', at: () => free(1.2, -2.0), tod: 16.9, wx: 0, after: 'demo',
    brief: 'A capstone team needs a working prototype before the sun goes down.',
    say: [['Ben', 'A capstone team needs a prototype before tonight. Can you help?'], ['Ben', 'Grab a board and a Modulino from the parts cart, build it at the Maker bench, then make a case for it.']],
    steps: [
      { t: 'Pick up an UNO R4 WiFi or an UNO Q from the parts cart', at: CART, ok: () => carry().some(i => i === 'r4wifi' || i === 'unoq2') },
      { t: 'Pick up a Modulino from the parts cart', at: CART, ok: () => carry().some(i => /^m_/.test(i)) },
      { t: 'Build a project at the Maker bench', at: BENCH, ok: m => m.flag.built || (IX().built || []).length > m.base.built },
      { t: 'Make a 3D print or a laser-cut name tag', at: PRINTERS, ok: m => ((A.SAVE.prints || []).length + (A.SAVE.tags || 0)) > m.base.made }],
    end: ['Ben', 'Done before sunset. The team owes you one.'] },
  { id: 'night', n: 'Night shift', by: 'lukas', at: () => free(-3.6, -4.3), tod: 21.2, wx: 1, after: 'rush',
    brief: 'A storm outside, and the lab closes soon. Check every room before lock-up.',
    say: [['Lukas', 'Storm is coming in. Before we lock up, check every room for me.'], ['Lukas', 'Pick up any lost Modulino you see, then put the lab on presentation lighting for the night.']],
    steps: [
      { t: 'Check every room', at: m => { const left = ['z1a', 'z1b', 'z2', 'z3'].filter(z => !m.flag.zones.includes(z)); let b = null, bd = 1e9; left.forEach(z => { const p = free(...zoneMid[z]), d = Math.hypot(p.x - A.P.x, p.z - A.P.z); if (d < bd) { bd = d; b = p; } }); return b || free(0, 0); },
        ok: m => { const z = zone(); if (z && !m.flag.zones.includes(z)) m.flag.zones.push(z); return m.flag.zones.length >= 4; }, prog: m => m.flag.zones.length + ' of 4' },
      { t: 'Find a lost Modulino', at: () => { const l = huntLeft(); let b = null, bd = 1e9; l.forEach(h => { const d = Math.hypot(h[1] - A.P.x, h[2] - A.P.z); if (d < bd) { bd = d; b = { x: h[1], z: h[2] }; } }); return b ? free(b.x, b.z) : CONTROLS(); },
        ok: m => !m.base.huntLeft || (A.SAVE.hunt || []).length > m.base.hunt, skip: m => !m.base.huntLeft },
      { t: 'Set presentation lighting at the room controls', at: CONTROLS, ok: () => !!A.S.dim }],
    end: ['Lukas', 'All quiet. Thanks for staying late.'] },
  { id: 'road', n: 'Road test', by: 'ben', at: () => free(1.0, 3.0), tod: 10.2, wx: 0, after: 'night',
    brief: 'The finale: build a smart car and take it for a drive on the test mat.',
    say: [['Ben', 'Last one. The robot test zone is free this morning.'], ['Ben', 'Build a smart car at the workbench, pass the road test, then drive it round the mat.']],
    steps: [
      { t: 'Build and road-test a smart car at the workbench', at: () => st('test'), ok: m => m.flag.car },
      { t: 'Drive your car', at: () => st('test'), ok: () => !!A.S.drive }],
    end: ['Ben', 'That is a real engineer. Welcome to the lab.'] }
];
const MPTS = 250;
function MS() { const s = A.SAVE; if (!s.ms || typeof s.ms !== 'object') s.ms = {}; if (!s.ms.done) s.ms.done = {}; return s.ms; }
const isDone = id => !!MS().done[id];
const available = m => !m.after || isDone(m.after);
const nextMission = () => MISSIONS.find(m => !isDone(m.id) && available(m));
const RUN = { m: null, i: 0, t0: 0, base: null, flag: null, stepT: 0 };
function missionMarkers() { if (RUN.m) return []; const out = []; MISSIONS.forEach(m => { if (!available(m)) return; const p = m.at(); out.push({ m, x: p.x, z: p.z, done: isDone(m.id) }); }); return out; }
function questGivers() {
  if (!window.Interact || !Interact._quests) return []; const x = IX(), out = [], seen = new Set();
  Interact._quests.forEach(q => { const s = (x.qs || {})[q.id]; if (s || seen.has(q.by)) return; if (q.after && !((x.qs || {})[q.after] || {}).fin) return; seen.add(q.by); const p = npc(q.by); if (p) out.push({ x: p.x, z: p.z, q }); });
  return out;
}
/* what the GPS leads to: a waypoint set on the map, the mission step, the next mission, then the current quest */
const QT = {
  tour: [() => { const z = ['z1a', 'z1b', 'z2', 'z3'].find(k => !A.SAVE.visited.includes(k)); return z ? free(...zoneMid[z]) : null; }, () => who('thu'), () => free(2.0, 2.6)],
  boards: [() => free(1.6, 2.6), () => free(1.6, 2.6), CART], compute: [() => seatOf('Workstation PC'), () => seatOf('Mac mini'), () => seatOf('ASUS Ascent GX10')],
  maker: [CART, BENCH, BENCH], tech: [CONTROLS, CONTROLS, CONTROLS], book: [() => free(2.0, -3.3), () => { const b = IX().book; return b && b.x !== undefined ? free(b.x, b.z) : st('ai'); }],
  vr: [() => free(1.6, 3.4), () => free(1.6, 3.4)], photo: [() => who('minh'), () => who('minh')]
};
function currentTarget() {
  if (GPS.custom) return { kind: 'way', key: 'way', x: GPS.custom.x, z: GPS.custom.z, label: 'Waypoint' };
  if (RUN.m) { const s = RUN.m.steps[RUN.i]; if (s) { const p = s.at(RUN); return { kind: 'mission', key: RUN.m.id + RUN.i, x: p.x, z: p.z, label: s.t }; } }
  const nm = nextMission(); const x = IX(); let quest = null;
  if (window.Interact && Interact._quests) for (const q of Interact._quests) { const s = (x.qs || {})[q.id]; if (s && !s.fin) { const i = s.done.findIndex(d => !d); const f = QT[q.id] && QT[q.id][i]; const p = f && f(); if (p) { quest = { kind: 'quest', key: q.id + i, x: p.x, z: p.z, label: q.n + ': ' + q.steps[i][0] }; break; } } }
  if (nm && (!quest || set('track') !== 'quest')) { const p = nm.at(); return { kind: 'start', key: 'start' + nm.id, x: p.x, z: p.z, label: 'Mission: ' + nm.n }; }
  return quest;
}
/* mission start markers in the world: a ring of light on the floor and a floating sign */
const MK = [];
function buildMarkers() {
  MISSIONS.forEach((m, i) => {
    const g = new THREE.Group(), col = new THREE.Color(COL.mission);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.5, 40), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false })); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.015; g.add(disc);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.44, 0.5, 48), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.017; g.add(ring);
    const c = document.createElement('canvas'); c.width = 512; c.height = 160; const x = c.getContext('2d');
    x.fillStyle = 'rgba(9,17,48,.88)'; x.beginPath(); x.roundRect ? x.roundRect(6, 6, 500, 148, 36) : x.rect(6, 6, 500, 148); x.fill(); x.strokeStyle = '#9FDDE0'; x.lineWidth = 5; x.stroke();
    x.fillStyle = '#9FDDE0'; x.beginPath(); x.moveTo(52, 50); x.lineTo(96, 80); x.lineTo(52, 110); x.closePath(); x.fill();
    x.fillStyle = '#9FDDE0'; x.font = '600 26px Barlow, Arial'; x.fillText('MISSION ' + (i + 1), 122, 62); x.fillStyle = '#fff'; x.font = '600 46px Barlow, Arial'; x.fillText(m.n, 122, 116);
    const tex = new THREE.CanvasTexture(c); tex.encoding = THREE.sRGBEncoding;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); sp.scale.set(0.95, 0.3, 1); sp.position.y = 2.05; sp.renderOrder = 9; g.add(sp);
    g.visible = false; A.scene.add(g); MK.push({ m, g, ring, disc, sp });
    A.PROPS.push({ get x() { return m.at().x; }, get z() { return m.at().z; }, r: 0.95, btn: 'Start', show: () => !RUN.m && available(m) && !A.S.cine, label: () => (isDone(m.id) ? 'Replay mission: ' : 'Start mission: ') + m.n, act() { startMission(m); } });
  });
}
function markersTick(now) {
  MK.forEach(k => { const show = !RUN.m && available(k.m) && !A.S.selfie && !A.S.cine; k.g.visible = show; if (!show) return; const p = k.m.at(); k.g.position.set(p.x, 0, p.z); const d = isDone(k.m.id);
    k.ring.material.color.set(d ? '#7d8aa8' : COL.mission); k.disc.material.color.set(d ? '#7d8aa8' : COL.mission); k.ring.scale.setScalar(1 + Math.sin(now / 400) * 0.06); k.sp.position.y = 2.05 + Math.sin(now / 700) * 0.04; k.sp.material.opacity = d ? 0.55 : 1; });
}
/* HUD tracker under the Goals pill */
function trackerHud() {
  const el = $('#msn'); if (!el) return;
  if (!RUN.m || A.S.cine) { el.classList.remove('on'); return; }
  const s = RUN.m.steps[RUN.i], t = GPS.target, d = t ? Math.round(pathLen(GPS.path) || Math.hypot(t.x - A.P.x, t.z - A.P.z)) : 0;
  const k = RUN.m.id + RUN.i + d + (s && s.prog ? s.prog(RUN) : ''); if (el.dataset.k === k) return; el.dataset.k = k;
  el.innerHTML = `<div class="msn-k">Mission ${MISSIONS.indexOf(RUN.m) + 1} · ${esc(RUN.m.n)}<span>${RUN.i + 1}/${RUN.m.steps.length}</span></div><div class="msn-t">${esc(s ? s.t : '')}${s && s.prog ? ` <em>${esc(s.prog(RUN))}</em>` : ''}</div><div class="msn-d"><i></i>${d} m</div>`;
  el.classList.add('on');
}
function startMission(m) {
  if (RUN.m || A.S.cine) return; A.S.seat && A.standUp && A.standUp();
  const x = IX(); RUN.m = m; RUN.i = 0; RUN.t0 = performance.now(); RUN.flag = { zones: [], car: false, built: false };
  RUN.base = { built: (x.built || []).length, made: (A.SAVE.prints || []).length + (A.SAVE.tags || 0), hunt: (A.SAVE.hunt || []).length, huntLeft: huntLeft().length };
  W.force = m.tod; W.forceWx = m.wx; W.lastKey = ''; if (m.wx) W.rain = Math.max(W.rain, 0.6);
  cutscene(introShots(m), { kick: 'Mission ' + (MISSIONS.indexOf(m) + 1) + ' of ' + MISSIONS.length, title: m.n, sub: m.brief }, () => { A.toast('Objective', m.steps[0].t, 3600); });
}
function missionTick(dt) {
  if (!RUN.m || A.S.cine) return; const m = RUN.m; let s = m.steps[RUN.i];
  while (s && s.skip && s.skip(RUN)) { RUN.i++; s = m.steps[RUN.i]; }
  if (!s) return finishMission();
  if (s.ok(RUN)) { RUN.i++; chime(1); const nx = m.steps[RUN.i]; if (nx) A.toast('Step done', 'Next: ' + nx.t, 3000); else finishMission(); trackerHud(); }
}
function finishMission() {
  const m = RUN.m, secs = Math.round((performance.now() - RUN.t0) / 1000), ms = MS(), first = !ms.done[m.id], best = ms.done[m.id] ? Math.min(ms.done[m.id].best, secs) : secs;
  ms.done[m.id] = { best, n: ((ms.done[m.id] || {}).n || 0) + 1 }; A.persist(); RUN.m = null;
  const outro = outroShots(m);
  cutscene(outro, null, () => { W.force = null; W.forceWx = null; W.lastKey = ''; completeScreen(m, secs, best, first); });
  if (window.Life) try { Life.event('quest'); } catch (e) {}
  A.renderObjectives(); A.renderBadges();
}
function abandon() { if (!RUN.m) return; A.toast('Mission stopped', RUN.m.n + ' · start it again at its marker', 2600); RUN.m = null; W.force = null; W.forceWx = null; W.lastKey = ''; }
const fmt = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
function completeScreen(m, secs, best, first) {
  const el = $('#mDone'), n = MISSIONS.indexOf(m) + 1, all = MISSIONS.every(k => isDone(k.id));
  el.innerHTML = `<div class="md-band"><div class="md-k">Mission ${n} of ${MISSIONS.length}</div><h2>Mission <b>complete</b></h2><div class="md-n">${esc(m.n)}</div>
    <div class="md-stats"><div><span>Time</span><b>${fmt(secs)}</b></div><div><span>Best</span><b>${fmt(best)}</b></div><div><span>Reward</span><b>${first ? '+' + MPTS + ' pts' : 'Replay'}</b></div></div>
    ${all && first ? '<p class="md-all">All five missions done · new badge: Lab Legend</p>' : (nextMission() ? `<p class="md-next">Next mission: <b>${esc(nextMission().n)}</b> · follow the route on the map</p>` : '')}
    <button class="btn btn-p" id="mdGo">Continue</button><p class="md-credit">Innovation Lab Simulator · Swinburne Vietnam</p></div>`;
  el.classList.remove('hide'); requestAnimationFrame(() => el.classList.add('on')); A.freeze(); chime(2);
  const close = () => { el.classList.remove('on'); setTimeout(() => el.classList.add('hide'), 350); removeEventListener('keydown', key, true); A.unfreeze(); A.renderObjectives(); A.renderBadges(); A.requestLock && A.requestLock(); };
  const key = e => { if (['Enter', 'Space', 'KeyE', 'Escape'].includes(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); close(); } };
  $('#mdGo').onclick = close; setTimeout(() => addEventListener('keydown', key, true), 400);
}
/* a short original chime made in the browser (no audio files) */
let AC = null;
function chime(kind) {
  if (set('sfx') === false) return;
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const t = AC.currentTime, notes = kind === 2 ? [523.25, 659.25, 783.99, 1046.5] : [659.25, 987.77];
    notes.forEach((f, i) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t + i * 0.09); g.gain.linearRampToValueAtTime(0.06, t + i * 0.09 + 0.02); g.gain.exponentialRampToValueAtTime(0.0008, t + i * 0.09 + (kind === 2 ? 0.9 : 0.35)); o.connect(g).connect(AC.destination); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 1); });
  } catch (e) {}
}

/* ================================================================== */
/* CUTSCENES                                                           */
/* ================================================================== */
/* camera positions are worked out from the floor plan at run time, so a shot never starts inside a wall */
function clearDist(x, z, a, max) { for (let d = 0.2; d <= max; d += 0.1) { const [i, j] = cellOf(x + Math.sin(a) * d, z + Math.cos(a) * d); if (!NAV.free[j * NAV.w + i]) return d - 0.25; } return max; }
function openView(x, z, max, prefer) { let best = 0, ba = 0; for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2, d = clearDist(x, z, a, max), sc = Math.min(d, max) + (prefer !== undefined ? Math.cos(a - prefer) * 0.6 : 0); if (sc > best) { best = sc; ba = a; } } const d = clearDist(x, z, ba, max); return { a: ba, d }; }
function wide(p, h, durS, lookY) { /* establishing shot: from the most open side, slow push in */
  const v = openView(p.x, p.z, 5.5), d0 = Math.max(1.2, v.d * 0.95), d1 = Math.max(1.0, v.d * 0.62);
  return { p0: [p.x + Math.sin(v.a) * d0, h, p.z + Math.cos(v.a) * d0], p1: [p.x + Math.sin(v.a + 0.18) * d1, h - 0.25, p.z + Math.cos(v.a + 0.18) * d1], l0: [p.x, lookY || 1.0, p.z], l1: [p.x, lookY || 1.0, p.z], d: durS };
}
function twoShot(a, b, durS) { /* over the visitor's shoulder towards the person speaking */
  const dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz) || 1, ux = dx / L, uz = dz / L, nx = -uz, nz = ux;
  let best = null; for (const side of [1, -1]) for (const back of [1.1, 0.8, 0.5]) { const x = a.x - ux * back + nx * side * 0.45, z = a.z - uz * back + nz * side * 0.45, [i, j] = cellOf(x, z); if (NAV.free[j * NAV.w + i]) { best = [x, z]; break; } if (best) break; }
  if (!best) best = [a.x - ux * 0.3, a.z - uz * 0.3];
  return { p0: [best[0], 1.62, best[1]], p1: [lerp(best[0], a.x, 0.15), 1.58, lerp(best[1], a.z, 0.15)], l0: [b.x, 1.45, b.z], l1: [b.x, 1.5, b.z], d: durS };
}
function orbit(p, durS, r0) { /* round the visitor, for the end of a mission */
  const v = openView(p.x, p.z, 3, A.P.yaw), r = Math.min(r0 || 2.2, Math.max(1.1, v.d * 0.9)), a0 = v.a - 0.35, a1 = v.a + 0.35;
  return { p0: [p.x + Math.sin(a0) * r, 1.75, p.z + Math.cos(a0) * r], p1: [p.x + Math.sin(a1) * r * 0.85, 1.45, p.z + Math.cos(a1) * r * 0.85], l0: [p.x, 1.2, p.z], l1: [p.x, 1.25, p.z], d: durS, showMe: true };
}
function introShots(m) {
  const me = { x: A.P.x, z: A.P.z }, giver = who(m.by), first = m.steps[0].at(RUN);
  return [Object.assign(wide(me, 2.2, 4.2, 1.1), { showMe: true }), Object.assign(twoShot(me, giver, 4.4), { say: m.say[0], showMe: true }), Object.assign(wide(first, 2.0, 4.0, 0.9), { say: m.say[1] }), Object.assign(orbit(me, 2.6, 1.8), { say: ['Objective', m.steps[0].t] })];
}
function outroShots(m) { const me = { x: A.P.x, z: A.P.z }; return [Object.assign(orbit(me, 3.6, 2.4), { say: m.end })]; }
const CS = { on: false, shots: null, i: 0, t: 0, done: null, title: null };
function cutscene(shots, title, done) {
  CS.on = true; CS.shots = shots; CS.i = 0; CS.t = 0; CS.done = done; A.S.cine = true; A.S.noPause = true; A.unlock && A.unlock();
  document.body.classList.add('cine-on'); const el = $('#cine'); el.classList.remove('hide'); requestAnimationFrame(() => el.classList.add('on'));
  const tc = $('#cineTitle'); if (title) { tc.innerHTML = `<div class="ct-k">${esc(title.kick)}</div><h2>${esc(title.title)}</h2><p>${esc(title.sub)}</p>`; tc.classList.remove('go'); void tc.offsetWidth; tc.classList.add('go'); } else tc.classList.remove('go');
  sub(null);
}
function sub(line) { const el = $('#cineSub'); if (!line) { el.classList.remove('on'); return; } el.innerHTML = `<b>${esc(line[0])}</b>${esc(line[1])}`; el.classList.add('on'); }
function endCutscene() {
  if (!CS.on) return; CS.on = false; A.S.cine = false; document.body.classList.remove('cine-on'); const el = $('#cine'); el.classList.remove('on'); setTimeout(() => { if (!CS.on) el.classList.add('hide'); }, 450); sub(null);
  const av = A.avatar; if (av) av.visible = A.S.view === 'tp'; const f = CS.done; CS.done = null; if (f) f(); A.promptTick();
}
function camera(dt, now) {
  if (!CS.on) return false; const sh = CS.shots[CS.i]; if (!sh) { endCutscene(); return false; }
  CS.t += dt; const k = ease(clamp(CS.t / sh.d, 0, 1)), cam = A.cam;
  if (CS.t - dt <= 0) sub(sh.say || null);
  cam.position.set(lerp(sh.p0[0], sh.p1[0], k), lerp(sh.p0[1], sh.p1[1], k), lerp(sh.p0[2], sh.p1[2], k)); cam.lookAt(lerp(sh.l0[0], sh.l1[0], k), lerp(sh.l0[1], sh.l1[1], k), lerp(sh.l0[2], sh.l1[2], k));
  const av = A.avatar; if (av) { av.visible = true; if (A.S.view === 'fp') { av.position.set(A.P.x, 0, A.P.z); av.rotation.y = A.P.yaw; window.Avatar && Avatar.animate(av, dt, 0, now / 1000); window.Life && Life.visitorPose(av, dt, now); } }
  if (CS.t >= sh.d) { CS.i++; CS.t = 0; if (CS.i >= CS.shots.length) endCutscene(); }
  return true;
}
function skip() { if (!CS.on) return; CS.i = CS.shots.length; endCutscene(); }

/* ================================================================== */
/* GOALS, BADGES, POINTS, SETTINGS UI                                  */
/* ================================================================== */
function goals() { if (!A) return []; const n = MISSIONS.filter(m => isDone(m.id)).length, nm = nextMission(); return [['Complete the five missions', n + ' of ' + MISSIONS.length + (nm ? ' · next: ' + nm.n : ' · all done'), n >= MISSIONS.length]]; }
function badges() { if (!A) return []; const b = []; if (isDone('first')) b.push('First Day'); if (isDone('demo')) b.push('Demo Ready'); if (isDone('rush')) b.push('Rush Builder'); if (isDone('night')) b.push('Night Owl'); if (isDone('road')) b.push('Road Tester'); if (MISSIONS.every(m => isDone(m.id))) b.push('Lab Legend'); return b; }
function points() { return A ? MISSIONS.filter(m => isDone(m.id)).length * MPTS : 0; }
function event(name, data) { if (!RUN.m) return; if (name === 'car' && data >= 1) RUN.flag.car = true; if (name === 'built') RUN.flag.built = true; }
function buildUi() {
  $('#hud .hl').insertAdjacentHTML('beforeend', '<div class="glass" id="msn"></div>');
  $('#mini').insertAdjacentHTML('beforeend', '<div class="w-clock" id="wClock"></div>'); $('#mini').classList.add('radar');
  document.body.insertAdjacentHTML('beforeend', `<div id="cine" class="hide"><i class="cb t"></i><i class="cb b"></i><div id="cineTitle"></div><div id="cineSub"></div><button id="cineSkip">${TOUCH ? 'Skip' : '<kbd>Space</kbd> Skip'}</button></div><div id="mDone" class="hide"></div>`);
  $('#cineSkip').addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); skip(); });
  addEventListener('keydown', e => { if (CS.on && ['Space', 'Enter', 'Escape', 'KeyE'].includes(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); skip(); } }, true);
  $('#miniCv').addEventListener('click', mapClick); $('#miniCv').addEventListener('touchend', e => { if (!$('#mini').classList.contains('big')) return; const t = e.changedTouches[0]; mapClick({ clientX: t.clientX, clientY: t.clientY, preventDefault: () => e.preventDefault(), stopPropagation: () => e.stopPropagation() }); });
  /* settings rows */
  const pg = $('#pg-settings'), h = pg && pg.querySelector('h3:nth-of-type(2)');
  if (pg && h) h.insertAdjacentHTML('beforebegin', `<h3>World</h3>
    <div class="srow"><span>Time of day</span><div class="seg" data-set="tod"><button data-v="cycle">Live</button><button data-v="morning">Morning</button><button data-v="day">Midday</button><button data-v="golden">Golden hour</button><button data-v="night">Night</button></div></div>
    <div class="srow"><span>Weather</span><div class="seg" data-set="wx"><button data-v="auto">Changeable</button><button data-v="clear">Clear</button><button data-v="rain">Rain</button></div></div>
    <div class="srow"><span>Floor reflections</span><label class="tg"><input type="checkbox" id="sRefl"><i></i></label></div>
    <div class="srow"><span>Route arrows on the floor</span><label class="tg"><input type="checkbox" id="sRoute"><i></i></label></div>
    <div class="srow"><span>Sound effects (mission chimes)</span><label class="tg"><input type="checkbox" id="sSfx"><i></i></label></div>`);
  const tg = (id, k) => { const el = $('#' + id); if (!el) return; el.checked = set(k) !== false; el.onchange = e => { A.SET[k] = e.target.checked; A.saveSet(); }; };
  tg('sRefl', 'refl'); tg('sRoute', 'route'); tg('sSfx', 'sfx');
  $$seg(); /* the pause menu's own handler sets tod and wx */
  const goalsPg = $('#pg-goals'); if (goalsPg) goalsPg.insertAdjacentHTML('beforeend', '<h3>Missions</h3><ul class="glist ms-list" id="msList"></ul>');
}
function $$seg() { document.querySelectorAll('#pause .seg[data-set="tod"] button, #pause .seg[data-set="wx"] button').forEach(b => b.addEventListener('click', () => { W.lastKey = ''; if (b.closest('[data-set="tod"]') && b.dataset.v === 'cycle') W.hour = hourNow(); })); }
function renderList() {
  const el = $('#msList'); if (!el) return;
  el.innerHTML = MISSIONS.map((m, i) => { const d = MS().done[m.id], av = available(m), cur = RUN.m === m;
    return `<li class="${d ? 'done' : ''}"><i>${d ? '✓' : ''}</i><div>Mission ${i + 1}: ${esc(m.n)}<small>${cur ? 'In progress · step ' + (RUN.i + 1) + ' of ' + m.steps.length : d ? 'Best time ' + fmt(d.best) + ' · replay at its marker' : av ? 'Start at the mission marker (follow the route)' : 'Locked · finish ' + esc(MISSIONS.find(k => k.id === m.after).n) + ' first'}</small>${cur ? '<button class="btn btn-g ms-stop" id="msStop">Stop this mission</button>' : ''}</div></li>`; }).join('');
  const b = $('#msStop'); if (b) b.onclick = () => { abandon(); renderList(); };
}
function apply() { W.lastKey = ''; const r = $('#sRefl'); if (r) r.checked = set('refl') !== false; const q = $('#sRoute'); if (q) q.checked = set('route') !== false; const f = $('#sSfx'); if (f) f.checked = set('sfx') !== false; renderList(); }

/* ---------- life cycle ---------- */
let tGps = 0, tUi = 0, tMs = 0;
function init(api) {
  A = api; T = api.T;
  for (const k in DEF) if (A.SET[k] === undefined) A.SET[k] = DEF[k];
  for (const k in A.ZPOLY) { const p = A.ZPOLY[k]; let x = 0, z = 0; p.forEach(q => { x += q[0]; z += q[1]; }); zoneMid[k] = [x / p.length, z / p.length]; }
  zoneMid.z1a = [-1.2, 0.6]; zoneMid.z1b = [8.4, 1.4]; /* nudged to open floor */
  buildNav(); setupSky(); try { buildReflector(); } catch (e) { console.warn('Floor reflection skipped', e); }
  buildGuides(); buildMarkers(); buildUi(); apply(); weatherTick(0); clockHud();
}
function tick(dt, now) {
  if (!A) return; weatherTick(dt); markersTick(now);
  if (now - tGps > 200) { tGps = now; gpsTick(now); }
  if (now - tMs > 250) { tMs = now; missionTick(dt); }
  guidesTick(dt, now);
  if (now - tUi > 400) { tUi = now; clockHud(); trackerHud(); if (!$('#pause').classList.contains('hide')) renderList(); }
}
function beforeRender() { if (!A) return; try { renderReflection(); } catch (e) { console.warn('Floor reflection off', e); RF.mesh && (RF.mesh.visible = false); RF.mesh = null; } }
window.World = { init, tick, camera, beforeRender, drawMini, goals, badges, points, event, apply, skip, startMission: id => { const m = MISSIONS.find(k => k.id === id); if (m) startMission(m); }, abandon,
  get run() { return RUN; }, get gps() { return GPS; }, get weather() { return W; }, MISSIONS, findPath, setHour: h => { W.hour = h; W.lastKey = ''; }, _rf: RF, _cs: CS };
})();

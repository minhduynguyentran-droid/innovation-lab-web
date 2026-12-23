/*! Qualcomm × Arduino Innovation Lab website and simulator. Designed and built by Duy Nguyen (Daniel), Industry Liaison Officer, Swinburne Vietnam, Ho Chi Minh City, 2026. */
/* Qualcomm × Arduino Innovation Lab · website logic */
(function () {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const T = window.THREE; /* only loaded on the pages that need 3D */
const PAGE = document.body.dataset.page || 'home';
const HAS_GSAP = typeof gsap !== 'undefined';
if (HAS_GSAP && typeof ScrollTrigger !== 'undefined') { gsap.registerPlugin(ScrollTrigger); ScrollTrigger.config({ ignoreMobileResize: true }); } /* no re-layout when the mobile address bar slides */
if (HAS_GSAP) gsap.ticker.lagSmoothing(0);
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const MOBILE = matchMedia('(max-width: 860px)').matches || /Mobi|Android/i.test(navigator.userAgent);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const D = LAB.DEVICES;

/* ---------- derived numbers ---------- */
const UNITS_USED = new Set(); D.forEach(d => d.un.forEach(u => UNITS_USED.add(u)));
const setN = (id, v) => { const e = $(id); if (e) e.dataset.n = v; };
setN('#stItems', D.length); setN('#stCats', Object.keys(LAB.CATS).length); setN('#stUnitsC', UNITS_USED.size);
setN('#dsCat', Object.keys(LAB.CATS).length); setN('#dsUnits', UNITS_USED.size);

/* ---------- loader + intro ----------
   The home loader counts real progress from 0 to 100%: page images and fonts (20%) and the 3D floor model (80%). */
const Boot = { parts: { page: 0, lab: 0 }, w: { page: .2, lab: .8 },
  set(k, v) { this.parts[k] = Math.max(this.parts[k] || 0, clamp(v, 0, 1)); },
  total() { let t = 0, ws = 0; for (const k in this.w) { t += (this.parts[k] || 0) * this.w[k]; ws += this.w[k]; } return ws ? t / ws : 1; } };
function intro() {
  const L = $('#loader'), pct = $('#ldPct'), bar = $('#ldBar');
  if (!$('#storyHost')) { Boot.w.lab = 0; }
  /* page assets: hero and intro images, logos, fonts */
  const srcs = ['renders/2_lab_aerial.jpg', 'renders/10_group_tables.jpg', 'img/swin_white.png', 'img/qc_white.png', 'img/ard_white.png'];
  let done = 0; const N = srcs.length + 1; const tick = () => { done++; Boot.set('page', done / N); };
  srcs.forEach(src => { const im = new Image(); im.onload = im.onerror = tick; im.src = src; });
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(tick, tick);
  let shown = 0, finished = false, forced = false;
  setTimeout(() => { forced = true; }, 30000); /* never trap visitors behind a stalled download */
  const go = () => {
    if (!HAS_GSAP) { L.remove(); document.body.classList.remove('lock'); afterLoad(); return; }
    const tl = gsap.timeline();
    tl.to(L, { clipPath: 'inset(0 0 100% 0)', duration: 1, ease: 'expo.inOut' }, '+=.15')
      .add(() => { L.remove(); document.body.classList.remove('lock'); ScrollTrigger.refresh(); afterLoad(); })
      .fromTo('#heroBg', { scale: 1.35 }, { scale: 1.15, duration: 2.4, ease: 'expo.out' }, '-=.9')
      .to('.hero h1 .ln>span', { y: 0, duration: 1.2, stagger: .12, ease: 'expo.out' }, '-=2.1')
      .from('.hero-k,.hero-p,.hero .ctas,.hero .meta', { opacity: 0, y: 24, duration: 1, stagger: .1, ease: 'power3.out' }, '-=1.4');
  };
  if (HAS_GSAP) { gsap.set('.loader .lk', { y: 20 }); gsap.to('.loader .lk', { opacity: 1, y: 0, duration: .7, ease: 'power3.out' }); }
  let last = performance.now();
  const frameFn = (now) => {
    if (finished) return;
    const dt = Math.min(0.5, ((now || performance.now()) - last) / 1000); last = now || performance.now();
    const target = forced ? 1 : Boot.total();
    shown = Math.min(target, shown + Math.max(dt * 0.5, (target - shown) * (1 - Math.exp(-dt * 7)))); /* time based, monotonic, never ahead of real progress */
    const v = Math.floor(shown * 100 + 1e-6);
    if (pct) pct.textContent = v + '%'; if (bar) bar.style.width = (shown * 100) + '%';
    if (shown >= 0.9999) { finished = true; if (pct) pct.textContent = '100%'; setTimeout(go, 250); return; }
    requestAnimationFrame(frameFn);
  };
  requestAnimationFrame(frameFn);
}
function afterLoad() { if (location.hash) { const t = $(location.hash); if (t) scrollTo({ top: t.getBoundingClientRect().top + scrollY - 10 }); } }

/* ---------- nav ---------- */
function nav() {
  const N = $('#nav'), P = $('#prog');
  const SUB = document.body.classList.contains('sub');
  const on = () => { const y = scrollY; N.classList.toggle('solid', y > 40 || SUB); const h = document.documentElement.scrollHeight - innerHeight; P.style.transform = `scaleX(${h > 0 ? y / h : 0})`; };
  addEventListener('scroll', on, { passive: true }); on();
  $('#burger').onclick = () => $('#links').classList.toggle('open');
  $$('#links a').forEach(a => a.addEventListener('click', () => $('#links').classList.remove('open')));
  const secs = $$('#links a').map(a => $(a.getAttribute('href')));
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { $$('#links a').forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id)); } }), { rootMargin: '-45% 0px -50% 0px' });
  secs.forEach(s => s && io.observe(s));
  /* smooth anchor scroll */
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => { const t = $(a.getAttribute('href')); if (!t) return; e.preventDefault(); scrollTo({ top: t.getBoundingClientRect().top + scrollY - (a.getAttribute('href') === '#top' ? 0 : 10), behavior: 'smooth' }); }));
}

/* ---------- marquee, reveals, counters ---------- */
function decor() {
  const words = ['Edge AI', 'Qualcomm Dragonwing', 'Internet of Things', 'Robotics', 'Computer Vision', 'Arduino', 'TinyML', 'Smart Campus', 'Capstone', 'Maker Space'];
  const html = words.map(w => `<span>${w}</span><span class="d">✦</span>`).join('');
  if ($('#marq')) $('#marq').innerHTML = html + html;
  if (!HAS_GSAP) { $$('.rv-up').forEach(e => { e.style.opacity = 1; e.style.transform = 'none'; }); return; }
  ScrollTrigger.batch('.rv-up', { start: 'top 88%', onEnter: b => gsap.to(b, { opacity: 1, y: 0, duration: 1.1, stagger: .09, ease: 'expo.out' }) });
  if ($('.hero')) {
    gsap.to('#heroBg', { yPercent: 14, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    gsap.to('.hero .wrap', { yPercent: -18, opacity: .2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  }
  if ($('#introImg')) gsap.fromTo('#introImg', { scale: 1.25 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.intro .pic', start: 'top bottom', end: 'bottom top', scrub: true } });
  $$('[data-n]').forEach(el => {
    ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => { const o = { v: 0 }; gsap.to(o, { v: +el.dataset.n, duration: 2, ease: 'power3.out', onUpdate: () => el.textContent = Math.round(o.v) }); } });
  });
}

/* =====================================================================
   3D LAB
   ===================================================================== */
const ZPOLY = {
  z1a: [[-5.625, -2.5], [2.5, -2.397], [2.5, 6.26], [7.37, 7.79], [7.075, 10.05], [2.5, 8.607], [-7.75, 5.375]],
  z1b: [[2.5, -2.397], [4.25, -2.375], [11.125, -2.375], [11.125, 5.7], [7.625, 6.0], [7.37, 7.79], [2.5, 6.26]],
  z2: [[4.75, -10.875], [13.25, -10.875], [13.25, -2.375], [4.25, -2.375], [4.25, -4.375], [4.75, -4.375]],
  z3: [[-13.25, -11], [-5.75, -11], [-5.75, -7.125], [-13.25, -7.125]]
};
const ZCOL = { z1a: '#19A7AC', z1b: '#7C8CF8', z2: '#F2A93B', z3: '#E0607E' };
const ZLAB = { z1a: [-2.6, 2.4], z1b: [6.6, 1.6], z2: [9.6, -6.0], z3: [-9.5, -9.0] };
const ZNAME = { z1a: 'Innovation Lab', z1b: 'Seminar Room', z2: 'Applied Research Room', z3: 'CS Lecturers Room' };
const TYPE_VN = {2: 'Co-working counter, 6 stools', 3: 'Glass display cabinet', 4: 'Interactive display on a stand', 5: 'Lecturer desk', 15: '8-seat meeting table', 17: 'Wall shelf', 18: 'Tea and coffee counter', 20: 'Bean bag', 27: 'Two-seat seminar desk', 28: 'Lectern', 29: 'Lift doors', 30: 'Qualcomm × Arduino display wall: backlit board shelves, 65-inch TV', 35: 'Petal table cluster: 4 separable tables, 4 chairs', 39: 'Wall-mounted whiteboard', 44: 'Low component cabinet', 45: 'Qualcomm × Arduino Innovation Lab entrance sign', 46: 'Double-sided digital kiosk', 47: '6-seat team table with power and USB', 51: 'Lounge armchair', 52: 'Small round table', 56: 'Felt acoustic panel', 62: 'Wall art', 63: 'Rug', 64: 'Robot test zone floor marking', 90: 'Student project showcase', 65: 'Rubber robot test mat, rolled', 66: 'Wall-mounted 65-inch TV', 67: 'Tall bookshelf', 68: 'Low bookshelf', 69: 'Round armchair, green', 70: 'Round armchair, grey', 72: 'Tools and storage wall: pegboards, parts bins, FDM and resin 3D printers', 73: 'Window desks: Mac Studio, Maker bench, ASUS Ascent GX10', 74: 'Arduino circuit panel: white traces on teal, end of the display wall', 75: 'Window desks: low desk under the glass window, ASUS Ascent GX10', 76: 'Lit header along the display wall', 77: 'LED cove light with Qualcomm sign, above the window', 78: 'White column cladding with teal stripes', 79: 'AI compute row, 4 workstations'};
if (window.LabPCs) Object.assign(TYPE_VN, LabPCs.NAMES); /* the lab's AI computers */
const inPoly = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [xi, zi] = p[i], [xj, zj] = p[j]; if (((zi > z) !== (zj > z)) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const zoneAt = (x, z) => { for (const k in ZPOLY) if (inPoly(x, z, ZPOLY[k])) return k; return null; };
const sph = (t, r, th, ph) => [t[0] + r * Math.sin(ph) * Math.sin(th), t[1] + r * Math.cos(ph), t[2] + r * Math.sin(ph) * Math.cos(th)];
const VIEWS = { all: { t: [0, 0, -0.5], p: sph([0, 0, -0.5], 32, 0.55, 0.88) }, top: { t: [0, 0, -0.45], p: [0, 46, -0.44] } };
LAB.ZONES.forEach(z => { VIEWS[z.k] = { t: z.v.t, p: sph(z.v.t, z.v.r, z.v.th, z.v.ph) }; });

const Lab = {
  mode: 'story', ready: false, visible: { story: false, xp: false }, petalK: 0, cutH: 99, tod: 'day', storyP: 0, walk: null, tour: null, measure: null, hsOn: true, labelsOn: true,
  init() {
    const R = this.renderer = new T.WebGLRenderer({ antialias: !MOBILE, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    this.maxPR = Math.min(devicePixelRatio, MOBILE ? 1.25 : 1.5); R.setPixelRatio(this.maxPR); R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
    R.shadowMap.enabled = !MOBILE; R.shadowMap.type = T.PCFSoftShadowMap; R.shadowMap.autoUpdate = false; R.localClippingEnabled = true;
    const S = this.scene = new T.Scene(); S.background = new T.Color('#0a1336');
    const pm = new T.PMREMGenerator(R); S.environment = pm.fromScene(new T.RoomEnvironment(), 0.04).texture;
    this.camera = new T.PerspectiveCamera(45, 1, 0.05, 400); this.camera.position.set(...VIEWS.all.p);
    this.target = new T.Vector3(...VIEWS.all.t);
    this.hemi = new T.HemisphereLight(0xf4f8ff, 0x46607a, 0.55); S.add(this.hemi);
    const sun = this.sun = new T.DirectionalLight(0xfff3e2, 1.35); sun.position.set(-14, 24, 12); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 70 }); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.02; S.add(sun); S.add(sun.target);
    this.night = new T.Group(); S.add(this.night);
    [[-2.2, 2.6], [6.8, 1.5], [9, -6.6], [-9.5, -9], [0, -5], [-2, 6]].forEach(([x, z]) => { const l = new T.PointLight(0xffe2b8, 0, 12, 1.6); l.position.set(x, 2.7, z); this.night.add(l); });
    /* ground disc */
    const gt = (() => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); const g = x.createRadialGradient(256, 256, 0, 256, 256, 256); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.55, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 512, 512); const t = new T.CanvasTexture(c); return t; })();
    this.groundMat = new T.MeshBasicMaterial({ color: new T.Color('#1a2a64').convertSRGBToLinear(), alphaMap: gt, transparent: true, depthWrite: false });
    const gd = new T.Mesh(new T.CircleGeometry(48, 64), this.groundMat); gd.rotation.x = -Math.PI / 2; gd.position.set(0, -0.06, -0.5); S.add(gd);
    this.clip = new T.Plane(new T.Vector3(0, -1, 0), 99);
    this.clock = new T.Clock();
    this.buildZones();
    /* each 3D page has exactly one host: #storyHost (journey.html) or #xpHost (explore.html) */
    const sh = $('#storyHost'), xh = $('#xpHost'), first = sh || xh;
    this.mode = sh ? 'story' : 'explore';
    [sh, xh].forEach(h => h && new ResizeObserver(() => this.resize()).observe(h));
    first.appendChild(R.domElement); this.host = first;
    this.resize();
    const io = new IntersectionObserver(es => es.forEach(e => { this.visible[e.target.id === 'hanh-trinh' ? 'story' : 'xp'] = e.isIntersecting; }), { rootMargin: '100px' });
    [$('#hanh-trinh'), $('#kham-pha')].forEach(e => e && io.observe(e));
    if (this.mode === 'explore') { this.enteredXp = 1; this.fly('all', 0); }
    this.load(); this.loop = this.loop.bind(this); requestAnimationFrame(this.loop);
    this.ui();
  },
  resize() {
    const h = this.host; if (!h) return; const w = h.clientWidth, ht = h.clientHeight; if (!w || !ht) return;
    if (this._w === w && this._h === ht) return; this._w = w; this._h = ht;
    this.renderer.setSize(w, ht, false); this.camera.aspect = w / ht; this.camera.updateProjectionMatrix(); this.dirty = 1;
  },
  setHost(name) {
    const h = name === 'xp' ? $('#xpHost') : $('#storyHost'); if (this.host === h) return; this.host = h; h.appendChild(this.renderer.domElement); this.resize();
    this.mode = name === 'xp' ? 'explore' : 'story';
    if (this.controls) this.controls.enabled = this.mode === 'explore' && !this.walk;
    if (this.mode === 'explore') { if (!this.enteredXp) { this.enteredXp = 1; this.fly('all', 0); } else this.applyCam(); }
    else { this.stopTour(); this.exitWalk(); this.setPetal(0); this.setCut(99); }
    $$('.zlabel').forEach(l => l.style.display = '');
    this.shadowDirty = 1;
  },
  load() {
    const ldc = $('#ldc'), ldp = $('#ldp');
    const prog = p => { Boot.set('lab', p * 0.97); if (ldc) ldc.style.strokeDashoffset = 238.8 * (1 - p); if (ldp) ldp.textContent = Math.round(p * 100) + '%'; };
    const fail = err => { Boot.set('lab', 1); if (ldp) ldp.textContent = '!'; const lp = $('#load3d p'); if (lp) lp.textContent = 'Could not load the 3D model'; console.error(err); };
    if (window.LabMerge && LabMerge.load) LabMerge.load(prog).then(sc => this.onLoad(sc), fail);
    else new T.GLTFLoader().load('lab.json', g => this.onLoad(g.scene), e => prog(Math.min(1, e.loaded / 11740648)), fail);
  },
  onLoad(root) {
    this.root = root; this.scene.add(root);
    const mats = new Set(); this.walls = []; this.items = []; this.emis = []; this.pickables = [];
    root.traverse(o => {
      if (o.isMesh) {
        o.castShadow = o.receiveShadow = true; this.pickables.push(o);
        const kind = o.userData && o.userData.kind;
        if (kind === 'wall' || /^wall/.test(o.name)) { o.material = o.material.clone(); o.material.userData.wall = 1; this.walls.push(o); }
        (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => mats.add(m));
      }
      if (/^it_\d+_/.test(o.name)) { const [, ty, z] = o.name.split('_'); o.userData.type = +ty; o.userData.zone = z; this.items.push(o); }
    });
    mats.forEach(m => { m.clippingPlanes = [this.clip]; m.clipShadows = true; m.envMapIntensity = 0.55; if (m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0.05) { m.userData.e0 = m.emissiveIntensity || 1; this.emis.push(m); } m.side = m.side; m.needsUpdate = true; });
    this.mats = Array.from(mats);
    this.preparePetals();
    if (window.LabMerge) {
      const isPetal = o => { for (let q = o; q; q = q.parent) { if (/^it_35_/.test(q.name || '')) return true; } return false; };
      const xray = !!$('#xp'); /* see-through walls only exist in the explorer */
      this.scene.add(LabMerge.merge(root, o => (xray && this.walls.includes(o)) || isPetal(o)));
      (this.petals || []).forEach(u => LabMerge.mergeLocal(u)); /* each separable petal table merges on its own so it can still slide */
    }
    this.bbox = new T.Box3().setFromObject(root);
    this.ready = true; this.shadowDirty = 1; Boot.set('lab', 1);
    const L = $('#load3d'); L.style.opacity = 0; setTimeout(() => L.remove(), 700);
    this.controlsInit();
    if ($('#xp')) { this.makeMinimap(); this.makeHotspots(); }
    this.setTod('day');
    const zq = new URLSearchParams(location.search).get('zone');
    if (this.mode === 'explore' && zq && VIEWS[zq]) setTimeout(() => this.fly(zq, 2), 500);
  },
  /* ----- petal tables: cluster children into 4 petals ----- */
  preparePetals() {
    this.petals = []; const list = [];
    this.items.filter(o => o.userData.type === 35).forEach(g => {
      g.updateMatrixWorld(true);
      const ctr = new T.Box3().setFromObject(g).getCenter(new T.Vector3());
      const units = []; g.children.forEach(ch => { if (ch.children.length === 4 && ch.children.every(c => c.children.length > 2)) units.push(...ch.children); else units.push(ch); });
      units.forEach(u => {
        const c = new T.Box3().setFromObject(u).getCenter(new T.Vector3()); const dirW = new T.Vector3(c.x - ctr.x, 0, c.z - ctr.z); if (dirW.lengthSq() < 1e-6) return; dirW.normalize();
        const P = u.parent; const p0 = P.worldToLocal(c.clone()), p1 = P.worldToLocal(c.clone().add(dirW));
        u.userData.p0 = u.position.clone(); u.userData.dir = p1.sub(p0); this.petals.push(u);
        list.push({ u, c, d: dirW, g, chair: new T.Box3().setFromObject(u).getSize(new T.Vector3()).y > 0.9 });
      });
    });
    if (LabMerge.spreadChairs) LabMerge.spreadChairs(list, 0.42);
  },
  setPetal(k) {
    k = clamp(k, 0, 1); if (Math.abs(k - this.petalK) < 1e-4) return; this.petalK = k; const e = k * k * (3 - 2 * k);
    (this.petals || []).forEach(ch => { ch.position.copy(ch.userData.p0).addScaledVector(ch.userData.dir, e * 0.42); });
    this.shadowDirty = 1;
  },
  setCut(h) { this.cutH = h; this.clip.constant = h >= 3.38 ? 99 : h; this.shadowDirty = 1; },
  setXray(on) { this.xray = on; this.walls.forEach(w => { const m = w.material; m.transparent = on; m.opacity = on ? 0.14 : 1; m.depthWrite = !on; m.needsUpdate = true; w.castShadow = !on; }); this.shadowDirty = 1; },
  setTod(t) {
    this.tod = t; const S = this.scene;
    const P = { day: { bg: '#dfe6ef', g: '#c6d1df', hemi: [0xf4f8ff, 0x7088a0, .62], sun: [0xfff4e4, 1.35], pos: [-14, 24, 12], exp: 1.05, n: 0, e: 1, env: .55 },
      dusk: { bg: '#f1c9a8', g: '#e0b08f', hemi: [0xffd9b8, 0x5a4a6a, .5], sun: [0xff9a4d, 1.6], pos: [-26, 9, 6], exp: 1.0, n: .35, e: 1.6, env: .38 },
      night: { bg: '#0a1336', g: '#13246B', hemi: [0x6a7cc8, 0x101830, .16], sun: [0x8fa8ff, .18], pos: [10, 20, -8], exp: 1.1, n: 1, e: 3.2, env: .07 } }[t];
    if (this.mode === 'story') { S.background.set('#0a1336'); this.groundMat.color.set('#16245a').convertSRGBToLinear(); }
    else { S.background.set(P.bg); this.groundMat.color.set(P.g).convertSRGBToLinear(); $('#xp').style.background = P.bg; }
    this.todP = P;
    this.hemi.color.setHex(P.hemi[0]); this.hemi.groundColor.setHex(P.hemi[1]); this.hemi.intensity = P.hemi[2];
    this.sun.color.setHex(P.sun[0]); this.sun.intensity = P.sun[1]; this.sun.position.set(...P.pos);
    this.renderer.toneMappingExposure = P.exp;
    this.night.children.forEach(l => l.intensity = P.n * 1.6);
    (this.mats || []).forEach(m => { m.envMapIntensity = this.mode === 'story' ? .55 : P.env; });
    (this.emis || []).forEach(m => m.emissiveIntensity = m.userData.e0 * P.e);
    this.shadowDirty = 1;
  },
  /* ----- zones overlay + labels ----- */
  buildZones() {
    this.zoneG = new T.Group(); this.scene.add(this.zoneG); this.zoneMats = [];
    const lay = $('#zlabels'); this.zlabels = [];
    for (const k in ZPOLY) {
      const s = new T.Shape(ZPOLY[k].map(([x, z]) => new T.Vector2(x, -z)));
      const m = new T.MeshBasicMaterial({ color: new T.Color(ZCOL[k]).convertSRGBToLinear(), transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide });
      const mesh = new T.Mesh(new T.ShapeGeometry(s), m); mesh.rotation.x = -Math.PI / 2; mesh.position.y = 0.04; mesh.renderOrder = 2; this.zoneG.add(mesh);
      const pts = ZPOLY[k].concat([ZPOLY[k][0]]).map(([x, z]) => new T.Vector3(x, 0.06, z));
      const lm = new T.LineBasicMaterial({ color: new T.Color(ZCOL[k]).convertSRGBToLinear(), transparent: true, opacity: 0 }); const ln = new T.Line(new T.BufferGeometry().setFromPoints(pts), lm); this.zoneG.add(ln);
      this.zoneMats.push(m, lm);
      const el = document.createElement('div'); el.className = 'zlabel'; el.innerHTML = `<i style="background:${ZCOL[k]}"></i>${ZNAME[k]}`; lay.appendChild(el);
      this.zlabels.push({ el, p: new T.Vector3(ZLAB[k][0], 1.2, ZLAB[k][1]), k });
    }
    if ($('#zchips')) $('#zchips').innerHTML = Object.keys(ZPOLY).map(k => `<span class="chip"><i style="background:${ZCOL[k]}"></i>${ZNAME[k]}</span>`).join('');
  },
  zoneOpacity(a) { this.zoneMats.forEach((m, i) => m.opacity = i % 2 ? a : a * 0.32); this.zoneG.visible = a > 0.001; },
  /* ----- story camera ----- */
  KEYS: [
    [0, sph([0, 0, -0.5], 36, 0.15, 0.86), [0, 0, -0.5]], [.13, sph([0, 0, -0.5], 33, 0.75, 0.8), [0, 0, -0.5]],
    [.2, sph([0, 0, -0.5], 31, 1.0, 0.36), [0, 0, -0.5]], [.31, sph([0, 0, -0.5], 30, 0.62, 0.3), [0, 0, -0.5]],
    [.4, sph([-2.2, 0, 2.6], 14, 0.6, 0.9), [-2.2, 0, 2.6]], [.47, sph([-2.2, 0.3, 2.2], 10, 0.95, 0.98), [-2.2, 0.3, 2.2]],
    [.54, sph([-2.2, 0.6, 1.7], 7.2, 0.2, 0.72), [-2.2, 0.6, 1.7]], [.66, sph([-2.2, 0.6, 1.7], 6.4, -0.35, 0.62), [-2.2, 0.6, 1.7]],
    [.73, [-2.6, 1.7, 3.6], [2.43, 1.4, 2.95]], [.8, [-1.6, 1.7, 0.6], [2.43, 1.2, -1.5]],
    [.87, [-2.2, 1.65, 3.0], [-6.6, 1.0, 1.4]], [.93, [-2.4, 1.6, 0.4], [-6.6, 1.0, 1.6]], [1, sph([-2.2, 0, 2.6], 16, 0.55, 0.9), [-2.2, 0, 2.6]]
  ],
  storyCam(p) {
    const K = this.KEYS; let i = 0; while (i < K.length - 2 && p > K[i + 1][0]) i++;
    const a = K[i], b = K[i + 1]; const t = sstep(a[0], b[0], p);
    this.camera.position.set(lerp(a[1][0], b[1][0], t), lerp(a[1][1], b[1][1], t), lerp(a[1][2], b[1][2], t));
    this.target.set(lerp(a[2][0], b[2][0], t), lerp(a[2][1], b[2][1], t), lerp(a[2][2], b[2][2], t));
    this.camera.lookAt(this.target);
    this.zoneOpacity(sstep(.14, .2, p) * (1 - sstep(.33, .38, p)));
    this.setPetal(sstep(.56, .6, p) * (1 - sstep(.64, .68, p)));
    this.zlabels.forEach(z => z.el.classList.toggle('on', p > .17 && p < .35));
  },
  /* ----- explore controls ----- */
  controlsInit() {
    const C = this.controls = new T.OrbitControls(this.camera, this.renderer.domElement);
    C.enableDamping = true; C.dampingFactor = 0.08; C.maxPolarAngle = Math.PI * 0.495; C.minDistance = 1.2; C.maxDistance = 70; C.screenSpacePanning = true; C.enabled = this.mode === 'explore';
    C.target.copy(this.target);
    C.addEventListener('start', () => { this.userMoved = 1; if (this.tour) this.stopTour(); gsap.killTweensOf(this.camF); });
  },
  camF: { px: 0, py: 0, pz: 0, tx: 0, ty: 0, tz: 0 },
  applyCam() { const f = this.camF; this.camera.position.set(f.px, f.py, f.pz); this.target.set(f.tx, f.ty, f.tz); if (this.controls) this.controls.target.set(f.tx, f.ty, f.tz); this.camera.lookAt(f.tx, f.ty, f.tz); },
  flyTo(p, t, dur = 1.6, cb) {
    const f = this.camF, c = this.camera.position, tg = this.controls ? this.controls.target : this.target;
    Object.assign(f, { px: c.x, py: c.y, pz: c.z, tx: tg.x, ty: tg.y, tz: tg.z });
    gsap.killTweensOf(f);
    if (!dur) { Object.assign(f, { px: p[0], py: p[1], pz: p[2], tx: t[0], ty: t[1], tz: t[2] }); this.applyCam(); cb && cb(); return; }
    gsap.to(f, { px: p[0], py: p[1], pz: p[2], tx: t[0], ty: t[1], tz: t[2], duration: dur, ease: 'power3.inOut', onUpdate: () => this.applyCam(), onComplete: cb });
  },
  fly(v, dur = 1.6) {
    this.exitWalk(); this.stopTour();
    const V = VIEWS[v]; if (!V) return; this.flyTo(V.p, V.t, dur);
    $$('#xpTabs button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
  },
  /* ----- walk mode ----- */
  enterWalk(start) {
    this.stopTour(); this.controls.enabled = false;
    const s = start || [1.6, 1.6, -1.4];
    this.walk = { yaw: 0, pitch: -0.05, keys: {} };
    this.walk.yaw = Math.atan2(s[0] - (-3.0), s[2] - 3.0);
    this.flyTo(s, [s[0] - Math.sin(this.walk.yaw), 1.55, s[2] - Math.cos(this.walk.yaw)], 1.4, () => { if (this.walk) this.walk.live = 1; });
    $('#walkpad').classList.add('on'); this.hint('Walk mode: drag to look around, use W A S D or the arrow buttons to move');
    $$('#xpTabs button').forEach(b => b.classList.toggle('on', b.dataset.v === 'walk'));
  },
  exitWalk() { if (!this.walk) return; this.walk = null; $('#walkpad').classList.remove('on'); if (this.controls) { this.controls.enabled = this.mode === 'explore'; const d = new T.Vector3(); this.camera.getWorldDirection(d); this.controls.target.copy(this.camera.position).addScaledVector(d, 3); } },
  walkStep(dt) {
    const W = this.walk; if (!W || !W.live) return; const k = W.keys, sp = 2.2 * dt;
    let f = (k.w || k.ArrowUp || k.f ? 1 : 0) - (k.s || k.ArrowDown || k.b ? 1 : 0), st = (k.d ? 1 : 0) - (k.a ? 1 : 0);
    if (k.ArrowLeft || k.l) W.yaw += 1.6 * dt; if (k.ArrowRight || k.r) W.yaw -= 1.6 * dt;
    const c = this.camera.position; const fw = new T.Vector3(-Math.sin(W.yaw), 0, -Math.cos(W.yaw)), rt = new T.Vector3(-fw.z, 0, fw.x);
    if (W.goal) { const d = new T.Vector3(W.goal.x - c.x, 0, W.goal.z - c.z); const L = d.length(); if (L < 0.05) W.goal = null; else c.addScaledVector(d.normalize(), Math.min(L, 2.6 * dt)); }
    c.addScaledVector(fw, f * sp).addScaledVector(rt, st * sp);
    c.x = clamp(c.x, -13, 13); c.z = clamp(c.z, -10.8, 10); c.y = 1.6;
    const look = new T.Vector3(-Math.sin(W.yaw) * Math.cos(W.pitch), Math.sin(W.pitch), -Math.cos(W.yaw) * Math.cos(W.pitch));
    this.camera.lookAt(c.clone().add(look));
  },
  /* ----- tour ----- */
  startTour(i = 0) {
    this.exitWalk(); const H = LAB.HOTSPOTS; this.tour = { i };
    $('#tools [data-t=tour]').classList.add('on');
    const step = () => {
      if (!this.tour) return; const h = H[this.tour.i];
      this.flyTo(h.cam, [h.x, h.y * 0.9, h.z], 2.2);
      this.showCard(h, true);
      const bar = $('#c3tb .bar2 i'); if (bar) { gsap.fromTo(bar, { width: '0%' }, { width: '100%', duration: 7, ease: 'none' }); }
      this.tour.timer = setTimeout(() => { if (!this.tour) return; this.tour.i = (this.tour.i + 1) % H.length; step(); }, 7000);
    };
    this.tour.step = step; step();
  },
  stopTour() { if (!this.tour) return; clearTimeout(this.tour.timer); this.tour = null; $('#tools [data-t=tour]').classList.remove('on'); this.hideCard(); },
  tourNav(d) { if (!this.tour) return; clearTimeout(this.tour.timer); const n = LAB.HOTSPOTS.length; this.tour.i = (this.tour.i + d + n) % n; this.tour.step(); },
  showCard(h, tour) {
    const c = $('#card3'); $('#c3img').style.display = h.img ? '' : 'none'; if (h.img) $('#c3img').src = h.img;
    $('#c3k').textContent = tour ? `Tour · ${LAB.HOTSPOTS.indexOf(h) + 1} / ${LAB.HOTSPOTS.length}` : 'Hotspot';
    $('#c3t').textContent = h.t; $('#c3d').textContent = h.d;
    if (h.id === 'ai' && LAB.COMPUTERS) { const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      $('#c3d').innerHTML = esc(h.d) + '<span class="c3spec">' + LAB.COMPUTERS.map(c => `<b>${esc(c.n)}</b>${esc(c.spec[0][1])} · ${esc(c.spec.find(r => /Memory/.test(r[0]))[1])}`).join('') + '</span><a class="c3more" href="index.html#ai-compute">All specs and uses</a>'; }
    $('#c3tb').innerHTML = tour ? '<button data-a="p">‹</button><div class="bar2"><i></i></div><button data-a="n">›</button><button data-a="s" class="p">Stop</button>' : '<button data-a="go" class="p">Fly there</button><button data-a="walk">Walk from here</button>';
    $('#c3tb').onclick = (e) => { const a = e.target.dataset.a; if (a === 'p') this.tourNav(-1); if (a === 'n') this.tourNav(1); if (a === 's') this.stopTour(); if (a === 'go') this.flyTo(h.cam, [h.x, h.y * .9, h.z], 1.8); if (a === 'walk') { this.hideCard(); this.enterWalk([h.cam[0], 1.6, h.cam[2]]); } };
    c.classList.add('on');
  },
  hideCard() { $('#card3').classList.remove('on'); },
  hint(t) { const h = $('#hint'); h.textContent = t; h.classList.add('on'); clearTimeout(this._ht); this._ht = setTimeout(() => h.classList.remove('on'), 4200); },
  /* ----- hotspots ----- */
  makeHotspots() {
    const lay = $('#hsLayer'); this.hs = LAB.HOTSPOTS.map((h, i) => { const el = document.createElement('button'); el.className = 'hs'; el.textContent = i + 1; el.title = h.t; el.onclick = (e) => { e.stopPropagation(); this.stopTour(); this.showCard(h); this.flyTo(h.cam, [h.x, h.y * .9, h.z], 1.8); }; lay.appendChild(el); return { el, p: new T.Vector3(h.x, h.y, h.z) }; });
  },
  project(p, out) { const v = p.clone().project(this.camera); const r = this.renderer.domElement; out.x = (v.x * .5 + .5) * r.clientWidth; out.y = (-v.y * .5 + .5) * r.clientHeight; out.vis = v.z < 1 && v.z > -1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1; return out; },
  /* ----- minimap ----- */
  makeMinimap() {
    const R = this.renderer, b = this.bbox; const cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2; const half = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2 + 0.6;
    this.mm = { cx, cz, half };
    const cam = new T.OrthographicCamera(-half, half, half, -half, 0.1, 100); cam.position.set(cx, 50, cz); cam.up.set(0, 0, -1); cam.lookAt(cx, 0, cz);
    const sz = new T.Vector2(); R.getSize(sz); const pr = R.getPixelRatio();
    const bg = this.scene.background.clone(); this.scene.background = new T.Color('#16245a'); const gv = this.groundMat.visible; this.groundMat.visible = false;
    R.setPixelRatio(1); R.setSize(560, 560, false); R.render(this.scene, cam); const url = R.domElement.toDataURL('image/png');
    R.setPixelRatio(pr); R.setSize(sz.x, sz.y, false); this.scene.background = bg; this.groundMat.visible = gv;
    $('#miniImg').src = url;
    const toS = (x, z) => [((x - cx) / half * .5 + .5) * 84 + 8, ((z - cz) / half * .5 + .5) * 84 + 8];
    this.toS = toS;
    let svg = '';
    for (const k in ZPOLY) svg += `<polygon points="${ZPOLY[k].map(([x, z]) => toS(x, z).join(',')).join(' ')}" fill="${ZCOL[k]}" fill-opacity=".14" stroke="${ZCOL[k]}" stroke-width=".5" vector-effect="non-scaling-stroke"/>`;
    LAB.HOTSPOTS.forEach(h => { const [x, y] = toS(h.x, h.z); svg += `<circle cx="${x}" cy="${y}" r="1.3" fill="#19A7AC" stroke="#fff" stroke-width=".4"/>`; });
    svg += `<path id="mmCone" fill="rgba(255,255,255,.22)" stroke="#fff" stroke-width=".4"/><circle id="mmDot" r="1.8" fill="#ED1C2E" stroke="#fff" stroke-width=".5"/>`;
    $('#miniSvg').innerHTML = svg;
    $('#mini').onclick = (e) => {
      const r = $('#mini').getBoundingClientRect(); const sx = (e.clientX - r.left) / r.width * 100, sy = (e.clientY - r.top) / r.height * 100;
      const x = ((sx - 8) / 84 - .5) * 2 * half + cx, z = ((sy - 8) / 84 - .5) * 2 * half + cz;
      if (this.walk) { this.walk.goal = new T.Vector3(x, 1.6, z); return; }
      this.stopTour(); const c = this.camera.position, t = this.controls.target; const off = [c.x - t.x, c.y - t.y, c.z - t.z]; const k = Math.min(1, 12 / Math.hypot(...off));
      this.flyTo([x + off[0] * k, Math.max(2.5, off[1] * k), z + off[2] * k], [x, 0.4, z], 1.4);
    };
  },
  updateMini() {
    if (!this.toS) return; const c = this.camera.position; const [x, y] = this.toS(c.x, c.z); const d = new T.Vector3(); this.camera.getWorldDirection(d);
    const a = Math.atan2(d.z, d.x), L = 10, s = .45; const p1 = this.toS(c.x + Math.cos(a - s) * 3, c.z + Math.sin(a - s) * 3), p2 = this.toS(c.x + Math.cos(a + s) * 3, c.z + Math.sin(a + s) * 3);
    const dot = $('#mmDot'), cone = $('#mmCone'); dot.setAttribute('cx', x); dot.setAttribute('cy', y); cone.setAttribute('d', `M${x},${y}L${p1[0]},${p1[1]}L${p2[0]},${p2[1]}Z`);
  },
  /* ----- picking / measure ----- */
  ray(e) {
    const r = this.renderer.domElement.getBoundingClientRect(); const m = new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
    const rc = this.rc || (this.rc = new T.Raycaster()); rc.setFromCamera(m, this.camera);
    const hits = rc.intersectObjects(this.pickables, false).filter(h => this.cutH >= 3.38 || h.point.y < this.cutH);
    return hits.find(h => !(this.xray && h.object.material.userData.wall)) || null;
  },
  pick(e) {
    const h = this.ray(e); const P = $('#pick'); if (this.box) { this.scene.remove(this.box); this.box = null; }
    if (!h) { P.classList.remove('on'); return; }
    let o = h.object, it = null; while (o && o !== this.root) { if (o.userData.type) { it = o; break; } o = o.parent; }
    const z = zoneAt(h.point.x, h.point.z); let name, sub = z ? ZNAME[z] : 'Corridor';
    if (it) { name = TYPE_VN[it.userData.type] || 'Furniture'; this.box = new T.BoxHelper(it, 0x19A7AC); this.scene.add(this.box); }
    else { const k = h.object.userData.kind; name = k === 'wall' ? 'Wall or glass partition' : k === 'floor' ? 'Green epoxy floor' : k === 'block' ? 'Column or service block' : 'Structure'; }
    const r = $('#xp').getBoundingClientRect(); P.innerHTML = `<small>${sub}</small>${name}`; P.style.left = (e.clientX - r.left) + 'px'; P.style.top = (e.clientY - r.top) + 'px'; P.classList.add('on');
    clearTimeout(this._pt); this._pt = setTimeout(() => { P.classList.remove('on'); if (this.box) { this.scene.remove(this.box); this.box = null; } }, 3800);
  },
  measureClick(e) {
    const h = this.ray(e); if (!h) return; const M = this.measure;
    if (M.pts.length >= 2) this.clearMeasure(true);
    const dot = new T.Mesh(new T.SphereGeometry(0.06, 16, 12), new T.MeshBasicMaterial({ color: 0xED1C2E, depthTest: false })); dot.renderOrder = 9; dot.position.copy(h.point); this.scene.add(dot); M.objs.push(dot); M.pts.push(h.point.clone());
    if (M.pts.length === 2) {
      const g = new T.BufferGeometry().setFromPoints(M.pts); const ln = new T.Line(g, new T.LineBasicMaterial({ color: 0xED1C2E, depthTest: false })); ln.renderOrder = 9; this.scene.add(ln); M.objs.push(ln);
      const d = M.pts[0].distanceTo(M.pts[1]); const el = document.createElement('div'); el.className = 'mlabel'; el.textContent = d.toFixed(2) + ' m'; $('#mLayer').appendChild(el); M.label = { el, p: M.pts[0].clone().lerp(M.pts[1], .5) };
    }
  },
  clearMeasure(keep) { const M = this.measure; if (!M) return; M.objs.forEach(o => this.scene.remove(o)); M.objs = []; M.pts = []; if (M.label) M.label.el.remove(); M.label = null; if (!keep) this.measure = null; },
  /* ----- UI wiring ----- */
  ui() {
    $$('#xpTabs button').forEach(b => b.onclick = () => { if (!this.ready) return; const v = b.dataset.v; if (v === 'walk') this.enterWalk(); else this.fly(v); });
    $$('#tools button').forEach(b => b.onclick = () => this.tool(b.dataset.t, b));
    $$('#tod button').forEach(b => b.onclick = () => { $$('#tod button').forEach(x => x.classList.toggle('on', x === b)); this.setTod(b.dataset.l); });
    const cut = $('#cut'); if (cut) cut.oninput = () => { const v = +cut.value; this.setCut(v); cut.style.setProperty('--v', ((v - .3) / 3.1 * 100) + '%'); $('#cutv').textContent = v >= 3.38 ? 'No cut' : v.toFixed(2) + ' m'; };
    const fov = $('#fov'); if (fov) fov.oninput = () => { this.camera.fov = +fov.value; this.camera.updateProjectionMatrix(); fov.style.setProperty('--v', ((fov.value - 25) / 55 * 100) + '%'); $('#fovv').textContent = fov.value + '°'; };
    if (fov) fov.style.setProperty('--v', ((45 - 25) / 55 * 100) + '%');
    if ($('#c3x')) $('#c3x').onclick = () => { this.stopTour(); this.hideCard(); };
    const cv = this.renderer.domElement; let down = null;
    cv.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; if (this.walk) { this.walk.drag = { x: e.clientX, y: e.clientY, yaw: this.walk.yaw, pitch: this.walk.pitch }; cv.setPointerCapture(e.pointerId); } });
    cv.addEventListener('pointermove', e => { const W = this.walk; if (W && W.drag) { W.yaw = W.drag.yaw + (e.clientX - W.drag.x) * 0.005; W.pitch = clamp(W.drag.pitch + (e.clientY - W.drag.y) * 0.004, -1.2, 1.2); } });
    cv.addEventListener('pointerup', e => {
      if (this.walk) this.walk.drag = null; if (!down || this.mode !== 'explore' || !this.ready) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6; down = null; if (moved) return;
      if (this.measure) { this.measureClick(e); return; }
      if (this.walk) { const h = this.ray(e); if (h) { if (h.object.userData.kind === 'floor' || h.point.y < 0.1) this.walk.goal = h.point.clone(); else this.pick(e); } return; }
      this.pick(e);
    });
    addEventListener('keydown', e => { if (this.walk && this.mode === 'explore') { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (/^(w|a|s|d|ArrowUp|ArrowDown|ArrowLeft|ArrowRight)$/.test(k)) { this.walk.keys[k] = 1; e.preventDefault(); } } });
    addEventListener('keyup', e => { if (this.walk) { const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; this.walk.keys[k] = 0; } });
    $$('#walkpad button').forEach(b => { const k = b.dataset.k; const on = (v) => (e) => { e.preventDefault(); if (this.walk) this.walk.keys[k] = v; }; b.addEventListener('pointerdown', on(1)); b.addEventListener('pointerup', on(0)); b.addEventListener('pointerleave', on(0)); });
    document.addEventListener('fullscreenchange', () => setTimeout(() => this.resize(), 100));
  },
  tool(t, b) {
    if (!this.ready && t !== 'panel') return;
    if (t === 'tour') { this.tour ? this.stopTour() : this.startTour(); }
    if (t === 'hs') { this.hsOn = !this.hsOn; b.classList.toggle('on', this.hsOn); }
    if (t === 'labels') { this.labelsOn = !this.labelsOn; b.classList.toggle('on', this.labelsOn); }
    if (t === 'petal') { const on = !b.classList.contains('on'); b.classList.toggle('on', on); const o = { k: this.petalK }; gsap.to(o, { k: on ? 1 : 0, duration: 1.4, ease: 'power3.inOut', onUpdate: () => this.setPetal(o.k) }); if (on && !this.walk) { this.stopTour(); this.flyTo(sph([-2.2, 0.5, 2.6], 9, 0.35, 0.72), [-2.2, 0.5, 2.6], 1.6); } this.hint(on ? 'Petal tables split: each cluster is four independent crescent tables' : 'Petal tables rejoined into team tables'); }
    if (t === 'xray') { const on = !this.xray; this.setXray(on); b.classList.toggle('on', on); }
    if (t === 'measure') { if (this.measure) { this.clearMeasure(); b.classList.remove('on'); } else { this.measure = { pts: [], objs: [] }; b.classList.add('on'); this.hint('Click any two points to measure the distance'); } }
    if (t === 'rotate') { const C = this.controls; C.autoRotate = !C.autoRotate; C.autoRotateSpeed = 0.7; b.classList.toggle('on', C.autoRotate); }
    if (t === 'full') { const x = $('#xp'); document.fullscreenElement ? document.exitFullscreen() : (x.requestFullscreen && x.requestFullscreen()); }
    if (t === 'panel') { $('#panel').classList.toggle('open'); }
    if (t === 'shot') { this.renderer.render(this.scene, this.camera); const a = document.createElement('a'); a.download = 'innovation-lab-3d.png'; a.href = this.renderer.domElement.toDataURL('image/png'); document.body.appendChild(a); a.click(); a.remove(); this.hint('Screenshot saved'); }
  },
  /* ----- frame ----- */
  loop() {
    requestAnimationFrame(this.loop);
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const active = this.mode === 'story' ? this.visible.story : this.visible.xp;
    if (!active) return;
    if (this.mode === 'story') {
      if (this.ready) {
        const tgt = this.storyT === undefined ? this.storyP : this.storyT, d = tgt - this.storyP;
        this.storyP = Math.abs(d) < 1e-4 ? tgt : this.storyP + d * (1 - Math.exp(-dt * 10)); /* eased camera, no jumps on fast scrolls */
        if (this.storyP === this._lastP && !this.dirty && !this.shadowDirty) { this._lr = 0; return; } /* nothing changed: skip the frame */
        this._lastP = this.storyP; this.dirty = 0; this.storyCam(this.storyP);
      } else { const a = performance.now() * 0.00008; this.camera.position.set(...sph([0, 0, -0.5], 36, a, 0.86)); this.camera.lookAt(0, 0, -0.5); }
    }
    else { if (this.walk) this.walkStep(dt); else if (this.controls) this.controls.update(); }
    if (this.shadowDirty && this.renderer.shadowMap.enabled) { this.renderer.shadowMap.needsUpdate = true; this.shadowDirty = 0; }
    if (this.box) this.box.update();
    this.renderer.render(this.scene, this.camera);
    /* adaptive resolution: if consecutive frames are slow, render fewer pixels */
    const nowT = performance.now();
    if (this._lr) { this._acc = (this._acc || 0) + (nowT - this._lr); this._n = (this._n || 0) + 1;
      if (this._n >= 60) { const ms = this._acc / this._n; this._acc = 0; this._n = 0; const pr = this.renderer.getPixelRatio(); if (ms > 24 && pr > 0.75) { this.renderer.setPixelRatio(Math.max(0.75, pr - 0.25)); this._w = 0; this.resize(); if (this.renderer.shadowMap.enabled && pr - 0.25 <= 1) this.renderer.shadowMap.enabled = false; } } }
    this._lr = nowT;
    /* overlays */
    const o = {};
    if (this.mode === 'story') this.zlabels.forEach(z => { this.project(z.p, o); z.el.style.transform = `translate(${o.x}px,${o.y}px) translate(-50%,-50%)`; });
    else {
      const lab = this.labelsOn && !this.walk && (this.camera.position.y > 7 || this.camera.position.distanceTo(this.controls ? this.controls.target : this.target) > 14); this.zlabels.forEach(z => { this.project(z.p, o); const on = lab && o.vis; z.el.classList.toggle('on', on); if (on) z.el.style.transform = `translate(${o.x}px,${o.y}px) translate(-50%,-50%)`; });
      if (this.hs) { const cp = this.camera.position; this.hs.forEach(h => { this.project(h.p, o); const near = cp.distanceTo(h.p) < 26; const on = this.hsOn && o.vis && near; h.el.classList.toggle('off', !on); if (on) h.el.style.transform = `translate(${o.x}px,${o.y}px) translate(-50%,-50%)`; }); }
      if (this.measure && this.measure.label) { this.project(this.measure.label.p, o); this.measure.label.el.style.left = o.x + 'px'; this.measure.label.el.style.top = o.y + 'px'; }
      if (this.mm && (this._mmT = (this._mmT || 0) + 1) % 3 === 0) this.updateMini();
    }
  }
};
/* zone labels need to live inside whichever host shows the canvas */
function moveLabels(toXp) { const z = $('#zlabels'); (toXp ? $('#xp') : $('#stage')).appendChild(z); }

function story() {
  const chaps = $$('.chap'), rails = $$('#srail i');
  const R = [[0, .15], [.17, .35], [.37, .51], [.53, .69], [.71, .85], [.87, 1.01]];
  const upd = (p) => {
    Lab.storyT = p;
    chaps.forEach((c, i) => { const [a, b] = R[i]; const v = (i === 0 ? 1 : sstep(a, a + .03, p)) * (1 - sstep(b - .03, b, p)); c.style.opacity = v; c.style.transform = MOBILE ? `translateY(${(1 - v) * 20}px)` : `translateY(calc(-50% + ${(1 - v) * 30}px))`; });
    rails.forEach((r, i) => { const [a, b] = R[i]; r.style.setProperty('--p', clamp((p - a) / (b - a), 0, 1)); });
  };
  if (HAS_GSAP) ScrollTrigger.create({ trigger: '#hanh-trinh', start: 'top top', end: 'bottom bottom', scrub: true, onUpdate: s => upd(s.progress) });
  upd(0);
}

/* ---------- gallery ---------- */
const SHOTS = [
  ['renders/2_lab_aerial.jpg', 'The Innovation Lab from above', 'Overview'], ['renders/7_display_wall.jpg', 'The Qualcomm × Arduino display wall, along the whole long wall', 'Display'],
  ['renders/10_group_tables.jpg', 'Petal table clusters for team work', 'Furniture'], ['renders/5_workspace_wall.jpg', 'Three desks under the frosted window, beside the main entrance', 'Workspace'],
  ['renders/11_coding_row.jpg', 'The AI compute row for model training', 'Compute'], ['renders/6_tools_wall.jpg', 'Tools, storage and 3D printers on the teal wall', 'Fabrication'],
  ['renders/3_lab_aerial_from_corridor.jpg', 'The lab from above, from the lobby side', 'Overview'], ['renders/12_lab_overview_from_corner.jpg', 'Overview from the corner', 'Viewpoint'],
  ['renders/8_walkway_to_exit.jpg', 'The walkway from the lab to the exit', 'Walkway'], ['renders/13_lab_overview_to_entrance.jpg', 'Looking towards the entrance', 'Viewpoint'],
  ['renders/9_circuit_wall.jpg', 'The Arduino circuit panel at the street end of the display wall', 'Display'], ['renders/4_entrance_from_hallway.jpg', 'The main entrance from the lobby, beside the frosted window', 'Entrance'], ['renders/14_student_showcase.jpg', 'The student project showcase by the windows', 'Showcase'],
  ['renders/petal_top.jpg', 'Petal tables from above', 'Plan view']
];
/* real photos of the Hanoi lab, shown only as a design reference (never compare equipment) */
const HANOI = [
  ['photos-hanoi/hn6.jpg', 'Petal tables and the workspace wall under the Qualcomm sign', 'Overview'],
  ['photos-hanoi/hn1.jpg', 'Brand display wall, tools wall and 3D printers', 'Showcase'],
  ['photos-hanoi/hn2.jpg', 'The Qualcomm alcove with UNO Q and VENTUNO Q demo boards', 'Display'],
  ['photos-hanoi/hn3.jpg', 'Arduino VENTUNO Q on its display card', 'Board'],
  ['photos-hanoi/hn4.jpg', 'Arduino Opta micro PLC in the Pro display', 'Industrial'],
  ['photos-hanoi/hn5.jpg', 'A Qualcomm Dragonwing development kit', 'Board'],
  ['photos-hanoi/hn7.jpg', 'The Arduino circuit wall, whiteboard and demo screen', 'Wall'],
  ['photos-hanoi/hn8.jpg', 'Petal table clusters and the glass entrance', 'Entrance']
];
let lbList = SHOTS, lbTag = '';
function gallery(sec, LIST, tag = '') {
  const tr = $('.track', sec); tr.innerHTML = LIST.map((s, i) => `<figure class="shot" data-i="${i}"><div class="im"><img src="${s[0]}" alt="${s[1]}" loading="lazy"></div><figcaption class="cap"><b>${String(i + 1).padStart(2, '0')}</b><span>${s[1]}</span><em>${s[2]}</em></figcaption></figure>`).join('');
  $('.galT, #galT', sec).textContent = '/ ' + String(LIST.length).padStart(2, '0');
  sec.style.height = 'auto';
  const tv = $('.gal-top', sec); if (!$('.gal-nav', sec)) tv.insertAdjacentHTML('beforeend', '<div class="gal-nav"><button class="gp" aria-label="Previous">‹</button><button class="gn" aria-label="Next">›</button></div>');
  const bP = $('.gp', sec), bN = $('.gn', sec), cnt = $('.galN, #galN', sec);
  const shots = () => $$('.shot', tr); const step = () => { const s = shots(); return s.length > 1 ? s[1].offsetLeft - s[0].offsetLeft : tr.clientWidth; };
  const upd = () => { const i = Math.round(tr.scrollLeft / step()); cnt.textContent = String(Math.min(LIST.length, i + 1)).padStart(2, '0'); bP.disabled = tr.scrollLeft < 5; bN.disabled = tr.scrollLeft > tr.scrollWidth - tr.clientWidth - 5; };
  tr.addEventListener('scroll', () => requestAnimationFrame(upd), { passive: true });
  bP.onclick = () => tr.scrollBy({ left: -step(), behavior: 'smooth' }); bN.onclick = () => tr.scrollBy({ left: step(), behavior: 'smooth' });
  /* mouse drag to swipe on desktop */
  let dr = null, moved = false; tr.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; dr = { x: e.clientX, s: tr.scrollLeft }; moved = false; tr.classList.add('drag'); });
  addEventListener('pointermove', e => { if (!dr) return; const dx = e.clientX - dr.x; if (Math.abs(dx) > 5) moved = true; tr.scrollLeft = dr.s - dx; });
  addEventListener('pointerup', () => { if (!dr) return; dr = null; tr.classList.remove('drag'); const st = step(); tr.scrollTo({ left: Math.round(tr.scrollLeft / st) * st, behavior: 'smooth' }); });
  tr.addEventListener('click', e => { if (moved) { e.stopImmediatePropagation(); moved = false; } }, true);
  upd();
  tr.addEventListener('click', e => { const f = e.target.closest('.shot'); if (!f) return; lbList = LIST; lbTag = tag; lbShow(+f.dataset.i); $('#lb').classList.add('on'); });
}
/* shared lightbox */
let lbCur = 0;
function lbShow(i) { lbCur = (i + lbList.length) % lbList.length; $('#lbImg').src = lbList[lbCur][0]; $('#lbCap').textContent = `${lbTag}${String(lbCur + 1).padStart(2, '0')} · ${lbList[lbCur][1]}`; }
function lightbox() {
  const L = $('#lb');
  $('#lbP').onclick = () => lbShow(lbCur - 1); $('#lbN').onclick = () => lbShow(lbCur + 1); $('#lbX').onclick = () => L.classList.remove('on'); L.onclick = (e) => { if (e.target === L) L.classList.remove('on'); };
  addEventListener('keydown', e => { if (!L.classList.contains('on')) return; if (e.key === 'Escape') L.classList.remove('on'); if (e.key === 'ArrowLeft') lbShow(lbCur - 1); if (e.key === 'ArrowRight') lbShow(lbCur + 1); });
}

/* ---------- zones ---------- */
function zones() {
  $('#zgrid').innerHTML = LAB.ZONES.map((z, i) => `<a class="zc rv-up ${i === 0 ? 'big' : ''}" href="explore.html?zone=${z.k}" data-z="${z.k}"><img src="${z.img}" alt="${z.n}" loading="lazy">${z.seats ? `<span class="seat">${z.seats} seats</span>` : ''}<div class="in"><div class="no">0${i + 1} · ${z.s}</div><h3>${z.n}</h3><p>${z.d}</p><span class="go">View in 3D →</span></div></a>`).join('');
}

/* =====================================================================
   DEVICE CATALOG
   ===================================================================== */
const Cat = { fcat: 'all', fmaj: 'all', q: '', thumbs: {},
  init() {
    const fc = $('#fcat'), fm = $('#fmaj');
    fc.innerHTML = `<button data-c="all" class="on">All</button>` + Object.entries(LAB.CATS).map(([k, c]) => `<button data-c="${k}"><i style="background:${c.c}"></i>${c.n}</button>`).join('');
    fm.innerHTML = `<button data-m="all" class="on">All majors</button>` + Object.entries(LAB.MAJORS).map(([k, m]) => `<button data-m="${k}"><i style="background:${m.c}"></i>${m.n.replace('Artificial Intelligence', 'AI').replace('Internet of Things', 'IoT')}</button>`).join('');
    fc.onclick = e => { const b = e.target.closest('button'); if (!b) return; this.fcat = b.dataset.c; $$('button', fc).forEach(x => x.classList.toggle('on', x === b)); this.apply(); };
    fm.onclick = e => { const b = e.target.closest('button'); if (!b) return; this.setMaj(b.dataset.m); };
    $('#q').oninput = e => { this.q = e.target.value.trim().toLowerCase(); this.apply(); };
    $('#dlist').innerHTML = Object.entries(LAB.CATS).map(([k, c]) => { const ds = D.filter(d => d.cat === k); return `<div class="dcat" data-c="${k}"><div class="dcat-h"><h3>${c.n}</h3><span>${c.d}</span><em>${ds.length} devices</em></div><div class="dgrid">${ds.map(d => this.card(d)).join('')}</div></div>`; }).join('');
    $('#dlist').addEventListener('click', e => { const c = e.target.closest('.dc'); if (c) Modal.open(c.dataset.id); });
    if (!MOBILE) $('#dlist').addEventListener('pointermove', e => { const c = e.target.closest('.dc'); $$('.dc.tilt').forEach(x => { if (x !== c) { x.classList.remove('tilt'); x.style.transform = ''; } }); if (!c) return; const r = c.getBoundingClientRect(); const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; c.classList.add('tilt'); c.style.transform = `perspective(900px) rotateY(${x * 7}deg) rotateX(${-y * 7}deg) translateY(-4px)`; });
    $('#dlist').addEventListener('pointerleave', () => $$('.dc.tilt').forEach(x => { x.classList.remove('tilt'); x.style.transform = ''; }));
    const io = new IntersectionObserver((es) => { if (es.some(e => e.isIntersecting)) { io.disconnect(); this.renderThumbs(); } }, { rootMargin: '1200px' }); io.observe($('#thiet-bi'));
  },
  card(d) {
    const c = LAB.CATS[d.cat];
    return `<article class="dc" data-id="${d.id}" data-cat="${d.cat}"><div class="th"><img alt="${d.n}" data-th="${d.id}" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="><span class="c"><i style="background:${c.c}"></i>${c.n}</span>${LAB.PHOTOS.includes(d.id) ? `<img class="ph" alt="" loading="lazy" src="photos/${d.id}.jpg">` : ''}<span class="r3">${LAB.PHOTOS.includes(d.id) ? 'Real photo · ' : ''}↻ 3D</span></div><div class="bd"><h4>${d.n}</h4><p>${d.s}</p><div class="mj">${Object.keys(LAB.MAJORS).map(k => `<i style="background:${d.mj.includes(k) ? LAB.MAJORS[k].c : '#E6EAF2'}" title="${LAB.MAJORS[k].n}"></i>`).join('')}</div></div></article>`;
  },
  setMaj(m) { this.fmaj = m; $$('#fmaj button').forEach(x => x.classList.toggle('on', x.dataset.m === m)); this.apply(); },
  match(d) {
    if (this.fcat !== 'all' && d.cat !== this.fcat) return false;
    if (this.fmaj !== 'all' && !d.mj.includes(this.fmaj)) return false;
    if (this.q) { const hay = [d.n, d.s, d.u, d.f.join(' '), d.pj.join(' '), d.un.join(' '), d.un.map(u => LAB.UNITS[u] ? LAB.UNITS[u][0] : '').join(' '), d.sku].join(' ').toLowerCase(); if (!hay.includes(this.q)) return false; }
    return true;
  },
  apply() {
    let n = 0; $$('.dc').forEach(c => { const d = D.find(x => x.id === c.dataset.id); const ok = this.match(d); c.classList.toggle('hide', !ok); if (ok) n++; });
    $$('.dcat').forEach(s => { s.style.display = $$('.dc:not(.hide)', s).length ? '' : 'none'; });
    $('#empty').style.display = n ? 'none' : 'block';
    if (HAS_GSAP) { gsap.fromTo('.dc:not(.hide)', { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: .5, stagger: .015, ease: 'power2.out' }); ScrollTrigger.refresh(); }
  },
  visibleIds() { return $$('.dc:not(.hide)').map(c => c.dataset.id); },
  async renderThumbs() { if (document.fonts) await document.fonts.ready;
    const W = 480, H = 360; const R = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); R.setSize(W, H, false); R.setPixelRatio(1); R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.0;
    const S = new T.Scene(); const pm = new T.PMREMGenerator(R); S.environment = pm.fromScene(new T.RoomEnvironment(), 0.04).texture; stageLights(S);
    const cam = new T.PerspectiveCamera(30, W / H, 0.01, 100); let i = 0;
    const next = async () => {
      if (i >= D.length) { R.dispose(); R.forceContextLoss && R.forceContextLoss(); return; }
      const d = D[i++]; const m = DeviceModels.build(d); S.add(m); frame(cam, m, 1.0);
      await m.userData.ready;
      R.render(S, cam); const url = R.domElement.toDataURL('image/png'); this.thumbs[d.id] = url;
      $$(`img[data-th="${d.id}"]`).forEach(im => { im.src = url; });
      S.remove(m); disposeObj(m);
      setTimeout(next, 16);
    };
    next();
  }
};
function stageLights(S) {
  const k = new T.DirectionalLight(0xffffff, 1.6); k.position.set(3, 6, 4); S.add(k);
  const f = new T.DirectionalLight(0x9fdde0, .7); f.position.set(-5, 2, -3); S.add(f);
  S.add(new T.HemisphereLight(0xffffff, 0x223366, .35));
}
function frame(cam, m, zoom = 1) { const h = m.userData.height || .5; const d = 5.6 / zoom; cam.position.set(d * .62, Math.max(1.9, h * 1.1 + 1.2), d * .78); cam.lookAt(0, h * .32, 0); cam.updateProjectionMatrix(); }
function disposeObj(o) { o.traverse(c => { if (c.geometry) c.geometry.dispose(); }); }

const Modal = { R: null, cur: null,
  ensure() {
    if (this.R) return;
    const R = this.R = new T.WebGLRenderer({ antialias: true, alpha: true }); R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
    $('#mstage').prepend(R.domElement);
    const S = this.S = new T.Scene(); const pm = new T.PMREMGenerator(R); S.environment = pm.fromScene(new T.RoomEnvironment(), 0.04).texture; stageLights(S);
    const sh = new T.DirectionalLight(0xffffff, .6); sh.position.set(1, 8, 2); sh.castShadow = true; sh.shadow.mapSize.set(1024, 1024); Object.assign(sh.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 }); S.add(sh);
    const pl = new T.Mesh(new T.CircleGeometry(2.6, 64), new T.ShadowMaterial({ opacity: .35 })); pl.rotation.x = -Math.PI / 2; pl.receiveShadow = true; S.add(pl);
    const ring = new T.Mesh(new T.RingGeometry(2.0, 2.02, 96), new T.MeshBasicMaterial({ color: 0x9FDDE0, transparent: true, opacity: .35 })); ring.rotation.x = -Math.PI / 2; ring.position.y = .002; S.add(ring); this.ring = ring;
    this.cam = new T.PerspectiveCamera(32, 1, .01, 100);
    const C = this.C = new T.OrbitControls(this.cam, R.domElement); C.enableDamping = true; C.autoRotate = true; C.autoRotateSpeed = 1.6; C.minDistance = 1.6; C.maxDistance = 12; C.maxPolarAngle = Math.PI * .52;
    new ResizeObserver(() => this.resize()).observe($('#mstage'));
    const loop = () => { requestAnimationFrame(loop); if (!$('#modal').classList.contains('on')) return; const dt = .016; C.update(); if (this.m) { DeviceModels.tick(this.m, dt); if (this.exT !== undefined) { this.ex += (this.exT - this.ex) * .12; DeviceModels.explode(this.m, this.ex); } } this.ring.rotation.z += .002; R.render(S, this.cam); };
    loop();
    $('#mex').oninput = e => { this.exT = +e.target.value; e.target.style.setProperty('--v', (e.target.value * 100) + '%'); };
    $('#mrot').onclick = e => { C.autoRotate = !C.autoRotate; e.currentTarget.classList.toggle('on', C.autoRotate); };
    $('#mwire').onclick = e => { const on = !e.currentTarget.classList.contains('on'); e.currentTarget.classList.toggle('on', on); this.wire(on); };
    $('#mreset').onclick = () => { this.exT = 0; $('#mex').value = 0; $('#mex').style.setProperty('--v', '0%'); this.reframe(); };
    $('#mscrim').onclick = () => this.close();
    addEventListener('keydown', e => { if (!$('#modal').classList.contains('on')) return; if (e.key === 'Escape') this.close(); if (e.key === 'ArrowRight') this.step(1); if (e.key === 'ArrowLeft') this.step(-1); });
  },
  resize() { const h = $('#mstage'); const w = h.clientWidth, ht = h.clientHeight; if (!w) return; this.R.setSize(w, ht, false); this.cam.aspect = w / ht; this.cam.updateProjectionMatrix(); },
  reframe() { frame(this.cam, this.m, .82); this.C.target.set(0, (this.m.userData.height || .5) * .32, 0); },
  wire(on) { if (!this.m) return; this.m.traverse(o => { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(mt => { mt.wireframe = on; }); }); },
  photo(on) { const st = $('#mstage'); let p = $('#mstagePh'); if (!p) { p = document.createElement('div'); p.id = 'mstagePh'; p.className = 'mstage-ph'; p.innerHTML = '<img alt=""><button>Back to 3D</button>'; st.appendChild(p); p.querySelector('button').onclick = () => this.photo(false); }
    if (on && this.cur) p.querySelector('img').src = 'photos/' + this.cur.id + '.jpg'; p.classList.toggle('on', !!on); },
  open(id) {
    this.ensure(); const d = D.find(x => x.id === id); if (!d) return; this.cur = d;
    if (this.m) { this.S.remove(this.m); this.wire(false); disposeObj(this.m); }
    const m = this.m = DeviceModels.build(d); m.traverse(o => { if (o.isMesh) { o.castShadow = true; } }); this.S.add(m); this.ex = 0; this.exT = 0; $('#mex').value = 0; $('#mex').style.setProperty('--v', '0%'); $('#mwire').classList.remove('on');
    this.resize(); this.reframe();
    if (HAS_GSAP) { m.scale.setScalar(.6); m.rotation.y = -1.2; gsap.to(m.scale, { x: 1, y: 1, z: 1, duration: 1.1, ease: 'expo.out' }); gsap.to(m.rotation, { y: 0, duration: 1.4, ease: 'expo.out' }); }
    this.info(d);
    const M = $('#modal'); M.classList.add('on'); M.setAttribute('aria-hidden', 'false'); document.body.classList.add('lock');
  },
  info(d) {
    const c = LAB.CATS[d.cat];
    const units = d.un.map(u => LAB.UNITS[u] ? `<div><b>${u}</b><span>${LAB.UNITS[u][0]}</span></div>` : '').join('');
    $('#minfo').innerHTML = `<div class="mnav"><button id="mp" aria-label="Previous">‹</button><button id="mn" aria-label="Next">›</button><button id="mx" aria-label="Close">×</button></div>
      <div class="cat"><i style="background:${c.c}"></i>${c.n}</div><h3>${d.n}</h3>${d.sku && d.sku !== '-' ? `<div class="sku">SKU ${d.sku}</div>` : ''}
      <p class="s">${d.s}</p>
      ${LAB.PHOTOS.includes(d.id) ? `<figure class="mph" id="mph"><img src="photos/${d.id}.jpg" alt="${d.n}"><figcaption>Product photo · ${['fdm', 'resin'].includes(d.id) ? 'ELEGOO' : d.id === 'sf_elite' ? 'SunFounder' : 'Arduino Store'}<button id="mphb">View large</button></figcaption></figure>` : ''}
            <h5>What it does</h5><p class="u">${d.u}</p>
      <h5>Fields</h5><div class="tags">${d.f.map(f => `<span class="chip">${f}</span>`).join('')}</div>
      <h5>Majors</h5><div class="mjr">${d.mj.map(k => `<span style="background:${LAB.MAJORS[k].c}">${LAB.MAJORS[k].n}</span>`).join('')}</div>
      <h5>Project ideas</h5><ul class="plist">${d.pj.map((p, i) => `<li data-n="${i + 1}">${p}</li>`).join('')}</ul>
      <h5>Swinburne Vietnam units</h5><div class="ulist">${units}</div>
      <h5>Key specs</h5><table class="spec">${d.sp.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table>
      <p class="disc">Illustrative 3D reconstruction; colours and details may differ from the actual product.</p>`;
    $('#minfo').scrollTop = 0;
    const pb = $('#mphb'); if (pb) pb.onclick = () => this.photo(true);
    this.photo(false);
    $('#mp').onclick = () => this.step(-1); $('#mn').onclick = () => this.step(1); $('#mx').onclick = () => this.close();
  },
  step(k) { const ids = Cat.visibleIds(); const list = ids.length ? ids : D.map(d => d.id); const i = list.indexOf(this.cur.id); this.open(list[(i + k + list.length) % list.length]); },
  close() { const M = $('#modal'); M.classList.remove('on'); M.setAttribute('aria-hidden', 'true'); document.body.classList.remove('lock'); }
};

/* ---------- curriculum ---------- */
function curriculum() {
  const cnt = {}; D.forEach(d => d.mj.forEach(k => cnt[k] = (cnt[k] || 0) + 1)); const mx = Math.max(...Object.values(cnt));
  $('#mjgrid').innerHTML = Object.entries(LAB.MAJORS).map(([k, m]) => { const us = Object.entries(LAB.UNITS).filter(([, u]) => u[1] === k); return `<div class="mjc rv-up" data-m="${k}" style="--c:${m.c}"><div class="n" data-n="${cnt[k] || 0}">0</div><h4>${m.n}</h4><div class="vn">${m.vn}</div><div class="bar"><i data-w="${(cnt[k] || 0) / mx * 100}"></i></div><ul>${us.map(([c, u]) => `<li><b>${c}</b>${u[0]}</li>`).join('')}</ul><div class="go">See devices →</div></div>`; }).join('');
  $$('.mjc').forEach(c => c.onclick = () => { location.href = 'devices.html?major=' + c.dataset.m; });
  if (HAS_GSAP) $$('.mjc .bar i').forEach(b => ScrollTrigger.create({ trigger: b, start: 'top 92%', once: true, onEnter: () => gsap.to(b, { width: b.dataset.w + '%', duration: 1.6, ease: 'expo.out' }) }));
  $$('.mjc .n').forEach(n => { if (!HAS_GSAP) n.textContent = n.dataset.n; });
}

/* ---------- boot ---------- */
nav();
/* build the generated content first, then set up the reveals and counters so they include it */
if ($('#zgrid')) zones();
/* the simulator spotlight: screenshots cross-fade every few seconds (dots to pick one); a Play button floats on phones once past the hero */
if ($('#playShots')) {
  const figs = $$('#playShots figure'), dots = $('#playDots'); let i = 0, t = 0;
  dots.innerHTML = figs.map((_, k) => `<button aria-label="Screenshot ${k + 1}" class="${k ? '' : 'on'}"></button>`).join('');
  const show = k => { i = (k + figs.length) % figs.length; figs.forEach((f, n) => f.classList.toggle('on', n === i)); $$('button', dots).forEach((d, n) => d.classList.toggle('on', n === i)); };
  const run = () => { clearInterval(t); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) t = setInterval(() => show(i + 1), 4200); };
  $$('button', dots).forEach((d, n) => d.onclick = () => { show(n); run(); }); run();
}
if ($('#fabPlay')) { const f = $('#fabPlay'), tick = () => f.classList.toggle('on', scrollY > innerHeight * 0.8 && scrollY < document.documentElement.scrollHeight - innerHeight * 1.4); addEventListener('scroll', tick, { passive: true }); tick(); }
/* the AI computers: one card each, from LAB.COMPUTERS (public specs only) */
if ($('#aigrid') && LAB.COMPUTERS) {
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  $('#aigrid').innerHTML = LAB.COMPUTERS.map(c => `<article class="aic rv-up"><img src="${c.img}" alt="${esc(c.n)} in the 3D model" loading="lazy"><div class="in"><div class="kick">${esc(c.tag)}</div><h3>${esc(c.n)}</h3><p>${esc(c.line)}</p>
    <dl>${c.spec.map(r => `<dt>${esc(r[0])}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl><ul>${c.use.map(u => `<li>${esc(u)}</li>`).join('')}</ul></div></article>`).join('');
  $('#aikit').textContent = LAB.STATION_KIT;
}
if ($('#track')) { lightbox(); gallery($('#hinh-anh'), SHOTS); if ($('#ha-noi')) gallery($('#ha-noi'), HANOI, 'Hanoi · '); }
if ($('#dlist')) { Cat.init(); const mq = new URLSearchParams(location.search).get('major'); if (mq && LAB.MAJORS[mq]) Cat.setMaj(mq); }
if ($('#mjgrid')) curriculum();
decor();
if ($('#storyHost') || $('#xpHost')) {
  try { Lab.init(); if ($('#hanh-trinh')) story(); } catch (e) { console.error(e); Boot.set('lab', 1); const lp = $('#load3d p'); if (lp) lp.textContent = 'This browser does not support WebGL'; }
}
if ($('#loader')) intro();
window.__lab = Lab;
})();

/*! Qualcomm × Arduino Innovation Lab website and simulator. Designed and built by Duy Nguyen (Daniel), Industry Liaison Officer, Swinburne Vietnam, Ho Chi Minh City, 2026. */
/* Innovation Lab Simulator: people in the lab (NPCs), added 26 Nov 2026.
   Built from the same Rocketbox avatars as the visitor (play-avatar.js). Each one downloads only when the visitor first comes
   within 11 m of them (room by room), with 512 px skin and cloth and no normal maps: twelve on computers, five on phones. Each has a place and a routine: typing at a computer,
   waiting at the printers, teaching at the lectern, coffee, a chat in the corridor, or walking between rooms.
   Press E (or the round button) near one to talk: their words appear in a panel at the edge of the screen, with their portrait,
   and the view turns to face them. The visitor walks through people; anyone in the way steps aside and back again.
   People at tables work on their own laptops: typing, reading, glancing round.
   NPC.init(api) after the lab is ready; NPC.tick(dt, now) every frame. */
(function () {
'use strict';
let A = null; const T = THREE, list = [];
const ROSTER = [
  { id: 'thu', name: 'Thu', look: { person: 'f03', top: 'f17', bottom: 'f13', topColor: '#0E6F78' }, role: 'seat', machine: 'Mac mini', pick: 1, touch: 1, who: 'Student, computer science',
    say: ['I am converting a model to Core ML on this Mac mini. Any free computer is yours: sit and press E.', 'Model Match is in Lab OS. Bet you cannot get five out of five.'] },
  { id: 'marcus', name: 'Marcus', look: { person: 'm04', top: 'm04', bottom: 'm12', topColor: '' }, role: 'seat', machine: 'Workstation PC', pick: 2, who: 'Student, AI project',
    say: ['Training an object detector on the RTX card. About ten more epochs.', 'The glass side is not just for show: you can watch the fans spin up.'] },
  { id: 'ben', name: 'Ben', look: { person: 'm08', top: 'm08', bottom: 'm08', topColor: '' }, role: 'stand', at: [1.35, -2.3], face: [2.15, -1.9], touch: 1, who: 'Student, engineering',
    say: ['Waiting for my phone stand. The FDM printer builds it layer by layer.', 'Prints you collect stay on the counter. Mine is the teal one.'] },
  { id: 'elena', name: 'Elena', look: { person: 'f15', top: 'f15', bottom: 'f15', topColor: '' }, role: 'teach', at: [10.55, -0.25], face: [7.0, -0.3], touch: 1, who: 'Lecturer',
    say: ['Today: edge AI. Step up to the lectern and try the quiz.', 'Questions in the quiz come from things in this lab. Look around first.'] },
  { id: 'david', name: 'David', look: { person: 'm03', top: 'm03', bottom: 'm03', topColor: '' }, role: 'seat', seatAt: [-12.2, -9.83], laptop: 2, who: 'Lecturer',
    say: ['Marking capstone reports. The coffee machine behind me helps.', 'There is a lost Modulino near the coffee table, if you are hunting.'] },
  { id: 'clara', name: 'Clara', look: { person: 'f07', top: 'f07', bottom: 'f07', topColor: '' }, role: 'stand', at: [-6.35, -9.95], face: [-6.6, -10.9], touch: 1, who: 'Lecturer',
    say: ['Hold Brew until the cup is just full. Over the line and it spills.', 'The lecturers keep the good coffee in this room.'] },
  { id: 'aisha', name: 'Aisha', look: { person: 'f06', topColor: '#1B2552', bottomColor: '#1B2552' }, role: 'seat', seatAt: [8.0, -9.55], laptop: 1, who: 'Research assistant',
    say: ['Our team is building a smart irrigation sensor. This is its soil moisture, live from the board.', 'The kiosk by the door has a fun game: Sensor Tap. My best is 28. Beat it.'] },
  { id: 'kwame', name: 'Kwame', look: { person: 'm12', top: 'm12', bottom: 'm12', topColor: '' }, role: 'seat', seatAt: [7.4, -7.25], laptop: 0, who: 'Student, Aisha\'s team',
    say: ['I write the firmware for our sensor. Aisha tests it, then tells me what I broke.', 'The team tables have power and USB built in, so the boards stay plugged in all day.'] },
  { id: 'anna', name: 'Anna', look: { person: 'f12', top: 'f12', bottom: 'f12', topColor: '' }, role: 'seat', seatAt: [11.0, -7.25], laptop: 3, who: 'Student, product design',
    say: ['Modelling a case for a robot arm. It goes to the resin printer tonight.', 'Anyone can book this room for team work. It is the quietest place on the floor.'] },
  { id: 'sophie', name: 'Sophie', look: { person: 'f17', top: 'f17', bottom: 'f17', topColor: '' }, role: 'chat', at: [-2.65, -3.35], face: [-2.0, -3.55], who: 'Student, robotics',
    say: ['We are planning a line-following robot for the capstone.', 'The Smart Car Workbench lets you build one before buying parts.'] },
  { id: 'daniel', name: 'Daniel', look: { person: 'm20', top: 'm20', bottom: 'm16', topColor: '' }, role: 'chat', at: [-2.0, -3.55], face: [-2.65, -3.35], who: 'Student, robotics',
    say: ['Have you tried the laser cutter? It engraves your name on a tag.', 'Eight lost Modulinos are hidden round the floor. I found three.'] },
  { id: 'minh', name: 'Minh', look: { person: 'm01', top: 'm01', bottom: 'm09', topColor: '#19A7AC' }, role: 'stand', at: [0.95, -3.45], face: [-0.2, -2.5], touch: 1, who: 'Lab guide',
    say: ['Every person here has something to show you. Look for the speech mark and press E.', 'Your score and quests are under Goals, top left. Every quest is worth 100 points.'] },
  { id: 'lukas', name: 'Lukas', look: { person: 'm16', top: 'm16', bottom: 'm09', topColor: '' }, role: 'walk', route: [[-1.0, 1.0], [0.5, -3.2], [3.3, -1.7], [8.6, -5.3], [0.5, -3.2], [-5.1, -5.2], [-7.4, -8.6], [-5.1, -5.2], [0.5, -3.2]], touch: 1, who: 'Lab technician',
    say: ['On my way to a meeting. The doors swing open with E if someone shut them.', 'Checking every room for lost Modulinos. No luck yet.'] },
  /* added 29 Nov 2026: the co-working space (Applied Research Room) */
  { id: 'jun', name: 'Jun', look: { person: 'm17', top: 'm09', bottom: 'm12', topColor: '#2E4A7A' }, role: 'seat', perch: { x: 5.95, z: -8.1, y: 0.79, face: Math.PI / 2 }, laptop: 0, touch: 1, who: 'Student, data science', tags: ['cowork'],
    say: ['The counter is my favourite spot: power, a view of the room and nobody behind my screen.', 'Cleaning a dataset of bus arrival times. Nine out of ten problems are messy data.'] },
  { id: 'priya', name: 'Priya', look: { person: 'f08', top: 'f05', bottom: 'f13', topColor: '#7A2E5C' }, role: 'seat', perch: { x: 5.95, z: -6.1, y: 0.79, face: Math.PI / 2 }, laptop: 2, who: 'Student, cyber security', tags: ['cowork'],
    say: ['Writing up a capture-the-flag challenge for the student club.', 'Anyone can work here between classes. Just find a stool.'] },
  { id: 'lina', name: 'Lina', look: { person: 'f13', top: 'f13', bottom: 'f13', topColor: '' }, role: 'seat', seatAt: [10.4, -9.55], laptop: 0, who: 'Student, software engineering', tags: ['cowork'],
    say: ['Our team is building an app that reads the soil sensor. I do the screens.', 'We test on real phones every afternoon. Bugs hide on small screens.'] },
  { id: 'hugo', name: 'Hugo', look: { person: 'm09', top: 'm04', bottom: 'm09', topColor: '#5B3A8C' }, role: 'seat', seatAt: [8.6, -3.85], laptop: 2, cup: 1, who: 'Student, business analytics', tags: ['cowork'],
    say: ['I turn the team\'s sensor data into charts the client can read.', 'This table has USB in the middle, so nobody fights over sockets.'] },
  { id: 'mai', name: 'Mai', look: { person: 'f05', top: 'f05', bottom: 'f05', topColor: '#1F7A6B' }, role: 'seat', perch: { x: 10.8, z: -4.1, y: 0.51, face: Math.atan2(-0.8, 0.7) }, touch: 1, who: 'Student, design', tags: ['cowork', 'reader'],
    say: ['Reading a paper on soft robotics. The armchairs are the best place to think.', 'The kiosk by the door shows what is on this week.'] },
  { id: 'tom', name: 'Tom', look: { person: 'm03', top: 'm20', bottom: 'm16', topColor: '#3A6B35' }, role: 'seat', perch: { x: 12.5, z: -10.0, y: 0.36, face: Math.atan2(1.5, -0.5) }, who: 'Student, games', tags: ['cowork', 'phone'],
    say: ['Play-testing my game on my phone. The bean bag is for research, honestly.', 'Have you tried the Smart Car Workbench? I keep losing the race.'] },
  /* the petal tables in the lab */
  { id: 'hana', name: 'Hana', look: { person: 'f08', top: 'f12', bottom: 'f08', topColor: '' }, role: 'seat', seatAt: [-2.69, 1.16], laptop: 0, touch: 1, who: 'Student, AI', group: 'study',
    say: ['Our study group meets here every Tuesday. The tables split apart when the class needs room.', 'We are revising for the machine learning exam. Quan explains, Sam asks, I write.'] },
  { id: 'quan', name: 'Quan', look: { person: 'm17', top: 'm04', bottom: 'm04', topColor: '#0E6F78' }, role: 'seat', seatAt: [-4.11, 1.16], laptop: 2, touch: 1, who: 'Student, AI', group: 'study',
    say: ['Gradient descent is just walking downhill in the dark. Small steps.', 'Ask Hana for her notes. They are better than the slides.'] },
  { id: 'sam', name: 'Sam', look: { person: 'm09', top: 'm09', bottom: 'm08', topColor: '#E67E22' }, role: 'seat', seatAt: [-4.11, -0.26], laptop: 3, who: 'Student, AI', group: 'study',
    say: ['I ask the questions everyone else is thinking.', 'If we pass, we are celebrating at the laser cutter. Name tags for everyone.'] },
  { id: 'vy', name: 'Vy', look: { person: 'f05', top: 'f17', bottom: 'f12', topColor: '#F2A93B' }, role: 'seat', seatAt: [-0.24, 2.29], cup: 1, touch: 1, who: 'Student, robotics', group: 'pair',
    say: ['Lunch break. The petal tables are the sunniest seats on the floor.', 'Kai thinks the robot should have wheels. I think legs. We are both right.'] },
  { id: 'kai', name: 'Kai', look: { person: 'm20', top: 'm08', bottom: 'm09', topColor: '#2E86C1' }, role: 'seat', seatAt: [-1.66, 2.29], cup: 1, who: 'Student, robotics', group: 'pair',
    say: ['Wheels. Definitely wheels. Legs fall over.', 'We print test parts on the FDM printer, then the good ones on the resin printer.'] },
  /* Elena's class in the Seminar Room */
  { id: 'nam', name: 'Nam', look: { person: 'm04', top: 'm17', bottom: 'm12', topColor: '' }, role: 'seat', seatAt: [6.83, -0.45], who: 'Student, in class', group: 'class',
    say: ['Shh, Elena is getting to the good part: running a model on the UNO Q.', 'I write everything down. The quiz at the lectern is harder than it looks.'] },
  { id: 'chi', name: 'Chi', look: { person: 'f12', top: 'f05', bottom: 'f12', topColor: '#7C8CF8' }, role: 'seat', seatAt: [6.83, 0.45], touch: 1, who: 'Student, in class', group: 'class',
    say: ['Edge AI means the model runs on the board, not in the cloud. That was on last week\'s slide.', 'I always sit near the front. Easier to ask questions.'] },
  { id: 'ravi', name: 'Ravi', look: { person: 'm12', top: 'm20', bottom: 'm03', topColor: '#8C5A2E' }, role: 'seat', seatAt: [5.33, -1.15], who: 'Student, in class', group: 'class',
    say: ['Second row. Close enough to see, far enough to not be asked.', 'After class we try the demos on the display wall.'] }
];

/* ---------- talking: a small speech mark over the speaker, the words in a panel on screen ---------- */
function speechMark() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = 'rgba(9,17,48,.92)'; x.strokeStyle = '#19A7AC'; x.lineWidth = 6;
  x.beginPath(); x.ellipse(64, 56, 54, 42, 0, 0, 6.29); x.moveTo(40, 88); x.lineTo(30, 122); x.lineTo(66, 96); x.fill(); x.stroke();
  x.fillStyle = '#fff'; [40, 64, 88].forEach(px => { x.beginPath(); x.arc(px, 56, 8, 0, 6.29); x.fill(); });
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding;
  const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.scale.set(0.22, 0.22, 1); s.renderOrder = 20; s.visible = false; return s;
}
let panel = null, talking = null, turnT = 0;
function makePanel() {
  panel = document.createElement('div'); panel.id = 'talk'; panel.className = 'glass';
  panel.innerHTML = '<img alt=""><div><b></b><small></small><p></p><nav class="ch"></nav><em></em></div>';
  (document.getElementById('hud') || document.body).appendChild(panel);
}
function readTime(text) { return Math.max(6, text.split(' ').length * 0.42 + 2); }
function talk(n) {
  if (!panel) makePanel();
  let lines = (window.Interact && Interact.lines(n.r.id, n.r.say, n.line)) || n.r.say; if (window.Life) lines = Life.lines(n, lines); const i = n.line % lines.length, text = lines[i]; n.line++; /* zone talk and quests first (play-interact.js), then life (play-life.js) */
  if (window.Interact) Interact.talked(n.r.id, i);
  if (talking && talking !== n) { talking.say = 0; talking.mark.visible = false; }
  talking = n; n.say = readTime(text); n.mark.visible = true; turnT = 0.7;
  const q = s => panel.querySelector(s); q('img').src = 'avatars/' + n.r.look.person + '_thumb.jpg';
  q('b').textContent = n.name; q('small').textContent = n.r.who || ''; q('p').textContent = text;
  const more = lines.length > 1 && i < lines.length - 1, k = A.TOUCH ? 'Tap Talk' : '<kbd>E</kbd>';
  q('em').innerHTML = more ? k + ' for more' : 'Walk away to finish';
  panel.classList.add('on');
  if (window.Life) Life.talking(n, text, q('.ch'));
}
/* the visitor says something back (a choice in the panel) */
function say(n, text, who) { if (!panel) makePanel(); const q = s => panel.querySelector(s); talking = n; n.say = readTime(text); n.mark.visible = true; q('img').src = 'avatars/' + n.r.look.person + '_thumb.jpg'; q('b').textContent = n.name; q('small').textContent = n.r.who || ''; q('p').textContent = text; q('em').innerHTML = 'Walk away to finish'; panel.classList.add('on'); if (window.Life) Life.talking(n, text, q('.ch'), true); }
function endTalk() { if (!talking) return; talking.say = 0; talking.mark.visible = false; talking = null; if (panel) panel.classList.remove('on'); }

/* ---------- laptops: everyone at a table works on their own ---------- */
const LAPTOP = {};
function screenDraw(kind, x, k) {
  const W = 256, H = 160;
  if (kind === 0 || kind === 2) { /* code editor (0) or a notes document (2) */
    const dark = kind === 0; x.fillStyle = dark ? '#1b1f2b' : '#f4f5f7'; x.fillRect(0, 0, W, H);
    x.fillStyle = dark ? '#262b3a' : '#e3e6ec'; x.fillRect(0, 0, W, 14); x.fillRect(0, 14, dark ? 34 : 0, H);
    const cols = dark ? ['#7fd1d4', '#c9a3f0', '#f2c27a', '#9aa4b8', '#86d39a'] : ['#2b3245', '#2b3245', '#5a6274', '#2b3245', '#19a7ac'];
    for (let i = 0; i < 13; i++) { const r = (i + k) * 7919 % 97, ind = dark ? (r % 4) * 10 : 0, w = 40 + r % 130; x.fillStyle = cols[(i + k) % cols.length]; x.fillRect((dark ? 42 : 18) + ind, 22 + i * 10.5, w, 4); if (r % 3 === 0) x.fillRect((dark ? 42 : 18) + ind + w + 6, 22 + i * 10.5, 22 + r % 30, 4); }
    if (dark) { x.fillStyle = '#5a6274'; for (let i = 0; i < 13; i++) x.fillRect(10, 22 + i * 10.5, 14, 4); }
  } else if (kind === 1) { /* live sensor plot */
    x.fillStyle = '#0f1424'; x.fillRect(0, 0, W, H); x.strokeStyle = '#253050'; x.lineWidth = 1;
    for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo(0, i * 26); x.lineTo(W, i * 26); x.stroke(); }
    x.strokeStyle = '#19a7ac'; x.lineWidth = 2.5; x.beginPath();
    for (let i = 0; i <= 64; i++) { const t = (i + k * 3) * 0.18, y = 80 + Math.sin(t) * 26 + Math.sin(t * 2.7) * 9; i ? x.lineTo(i * 4, y) : x.moveTo(0, y); } x.stroke();
    x.fillStyle = '#9fdde0'; x.font = '600 13px Arial'; x.fillText('Soil moisture ' + (41 + (k * 7) % 9) + '%', 10, 20);
  } else { /* 3D model of a part */
    x.fillStyle = '#d9dde4'; x.fillRect(0, 0, W, H); x.fillStyle = '#c3c8d1'; x.fillRect(0, 0, 38, H); x.fillRect(0, 0, W, 12);
    x.save(); x.translate(150, 86); x.rotate(k * 0.12);
    x.fillStyle = '#7f8fa8'; x.fillRect(-46, -26, 92, 52); x.fillStyle = '#a7b4c8'; x.fillRect(-46, -26, 92, 12); x.fillStyle = '#5e6c84'; x.beginPath(); x.arc(0, 4, 13, 0, 6.29); x.fill();
    x.restore(); x.strokeStyle = '#19a7ac'; x.lineWidth = 1.5; x.strokeRect(96, 52, 108, 70);
  }
}
function laptop(kind) {
  if (!LAPTOP.alu) {
    LAPTOP.alu = new T.MeshStandardMaterial({ color: new T.Color('#b7bcc4').convertSRGBToLinear(), roughness: 0.38, metalness: 0.55 });
    LAPTOP.keys = new T.MeshStandardMaterial({ color: new T.Color('#24272e').convertSRGBToLinear(), roughness: 0.7 });
    LAPTOP.base = new T.BoxGeometry(0.32, 0.016, 0.22); LAPTOP.lid = new T.BoxGeometry(0.32, 0.214, 0.007);
    LAPTOP.kb = new T.PlaneGeometry(0.27, 0.095); LAPTOP.pad = new T.PlaneGeometry(0.1, 0.06); LAPTOP.scr = new T.PlaneGeometry(0.296, 0.186);
  }
  const g = new T.Group(), base = new T.Mesh(LAPTOP.base, LAPTOP.alu); base.position.y = 0.008; g.add(base);
  const kb = new T.Mesh(LAPTOP.kb, LAPTOP.keys); kb.rotation.x = -Math.PI / 2; kb.position.set(0, 0.0165, -0.035); g.add(kb);
  const pad = new T.Mesh(LAPTOP.pad, LAPTOP.keys); pad.rotation.x = -Math.PI / 2; pad.position.set(0, 0.0165, 0.06); g.add(pad);
  const hinge = new T.Group(); hinge.position.set(0, 0.016, -0.108); hinge.rotation.x = -0.28; g.add(hinge); /* lid tilted back about 106 degrees */
  const lid = new T.Mesh(LAPTOP.lid, LAPTOP.alu); lid.position.set(0, 0.107, 0); hinge.add(lid);
  const c = document.createElement('canvas'); c.width = 256; c.height = 160; const cx = c.getContext('2d'); screenDraw(kind, cx, 0);
  const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4;
  const scr = new T.Mesh(LAPTOP.scr, new T.MeshBasicMaterial({ map: t, toneMapped: false })); scr.position.set(0, 0.107, 0.0038); hinge.add(scr);
  g.userData.screen = { kind, cx, t, k: 0, next: 0 };
  g.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
  return g;
}

/* ---------- paths for the walker: breadth-first search on a 20 cm grid, then shortcut along clear lines ---------- */
const G = 0.2;
function clearLine(x0, z0, x1, z1) { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.08); for (let k = 1; k < n; k++) if (A.hits(x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n)) return false; return true; }
function snap(x, z) { for (let r = 0; r < 1.6; r += 0.1) for (let a = 0; a < 6.28; a += 0.35) { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (!A.hits(px, pz)) return [px, pz]; } return null; }
function path(x0, z0, x1, z1) {
  const key = (i, j) => i + ',' + j, si = Math.round(x0 / G), sj = Math.round(z0 / G), ti = Math.round(x1 / G), tj = Math.round(z1 / G);
  const prev = new Map([[key(si, sj), null]]), q = [[si, sj]]; let found = false;
  for (let h = 0; h < q.length && h < 30000; h++) { const [i, j] = q[h]; if (Math.abs(i - ti) <= 1 && Math.abs(j - tj) <= 1) { found = [i, j]; break; }
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const ii = i + a, jj = j + b, k = key(ii, jj); if (prev.has(k) || A.hits(ii * G, jj * G)) continue; prev.set(k, [i, j]); q.push([ii, jj]); } }
  if (!found) return null;
  const pts = []; for (let c = found; c; c = prev.get(key(c[0], c[1]))) pts.push([c[0] * G, c[1] * G]); pts.reverse(); pts.push([x1, z1]);
  const out = [pts[0]]; let i = 0; while (i < pts.length - 1) { let j = pts.length - 1; while (j > i + 1 && !clearLine(pts[i][0], pts[i][1], pts[j][0], pts[j][1])) j--; out.push(pts[j]); i = j; }
  return out;
}

/* ---------- setup ---------- */
function seatFor(r) {
  if (r.perch) return Object.assign({ perch: true, pc: false }, r.perch); /* a stool, armchair or bean bag the floor model does not list as a seat */
  let cands = A.SEATS.filter(s => !s.npc);
  if (r.seatAt) return cands.sort((a, b) => Math.hypot(a.x - r.seatAt[0], a.z - r.seatAt[1]) - Math.hypot(b.x - r.seatAt[0], b.z - r.seatAt[1]))[0] || null;
  if (r.machine) cands = cands.filter(s => s.machine === r.machine);
  if (r.zone) cands = cands.filter(s => s.x > r.zone[0] && s.z > r.zone[1] && s.x < r.zone[2] && s.z < r.zone[3]);
  cands.sort((a, b) => a.z - b.z || a.x - b.x); return cands[Math.min(r.pick || 0, cands.length - 1)] || null;
}
const _w = new T.Vector3(), bbS = new T.Box3();
/* where the body sits: the middle of the seat, hips slightly back; petal chairs slide with their table */
function seatSpot(n) {
  const s = n.seat;
  if (s.unit && s.mesh) { s.mesh.getWorldPosition(_w); if (n.soff) { s.x = _w.x + n.soff[0]; s.z = _w.z + n.soff[1]; } }
  return [s.x + Math.sin(s.face) * 0.06, s.z + Math.cos(s.face) * 0.06];
}
/* where they stand when they get up: behind the chair, on free floor */
function standSpot(n) { const s = n.seat, [x, z] = seatSpot(n); const p = snap(x + Math.sin(s.face) * 0.42, z + Math.cos(s.face) * 0.42); return p || [x, z]; }
function lookOf(r) { return Avatar.normalise(Object.assign({ glasses: 'none', acc: [], hairColor: '', bottomColor: '' }, r.look)); }
async function spawn(r, opt) {
  opt = opt || {};
  const n = { r, name: r.name, x: 0, z: 0, face: 0, speed: 0, say: 0, line: 0, t: Math.random() * 10, look: 0, lookT: 2 + Math.random() * 3, ox: 0, oz: 0, side: 0, act: 'type', actT: 3 + Math.random() * 5,
    sitK: 0, up: false, goal: null, G: [], items: {}, faceTo: null, lookP: null };
  if (r.role === 'seat') { const s = r._seat || seatFor(r); if (!s) return null; s.npc = true; n.seat = s;
    if (s.unit && s.mesh) { s.mesh.getWorldPosition(_w); n.soff = [s.x - _w.x, s.z - _w.z]; }
    const [x, z] = seatSpot(n); n.x = x; n.z = z; n.face = s.face; n.sitK = 1; }
  else { const p = snap(r.at ? r.at[0] : r.route[0][0], r.at ? r.at[1] : r.route[0][1]); if (!p) return null; n.x = p[0]; n.z = p[1]; if (r.face) n.face = Math.atan2(n.x - r.face[0], n.z - r.face[1]); else if (r.route) n.face = 0; n.home = n.face; n.homeX = n.x; n.homeZ = n.z; }
  if (opt.from) { /* arrives on foot from somewhere else (the lift, the corridor) */
    const f = snap(opt.from[0], opt.from[1]); if (f) { n.arrive = n.seat ? standSpot(n) : [n.x, n.z]; n.x = f[0]; n.z = f[1]; if (n.seat) { n.up = true; n.sitK = 0; } } }
  const g = Avatar.build(lookOf(r), { lite: true }); g.visible = false; A.scene.add(g); n.g = g;
  n.feet = A.LabLook ? A.LabLook.footShadow() : null; if (n.feet) { n.feet.visible = false; A.scene.add(n.feet); }
  n.mark = speechMark(); A.scene.add(n.mark);
  if (n.seat && r.laptop !== undefined && A.topAt) { /* on the table in front of them, screen towards them */
    const f = n.seat.face, lx = n.seat.x - Math.sin(f) * (r.reachL || 0.58), lz = n.seat.z - Math.cos(f) * (r.reachL || 0.58), y = A.topAt(lx, lz, 1.3);
    if (y > 0.6 && y < 1.15) { n.lap = laptop(r.laptop); n.lap.position.set(lx, y, lz); n.lap.rotation.y = f; A.scene.add(n.lap); n.lap0 = [lx, lz, n.seat.x, n.seat.z]; }
  }
  let ok = await g.userData.promise;
  if (!ok) { A.scene.remove(g); await new Promise(r => setTimeout(r, 1500)); const g2 = Avatar.build(g.userData.cfg, { lite: true }); g2.visible = false; A.scene.add(g2); n.g = g2; ok = await g2.userData.promise; if (!ok) { A.scene.remove(g2); return null; } } /* one retry on a dropped download */
  const gg = n.g;
  gg.traverse(o => { o.castShadow = false; }); gg.visible = true; if (n.feet) n.feet.visible = !n.seat;
  list.push(n);
  n.prop = { npc: n, get x() { return n.x + n.ox; }, get z() { return n.z + n.oz; }, r: 1.35, btn: 'Talk', label: () => (window.Life && Life.label(n)) || 'Talk to ' + n.name, act() { talk(n); } };
  if (!r.noTalk) A.PROPS.push(n.prop);
  if (window.Life) Life.spawned(n);
  return n;
}
/* someone leaves the floor (end of the day, the open-day group going home) */
function remove(n) {
  const i = list.indexOf(n); if (i >= 0) list.splice(i, 1); if (talking === n) endTalk();
  [n.g, n.feet, n.mark, n.lap].forEach(o => o && A.scene.remove(o)); for (const k in n.items) if (n.items[k]) A.scene.remove(n.items[k]);
  const j = A.PROPS.indexOf(n.prop); if (j >= 0) A.PROPS.splice(j, 1); if (n.seat) n.seat.npc = false;
  if (window.Life) Life.removed(n); Avatar.dispose(n.g);
}

/* ---------- every frame ---------- */
const ang = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
const frust = new T.Frustum(), pm = new T.Matrix4(), tmp = new T.Vector3();
/* someone in the visitor's way steps aside, to the side they already stand on, and back once the visitor has passed.
   (hx, hz): where they mean to be; (wx, wz): their own walking velocity */
function dodge(n, hx, hz, wx, wz, dt) {
  const P = A.P, rvx = (P.vx || 0) - wx, rvz = (P.vz || 0) - wz, rv = Math.hypot(rvx, rvz), rx = hx - P.x, rz = hz - P.z, d = Math.hypot(rx, rz);
  let tx = 0, tz = 0;
  if (n.posing) { /* in a photo with the visitor: hold still */ }
  else if (d < 1.4 && rv > 0.15) {
    const ux = rvx / rv, uz = rvz / rv, along = rx * ux + rz * uz, lat = rx * -uz + rz * ux; /* ahead of the visitor, and how far off their line */
    if (along > -0.6 && Math.abs(lat) < 0.62) {
      if (!n.side) n.side = lat >= 0 ? 1 : -1;
      const push = 0.62 - n.side * lat; tx = -uz * n.side * push; tz = ux * n.side * push;
      if (A.hits(hx + tx, hz + tz)) { n.side = -n.side; tx = -tx; tz = -tz; if (A.hits(hx + tx, hz + tz)) { tx = tz = 0; n.cant = true; } } /* no room either side */
    } else if (d > 0.9) n.side = 0;
  } else if (d < 0.9) { /* the visitor stands still on or near their spot: stand just beside them */
    const ex = hx + n.ox - P.x, ez = hz + n.oz - P.z, e = Math.hypot(ex, ez); tx = n.ox; tz = n.oz;
    if (e < 0.62) { const ux = e > 0.02 ? ex / e : Math.cos(n.face), uz = e > 0.02 ? ez / e : -Math.sin(n.face); tx += ux * (0.62 - e); tz += uz * (0.62 - e); if (A.hits(hx + tx, hz + tz)) { tx = n.ox; tz = n.oz; } }
  }
  else if (d > 0.9) n.side = 0;
  const k = Math.min(1, dt * 5), px = n.ox, pz = n.oz; n.ox += (tx - n.ox) * k; n.oz += (tz - n.oz) * k;
  return Math.hypot(n.ox - px, n.oz - pz) / Math.max(dt, 1e-3);
}
/* walking to n.goal = { x, z, speed, near, done }: path on a 20 cm grid, doors opened on the way, the visitor let past */
function walk(n, dt, dP) {
  const P = A.P, gl = n.goal; let wx = 0, wz = 0;
  if (gl.hold) return [0, 0];
  if (n.wait > 0) { n.wait -= dt; return [0, 0]; }
  if (!n.path) { const s = snap(gl.x, gl.z); n.path = s ? path(n.x, n.z, s[0], s[1]) : null; n.pi = 1;
    if (!n.path) { /* a door is shut: open the nearest closed one, as anyone would, then try again */
      const d = (A.DOORWAYS || []).filter(w => !w.open).sort((a, b) => Math.hypot(a.mid.x - n.x, a.mid.z - n.z) - Math.hypot(b.mid.x - n.x, b.mid.z - n.z))[0];
      if (d && Math.hypot(d.mid.x - n.x, d.mid.z - n.z) < 9 && A.toggleDoor) { A.toggleDoor(d); n.wait = 1.2; } else { n.wait = 2; gl.fail = (gl.fail || 0) + 1; if (gl.fail > 2) gl.done = true; } }
    return [0, 0]; }
  const p = n.path[n.pi]; if (!p) { n.path = null; gl.done = true; return [0, 0]; }
  const dx = p[0] - n.x, dz = p[1] - n.z, d = Math.hypot(dx, dz), fx = dx / (d || 1), fz = dz / (d || 1);
  if (n.pi === n.path.length - 1 && Math.hypot(gl.x - n.x, gl.z - n.z) < (gl.near || 0.12)) { n.path = null; gl.done = true; return [0, 0]; }
  if (n.cantT > 4) n.pass = 3; /* waited long enough: walk on, through if need be */
  if (n.pass > 0) n.pass -= dt; if (n.cant && (dP > 1.3 || n.pass > 0)) { n.cant = false; n.cantT = 0; }
  if (n.cant && dP < 0.95 && (P.x - n.x) * fx + (P.z - n.z) * fz > 0) { n.face += ang(n.face, Math.atan2(n.x - P.x, n.z - P.z)) * Math.min(1, dt * 4); n.cantT = (n.cantT || 0) + dt; } /* too narrow to step aside: wait for the visitor */
  else if (d < 0.08) n.pi++;
  else { const top = gl.speed || 1.05, v = Math.min(dP < 1.2 ? Math.min(top, 0.75) : top, d / dt), nx = n.x + fx * v * dt, nz = n.z + fz * v * dt; /* slower near the visitor */
    let mx = nx, mz = nz; if (A.hits(mx, mz)) { if (!A.hits(nx, n.z)) mz = n.z; else if (!A.hits(n.x, nz)) mx = n.x; else mx = null; } /* slide along a corner */
    if (mx === null) { n.path = null; n.wait = 0.4; n.stuck = (n.stuck || 0) + 1; if (n.stuck > 4) { const f = snap(n.x, n.z); if (f) { n.x = f[0]; n.z = f[1]; } n.stuck = 0; } }
    else { n.speed = Math.hypot(mx - n.x, mz - n.z) / dt; wx = (mx - n.x) / dt; wz = (mz - n.z) / dt; n.x = mx; n.z = mz; n.stuck = 0; n.face += ang(n.face, Math.atan2(-fx, -fz)) * Math.min(1, dt * 8); } }
  return [wx, wz];
}
function tick(dt, now) {
  if (A) scan(dt);
  if (!list.length) return; const P = A.P, t = now / 1000;
  pm.multiplyMatrices(A.cam.projectionMatrix, A.cam.matrixWorldInverse); frust.setFromProjectionMatrix(pm);
  /* turn the view to whoever is speaking, briefly, so their face and the panel are seen together */
  if (talking && turnT > 0 && !(A.S && (A.S.seat || A.S.drive || A.S.selfie))) {
    turnT -= dt; const n = talking, nx = n.x + n.ox, nz = n.z + n.oz, d = Math.hypot(nx - P.x, nz - P.z), k = Math.min(1, dt * 6);
    if (d > 0.3) { const tp = A.S && A.S.view === 'tp', yaw = Math.atan2(P.x - nx, P.z - nz); P.yaw += ang(P.yaw, yaw + (tp ? Math.min(0.45, 0.5 / d) : 0)) * k; if (tp) P.face += ang(P.face, yaw) * k; /* behind the visitor: aim a little left, so the speaker stands clear of them */
      if (A.S && A.S.view === 'fp') P.pitch += (Math.atan2((n.sitK > 0.5 ? 1.2 : 1.55) - 1.6, d) - P.pitch) * k; }
  }
  for (const n of list.slice()) {
    const g = n.g, dP = Math.hypot(P.x - n.x, P.z - n.z);
    if (window.Life) Life.think(n, dt, t);
    if (n.gone) continue;
    let wx = 0, wz = 0; n.speed = 0;
    /* getting up and sitting down */
    if (n.seat) {
      const want = n.up ? 0 : 1; n.sitK = want > n.sitK ? Math.min(1, n.sitK + dt / 0.9) : Math.max(0, n.sitK - dt / 0.8);
      if (n.sitK > 0.001) { const [sx, sz] = seatSpot(n), st = n.stand || (n.stand = standSpot(n)), k = n.sitK * n.sitK * (3 - 2 * n.sitK);
        if (!n.up && n.sitK < 1 && !n.sitFrom) n.sitFrom = [n.x, n.z]; const f = n.up ? st : (n.sitFrom || st);
        n.x = f[0] + (sx - f[0]) * k; n.z = f[1] + (sz - f[1]) * k; n.face += ang(n.face, n.seat.face) * Math.min(1, dt * 6); if (n.sitK >= 1) n.sitFrom = null; }
      else n.stand = null;
      if (n.lap && n.seat.unit && n.lap0) { const [sx, sz] = [n.seat.x, n.seat.z]; n.lap.position.x = n.lap0[0] + sx - n.lap0[2]; n.lap.position.z = n.lap0[1] + sz - n.lap0[3]; } /* a petal table sliding apart */
    }
    const standing = !n.seat || n.sitK <= 0.001;
    if (standing && n.goal && !n.goal.done && !(n.say > 0 && !n.goal.busy)) { const w = walk(n, dt, dP); wx = w[0]; wz = w[1]; }
    if (standing) { const sv = dodge(n, n.x, n.z, wx, wz, dt); if (n.speed === 0) n.speed = Math.max(n.speed, sv > 0.15 ? sv : 0); }
    else { n.ox *= 0.9; n.oz *= 0.9; }
    const gx = n.x + n.ox, gz = n.z + n.oz, dV = Math.hypot(P.x - gx, P.z - gz);
    if (standing && n.speed < 0.05) { /* standing: face whoever a job says, the visitor while talking or when close, otherwise their own spot */
      let want = n.faceTo; if (want === null || want === undefined) want = (n.say > 0 || (dV < 1.6 && !n.busy)) ? Math.atan2(gx - P.x, gz - P.z) : (n.home !== undefined ? n.home : n.face);
      n.face += ang(n.face, want) * Math.min(1, dt * 3);
    }
    if (n.say > 0) { n.say -= dt; if (n.say <= 0 || dV > 3.2) { if (talking === n) endTalk(); else { n.say = 0; n.mark.visible = false; } } }
    /* at a table: mostly typing, sometimes reading or looking round */
    if (n.seat && n.sitK > 0.5) { n.actT -= dt; if (n.actT < 0) { const r = Math.random(); n.act = r < 0.62 ? 'type' : r < 0.85 ? 'read' : 'glance'; n.actT = n.act === 'type' ? 4 + Math.random() * 6 : 2 + Math.random() * 3; if (n.act === 'glance') n.look = (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.4); } }
    /* far or out of view: update only now and then */
    tmp.set(gx, 1, gz); const seen = frust.containsPoint(tmp) && dV < 16; n.skip = (n.skip || 0) + dt; n.seen = seen;
    if (!seen && n.skip < 0.3 && n.speed === 0) { if (window.Life) Life.unseen(n); continue; }
    const step = n.skip; n.skip = 0;
    g.position.set(gx, 0, gz); g.rotation.y = n.face; Avatar.animate(g, step, n.speed, t + n.t);
    { /* never between the camera and the visitor, and never round the camera (the visitor may walk through people) */
      const C = A.cam.position, ax = P.x - C.x, az = P.z - C.z, L2 = ax * ax + az * az, u = L2 > 1e-4 ? Math.max(0, Math.min(1, ((gx - C.x) * ax + (gz - C.z) * az) / L2)) : 0;
      const off = Math.hypot(gx - C.x - ax * u, gz - C.z - az * u), hide = Math.hypot(gx - C.x, gz - C.z) < 0.45 || (L2 > 0.09 && u < 0.92 && off < 0.42 && !(A.S && A.S.selfie));
      g.visible = !hide; if (n.feet) n.feet.visible = !hide && standing; }
    const busyHands = n.G.some(q => q.k > 0.3 && q.hands !== false), typing = n.seat && n.sitK > 0.5 && (n.seat.pc || n.lap) && n.act !== 'read' && !(n.say > 0) && !busyHands;
    if (n.seat && n.sitK > 0.001 && Avatar.sit) Avatar.sit(g, n.sitK, n.seat.pc || !!n.lap ? (typing || n.act === 'glance') && !busyHands : false, n.seat.y);
    const B = g.userData.bones;
    if (B && typing && n.act === 'type') { const a = Math.sin((t + n.t) * 16), b = Math.sin((t + n.t) * 13 + 1.7); /* fingers at work */
      if (B.Bip01_L_Hand) B.Bip01_L_Hand.rotateZ(Math.max(0, a) * 0.16); if (B.Bip01_R_Hand) B.Bip01_R_Hand.rotateZ(Math.max(0, b) * 0.16); }
    if (window.Life) Life.npcPose(n, step, t, { typing, standing, dV, gx, gz });
    if (n.r.role === 'teach' && Avatar.wave && !n.G.length && Math.sin((t + n.t) * 0.7) > 0.75) Avatar.wave(g, 0.45, t);
    if (n.feet && standing) n.feet.userData.update(g, gx, gz, n.face);
    n.mark.position.set(gx, n.sitK > 0.5 ? 1.62 : 2.05, gz);
    if (n.lap && dV < 7 && now > n.lap.userData.screen.next) { const sc = n.lap.userData.screen; sc.k++; sc.next = now + (sc.kind === 1 ? 260 : 1100); screenDraw(sc.kind, sc.cx, sc.k); sc.t.needsUpdate = true; } /* the screen is live */
  }
}

/* people load room by room: each one downloads when the visitor first comes within NEAR metres of where they are */
const NEAR = 11, pending = []; let busy = false, scanT = 0;
function dist(e) { return Math.min(...e.pts.map(p => Math.hypot(p[0] - A.P.x, p[1] - A.P.z))); }
async function pump() {
  if (busy) return; busy = true;
  for (;;) { pending.sort((a, b) => dist(a) - dist(b)); const e = pending[0]; if (!e || dist(e) > (e.near || NEAR)) break; pending.shift(); try { await spawn(e.r, e.opt); } catch (err) { console.warn('NPC', e.r.id, err); } }
  busy = false;
}
function scan(dt) { if (pending.length && !busy && (scanT -= dt) < 0) { scanT = 0.5; pump(); } }
/* queue someone to load when the visitor comes near (or straight away with near: 999) */
function add(r, opt, near) {
  let pts = r.route || (r.at && [r.at]);
  if (r.role === 'seat') { const s = seatFor(r); if (!s) return false; s.npc = true; r._seat = s; pts = [[s.x, s.z]]; } /* the seat is kept for them until they arrive */
  if (opt && opt.from) pts = [opt.from].concat(pts || []);
  pending.push({ r, pts, opt, near }); return true;
}
async function init(api) {
  A = api;
  const mine = ROSTER.filter(r => !A.TOUCH || r.touch);
  const plan = window.Life ? Life.plan(mine) : {}; /* who arrives on foot, who is away for the day */
  for (const r of mine) { if (plan.skip && plan.skip.includes(r.id)) continue; add(r, plan.from && plan.from[r.id] ? { from: plan.from[r.id] } : null); }
  await pump();
}
window.NPC = { init, tick, list, talk, say, endTalk, add, remove, spawn, path, snap, clearLine, seatSpot, standSpot, ROSTER, get talking() { return talking; }, get panel() { return panel; } };
})();

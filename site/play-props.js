/*! Qualcomm × Arduino Innovation Lab website and simulator. Designed and built by Duy Nguyen (Daniel), Industry Liaison Officer, Swinburne Vietnam, Ho Chi Minh City, 2026. */
/* Interactive props for the Innovation Lab Simulator: the screens a visitor sees when using things in the lab.
   play.js owns the 3D world; this file only draws the panels: whiteboard drawing, the board shelf viewer,
   the 3D print menu and the selfie frame. */
(function () {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
document.body.insertAdjacentHTML('beforeend', `
<div id="pp" class="hide"><div class="gbox pp-box"><div class="ghead"><h2 id="ppT"></h2><div class="pp-tools" id="ppTools"></div><button class="gx" id="ppX" aria-label="Close">×</button></div><div class="pp-body" id="ppB"></div></div></div>
<div id="selfie" class="hide"><div class="sf-frame"><div class="sf-brand"><img src="img/swin_white.png" alt=""><i></i><img src="img/qc_white.png" alt=""><i></i><img src="img/ard_white.png" alt=""></div><div class="sf-cap">Qualcomm × Arduino Innovation Lab · Swinburne Vietnam HCMC · opening soon</div></div>
  <div class="sf-opts"><div class="sf-seg" id="sfMode"><button data-v="wide" class="on">Wide</button><button data-v="close">Selfie</button></div><div class="sf-seg" id="sfFilt"><button data-v="none" class="on">Natural</button><button data-v="warm">Warm</button><button data-v="cool">Cool</button><button data-v="mono">Mono</button><button data-v="vivid">Vivid</button></div><div class="sf-seg" id="sfFrame"><button data-v="band" class="on">Lab band</button><button data-v="card">Photo card</button><button data-v="clean">No frame</button></div></div>
  <div class="sf-ui"><p id="sfHint"></p><div class="sf-btns"><button class="btn btn-g" id="sfX">Back to the lab</button><button class="sf-shot" id="sfShot" aria-label="Take photo"></button><button class="btn btn-g" id="sfPose">Wave</button></div></div></div>`);
let onClose = null;
function open(title, html, tools, close) { onClose = close; $('#ppT').innerHTML = title; $('#ppTools').innerHTML = tools || ''; $('#ppB').innerHTML = html; $('#pp').classList.remove('hide'); }
function hide() { $('#pp').classList.add('hide'); $('#ppB').innerHTML = ''; const c = onClose; onClose = null; if (c) c(); }
$('#ppX').onclick = () => hide();
addEventListener('keydown', e => { if (!$('#pp').classList.contains('hide') && e.code === 'Escape') { e.preventDefault(); e.stopPropagation(); hide(); } }, true);

/* ---------- whiteboard: draw on a canvas that becomes the board's texture ---------- */
const PENS = ['#13246B', '#0E6F78', '#d62a2a', '#e08a16', '#1d1d1f'];
function draw(board, done) {
  const cv = board.canvas, W = cv.width, H = cv.height;
  const tools = `${PENS.map((c, i) => `<button class="pp-pen ${i ? '' : 'on'}" data-c="${c}" style="--c:${c}" aria-label="Pen"></button>`).join('')}<button class="pp-pen pp-er" data-c="erase" aria-label="Eraser">⌫</button><button class="btn btn-g pp-sm" id="wbClear">Clear</button><button class="btn btn-p pp-sm" id="wbDone">Done</button>`;
  open('Whiteboard', `<div class="wb-wrap"><canvas id="wbCv" width="${W}" height="${H}"></canvas></div><p class="pp-hint">Draw with your mouse or finger. Your drawing appears on the board in the lab.</p>`, tools, () => done && done());
  const c = $('#wbCv'), x = c.getContext('2d'); x.drawImage(cv, 0, 0);
  let pen = PENS[0], last = null;
  const pos = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
  const line = (a, b) => { x.globalCompositeOperation = pen === 'erase' ? 'destination-out' : 'source-over'; x.strokeStyle = pen === 'erase' ? '#000' : pen; x.lineWidth = pen === 'erase' ? 36 : 7; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); };
  c.addEventListener('pointerdown', e => { e.preventDefault(); c.setPointerCapture(e.pointerId); last = pos(e); line(last, [last[0] + .1, last[1]]); });
  c.addEventListener('pointermove', e => { if (!last) return; const p = pos(e); line(last, p); last = p; });
  const up = () => { last = null; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  $('#ppTools').onclick = e => { const b = e.target.closest('.pp-pen'); if (!b) return; pen = b.dataset.c; $$('.pp-pen').forEach(p => p.classList.toggle('on', p === b)); };
  $('#wbClear').onclick = () => x.clearRect(0, 0, W, H);
  $('#wbDone').onclick = () => { const b = cv.getContext('2d'); b.clearRect(0, 0, W, H); b.drawImage(c, 0, 0); board.changed(); hide(); };
}

/* ---------- board shelf: pick a board and turn it in your hands ---------- */
const SHELVES = { q: { n: 'Qualcomm shelf', ids: ['ventuno', 'unoq4', 'unoq2', 'media', 'breakout', 'bug'] }, a: { n: 'Arduino shelf', ids: ['r4wifi', 'r4min', 'r3', 'nanoesp', 'nanor4', 'nano33', 'nanomatter', 'giga', 'due', 'h7', 'c33', 'nesso'] } };
let V = null; /* viewer state */
function shelf(done, tab) {
  const T = THREE, list = k => SHELVES[k].ids.map(id => LAB.DEVICES.find(d => d.id === id)).filter(Boolean);
  open('Pick up a board', `<div class="sh-grid"><div class="sh-list"><div class="sh-tabs">${Object.entries(SHELVES).map(([k, s], i) => `<button data-s="${k}" class="${i ? '' : 'on'}">${s.n}</button>`).join('')}</div><div class="sh-items" id="shItems"></div></div>
    <div class="sh-view"><div class="sh-cv" id="shCv"></div><div class="sh-info" id="shInfo"></div></div></div>`, '', () => { if (V) { cancelAnimationFrame(V.raf); V.R.dispose(); V.R.forceContextLoss && V.R.forceContextLoss(); V = null; } done && done(); });
  const box = $('#shCv'), R = new T.WebGLRenderer({ antialias: true, alpha: true }); R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; box.appendChild(R.domElement);
  const S = new T.Scene(); S.environment = new T.PMREMGenerator(R).fromScene(new T.RoomEnvironment(), 0.04).texture;
  const cam = new T.PerspectiveCamera(34, 1, 0.1, 100); const dl = new T.DirectionalLight(0xffffff, 1.2); dl.position.set(3, 6, 4); S.add(dl, new T.HemisphereLight(0xffffff, 0x445566, 0.5));
  V = { R, S, cam, m: null, yaw: 0.6, tilt: 0.5, raf: 0, drag: null };
  const fit = () => { const w = box.clientWidth, h = box.clientHeight; R.setSize(w, h, false); cam.aspect = w / Math.max(1, h); cam.updateProjectionMatrix(); };
  const pick = d => {
    if (V.m) { S.remove(V.m); }
    const m = DeviceModels.build(d); S.add(m); V.m = m; const h = m.userData.height || 0.5; V.ty = h * 0.4;
    $('#shInfo').innerHTML = `<div class="kick">${d.sku || ''}</div><h3>${d.n}</h3><p>${d.s || ''}</p>${d.u ? `<p class="mut">${d.u}</p>` : ''}`;
    $$('#shItems button').forEach(b => b.classList.toggle('on', b.dataset.id === d.id));
  };
  const items = k => { const L = list(k); $('#shItems').innerHTML = L.map(d => `<button data-id="${d.id}"><span><img src="photos/${d.id}.jpg" alt="" onerror="this.style.visibility='hidden'"></span><b>${d.n.replace(/^Arduino /, '')}</b></button>`).join(''); if (L[0]) pick(L[0]); };
  $('.sh-tabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; $$('.sh-tabs button').forEach(o => o.classList.toggle('on', o === b)); items(b.dataset.s); };
  $('#shItems').onclick = e => { const b = e.target.closest('button'); if (b) pick(LAB.DEVICES.find(d => d.id === b.dataset.id)); };
  box.addEventListener('pointerdown', e => { V.drag = [e.clientX, e.clientY]; box.setPointerCapture(e.pointerId); });
  box.addEventListener('pointermove', e => { if (!V || !V.drag) return; V.yaw -= (e.clientX - V.drag[0]) * 0.01; V.tilt = Math.max(-0.2, Math.min(1.3, V.tilt + (e.clientY - V.drag[1]) * 0.008)); V.drag = [e.clientX, e.clientY]; });
  box.addEventListener('pointerup', () => { if (V) V.drag = null; });
  if (tab === 'a') $$('.sh-tabs button').forEach(o => o.classList.toggle('on', o.dataset.s === 'a')); items(tab || 'q'); fit();
  const loop = () => { if (!V) return; V.raf = requestAnimationFrame(loop); if (box.clientWidth !== V.w) { V.w = box.clientWidth; fit(); } if (!V.drag) V.yaw += 0.006; if (V.m) DeviceModels.tick(V.m, 0.016); const d = 4.2; cam.position.set(Math.sin(V.yaw) * Math.cos(V.tilt) * d, V.ty + Math.sin(V.tilt) * d, Math.cos(V.yaw) * Math.cos(V.tilt) * d); cam.lookAt(0, V.ty, 0); R.render(S, cam); };
  loop();
}

/* ---------- 3D print menu ---------- */
const PRINTS = [['chassis', 'Robot car chassis', 'The base plate for a small smart car'], ['stand', 'Phone stand', 'A wedge that holds a phone upright'], ['tag', 'Name tag', 'A hexagon tag for your lab bag'], ['clip', 'Cable clip', 'Keeps USB-C cables tidy on a desk']];
const PRINTERS = [['fdm', 'FDM printer', 'Elegoo Centauri Carbon 2 · strong teal plastic, faster', 'photos/fdm.jpg'], ['resin', 'Resin printer', 'Elegoo Saturn 4 Ultra 16K · fine detail, slower', 'photos/resin.jpg']];
function printMenu(go, busy, cancel) {
  let obj = PRINTS[0][0], pr = PRINTERS[0][0];
  open('3D printing', `<div class="pr-wrap"><h4>1 · Choose an object</h4><div class="pr-row" id="prObj">${PRINTS.map((p, i) => `<button data-o="${p[0]}" class="${i ? '' : 'on'}"><b>${p[1]}</b><small>${p[2]}</small></button>`).join('')}</div>
    <h4>2 · Choose a printer</h4><div class="pr-row" id="prPr">${PRINTERS.map((p, i) => `<button data-p="${p[0]}" class="${i ? '' : 'on'} ${busy && busy[p[0]] ? 'off' : ''}" ${busy && busy[p[0]] ? 'disabled' : ''}><span><img src="${p[3]}" alt=""></span><b>${p[1]}</b><small>${busy && busy[p[0]] ? 'Busy printing' : p[2]}</small></button>`).join('')}</div>
    <p class="pp-hint">The print builds up layer by layer on the printer in the lab. You can walk around while it prints.</p><button class="btn btn-p" id="prGo">Start printing</button></div>`, '', cancel);
  if (busy && busy.fdm && !busy.resin) { pr = 'resin'; $$('#prPr button').forEach(b => b.classList.toggle('on', b.dataset.p === 'resin')); }
  $('#prObj').onclick = e => { const b = e.target.closest('button'); if (!b) return; obj = b.dataset.o; $$('#prObj button').forEach(o => o.classList.toggle('on', o === b)); };
  $('#prPr').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; pr = b.dataset.p; $$('#prPr button').forEach(o => o.classList.toggle('on', o === b)); };
  $('#prGo').onclick = () => { const o = PRINTS.find(p => p[0] === obj); hide(); go(obj, pr, o[1]); };
}

/* ---------- selfie frame ---------- */
const sf = { on: false };
const FILT = { none: '', warm: 'sepia(.25) saturate(1.25) brightness(1.04)', cool: 'hue-rotate(-12deg) saturate(1.1) brightness(1.03)', mono: 'grayscale(1) contrast(1.12)', vivid: 'saturate(1.55) contrast(1.08)' };
const viewCv = () => $('#view canvas');
function seg(id, f) { $(id).onclick = e => { const b = e.target.closest('button'); if (!b) return; $$(id + ' button').forEach(o => o.classList.toggle('on', o === b)); f(b.dataset.v); }; }
seg('#sfMode', v => { sf.mode = v; if (sf.h && sf.h.mode) sf.h.mode(v); });
seg('#sfFilt', v => { sf.filt = v; const c = viewCv(); if (c) c.style.filter = FILT[v] || ''; });
seg('#sfFrame', v => { sf.frame = v; $('#selfie').dataset.frame = v; });
function selfie(h) {
  sf.on = true; sf.h = h; sf.mode = 'wide'; ['#sfMode', '#sfFilt', '#sfFrame'].forEach(id => $$(id + ' button').forEach((b, i) => b.classList.toggle('on', !i))); sf.filt = 'none'; sf.frame = 'band'; $('#selfie').dataset.frame = 'band'; $('#selfie').classList.remove('hide'); $('#sfHint').textContent = h.touch ? 'Drag to move the camera around you.' : 'Drag or move the mouse to turn the camera. Scroll to zoom.';
}
function selfieOff() { sf.on = false; $('#selfie').classList.add('hide'); const c = viewCv(); if (c) c.style.filter = ''; }
$('#sfX').onclick = () => sf.h && sf.h.close();
$('#sfPose').onclick = () => sf.h && sf.h.pose();
$('#sfShot').onclick = () => {
  if (!sf.h) return; const gl = sf.h.capture(); /* the 3D frame, rendered just now */
  const W0 = gl.width, H0 = gl.height, card = sf.frame === 'card', pad = card ? Math.round(H0 * 0.045) : 0, foot = card ? Math.round(H0 * 0.16) : 0;
  const W = W0 + pad * 2, H = H0 + pad + foot, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
  if (card) { x.fillStyle = '#fbfaf7'; x.fillRect(0, 0, W, H); }
  x.filter = FILT[sf.filt] || 'none'; x.drawImage(gl, pad, pad); x.filter = 'none';
  if (sf.h.taken) sf.h.taken();
  if (card) { x.textAlign = 'left'; x.fillStyle = '#0B1640'; x.font = '300 ' + Math.round(foot * 0.3) + 'px Barlow, Arial'; x.fillText('Qualcomm × Arduino Innovation Lab', pad, H0 + pad + foot * 0.48);
    x.fillStyle = '#0E6F78'; x.font = '600 ' + Math.round(foot * 0.16) + 'px Barlow, Arial'; x.fillText('SWINBURNE VIETNAM HCMC · ' + new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }).toUpperCase(), pad, H0 + pad + foot * 0.78); }
  if (sf.frame !== 'band') { finish(c); return; }
  const band = Math.round(H * 0.13); const g = x.createLinearGradient(0, H - band, W, H); g.addColorStop(0, 'rgba(11,22,64,.92)'); g.addColorStop(.55, 'rgba(19,36,107,.92)'); g.addColorStop(1, 'rgba(14,111,120,.92)'); x.fillStyle = g; x.fillRect(0, H - band, W, band);
  const logos = $$('#selfie .sf-brand img'); let lx = Math.round(band * 0.35); const lh = band * 0.42;
  logos.forEach((im, i) => { if (!im.naturalWidth) return; const w = im.naturalWidth / im.naturalHeight * lh; x.drawImage(im, lx, H - band + (band - lh) / 2, w, lh); lx += w + band * 0.22; if (i < 2) { x.fillStyle = 'rgba(255,255,255,.4)'; x.fillRect(lx - band * 0.11, H - band + band * 0.25, 2, band * 0.5); } });
  x.fillStyle = '#fff'; x.font = `300 ${Math.round(band * 0.26)}px Barlow, Arial`; x.textAlign = 'right'; x.fillText('Qualcomm × Arduino Innovation Lab', W - band * 0.35, H - band * 0.52);
  x.fillStyle = '#9FDDE0'; x.font = `600 ${Math.round(band * 0.15)}px Barlow, Arial`; x.fillText('SWINBURNE VIETNAM HCMC · OPENING SOON', W - band * 0.35, H - band * 0.24);
  finish(c);
};
function finish(c) {
  const url = c.toDataURL('image/jpeg', 0.9);
  open('Your lab photo', `<div class="ph-wrap"><img src="${url}" alt="Your photo in the lab"><div class="ph-btns"><a class="btn btn-p" id="phSave" download="innovation-lab-photo.jpg" href="${url}">Save image</a>${navigator.share ? '<button class="btn btn-g" id="phShare">Share</button>' : ''}<button class="btn btn-g" id="phAgain">Take another</button></div></div>`, '', null);
  $('#phAgain').onclick = () => hide();
  if ($('#phShare')) $('#phShare').onclick = async () => { try { const b = await (await fetch(url)).blob(), f = new File([b], 'innovation-lab-photo.jpg', { type: 'image/jpeg' }); if (navigator.canShare && navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: 'Qualcomm × Arduino Innovation Lab' }); else await navigator.share({ title: 'Qualcomm × Arduino Innovation Lab', url: location.href }); } catch (e) {} };
};

window.Props = { draw, shelf, printMenu, selfie, selfieOff, close: hide, isOpen: () => !$('#pp').classList.contains('hide') };
})();

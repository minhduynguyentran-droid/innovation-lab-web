/*! Qualcomm × Arduino Innovation Lab website and simulator. Designed and built by Duy Nguyen (Daniel), Industry Liaison Officer, Swinburne Vietnam, Ho Chi Minh City, 2026. */
/* Innovation Lab Simulator: the lab games and panels added on 25 Nov 2026. play.js owns the world; this file only draws the panels.
   Fun.specs(id)       the AI computers: specs and what students use them for (AI compute row, Qualcomm alcove, Lab OS)
   Fun.race(cb)        Model Match: pick the right machine for real jobs (AI compute row, Lab OS)
   Fun.quiz(cb)        Edge AI Quiz (Seminar Room lectern)
   Fun.reflex(cb)      Sensor Tap: read the Modulino that lights up (Applied Research kiosk)
   Fun.coffee(cb)      Coffee break (Lecturers Room counter)
   Fun.laser(cb)       Laser-cut a name tag (laser cutter)
   Every callback object may carry onResult(value) and onClose(). Esc or × closes. */
(function () {
'use strict';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const TOUCH = matchMedia('(pointer:coarse)').matches, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const stars = n => '★'.repeat(n) + '☆'.repeat(3 - n);
document.body.insertAdjacentHTML('beforeend', `<div id="fun" class="hide"><div class="gbox fun-box"><div class="ghead"><h2 id="funT"></h2><div class="fun-sub" id="funS"></div><button class="gx" id="funX" aria-label="Close">×</button></div><div class="fun-body" id="funB"></div><div class="fun-keys" id="funK"></div></div></div>`);
let cur = null, timers = [];
const later = (f, ms) => { const t = setTimeout(f, ms); timers.push(t); return t; };
function open(title, sub, keys, cb) { close(true); cur = cb || {}; $('#funT').innerHTML = title; $('#funS').textContent = sub || ''; $('#funK').innerHTML = keys || ''; $('#fun').classList.remove('hide'); }
function close(silent) { timers.forEach(clearTimeout); timers = []; if (cur && cur.cleanup) cur.cleanup(); const c = cur; cur = null; $('#fun').classList.add('hide'); $('#funB').innerHTML = ''; if (!silent && c && c.onClose) c.onClose(); }
$('#funX').onclick = () => close();
addEventListener('keydown', e => { if ($('#fun').classList.contains('hide')) return; if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); return; } if (cur && cur.key) cur.key(e); }, true);
addEventListener('keyup', e => { if (!$('#fun').classList.contains('hide') && cur && cur.keyup) cur.keyup(e); }, true);
const keyLine = (desk, touch) => `<span>${TOUCH ? touch : desk}</span>`;
const result = (cb, v) => { if (cb && cb.onResult) cb.onResult(v); };

/* ---------- the AI computers ---------- */
function specs(id, cb) {
  const L = (window.LAB && LAB.COMPUTERS) || []; let sel = L.find(c => c.id === id) ? id : (L[0] || {}).id;
  open('AI <b>computers</b>', 'Qualcomm × Arduino Innovation Lab', keyLine('Click a machine to compare · Esc to close', 'Tap a machine to compare · × to close'), cb);
  const draw = () => { const c = L.find(x => x.id === sel);
    $('#funB').innerHTML = `<div class="sp-tabs">${L.map(x => `<button data-id="${x.id}" class="${x.id === sel ? 'on' : ''}"><b>${esc(x.n)}</b><small>${esc(x.tag)}</small></button>`).join('')}</div>
      <div class="sp-card"><img src="${c.img}" alt="${esc(c.n)}" onerror="this.style.display='none'"><div><h3>${esc(c.n)}</h3><p>${esc(c.line)}</p>
      <table class="sp-t">${c.spec.map(r => `<tr><th>${esc(r[0])}</th><td>${esc(r[1])}</td></tr>`).join('')}</table>
      <h4>What students use it for</h4><ul>${c.use.map(u => `<li>${esc(u)}</li>`).join('')}</ul><p class="sp-kit">${esc(LAB.STATION_KIT || '')}</p>
      ${cb && cb.race ? '<button class="btn btn-p" id="spRace">Play Model Match</button>' : ''}</div></div>`;
    $$('.sp-tabs button').forEach(b => b.onclick = () => { sel = b.dataset.id; draw(); });
    const r = $('#spRace'); if (r) r.onclick = () => { const f = cb.race; close(true); f(); }; };
  draw();
}

/* ---------- Model Match ---------- */
const MACH = [['gx10', 'ASUS Ascent GX10'], ['studio', 'Mac Studio'], ['pc', 'Workstation PC'], ['mini', 'Mac mini'], ['edge', 'The robot\'s own UNO Q board']];
const JOBS = [
  { q: 'Chat with a 70-billion-parameter language model, fully offline, for a research project.', a: 'gx10', fit: { gx10: 1, studio: .55, pc: .2, mini: .1, edge: .02 }, why: 'Only the GX10 has 128 GB of unified memory, enough to hold a model that size. A 16 GB graphics card cannot load it, and the Mac Studio would need to squeeze it hard.' },
  { q: 'Train an object detector on 5,000 labelled photos with PyTorch and CUDA during a class.', a: 'pc', fit: { pc: 1, gx10: .8, studio: .5, mini: .3, edge: .02 }, why: 'The Workstation PCs carry RTX cards with CUDA, which PyTorch training scripts expect, and every team can have its own. Keep the GX10 free for the jobs only it can do.' },
  { q: 'Build and test an iPhone app that runs a Core ML model on the phone.', a: 'mini', fit: { mini: 1, studio: .9, pc: .05, gx10: .05, edge: .02 }, why: 'Xcode only runs on a Mac. The Mac mini is the everyday machine for app development; the Mac Studio would work but is kept for heavier jobs.' },
  { q: 'Edit a 4K demo video of your capstone and fine-tune an image model with MLX.', a: 'studio', fit: { studio: 1, mini: .5, pc: .55, gx10: .4, edge: .01 }, why: 'The Mac Studio\'s M5 Max has a 40-core GPU and 64 GB of fast unified memory: ideal for 4K editing and MLX on Apple silicon.' },
  { q: 'Run the trained model on a robot car while it drives, with no laptop attached.', a: 'edge', fit: { edge: 1, mini: .05, pc: .05, studio: .05, gx10: .05 }, why: 'That is edge AI: the model runs on the robot\'s own board. Train on a workstation, then deploy to the UNO Q or VENTUNO Q.' },
  { q: 'Serve a local AI assistant that the whole lab can ask questions, with no data leaving the building.', a: 'gx10', fit: { gx10: 1, studio: .6, pc: .35, mini: .15, edge: .02 }, why: 'A large model with room for several users needs lots of memory and CUDA: that is the GX10\'s job.' }
];
function race(cb) {
  const jobs = JOBS.slice().sort(() => Math.random() - .5).slice(0, 5); let i = 0, score = 0;
  open('Model <b>Match</b>', 'Pick the best machine for each job', keyLine('Click an answer or press 1 to 5 · Enter for next · Esc to close', 'Tap an answer · × to close'), cb);
  const ask = () => { const j = jobs[i]; let picked = null;
    $('#funB').innerHTML = `<div class="mm"><div class="mm-n">Job ${i + 1} of ${jobs.length}</div><h3>${esc(j.q)}</h3><div class="mm-opts">${MACH.map((m, k) => `<button data-a="${m[0]}"><i>${k + 1}</i>${esc(m[1])}<em class="bar"><b></b></em></button>`).join('')}</div><p class="mm-why"></p><button class="btn btn-p hide" id="mmNext">${i + 1 < jobs.length ? 'Next job' : 'See your score'}</button></div>`;
    const pick = a => { if (picked) return; picked = a; const ok = a === j.a; if (ok) score++;
      $$('.mm-opts button').forEach(b => { b.disabled = true; const f = j.fit[b.dataset.a] || 0; later(() => { $('b', b).style.width = Math.round(f * 100) + '%'; }, 60); b.classList.toggle('good', b.dataset.a === j.a); b.classList.toggle('bad', b.dataset.a === a && !ok); });
      $('.mm-why').innerHTML = `<b>${ok ? 'Right.' : 'Not quite.'}</b> ${esc(j.why)} <small>Bars show how well each machine suits the job.</small>`; $('#mmNext').classList.remove('hide'); };
    $$('.mm-opts button').forEach(b => b.onclick = () => pick(b.dataset.a));
    $('#mmNext').onclick = () => { i++; if (i < jobs.length) ask(); else end(); };
    cur.key = e => { const n = +e.key; if (n >= 1 && n <= MACH.length && !picked) pick(MACH[n - 1][0]); if (e.key === 'Enter' && picked) $('#mmNext').click(); }; };
  const end = () => { const st = score >= 5 ? 3 : score >= 4 ? 2 : score >= 2 ? 1 : 0; cur.key = null;
    $('#funB').innerHTML = `<div class="fun-end"><div class="st">${stars(st)}</div><h3>${score} of ${jobs.length} matched</h3><p>Big models need memory, training needs CUDA, apps need a Mac, and robots run models on their own boards.</p><div class="row"><button class="btn btn-g" id="mmAgain">Play again</button><button class="btn btn-p" id="mmDone">Done</button></div></div>`;
    result(cb, st); $('#mmAgain').onclick = () => race(cb); $('#mmDone').onclick = () => close(); };
  ask();
}

/* ---------- Edge AI Quiz ---------- */
const QUIZ = [
  ['What does "edge AI" mean?', ['Running AI on the device itself', 'Training AI in a data centre', 'AI that only runs at night'], 0, 'Edge AI runs the model where the data is: on the board, camera or robot.'],
  ['Which board runs Debian Linux next to an STM32 microcontroller?', ['Arduino UNO Q', 'Arduino Nano', 'Arduino Due'], 0, 'The UNO Q pairs a Qualcomm Dragonwing processor running Linux with an STM32 for real-time work.'],
  ['Which machine in the lab has 128 GB of unified memory?', ['ASUS Ascent GX10', 'Mac mini', 'Workstation PC'], 0, 'The GX10\'s 128 GB lets it hold large language models.'],
  ['What do you need to build an iPhone app with Core ML?', ['A Mac running Xcode', 'Any Windows PC', 'A GPU with CUDA'], 0, 'Xcode only runs on macOS: use a Mac mini or the Mac Studio.'],
  ['PyTorch training on the Workstation PCs uses which NVIDIA platform?', ['CUDA', 'Core ML', 'Qwiic'], 0, 'CUDA lets PyTorch train on the RTX graphics cards.'],
  ['Which connector links Modulino nodes in a chain?', ['Qwiic (I2C)', 'HDMI', 'USB-A'], 0, 'Qwiic cables carry I2C, so Modulinos daisy-chain with one cable each.'],
  ['What are the two I2C signal wires called?', ['SDA and SCL', 'TX and RX', 'MOSI and MISO'], 0, 'SDA carries data, SCL the clock.'],
  ['Why does an LED need a resistor in series?', ['To limit the current', 'To make it blink', 'To change its colour'], 0, 'Without a resistor the LED draws too much current and burns out.'],
  ['Why add a pull-up resistor to a button input?', ['So the pin never floats', 'To make the button louder', 'To save the battery'], 0, 'A floating input reads random values; the pull-up holds it high until the button is pressed.'],
  ['What does TinyML mean?', ['Machine learning on microcontrollers', 'A small Python library', 'Training with tiny images'], 0, 'TinyML squeezes models onto boards with kilobytes of memory.'],
  ['A model scores 99% on training data but 60% on new photos. That is...', ['Overfitting', 'Edge AI', 'Calibration'], 0, 'It memorised the training set. More varied data and fewer epochs help.'],
  ['What makes a good training set?', ['Labelled examples that match real conditions', 'As few photos as possible', 'Only photos taken in perfect light'], 0, 'Collect data where the model will actually run.'],
  ['How does the FDM printer build a part?', ['Melts plastic filament layer by layer', 'Cuts it from a block', 'Cures liquid resin with UV light'], 0, 'The resin printer is the one that cures liquid resin with UV light.'],
  ['Which machine suits 4K video editing and MLX best?', ['Mac Studio', 'ASUS Ascent GX10', 'UNO Q'], 0, 'Its M5 Max has a 40-core GPU and 614 GB/s of memory bandwidth.'],
  ['What is the safe rule for the laser cutter?', ['Never leave it running unattended', 'Open the lid while cutting', 'Cut PVC for best results'], 0, 'Stay with the cutter while it runs, and never cut PVC: its fumes are toxic.'],
  ['The UNO Q\'s pins use which logic level?', ['3.3 V', '12 V', '230 V'], 0, 'Feeding 5 V into a 3.3 V pin can damage it.']
];
function quiz(cb) {
  const qs = QUIZ.slice().sort(() => Math.random() - .5).slice(0, 6).map(q => { const order = q[1].map((t, k) => [t, k]).sort(() => Math.random() - .5); return { q: q[0], opts: order.map(o => o[0]), a: order.findIndex(o => o[1] === q[2]), why: q[3] }; });
  let i = 0, score = 0;
  open('Edge AI <b>Quiz</b>', 'Seminar Room', keyLine('Click an answer or press 1 to 3 · Enter for next · Esc to close', 'Tap an answer · × to close'), cb);
  const ask = () => { const q = qs[i]; let done = false;
    $('#funB').innerHTML = `<div class="mm"><div class="mm-n">Question ${i + 1} of ${qs.length} · score ${score}</div><h3>${esc(q.q)}</h3><div class="mm-opts qz">${q.opts.map((o, k) => `<button data-k="${k}"><i>${k + 1}</i>${esc(o)}</button>`).join('')}</div><p class="mm-why"></p><button class="btn btn-p hide" id="qzNext">${i + 1 < qs.length ? 'Next question' : 'See your score'}</button></div>`;
    const pick = k => { if (done) return; done = true; const ok = k === q.a; if (ok) score++;
      $$('.mm-opts button').forEach(b => { b.disabled = true; b.classList.toggle('good', +b.dataset.k === q.a); b.classList.toggle('bad', +b.dataset.k === k && !ok); });
      $('.mm-why').innerHTML = `<b>${ok ? 'Correct.' : 'Not this time.'}</b> ${esc(q.why)}`; $('#qzNext').classList.remove('hide'); };
    $$('.mm-opts button').forEach(b => b.onclick = () => pick(+b.dataset.k));
    $('#qzNext').onclick = () => { i++; if (i < qs.length) ask(); else end(); };
    cur.key = e => { const n = +e.key; if (n >= 1 && n <= 3 && !done) pick(n - 1); if (e.key === 'Enter' && done) $('#qzNext').click(); }; };
  const end = () => { const st = score >= 6 ? 3 : score >= 4 ? 2 : score >= 2 ? 1 : 0; cur.key = null;
    $('#funB').innerHTML = `<div class="fun-end"><div class="st">${stars(st)}</div><h3>${score} of ${qs.length} correct</h3><p>${st === 3 ? 'Ready to teach the next seminar.' : 'Every question comes from something in this lab: look around and try again.'}</p><div class="row"><button class="btn btn-g" id="qzAgain">New questions</button><button class="btn btn-p" id="qzDone">Done</button></div></div>`;
    result(cb, st); $('#qzAgain').onclick = () => quiz(cb); $('#qzDone').onclick = () => close(); };
  ask();
}

/* ---------- Sensor Tap ---------- */
const MODS = [['Buttons', 'Q'], ['Buzzer', 'W'], ['Distance', 'E'], ['Knob', 'A'], ['Light', 'S'], ['Movement', 'D'], ['Pixels', 'Z'], ['Thermo', 'X'], ['Vibro', 'C']];
function reflex(cb) {
  open('Sensor <b>Tap</b>', 'Applied Research kiosk', keyLine('Click the lit Modulino, or press its key (Q W E · A S D · Z X C) · Esc to close', 'Tap the lit Modulino as fast as you can · × to close'), cb);
  let score = 0, miss = 0, lit = -1, left = 25, run = false;
  $('#funB').innerHTML = `<div class="st-wrap"><div class="st-top"><span>Score <b id="stS">0</b></span><span>Time <b id="stT">25</b> s</span></div><div class="st-grid">${MODS.map((m, k) => `<button data-k="${k}"><b>${m[0]}</b>${TOUCH ? '' : `<kbd>${m[1]}</kbd>`}</button>`).join('')}</div><p class="pp-hint" id="stH">Each Modulino lights up when it has a new reading. Read it before the next one lights up.</p><button class="btn btn-p" id="stGo">Start</button></div>`;
  const cells = $$('.st-grid button'), light = () => { cells.forEach(c => c.classList.remove('on')); let n; do n = Math.floor(Math.random() * 9); while (n === lit); lit = n; cells[n].classList.add('on'); };
  const hit = k => { if (!run) return; if (k === lit) { score++; cells[k].classList.add('hit'); later(() => cells[k].classList.remove('hit'), 160); light(); } else { miss++; score = Math.max(0, score - 1); cells[k].classList.add('miss'); later(() => cells[k].classList.remove('miss'), 200); } $('#stS').textContent = score; };
  cells.forEach(c => c.onpointerdown = e => { e.preventDefault(); hit(+c.dataset.k); });
  cur.key = e => { const k = MODS.findIndex(m => 'Key' + m[1] === e.code); if (k >= 0) { e.preventDefault(); hit(k); } };
  const tick = () => { left--; $('#stT').textContent = left; if (left <= 0) return end(); later(tick, 1000); };
  $('#stGo').onclick = () => { $('#stGo').remove(); run = true; light(); later(tick, 1000); };
  const end = () => { run = false; cells.forEach(c => c.classList.remove('on')); const st = score >= 32 ? 3 : score >= 22 ? 2 : score >= 12 ? 1 : 0;
    $('#funB').innerHTML = `<div class="fun-end"><div class="st">${stars(st)}</div><h3>${score} readings in 25 seconds</h3><p>${miss ? miss + ' wrong taps. ' : ''}Stars at 12, 22 and 32.</p><div class="row"><button class="btn btn-g" id="stAgain">Play again</button><button class="btn btn-p" id="stDone">Done</button></div></div>`;
    result(cb, st); $('#stAgain').onclick = () => reflex(cb); $('#stDone').onclick = () => close(); };
}

/* ---------- Coffee break ---------- */
const DRINKS = [['coffee', 'Iced milk coffee', '#8a5a3c'], ['black', 'Black coffee', '#3b2418'], ['tea', 'Green tea', '#9cb86a']];
function coffee(cb) {
  open('Coffee <b>break</b>', 'Lecturers Room', keyLine('Pick a drink, then hold Space or the Brew button until the cup is full · Esc to close', 'Pick a drink, then hold Brew until the cup is full · × to close'), cb);
  let d = DRINKS[0], fill = 0, hold = false, raf = 0, done = false;
  $('#funB').innerHTML = `<div class="cf"><div class="pr-row" id="cfD">${DRINKS.map((x, k) => `<button data-k="${k}" class="${k ? '' : 'on'}"><b>${x[1]}</b></button>`).join('')}</div><div class="cf-main"><canvas id="cfC" width="220" height="240"></canvas><div><p class="pp-hint" id="cfH">Hold to brew. Stop when the cup is full: not too little, not over the top.</p><button class="btn btn-p" id="cfB">Hold to brew</button></div></div></div>`;
  const cv = $('#cfC'), x = cv.getContext('2d');
  const draw = () => { x.clearRect(0, 0, 220, 240); x.fillStyle = 'rgba(255,255,255,.08)'; x.fillRect(0, 0, 220, 240);
    x.fillStyle = '#ccd3dc'; x.fillRect(50, 10, 120, 26); x.fillRect(100, 36, 20, 24); if (hold && !done) { x.fillStyle = d[2]; x.fillRect(106, 60, 8, 60); }
    x.strokeStyle = '#e9eef4'; x.lineWidth = 5; x.beginPath(); x.moveTo(60, 110); x.lineTo(72, 228); x.lineTo(148, 228); x.lineTo(160, 110); x.stroke();
    const h = Math.min(1.08, fill) * 112; x.save(); x.beginPath(); x.moveTo(62, 112); x.lineTo(73, 226); x.lineTo(147, 226); x.lineTo(158, 112); x.clip(); x.fillStyle = d[2]; x.fillRect(55, 226 - h, 110, h); x.restore();
    x.strokeStyle = '#F2A93B'; x.setLineDash([6, 5]); x.beginPath(); x.moveTo(58, 132); x.lineTo(162, 132); x.stroke(); x.setLineDash([]); };
  const loop = () => { if (hold && !done) { fill += .011; if (fill > 1.12) finish(); } draw(); raf = requestAnimationFrame(loop); };
  const finish = () => { if (done) return; done = true; hold = false; const good = fill >= .86 && fill <= 1.04, over = fill > 1.04;
    $('#cfH').innerHTML = good ? '<b>Perfect cup.</b> It is waiting on the counter.' : over ? '<b>Spilled a little.</b> Still drinkable: it is on the counter.' : '<b>A bit short.</b> It is on the counter anyway.';
    $('#cfB').textContent = 'Done'; $('#cfB').onpointerdown = null; $('#cfB').onclick = () => close(); result(cb, { drink: d[1], color: d[2], good }); };
  const start = e => { if (e) e.preventDefault(); if (!done) hold = true; }, stop = () => { if (hold && !done) { hold = false; if (fill > .2) finish(); } };
  $('#cfB').onpointerdown = start; $('#cfB').onpointerup = $('#cfB').onpointerleave = stop;
  $$('#cfD button').forEach(b => b.onclick = () => { if (fill > 0) return; d = DRINKS[+b.dataset.k]; $$('#cfD button').forEach(o => o.classList.toggle('on', o === b)); });
  cur.key = e => { if (e.code === 'Space') { e.preventDefault(); start(); } }; cur.keyup = e => { if (e.code === 'Space') stop(); };
  cur.cleanup = () => cancelAnimationFrame(raf); loop();
}

/* ---------- Laser-cut a name tag ---------- */
function laser(cb) {
  open('Laser <b>cutter</b>', 'Cut a plywood name tag', keyLine('Type a name, then press Enter or Cut · Esc to close', 'Type a name, then tap Cut · × to close'), cb);
  $('#funB').innerHTML = `<div class="lz"><div class="lz-in"><input id="lzN" maxlength="14" placeholder="Your name" autocomplete="off"><button class="btn btn-p" id="lzGo">Cut</button></div><canvas id="lzC" width="640" height="300"></canvas><p class="pp-hint" id="lzH">3 mm plywood. The laser engraves your name, then cuts the outline. Stay with the cutter while it runs.</p></div>`;
  const cv = $('#lzC'), x = cv.getContext('2d'); let raf = 0, busy = false;
  const tag = (name, t) => { x.fillStyle = '#2b2f36'; x.fillRect(0, 0, 640, 300); x.strokeStyle = 'rgba(255,255,255,.06)'; for (let i = 0; i < 640; i += 20) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 300); x.stroke(); }
    x.fillStyle = '#d9b98c'; x.fillRect(70, 60, 500, 180); x.fillStyle = 'rgba(120,80,40,.12)'; for (let i = 0; i < 16; i++) x.fillRect(70, 66 + i * 11, 500, 2);
    x.font = '700 64px Barlow, Arial'; x.textAlign = 'center'; x.textBaseline = 'middle'; const w = Math.min(380, x.measureText(name || ' ').width);
    const eng = Math.min(1, t / .6); x.save(); x.beginPath(); x.rect(140, 70, (w + 40) * eng, 160); x.clip(); x.fillStyle = '#5a3a1e'; x.fillText(name, 330, 150, 380); x.restore();
    const ring = Math.max(0, (t - .6) / .4); x.strokeStyle = '#3b2410'; x.lineWidth = 3; x.beginPath(); x.arc(110, 150, 16, 0, Math.PI * 2 * ring); x.stroke();
    x.beginPath(); const per = 2 * (500 + 180), L = per * ring; let left = L; const seg = [[70, 60, 570, 60], [570, 60, 570, 240], [570, 240, 70, 240], [70, 240, 70, 60]]; x.moveTo(70, 60); let hx = 70, hy = 60;
    for (const s of seg) { const sl = Math.hypot(s[2] - s[0], s[3] - s[1]); if (left <= 0) break; const f = Math.min(1, left / sl); hx = s[0] + (s[2] - s[0]) * f; hy = s[1] + (s[3] - s[1]) * f; x.lineTo(hx, hy); left -= sl; } x.stroke();
    if (t > 0 && t < 1) { const lx = t < .6 ? 140 + (w + 40) * eng : hx, ly = t < .6 ? 150 + Math.sin(t * 90) * 30 : hy; const g = x.createRadialGradient(lx, ly, 0, lx, ly, 22); g.addColorStop(0, 'rgba(255,90,40,1)'); g.addColorStop(1, 'rgba(255,90,40,0)'); x.fillStyle = g; x.beginPath(); x.arc(lx, ly, 22, 0, 7); x.fill(); } };
  tag('', 0);
  const go = () => { if (busy) return; const name = ($('#lzN').value || '').trim() || 'Visitor'; busy = true; $('#lzN').disabled = true; $('#lzGo').disabled = true; $('#lzH').textContent = 'Cutting...'; const t0 = performance.now();
    const step = now => { const t = Math.min(1, (now - t0) / 4200); tag(name, t); if (t < 1) raf = requestAnimationFrame(step);
      else { $('#lzH').innerHTML = `<b>Done.</b> Your tag is on the cutter bed: collect it in the lab.`; $('#lzGo').textContent = 'Done'; $('#lzGo').disabled = false; $('#lzGo').onclick = () => close(); result(cb, name); } };
    raf = requestAnimationFrame(step); };
  $('#lzGo').onclick = go; $('#lzN').addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') go(); if (e.key === 'Escape') close(); });
  cur.cleanup = () => cancelAnimationFrame(raf); if (!TOUCH) later(() => $('#lzN') && $('#lzN').focus(), 50);
}

window.Fun = { specs, race, quiz, reflex, coffee, laser, close: () => close(), isOpen: () => !$('#fun').classList.contains('hide') };
})();

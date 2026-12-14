// Step to Victory - client entry
import { MapRenderer } from './render.js';
import * as SIM from './sim.js';
import { initEconUI, refreshPanels, provinceEconHTML, bindProvinceButtons } from './ui.js';

const $ = (s) => document.querySelector(s);
const VERSION = (window.STV_VERSION || 'dev');
const fmt = (n) => n >= 1e9 ? (n / 1e9).toFixed(2) + 'B' : n >= 1e6 ? (n / 1e6).toFixed(2) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'K' : String(Math.round(n));
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const TERRAIN_COL = { plains: [178, 196, 120], forest: [74, 128, 78], hills: [176, 150, 102], mountains: [136, 118, 104], desert: [222, 200, 140], urban: [150, 150, 160] };

function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('load ' + src)); i.src = src; }); }

const G = window.G = {
  meta: null, prov: [], countries: {}, owner: [], ctag: [], player: null, mode: 'political', speed: 0, time: Date.UTC(2019, 0, 1, 8),
  cam: { x: 1500, y: 1700, zoom: 0.3, dpr: Math.min(window.devicePixelRatio || 1, 1.5) },
};

async function boot() {
  $('#loading-text').textContent = 'Loading map…';
  const [meta, idImg, relImg] = await Promise.all([
    fetch('data/map.json').then(r => r.json()), loadImg('data/provinces.png'), loadImg('data/relief.jpg')]);
  G.meta = meta;
  for (const p of meta.provinces) G.prov[p.id] = p;
  meta.countries.forEach((c, i) => { c.idx = i + 1; G.countries[c.tag] = c; G.ctag[i + 1] = c.tag; });
  for (const p of meta.provinces) G.owner[p.id] = p.tag;
  const canvas = $('#map');
  G.r = new MapRenderer(canvas, meta, idImg, relImg);
  G.labels = $('#labels').getContext('2d');
  applyMode();
  resize(); window.addEventListener('resize', resize);
  setupInput(canvas);
  G.worker = new Worker('js/sim.worker.js');
  G.worker.onmessage = onSim;
  $('#loading').classList.add('hidden');
  showMenu();
  requestAnimationFrame(frame);
}

// ---------- map modes ----------
function applyMode() {
  const r = G.r;
  let maxD = 0; for (const p of G.meta.provinces) maxD = Math.max(maxD, Math.log10(1 + p.pop / Math.max(p.area, 1)));
  for (const p of G.meta.provinces) {
    const c = G.countries[G.owner[p.id]]; let col = c.color;
    if (G.mode === 'terrain') col = TERRAIN_COL[p.terrain];
    if (G.mode === 'population') { const v = Math.log10(1 + p.pop / Math.max(p.area, 1)) / maxD; col = [255 - 40 * v, 245 - 190 * v, 200 - 170 * v]; }
    r.setFill(p.id, col[0], col[1], col[2], c.idx);
  }
  r.uploadFill(); G.labelsDirty = true;
  document.querySelectorAll('.mapmode button').forEach(b => b.classList.toggle('on', b.dataset.mode === G.mode));
}

// ---------- camera / input ----------
function resize() {
  const c = $('#map'), l = $('#labels'), d = G.cam.dpr;
  c.width = innerWidth * d; c.height = innerHeight * d; c.style.width = innerWidth + 'px'; c.style.height = innerHeight + 'px';
  l.width = innerWidth * d; l.height = innerHeight * d; l.style.width = innerWidth + 'px'; l.style.height = innerHeight + 'px';
  G.r.dirty = true; G.labelsDirty = true;
}
const toMap = (sx, sy) => [(sx - innerWidth / 2) / G.cam.zoom + G.cam.x, (sy - innerHeight / 2) / G.cam.zoom + G.cam.y];
const toScreen = (mx, my) => [(mx - G.cam.x) * G.cam.zoom + innerWidth / 2, (my - G.cam.y) * G.cam.zoom + innerHeight / 2];
function clampCam() {
  const c = G.cam, m = G.meta;
  c.zoom = Math.min(4, Math.max(Math.max(innerWidth / m.width, innerHeight / m.height) * 0.9, c.zoom));
  c.x = Math.min(m.width, Math.max(0, c.x)); c.y = Math.min(m.height, Math.max(0, c.y));
  G.r.dirty = true; G.labelsDirty = true;
}
const keys = new Set();
function setupInput(canvas) {
  let drag = null, moved = false;
  canvas.addEventListener('mousedown', e => { drag = [e.clientX, e.clientY, G.cam.x, G.cam.y]; moved = false; });
  addEventListener('mouseup', e => {
    if (drag && !moved && e.target === canvas && e.button === 0) clickProvince(...toMap(e.clientX, e.clientY));
    drag = null;
  });
  addEventListener('mousemove', e => {
    if (drag) {
      const dx = e.clientX - drag[0], dy = e.clientY - drag[1];
      if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
      G.cam.x = drag[2] - dx / G.cam.zoom; G.cam.y = drag[3] - dy / G.cam.zoom; clampCam();
    }
    if (e.target !== canvas) { setHover(0); return; }
    const [mx, my] = toMap(e.clientX, e.clientY);
    setHover(G.r.pick(mx, my), e.clientX, e.clientY);
  });
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    const [mx, my] = toMap(e.clientX, e.clientY);
    G.cam.zoom *= Math.pow(1.0018, -e.deltaY); clampCam();
    const [nx, ny] = toMap(e.clientX, e.clientY); G.cam.x += mx - nx; G.cam.y += my - ny; clampCam();
  }, { passive: false });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT') return;
    keys.add(e.key.toLowerCase());
    if (!G.player) return;
    if (e.code === 'Space') { e.preventDefault(); setSpeed(G.speed ? 0 : (G.lastSpeed || 1)); }
    if (/^[1-5]$/.test(e.key)) setSpeed(+e.key);
    if (e.key === '+' || e.key === '=') { G.cam.zoom *= 1.2; clampCam(); }
    if (e.key === '-') { G.cam.zoom /= 1.2; clampCam(); }
    if (e.key === 'Escape') { if (G.sel) selectProvince(0); else toggleEsc(); }
    if (e.key === 'F3') { e.preventDefault(); $('#fps').classList.toggle('hidden'); }
    if (e.key.toLowerCase() === 'q') { G.mode = 'political'; applyMode(); }
    if (e.key.toLowerCase() === 't') { G.mode = 'terrain'; applyMode(); }
    if (e.key.toLowerCase() === 'p') { G.mode = 'population'; applyMode(); }
  });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
  document.querySelectorAll('.mapmode button').forEach(b => b.onclick = () => { G.mode = b.dataset.mode; applyMode(); });
}
function setHover(id, sx, sy) {
  const tip = $('#tip');
  if (!id || id === G.meta.waste) { if (G.r.hover !== -1) { G.r.hover = -1; G.r.dirty = true; } tip.classList.add('hidden'); return; }
  if (G.r.hover !== id) { G.r.hover = id; G.r.dirty = true; }
  const p = G.prov[id], c = G.countries[G.owner[id]];
  tip.innerHTML = `<b>${esc(p.name)}</b><span>${esc(c.name)}</span><span>${cap(p.terrain)} · Pop ${fmt(p.pop)}</span>`;
  tip.style.left = (sx + 16) + 'px'; tip.style.top = (sy + 14) + 'px'; tip.classList.remove('hidden');
}
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cap = (s) => s[0].toUpperCase() + s.slice(1);

function clickProvince(mx, my) {
  const id = G.r.pick(mx, my);
  if (!id || id === G.meta.waste) { selectProvince(0); return; }
  if (!G.player) { pickNation(G.owner[id]); return; }
  selectProvince(id);
}

// ---------- labels (2D overlay, redrawn only when camera changes) ----------
function computeLabelPos() {
  const acc = {};
  for (const p of G.meta.provinces) {
    const t = G.owner[p.id]; const a = acc[t] || (acc[t] = { x: 0, y: 0, w: 0, area: 0, pts: [] });
    const w = Math.max(p.area, 1); a.x += p.x * w; a.y += p.y * w; a.w += w; a.area += w; a.pts.push(p);
  }
  G.labelPos = {};
  for (const t in acc) {
    const a = acc[t]; let x = a.x / a.w, y = a.y / a.w;
    // snap to own province nearest to centroid
    let best = null, bd = 1e18; for (const p of a.pts) { const d = (p.x - x) ** 2 + (p.y - y) ** 2; if (d < bd) { bd = d; best = p; } }
    if (G.r.ids[(y | 0) * G.meta.width + (x | 0)] === 0 || G.owner[G.r.ids[(y | 0) * G.meta.width + (x | 0)]] !== t) { x = best.x; y = best.y; }
    G.labelPos[t] = { x, y, area: a.area };
  }
}
window.__dl = () => drawLabels();
function drawLabels() {
  const c = G.labels, d = G.cam.dpr, z = G.cam.zoom;
  c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, innerWidth, innerHeight);
  if (!G.labelPos) computeLabelPos();
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  // cities
  if (z > 0.55) {
    c.font = '11px Inter, Segoe UI, sans-serif';
    for (const p of G.meta.provinces) {
      if (!p.cityPop && z < 1.1) continue;
      if (p.cityPop < 250000 && z < 0.9) continue;
      const [sx, sy] = toScreen(p.cx, p.cy); if (sx < -50 || sy < -20 || sx > innerWidth + 50 || sy > innerHeight + 20) continue;
      const isCap = G.countries[p.tag].capital === p.id;
      c.fillStyle = isCap ? '#ffd35a' : '#fff'; c.strokeStyle = '#1a1a1a'; c.lineWidth = 1.2;
      c.beginPath(); c.arc(sx, sy, isCap ? 3.6 : 2.6, 0, 7); c.fill(); c.stroke();
      c.lineWidth = 3; c.strokeStyle = 'rgba(255,255,255,.85)'; c.fillStyle = '#1b1c20';
      c.textAlign = 'left'; c.strokeText(p.city, sx + 5, sy - 6); c.fillText(p.city, sx + 5, sy - 6); c.textAlign = 'center';
    }
  }
  // countries
  for (const t in G.labelPos) {
    const L = G.labelPos[t]; const size = Math.sqrt(L.area) * z * 0.075;
    if (size < 9) continue;
    const fs = Math.min(30, size);
    const [sx, sy] = toScreen(L.x, L.y); if (sx < -300 || sy < -60 || sx > innerWidth + 300 || sy > innerHeight + 60) continue;
    const alpha = z > 0.55 ? Math.max(0, 1 - (z - 0.55) / 0.45) : 1; if (alpha <= 0) continue;
    c.font = `600 ${fs | 0}px Inter, Segoe UI, sans-serif`;
    const name = G.countries[t].name.toUpperCase();
    c.globalAlpha = alpha; c.lineWidth = Math.max(2, fs / 6); c.strokeStyle = 'rgba(255,255,255,.7)'; c.fillStyle = 'rgba(20,20,26,.88)';
    c.letterSpacing = (fs / 10) + 'px';
    c.strokeText(name, sx, sy); c.fillText(name, sx, sy);
    c.globalAlpha = 1; c.letterSpacing = '0px';
  }
  G.labelsDirty = false;
}

// ---------- frame loop ----------
let fpsT = performance.now(), fpsN = 0;
function frame(now) {
  // keyboard pan
  const sp = 900 / G.cam.zoom / 60;
  if (keys.has('w') || keys.has('arrowup')) { G.cam.y -= sp; clampCam(); }
  if (keys.has('s') || keys.has('arrowdown')) { G.cam.y += sp; clampCam(); }
  if (keys.has('a') || keys.has('arrowleft')) { G.cam.x -= sp; clampCam(); }
  if (keys.has('d') || keys.has('arrowright')) { G.cam.x += sp; clampCam(); }
  try {
    if (G.r.dirty || G.forceRender) G.r.draw(G.cam);
    if (G.labelsDirty) drawLabels();
  } catch (err) { console.error(err); G.labelsDirty = false; }
  fpsN++; if (now - fpsT > 500) { $('#fps').textContent = Math.round(fpsN * 1000 / (now - fpsT)) + ' FPS'; fpsT = now; fpsN = 0; }
  requestAnimationFrame(frame);
}

// ---------- time ----------
function onSim(e) {
  const m = e.data;
  if (m.type === 'time') { G.time = m.time; drawDate(); }
  if (m.type === 'days') { G.time = m.time; drawDate(); onNewDays(m.n); }
}
function drawDate() {
  const d = new Date(G.time);
  $('#date').textContent = `${String(d.getUTCHours()).padStart(2, '0')}:00, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
function setSpeed(s) {
  if (s > 0) G.lastSpeed = s; G.speed = s; G.worker.postMessage({ type: 'speed', speed: s });
  document.querySelectorAll('#speed i').forEach((el, i) => el.classList.toggle('on', i < s));
  $('#pause').classList.toggle('paused', s === 0); $('#pause').textContent = s === 0 ? '▶' : '❚❚';
}
function onNewDays(n) {
  if (!G.S) return;
  for (let i = 0; i < n; i++) {
    SIM.dailyUpdate(G.S, G.meta);
    if (G.S.day % 5 === 0) for (const tag in G.S.countries) if (tag !== G.player && G.S.countries[tag].alive) SIM.aiEconomy(G.S, G.meta, tag);
  }
  G.S.time = G.time;
  updateTop(); refreshPanels(G);
  if (G.sel) selectProvince(G.sel, true);
}

// ---------- UI: menu / nation pick / top bar / province panel ----------
function showMenu() {
  $('#menu').classList.remove('hidden');
  $('#ver').textContent = 'v' + VERSION;
  $('#btn-load').disabled = !hasSave();
  G.cam.zoom = 0.28; G.cam.x = 1650; G.cam.y = 1850; clampCam();
}
$('#btn-new').onclick = () => { $('#menu').classList.add('hidden'); $('#pick').classList.remove('hidden'); pickNation('ESP'); };
$('#btn-quit').onclick = () => { try { window.pywebview?.api?.quit(); } catch (e) { } window.close(); };
$('#btn-back').onclick = () => { $('#pick').classList.add('hidden'); showMenu(); };
function pickNation(tag) {
  const c = G.countries[tag]; if (!c) return;
  G.pickTag = tag;
  const cap = G.prov[c.capital];
  $('#pick-name').textContent = c.name;
  $('#pick-flag').style.background = `rgb(${c.color})`;
  $('#pick-stats').innerHTML = `<div><span>Capital</span><b>${esc(cap.city)}</b></div><div><span>Population</span><b>${fmt(c.pop)}</b></div><div><span>Provinces</span><b>${c.provinces}</b></div>`;
  G.r.sel = c.capital; G.r.dirty = true;
}
$('#btn-play').onclick = () => {
  G.player = G.pickTag; $('#pick').classList.add('hidden'); $('#hud').classList.remove('hidden');
  G.S = SIM.newGame(G.meta, G.player, $('#difficulty').value); G.S.time = G.time;
  initEconUI(G);
  const cap = G.prov[G.countries[G.player].capital]; G.cam.x = cap.x; G.cam.y = cap.y; G.cam.zoom = 0.75; clampCam();
  G.r.sel = -1; G.r.dirty = true; updateTop(); drawDate(); setSpeed(0);
};
function updateTop() {
  const c = G.countries[G.player]; if (!c || !G.S) return; const C = G.S.countries[G.player];
  $('#top-flag').style.background = `rgb(${c.color})`; $('#top-name').textContent = c.name;
  const bal = C.last ? C.last.balance : 0;
  $('#r-money').innerHTML = (C.treasury < 0 ? '<em class="neg">-$' + fmt(-C.treasury) + '</em>' : '$' + fmt(C.treasury)) + ` <small class="${bal >= 0 ? 'pos' : 'neg'}">${bal >= 0 ? '+' : '-'}${fmt(Math.abs(bal))}</small>`;
  $('#r-man').textContent = fmt(C.manpower); $('#r-pp').textContent = Math.floor(C.pp); $('#r-rp').textContent = fmt(C.rp);
  $('#r-stab').textContent = Math.round(C.stability) + '%'; $('#r-mp').textContent = Math.floor(C.mp);
}
G.updateTop = updateTop; G.fmt = fmt; G.esc = esc;
function selectProvince(id, refresh) {
  if (refresh && $('#prov').classList.contains('hidden')) return;
  G.sel = id; G.r.sel = id || -1; G.r.dirty = true;
  const pnl = $('#prov');
  if (!id) { pnl.classList.add('hidden'); return; }
  const p = G.prov[id], c = G.countries[G.owner[id]];
  $('#prov-title').textContent = p.name; $('#prov-owner').textContent = c.name; $('#prov-flag').style.background = `rgb(${c.color})`;
  $('#prov-body').innerHTML = [['City', p.city], ['Population', fmt(G.S ? G.S.provinces[id].pop : p.pop)], ['Area', fmt(p.area) + ' km²'], ['Terrain', cap(p.terrain)], ['Coastal', p.coastal ? 'Yes' : 'No'], ['Neighbours', p.adj.length], ['Capital', G.countries[p.tag].capital === id ? 'Yes' : 'No']]
    .map(([k, v]) => `<div><span>${k}</span><b>${esc(v)}</b></div>`).join('') + (G.S ? provinceEconHTML(G, id) : '');
  if (G.S) bindProvinceButtons(G, id, () => selectProvince(id));
  pnl.classList.remove('hidden');
}
$('#prov-close').onclick = () => selectProvince(0);
$('#pause').onclick = () => setSpeed(G.speed ? 0 : (G.lastSpeed || 1));
document.querySelectorAll('#speed i').forEach((el, i) => el.onclick = () => setSpeed(i + 1));
function toggleEsc() { $('#escmenu').classList.toggle('hidden'); if (!$('#escmenu').classList.contains('hidden')) setSpeed(0); }
$('#esc-resume').onclick = () => toggleEsc();
$('#esc-menu').onclick = () => location.reload();
$('#esc-save').onclick = () => { saveGame(); $('#esc-save').textContent = 'Saved ✓'; setTimeout(() => $('#esc-save').textContent = 'Save Game', 1500); };
function saveGame() {
  try { G.S.time = G.time; localStorage.setItem('stv_save', JSON.stringify(G.S)); localStorage.setItem('stv_save_info', JSON.stringify({ tag: G.player, time: G.time })); } catch (e) { alert('Could not save: ' + e.message); }
}
function hasSave() { try { return !!localStorage.getItem('stv_save'); } catch (e) { return false; } }
$('#btn-load').onclick = () => {
  let S; try { S = JSON.parse(localStorage.getItem('stv_save')); } catch (e) { return; }
  if (!S) return;
  G.S = S; G.player = S.player; G.time = S.time;
  for (const id in S.provinces) G.owner[id] = S.provinces[id].owner;
  G.worker.postMessage({ type: 'setTime', time: S.time });
  $('#menu').classList.add('hidden'); $('#hud').classList.remove('hidden');
  const cap = G.prov[G.countries[G.player].capital]; G.cam.x = cap.x; G.cam.y = cap.y; G.cam.zoom = 0.75; clampCam();
  applyMode(); initEconUI(G); updateTop(); drawDate(); setSpeed(0);
};
setInterval(() => { if (G.S && G.speed > 0) saveGame(); }, 120000);

window.stvUpdateReady = (tag) => {
  const b = $('#update'); b.querySelector('span').textContent = `Update ${tag} downloaded.`; b.classList.remove('hidden');
};
$('#update-btn').onclick = () => { try { window.pywebview.api.restart(); } catch (e) { location.reload(); } };
$('#update-later').onclick = () => $('#update').classList.add('hidden');
boot().catch(err => { $('#loading-text').textContent = 'Error: ' + err.message; console.error(err); });

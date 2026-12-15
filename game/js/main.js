// Step to Victory - client entry
import { MapRenderer } from './render.js';
import * as SIM from './sim.js';
import { DEFAULT_IDEOLOGY } from './data.js';
import { initEconUI, refreshPanels, provinceEconHTML, bindProvinceButtons } from './ui.js';
import * as MIL from './military.js';
import * as AI from './ai.js';
import { initPolitics } from './politics.js';
import { initPolUI, refreshPol } from './ui-pol.js';
import { eventText, applyEvent } from './events.js';
import { MISSIONS, initMissions, checkMissions, rewardText } from './missions.js';
import { peaceClick, initMilUI, refreshMil, drawUnits, milLeftClick, milRightClick, boxSelect, openDiplomacy, counterAt } from './ui-mil.js';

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
const SETTINGS = Object.assign({ scale: 1, autosave: true, showAI: false, fps: false }, (() => { try { return JSON.parse(localStorage.getItem('stv_settings') || '{}'); } catch (e) { return {}; } })());
G.settings = SETTINGS;
function applySettings() {
  G.cam.dpr = Math.min(window.devicePixelRatio || 1, 1.5) * SETTINGS.scale;
  document.querySelector('#fps').classList.toggle('hidden', !SETTINGS.fps);
  if (G.S) G.S.showAI = SETTINGS.showAI;
  try { localStorage.setItem('stv_settings', JSON.stringify(SETTINGS)); } catch (e) { }
  if (G.r) resize();
}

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
  applySettings();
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
    const ctl = G.S ? G.S.provinces[p.id].controller : p.tag;
    if (G.S && ctl !== G.owner[p.id] && G.mode === 'political') { const cc = G.countries[ctl].color; r.setCtrl(p.id, cc[0], cc[1], cc[2], true); } else r.setCtrl(p.id, 0, 0, 0, false);
    if (G.mode === 'terrain') col = TERRAIN_COL[p.terrain];
    if (G.mode === 'population') { const v = Math.log10(1 + p.pop / Math.max(p.area, 1)) / maxD; col = [255 - 40 * v, 245 - 190 * v, 200 - 170 * v]; }
    if (G.mode === 'diplomacy' && G.S) {
      const o = G.owner[p.id], S = G.S, me = G.player;
      if (o === me) col = [90, 180, 90];
      else if (MIL.atWar(S, me, o)) col = [210, 70, 60];
      else if (S.countries[o].overlord === me) col = [150, 210, 140];
      else if (MIL.allies(S, me).has(o)) col = [90, 140, 210];
      else if (S.justify.some(j => j.tag === o && j.target === me)) col = [235, 150, 60];
      else col = [170, 168, 160];
    }
    if (G.mode === 'resources' && G.S) { const d = G.S.provinces[p.id].deposits; const k = Object.keys(d); const RC = { Oil: [40, 40, 40], Iron: [150, 90, 70], Copper: [200, 120, 60], Gold: [230, 200, 60], Aluminum: [190, 190, 200], Chromium: [120, 160, 170], Titanium: [110, 110, 160], Tungsten: [90, 120, 90], Phosphate: [200, 170, 120], Diamond: [140, 220, 230], Uranium: [120, 200, 80] };
      col = k.length ? RC[k.sort((a, b) => d[b] - d[a])[0]] || [200, 200, 200] : [215, 212, 205]; }
    r.setFill(p.id, col[0], col[1], col[2], c.idx);
  }
  r.uploadFill(); G.labelsDirty = true;
  G.labelPos = null;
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
  let box = null;
  canvas.addEventListener('mousedown', e => {
    if (e.button === 2) { if (G.S) { const id = G.r.pick(...toMap(e.clientX, e.clientY)); if (id && id !== G.meta.waste) milRightClick(G, id); } return; }
    if (e.button !== 0) return;
    if (e.shiftKey && G.S) { box = [e.clientX, e.clientY, e.clientX, e.clientY]; return; }
    drag = [e.clientX, e.clientY, G.cam.x, G.cam.y]; moved = false;
  });
  addEventListener('mouseup', e => {
    if (box) { boxSelect(G, ...box); box = null; $('#selbox').classList.add('hidden'); return; }
    if (drag && !moved && e.target === canvas && e.button === 0) {
      if (!(G.S && milLeftClick(G, e.clientX, e.clientY, e.shiftKey))) clickProvince(...toMap(e.clientX, e.clientY));
    }
    drag = null;
  });
  addEventListener('mousemove', e => { if (!box) return; box[2] = e.clientX; box[3] = e.clientY; const b = $('#selbox'); b.classList.remove('hidden'); b.style.left = Math.min(box[0], box[2]) + 'px'; b.style.top = Math.min(box[1], box[3]) + 'px'; b.style.width = Math.abs(box[2] - box[0]) + 'px'; b.style.height = Math.abs(box[3] - box[1]) + 'px'; });
  addEventListener('mousemove', e => {
    if (drag) {
      const dx = e.clientX - drag[0], dy = e.clientY - drag[1];
      if (Math.abs(dx) + Math.abs(dy) > 4) moved = true;
      G.cam.x = drag[2] - dx / G.cam.zoom; G.cam.y = drag[3] - dy / G.cam.zoom; clampCam();
    }
    if (e.target !== canvas) { setHover(0); return; }
    if (G.S) { const c = counterAt(G, e.clientX, e.clientY); if (c) { unitTip(c, e.clientX, e.clientY); return; } }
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
    if (e.key.toLowerCase() === 'o') { G.mode = 'diplomacy'; applyMode(); }
    if (e.key.toLowerCase() === 'i') { G.mode = 'resources'; applyMode(); }
  });
  addEventListener('keyup', e => keys.delete(e.key.toLowerCase()));
  document.querySelectorAll('.mapmode button').forEach(b => b.onclick = () => { G.mode = b.dataset.mode; applyMode(); });
}
function setHover(id, sx, sy) {
  const tip = $('#tip');
  if (id >= 60000 && id < 65535 && G.S) { if (G.r.hover !== id) { G.r.hover = id; G.r.dirty = true; } const z = G.S.seaMap[id]; tip.innerHTML = `<b>${esc(z?.name || 'Sea')}</b><span>Sea zone</span>`; tip.style.left = (sx + 16) + 'px'; tip.style.top = (sy + 14) + 'px'; tip.classList.remove('hidden'); return; }
  if (!id || id === G.meta.waste || id >= 60000) { if (G.r.hover !== -1) { G.r.hover = -1; G.r.dirty = true; } tip.classList.add('hidden'); return; }
  if (G.r.hover !== id) { G.r.hover = id; G.r.dirty = true; }
  const p = G.prov[id], c = G.countries[G.owner[id]];
  let extra = '';
  if (G.S) { const P = G.S.provinces[id]; if (P.controller !== P.owner) extra += `<span class="neg">Occupied by ${esc(G.countries[P.controller].name)}</span>`; const dep = Object.keys(P.deposits); if (dep.length) extra += `<span>Resources: ${dep.join(', ')}</span>`; const b = G.S.battles[id]; if (b) extra += `<span class="neg">⚔ Battle in progress${b.river ? ' (river crossing)' : ''}${b.amph ? ' (naval landing)' : ''}</span>`; }
  if (p.riv && p.riv.length) extra += `<span>River borders: ${p.riv.map(r => esc(G.prov[r].name)).slice(0, 3).join(', ')}</span>`;
  tip.innerHTML = `<b>${esc(p.name)}</b><span>${esc(c.name)}</span><span>${cap(p.terrain)} · Pop ${fmt(G.S ? G.S.provinces[id].pop : p.pop)}</span>${extra}`;
  tip.style.left = (sx + 16) + 'px'; tip.style.top = (sy + 14) + 'px'; tip.classList.remove('hidden');
}
function unitTip(c, sx, sy) {
  const S = G.S, tip = $('#tip');
  let h = `<b>${esc(G.countries[c.tag].name)}</b>`;
  if (c.fleet) { const f = S.fleets[c.ids[0]]; if (f) h += `<span>${Object.entries(f.ships).filter(([k, n]) => n).map(([k, n]) => n + ' ' + MIL.SHIPS[k].name + (n > 1 ? 's' : '')).join(', ')}</span><span>${esc(S.seaMap[f.at]?.name || '')}</span>`; }
  else for (const id of c.ids.slice(0, 10)) { const u = S.units[id]; if (!u) continue; h += `<span>${MIL.UNITS[u.type].icon} ${MIL.UNITS[u.type].name} · Str ${Math.round(u.str * 100)}% · Org ${Math.round(u.org * 100)}% · ${MIL.rank(u.xp).name}${u.battle ? ' · in battle' : u.siege ? ' · occupying' : u.path.length ? ' · moving' : ''}</span>`; }
  if (c.ids.length > 10) h += `<span>+${c.ids.length - 10} more</span>`;
  if (c.tag === G.player) h += `<span class="hint">Click to select · right-click a province to move</span>`;
  tip.innerHTML = h; tip.style.left = (sx + 16) + 'px'; tip.style.top = (sy + 14) + 'px'; tip.classList.remove('hidden');
}
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const cap = (s) => s[0].toUpperCase() + s.slice(1);

function clickProvince(mx, my) {
  const id = G.r.pick(mx, my);
  if (!id || id === G.meta.waste || id >= 60000) { selectProvince(0); return; }
  if (!G.player) { pickNation(G.owner[id]); return; }
  if (peaceClick(G, id)) return;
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
  if (G.S) drawUnits(G, c, toScreen);
  G.labelsDirty = false;
}

// ---------- frame loop ----------
let fpsT = performance.now(), fpsN = 0;
function frame(now) {
  if (G.S && G.speed > 0 && G.lastFrameT) MIL.landingTick(G.S, Math.min(200, now - G.lastFrameT)); G.lastFrameT = now;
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
  if (m.type === 'tick') { onHours(m.hours, m.from); G.time = m.time; drawDate(); G.worker.postMessage({ type: 'done' }); }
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
function onHours(h, from) {
  if (!G.S) return;
  const S = G.S; let newDay = false;
  for (let i = 0; i < h; i++) {
    const t = from + (i + 1) * 3600e3; S.time = t;
    MIL.hourly(S, G.log);
    if (new Date(t).getUTCHours() === 0) {
      newDay = true;
      SIM.dailyUpdate(S, G.meta);
      for (const tag in S.countries) { const u = MIL.upkeep(S, tag); S.countries[tag].armyUpkeep = u.money; S.countries[tag].armyOil = u.oil; }
      MIL.daily(S, G.log);
      AI.aiDaily(S, S.day, G.log);
      if (S.day % 5 === 0) factoryWarn(S);
      if (S.day % 30 === 0) { const bad = SIM.economyTips(S, G.player).find(t => t.bad); if (bad && bad.t !== G.lastTip) G.log('💡 ' + bad.t, 'x'); G.lastTip = bad?.t; }
      for (const m of checkMissions(S, G.player)) { G.log(`🏆 Objective complete: ${m.name} (+${rewardText(m.reward)})`); G.objDirty = true; }
      if (S.day % 30 === 0) S.log = S.log.slice(-60);
    }
  }
  if (S.ownerDirty || newDay) { S.ownerDirty = false; refreshOwners(); }
  const myWars = S.wars.filter(w => w.att.includes(G.player) || w.def.includes(G.player)).map(w => w.id).join(',');
  if (myWars !== G.lastWars) { const newOnes = myWars.split(',').filter(x => x && !(G.lastWars || '').split(',').includes(x)); G.lastWars = myWars;
    if (newOnes.length) { const w = S.wars.find(x => x.id == newOnes[0]); if (w && w.def.includes(G.player) && w.att[0] !== G.player) { setSpeed(0); G.log(`⚠ ${G.countries[w.att[0]].name} declared war on you! Game paused — assign your divisions to a front (Military).`, w.att[0]); } } }
  G.labelsDirty = true;
  if (newDay && S.pendingEvents?.length && $('#event').classList.contains('hidden')) showEvent();
  if (newDay) { updateTop(); refreshPanels(G); refreshMil(G); refreshPol(G); if (G.sel) selectProvince(G.sel, true); checkPlayerAlive(); }
}
function showEvent() {
  const ev = G.S.pendingEvents[0]; if (!ev) return; const t = eventText(G.S, G, ev);
  G.wasSpeed = G.speed; setSpeed(0);
  $('#event-title').textContent = t.title; $('#event-text').textContent = t.text;
  $('#event-opts').innerHTML = t.options.map((o, i) => `<button class="big ${i ? '' : 'primary'}" data-opt="${i}">${esc(o)}</button>`).join('');
  $('#event').classList.remove('hidden');
  document.querySelectorAll('#event-opts [data-opt]').forEach(b => b.onclick = () => { applyEvent(G.S, G.player, ev, +b.dataset.opt); G.S.pendingEvents.shift(); $('#event').classList.add('hidden'); updateTop(); if (G.S.pendingEvents.length) showEvent(); else if (G.wasSpeed) setSpeed(G.wasSpeed); });
}
function refreshOwners() {
  if (!G.S) return; let changed = false;
  for (const id in G.S.provinces) { const o = G.S.provinces[id].owner; if (G.owner[id] !== o) { G.owner[id] = o; changed = true; } }
  if (G.peaceDraft && G.previewPeace) return G.previewPeace(G);
  applyMode(); updateTop(); refreshMil(G);
}
G.refreshOwners = refreshOwners; G.applyMode = () => applyMode();
function checkPlayerAlive() {
  if (!G.S || G.gameOver) return; const C = G.S.countries[G.player];
  const total = Object.values(G.S.provinces).length, mine = Object.values(G.S.provinces).filter(p => p.owner === G.player).length;
  if (!C.alive || mine === 0) { G.gameOver = true; setSpeed(0); showEnd(false); }
  else if (mine / total >= 0.6 && !G.wonShown) { G.wonShown = true; setSpeed(0); showEnd(true); }
}
function showEnd(won) {
  const C = G.S.countries[G.player]; const d = new Date(G.time);
  $('#end-title').textContent = won ? 'VICTORY' : 'DEFEAT';
  $('#end-text').textContent = won ? `${G.countries[G.player].name} controls most of Europe and the Mediterranean (${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}). You can keep playing.` : `${G.countries[G.player].name} has fallen (${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}).`;
  $('#end-cont').classList.toggle('hidden', !won); $('#end').classList.remove('hidden');
}
G.log = (msg, tag) => {
  if (G.S) G.S.log.push({ t: G.S.time, msg });
  const el = document.createElement('div'); el.className = 'toast' + (tag && tag !== G.player ? ' warn' : ''); el.textContent = msg;
  $('#toasts').prepend(el); setTimeout(() => el.classList.add('out'), 6000); setTimeout(() => el.remove(), 6800);
  while ($('#toasts').children.length > 6) $('#toasts').lastChild.remove();
};

// ---------- UI: menu / nation pick / top bar / province panel ----------
function showMenu() {
  $('#menu').classList.remove('hidden');
  $('#ver').textContent = 'v' + VERSION;
  $('#btn-load').disabled = !hasSave();
  G.cam.zoom = Math.max(innerWidth / G.meta.width, innerHeight / G.meta.height) * 1.04; G.cam.x = G.meta.width / 2; G.cam.y = 1850; clampCam();
}
$('#btn-new').onclick = () => {
  $('#menu').classList.add('hidden'); $('#pick').classList.remove('hidden');
  const l = $('#pick-list'); if (!l.options.length) { l.innerHTML = Object.values(G.countries).sort((a, b) => a.name.localeCompare(b.name)).map(c => `<option value="${c.tag}">${esc(c.name)}</option>`).join(''); l.onchange = () => { pickNation(l.value); const cp = G.prov[G.countries[l.value].capital]; G.cam.x = cp.x; G.cam.y = cp.y; clampCam(); }; }
  pickNation('ESP');
};
$('#btn-quit').onclick = () => { try { window.pywebview?.api?.quit(); } catch (e) { } window.close(); };
$('#btn-back').onclick = () => { $('#pick').classList.add('hidden'); showMenu(); };
function pickNation(tag) {
  const c = G.countries[tag]; if (!c) return;
  G.pickTag = tag; if ($('#pick-list').value !== tag) $('#pick-list').value = tag;
  const cap = G.prov[c.capital];
  $('#pick-name').textContent = c.name;
  $('#pick-flag').style.background = `rgb(${c.color})`;
  $('#pick-stats').innerHTML = `<div><span>Capital</span><b>${esc(cap.city)}</b></div><div><span>Population</span><b>${fmt(c.pop)}</b></div><div><span>Provinces</span><b>${c.provinces}</b></div><div><span>Ideology</span><b>${DEFAULT_IDEOLOGY}</b></div><div><span>Challenge</span><b style="color:${c.pop > 40e6 ? '#8c8' : c.pop > 8e6 ? '#db6' : '#e77'}">${c.pop > 40e6 ? 'Great Power' : c.pop > 8e6 ? 'Regional Power' : 'Minor Nation (hard)'}</b></div>`;
  G.r.sel = c.capital; G.r.dirty = true;
}
$('#btn-play').onclick = () => {
  G.player = G.pickTag; $('#pick').classList.add('hidden'); $('#hud').classList.remove('hidden');
  G.S = SIM.newGame(G.meta, G.player, $('#difficulty').value); G.S.time = G.time; G.S.showAI = SETTINGS.showAI;
  MIL.initMilitary(G.S, G.meta); AI.initAI(G.S); G.S.peaceOffers = []; initPolitics(G.S, Math.random); G.S.logFn = G.log; initMissions(G.S, G.player); G.S.realTime = true;
  for (const tag in G.S.countries) { const u = MIL.upkeep(G.S, tag); G.S.countries[tag].armyUpkeep = u.money; G.S.countries[tag].armyOil = u.oil; const r = SIM.computeTick(G.S, G.meta, tag, true); G.S.countries[tag].last = { ...r, stock: undefined, mods: undefined, ppGain: 1.8 }; }
  for (const tag in G.S.countries) { const u = MIL.upkeep(G.S, tag); G.S.countries[tag].armyUpkeep = u.money; G.S.countries[tag].armyOil = u.oil; }
  initEconUI(G); initMilUI(G); initPolUI(G); G.labelsDirty = true;
  const cap = G.prov[G.countries[G.player].capital]; G.cam.x = cap.x; G.cam.y = cap.y; G.cam.zoom = 0.75; clampCam();
  G.r.sel = -1; G.r.dirty = true; updateTop(); drawDate(); setSpeed(0);
  try { if (!localStorage.getItem('stv_help_seen')) $('#help').classList.remove('hidden'); } catch (e) { $('#help').classList.remove('hidden'); }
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
  $('#prov-title').textContent = p.name; $('#prov-owner').textContent = c.name + (G.S && G.S.provinces[id].controller !== G.owner[id] ? ' · occupied by ' + G.countries[G.S.provinces[id].controller].name : ''); $('#prov-flag').style.background = `rgb(${c.color})`;
  $('#prov-body').innerHTML = [['City', p.city], ['Population', fmt(G.S ? G.S.provinces[id].pop : p.pop)], ['Area', fmt(p.area) + ' km²'], ['Terrain', cap(p.terrain)], ['Coastal', p.coastal ? 'Yes' : 'No'], ['Neighbours', p.adj.length], ['Capital', G.countries[p.tag].capital === id ? 'Yes' : 'No']]
    .map(([k, v]) => `<div><span>${k}</span><b>${esc(v)}</b></div>`).join('') + (G.S ? provinceEconHTML(G, id) : '');
  if (G.S && G.owner[id] !== G.player) { $('#prov-body').insertAdjacentHTML('beforeend', `<div class="builds"><button class="bb" id="prov-diplo">Diplomacy with ${esc(c.name)}</button></div>`); $('#prov-diplo').onclick = () => openDiplomacy(G, G.owner[id]); }
  if (G.S) bindProvinceButtons(G, id, () => selectProvince(id));
  pnl.classList.remove('hidden');
}
$('#prov-close').onclick = () => selectProvince(0);
$('#pause').onclick = () => setSpeed(G.speed ? 0 : (G.lastSpeed || 1));
document.querySelectorAll('#speed i').forEach((el, i) => el.onclick = () => setSpeed(i + 1));
function toggleEsc() { $('#escmenu').classList.toggle('hidden'); if (!$('#escmenu').classList.contains('hidden')) setSpeed(0); }
$('#esc-resume').onclick = () => toggleEsc();
$('#end-menu').onclick = () => location.reload();
$('#end-cont').onclick = () => $('#end').classList.add('hidden');
const showHelp = () => $('#help').classList.remove('hidden');
$('#help-close').onclick = () => { $('#help').classList.add('hidden'); try { localStorage.setItem('stv_help_seen', '1'); } catch (e) { } if (G.S && G.S.day < 5 && !(G.S.missions?.done.length)) toggleObj(true); };
$('#esc-help').onclick = () => { toggleEsc(); showHelp(); };
addEventListener('keydown', e => { if (e.key === 'F1') { e.preventDefault(); showHelp(); } });
$('#esc-menu').onclick = () => location.reload();
$('#esc-save').onclick = () => { saveGame(); $('#esc-save').textContent = 'Saved ✓'; setTimeout(() => $('#esc-save').textContent = 'Save Game', 1500); };
function saveGame() {
  try { G.S.time = G.time; localStorage.setItem('stv_save', JSON.stringify(G.S, (k, v) => (k === 'logFn' || k === '_byProv' || k === 'airCache' || k === 'aaCache' || k === '_mods' || k === 'milMods') ? undefined : v)); localStorage.setItem('stv_save_info', JSON.stringify({ tag: G.player, time: G.time })); } catch (e) { alert('Could not save: ' + e.message); }
}
function hasSave() { try { return !!localStorage.getItem('stv_save'); } catch (e) { return false; } }
$('#btn-load').onclick = () => {
  let S; try { S = JSON.parse(localStorage.getItem('stv_save')); } catch (e) { return; }
  if (!S) return;
  G.S = S; G.player = S.player; G.time = S.time; MIL.attachMeta(S, G.meta); S.peaceOffers = S.peaceOffers || []; S.logFn = G.log; S.realTime = true; S.alliances = {}; /* alliances removed from the game */ if (!S.countries[S.player].laws) initPolitics(S, Math.random);
  for (const id in S.provinces) G.owner[id] = S.provinces[id].owner;
  G.worker.postMessage({ type: 'setTime', time: S.time });
  $('#menu').classList.add('hidden'); $('#hud').classList.remove('hidden');
  const cap = G.prov[G.countries[G.player].capital]; G.cam.x = cap.x; G.cam.y = cap.y; G.cam.zoom = 0.75; clampCam();
  applyMode(); initEconUI(G); initMilUI(G); initPolUI(G); updateTop(); drawDate(); setSpeed(0);
};
setInterval(() => { if (G.S && G.speed > 0 && SETTINGS.autosave) saveGame(); }, 120000);
function openSettings() {
  $('#set-scale').value = String(SETTINGS.scale); $('#set-autosave').checked = SETTINGS.autosave; $('#set-showai').checked = SETTINGS.showAI; $('#set-fps').checked = SETTINGS.fps;
  $('#settings').classList.remove('hidden');
}
$('#btn-settings').onclick = openSettings;
$('#esc-settings').onclick = () => { toggleEsc(); openSettings(); };
$('#set-close').onclick = () => {
  SETTINGS.scale = +$('#set-scale').value; SETTINGS.autosave = $('#set-autosave').checked; SETTINGS.showAI = $('#set-showai').checked; SETTINGS.fps = $('#set-fps').checked;
  applySettings(); $('#settings').classList.add('hidden');
};

window.stvUpdateReady = (tag) => {
  const b = $('#update'); b.querySelector('span').textContent = `Update ${tag} downloaded.`; b.classList.remove('hidden');
};
$('#update-btn').onclick = () => { try { window.pywebview.api.restart(); } catch (e) { location.reload(); } };
$('#update-later').onclick = () => $('#update').classList.add('hidden');
boot().catch(err => { $('#loading-text').textContent = 'Error: ' + err.message; console.error(err); });

// ---- objectives panel ----
function renderObj() {
  if (!G.S) return; const M = G.S.missions || { done: [] };
  const list = [...MISSIONS].sort((a, b) => M.done.includes(a.id) - M.done.includes(b.id));
  $('#obj-body').innerHTML = `<div class="mis" style="color:#aab;font-size:12px">${M.done.length}/${MISSIONS.length} completed</div>` + list.map(m => `<div class="mis${M.done.includes(m.id) ? ' done' : ''}"><b>${m.name}</b><span>${m.desc}</span><i>Reward: ${rewardText(m.reward)}</i></div>`).join('');
}
function toggleObj(force) { const el = $('#obj'); const show = force ?? el.classList.contains('hidden'); el.classList.toggle('hidden', !show); $('#obj-btn').classList.toggle('on', show); if (show) renderObj(); }
$('#obj-btn').onclick = () => toggleObj(); $('#obj-close').onclick = () => toggleObj(false);
addEventListener('keydown', e => { if (G.S && e.key.toLowerCase() === 'j' && e.target.tagName !== 'INPUT' && !e.ctrlKey) toggleObj(); });
setInterval(() => { if (G.objDirty && !$('#obj').classList.contains('hidden')) { G.objDirty = false; renderObj(); } }, 1000);

// warn once when a factory type runs short of inputs
function factoryWarn(S) {
  const L = S.countries[G.player].last; if (!L?.factoryStatus) return;
  const tot = {}; for (const f of Object.values(L.factoryStatus)) for (const [r, a] of Object.entries(f.missing || {})) if (a > 0.05) tot[r] = (tot[r] || 0) + a;
  const key = Object.keys(tot).sort().join(',');
  if (key && key !== G.lastFactoryWarn) G.log(`⚠ Factory Supply: missing ${Object.entries(tot).map(([r, a]) => (Math.round(a * 10) / 10) + ' ' + r).join(', ')} per 5 days (Economy → Factory Supply)`, 'x');
  G.lastFactoryWarn = key;
}

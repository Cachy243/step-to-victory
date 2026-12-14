// Step to Victory - military & diplomacy UI, unit counters on the map
import * as MIL from './military.js';
import { DOCTRINES, canDoctrine, adoptDoctrine, resetDoctrines, docCost, docState } from './doctrines.js';
import { modText } from './ui-pol.js';
import { drawModel } from './models.js';
import { power, PERSONALITIES } from './ai.js';
import { ownedProvinces, countryPop } from './sim.js';

const $ = (s) => document.querySelector(s);
export const sel = new Set(); export const fsel = new Set();
let open = null, pickObjective = null;

export function initMilUI(G) {
  if (G._milUI) return; G._milUI = true;
  document.querySelectorAll('#dock [data-mil]').forEach(b => b.onclick = () => toggle(G, b.dataset.mil));
  $('#mwin-close').onclick = () => toggle(G, null);
  addEventListener('keydown', e => {
    if (!G.S || e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    const k = e.key.toLowerCase();
    if (k === 'm') toggle(G, 'military'); if (k === 'g') toggle(G, 'diplomacy');
    if (k === 'escape' && (sel.size || fsel.size)) { sel.clear(); fsel.clear(); G.labelsDirty = true; }
    if (k === 'v' && sel.size) splitSelection(G);
    if (k === 'f' && sel.size) toggle(G, 'military', true);
  });
}
function toggle(G, name, force) {
  if (document.querySelector('#mwin').classList.contains('hidden')) open = null;
  open = force ? name : (open === name ? null : name);
  document.querySelectorAll('#dock [data-mil]').forEach(b => b.classList.toggle('on', b.dataset.mil === open));
  $('#mwin').classList.toggle('hidden', !open); if (open) for (const o of ['#win', '#mwin', '#pwin', '#obj']) if (o !== '#mwin') { document.querySelector(o)?.classList.add('hidden'); } if (open) document.querySelectorAll('#dock button').forEach(b => { if (!b.matches('[data-mil]')) b.classList.remove('on'); });
  refreshMil(G);
}
export function openDiplomacy(G, tag) { G.diploTarget = tag; toggle(G, 'diplomacy', true); }

export function refreshMil(G) {
  if ($('#mwin').classList.contains('hidden')) open = null;
  if (!open || !G.S) return;
  const ae = document.activeElement; if (ae && ae.closest && ae.closest('#mwin') && (ae.tagName === 'SELECT' || ae.tagName === 'INPUT')) return;
  const body = $('#mwin-body'); const sc = body.scrollTop;
  if (open === 'military') { $('#mwin-title').textContent = 'Military'; body.innerHTML = militaryHTML(G); bindMilitary(G); }
  if (open === 'diplomacy') { $('#mwin-title').textContent = G.peaceDraft ? 'Force Peace' : 'Diplomacy'; if (G.peaceDraft && !G.S.wars.some(w => w.id === G.peaceDraft.war)) endPeaceDraft(G); if (G.peaceDraft) { body.innerHTML = peaceHTML(G); bindPeace(G); } else { body.innerHTML = diplomacyHTML(G); bindDiplomacy(G); } }
  body.scrollTop = sc;
}
const money = (G, n) => (n < 0 ? '-$' : '$') + G.fmt(Math.abs(n));
const cname = (G, t) => G.countries[t]?.name || t;

function militaryHTML(G) {
  const S = G.S, tag = G.player, C = S.countries[tag];
  const mine = Object.values(S.units).filter(u => u.tag === tag);
  const prov = G.sel && S.provinces[G.sel]?.controller === tag ? G.sel : S.capitals[tag];
  let h = `<div class="note">Recruit in: <b>${G.esc(G.prov[prov].name)}</b> (select one of your provinces to change). Manpower: <b>${G.fmt(C.manpower)}</b> · Fuel ${Math.round((C.fuel ?? 1) * 100)}% · Readiness ${Math.round((C.readiness ?? 1) * 100)}%</div><div class="builds">`;
  for (const [k, U] of Object.entries(MIL.UNITS)) { const c = MIL.recruitCost(S, tag, k, false); h += `<button class="bb" data-rec="${k}" title="${G.esc(`${U.men.toLocaleString()} ${k === 'tank' ? 'tanks' : k === 'artillery' || k === 'antiair' ? 'guns' : 'men'} · ${c.manpower.toLocaleString()} manpower · ${c.days} days · upkeep ${money(G, U.upkeep)}/5d${Object.keys(c.res).length ? ' · ' + Object.entries(c.res).map(([r, a]) => a + ' ' + r).join(', ') : ''}`)}">${U.icon} ${U.name}<small>${money(G, c.money)}</small></button>`; }
  for (const [k, A] of Object.entries(MIL.AIR)) { const c = MIL.recruitCost(S, tag, k, true, 5); h += `<button class="bb" data-air="${k}" title="${G.esc(`5 aircraft · needs an Airport · ${c.days} days · ${Object.entries(c.res).map(([r, a]) => a + ' ' + r).join(', ')}`)}">✈ 5 ${A.name}s<small>${money(G, c.money)}</small></button>`; }
  h += `</div><h4>Navy</h4><div class="builds">`;
  for (const [k, Sh] of Object.entries(MIL.SHIPS)) h += `<button class="bb" data-ship="${k}" title="${G.esc(`${Sh.manpower.toLocaleString()} manpower · ${Sh.days} days · upkeep ${money(G, Sh.upkeep)} + ${Sh.oil} Oil /5d${Sh.shipyard ? ' · needs a Shipyard' : ''}${Object.keys(Sh.res).length ? ' · ' + Object.entries(Sh.res).map(([r, a]) => a + ' ' + r).join(', ') : ''}`)}">⚓ ${Sh.name}<small>${money(G, Sh.cost)}</small></button>`;
  h += `</div>`;
  const myFleets = Object.values(S.fleets).filter(f => f.tag === tag);
  if (myFleets.length) h += myFleets.map(f => `<div class="er link" data-fleet="${f.id}"><span>⚓ Fleet at ${G.esc(S.seaMap[f.at]?.name || '?')}${f.path.length ? ' (moving)' : ''}</span><b>${Object.entries(f.ships).filter(([k, n]) => n).map(([k, n]) => n + ' ' + MIL.SHIPS[k].name + (n > 1 ? 's' : '')).join(', ')}</b></div>`).join('');
  if (fsel.size) h += `<div class="note">${fsel.size} fleet(s) selected — right-click a sea zone to move them.</div>`;
  if (C.recruits.length) h += `<h4>Training</h4>` + C.recruits.map(r => `<div class="qi"><span>${r.ship ? r.count + ' ' + MIL.SHIPS[r.type].name : r.air ? r.count + ' ' + MIL.AIR[r.type].name + 's' : MIL.UNITS[r.type].name}</span><small>${G.esc(G.prov[r.prov].name)}</small><div class="bar"><i style="width:${Math.round(100 * (1 - r.days / r.total))}%"></i></div><small>${r.days} days</small></div>`).join('');
  // selection
  h += `<h4>Selected (${sel.size})</h4>`;
  if (sel.size) {
    const enemies = new Set(); for (const w of S.wars) { if (w.att.includes(tag)) w.def.forEach(t => enemies.add(t)); if (w.def.includes(tag)) w.att.forEach(t => enemies.add(t)); }
    const neigh = new Set(); for (const p of ownedProvinces(S, tag)) for (const a of G.meta.provinces[p.id - 1].adj) { const o = S.provinces[a].owner; if (o !== tag) neigh.add(o); }
    const opts = [...new Set([...enemies, ...neigh])].filter(t => S.countries[t]?.alive);
    h += `<div class="row2"><select id="front-enemy">${opts.map(t => `<option value="${t}">${G.esc(cname(G, t))}${enemies.has(t) ? ' (war)' : ''}</option>`).join('')}</select><button class="bb" id="mk-front">Assign front line</button></div>
      <div class="note">Right-click a province on the map to move the selected divisions there.</div>`;
  } else h += `<div class="note">Click a division counter on the map (Shift+drag to box-select).</div>`;
  // quick fronts for every enemy at war
  const warEn = new Set(); for (const w of S.wars) { if (w.att.includes(tag)) w.def.forEach(t => warEn.add(t)); if (w.def.includes(tag)) w.att.forEach(t => warEn.add(t)); }
  const idle = mine.filter(u => !u.front || !S.fronts[u.front]);
  if (warEn.size) h += `<h4>Quick orders</h4><div class="lv">` + [...warEn].filter(t => S.countries[t]?.alive).map(t => `<button data-quick="${t}" ${idle.length ? '' : 'disabled title="No free divisions"'}>All free divisions (${idle.length}) → front vs ${G.esc(cname(G, t))}</button>`).join('') + `</div>`;
  // fronts
  const fronts = Object.values(S.fronts).filter(f => f.tag === tag);
  h += `<h4>Armies on front lines (${fronts.length})</h4>`;
  for (const f of fronts) {
    const us = f.units.map(id => S.units[id]).filter(Boolean);
    const str = us.reduce((s, u) => s + u.str, 0) / Math.max(1, us.length), org = us.reduce((s, u) => s + u.org, 0) / Math.max(1, us.length);
    h += `<div class="front"><div><b>Front vs ${G.esc(cname(G, f.enemy))}</b> · ${us.length} divisions · Str ${Math.round(str * 100)}% · Org ${Math.round(org * 100)}%</div>
      <div class="ld">${f.general ? `🎖 ${MIL.generalRankName(f.general)} ${G.esc(f.general.name)} · Attack +${Math.round(f.general.atk * 100)}% · Defense +${Math.round(f.general.def * 100)}% · ${f.general.traits.map(t => MIL.GEN_TRAITS[t].name).join(', ')}` : '<button class="mini" data-gen="' + f.id + '">Hire general (300 MP)</button>'}</div>
      <div class="lv"><button data-off="${f.id}" class="${f.offensive ? 'on' : ''}">${f.offensive ? '⚔ Offensive ON' : 'Hold the line'}</button><button data-obj="${f.id}">${f.objective ? 'Objective: ' + G.esc(G.prov[f.objective].name) : 'Set objective'}</button><button data-selfront="${f.id}">Select</button><button data-delfront="${f.id}">Disband</button></div></div>`;
  }
  // overview
  const count = {}; for (const u of mine) count[u.type] = (count[u.type] || 0) + 1;
  const airs = Object.values(S.air).filter(a => a.tag === tag);
  h += `<h4>Forces</h4>` + Object.entries(count).map(([k, n]) => `<div class="er"><span>${MIL.UNITS[k].icon} ${MIL.UNITS[k].name}</span><b>${n} divisions</b></div>`).join('') +
    airs.map(a => `<div class="er"><span>✈ ${MIL.AIR[a.type].name}s at ${G.esc(G.prov[a.base].name)}</span><b>${a.count}</b></div>`).join('') +
    `<div class="er"><span>Military Power</span><b>${Math.floor(C.mp)}</b></div><div class="er"><span>War Exhaustion</span><b>${C.warExhaustion.toFixed(1)}%</b></div><div class="er"><span>Losses</span><b>${G.fmt(C.lossesMen || 0)} men</b></div>`;
  h += doctrinesHTML(G, C);
  return h;
}
function bindMilitary(G) {
  const S = G.S, tag = G.player, C = S.countries[tag];
  const prov = G.sel && S.provinces[G.sel]?.controller === tag ? G.sel : S.capitals[tag];
  document.querySelectorAll('#mwin [data-rec]').forEach(b => b.onclick = () => { const e = MIL.recruit(S, tag, b.dataset.rec, prov, false); if (e) flash(b, e); else { refreshMil(G); G.updateTop(); } });
  document.querySelectorAll('#mwin [data-ship]').forEach(b => b.onclick = () => { const e = MIL.recruitShip(S, tag, b.dataset.ship, prov, 1); if (e) flash(b, e); else { refreshMil(G); G.updateTop(); } });
  document.querySelectorAll('#mwin [data-fleet]').forEach(b => b.onclick = () => { fsel.clear(); sel.clear(); fsel.add(+b.dataset.fleet); const f = S.fleets[b.dataset.fleet]; const [x, y] = MIL.nodeXY(S, f.at); G.cam.x = x; G.cam.y = y; G.r.dirty = true; G.labelsDirty = true; refreshMil(G); });
  document.querySelectorAll('#mwin [data-air]').forEach(b => b.onclick = () => { const e = MIL.recruit(S, tag, b.dataset.air, prov, true, 5); if (e) flash(b, e); else { refreshMil(G); G.updateTop(); } });
  $('#mk-front') && ($('#mk-front').onclick = () => { const en = $('#front-enemy').value; if (!en) return; MIL.createFront(S, tag, [...sel], en); sel.clear(); G.labelsDirty = true; refreshMil(G); });
  document.querySelectorAll('#mwin [data-off]').forEach(b => b.onclick = () => { const f = S.fronts[b.dataset.off]; if (!f) return; if (!MIL.atWar(S, tag, f.enemy)) return flash(b, 'Not at war'); f.offensive = !f.offensive; refreshMil(G); });
  document.querySelectorAll('#mwin [data-quick]').forEach(b => b.onclick = () => { const ids = Object.values(S.units).filter(u => u.tag === tag && (!u.front || !S.fronts[u.front]) && !MIL.UNITS[u.type].defensive).map(u => u.id); if (!ids.length) return flash(b, 'No free divisions'); MIL.createFront(S, tag, ids, b.dataset.quick); G.log(`${ids.length} divisions assigned to the front`); G.labelsDirty = true; refreshMil(G); });
  document.querySelectorAll('#mwin [data-gen]').forEach(b => b.onclick = () => { const e = MIL.hireGeneral(S, tag, +b.dataset.gen); if (e) flash(b, e); else { refreshMil(G); G.updateTop(); } });
  document.querySelectorAll('#mwin [data-obj]').forEach(b => b.onclick = () => { pickObjective = +b.dataset.obj; flash(b, 'Right-click a province'); });
  document.querySelectorAll('#mwin [data-selfront]').forEach(b => b.onclick = () => { sel.clear(); for (const id of S.fronts[b.dataset.selfront].units) sel.add(id); G.labelsDirty = true; refreshMil(G); });
  document.querySelectorAll('#mwin [data-delfront]').forEach(b => b.onclick = () => { const f = S.fronts[b.dataset.delfront]; for (const id of f.units) if (S.units[id]) S.units[id].front = null; delete S.fronts[f.id]; refreshMil(G); });
  document.querySelectorAll('#mwin [data-dtab]').forEach(b => b.onclick = () => { G.docTab = b.dataset.dtab; refreshMil(G); });
  document.querySelectorAll('#mwin [data-dadopt]').forEach(b => b.onclick = () => { const [br, k] = b.dataset.dadopt.split(':'); const e = adoptDoctrine(C, br, k); if (e) flash(b, e); else { refreshMil(G); G.updateTop(); } });
  document.querySelectorAll('#mwin [data-dreset]').forEach(b => b.onclick = () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Click again to confirm (no MP refund)'; return; } const e = resetDoctrines(C, b.dataset.dreset); if (e) flash(b, e); refreshMil(G); });
}

function diplomacyHTML(G) {
  const S = G.S, tag = G.player;
  let h = '';
  if (S.peaceOffers.length) h += `<h4>Peace offers</h4>` + S.peaceOffers.map((o, i) => `<div class="front"><b>${G.esc(cname(G, o.from))}</b> offers a white peace <div class="lv"><button data-pacc="${i}">Accept</button><button data-prej="${i}">Decline</button></div></div>`).join('');
  const wars = S.wars.filter(w => w.att.includes(tag) || w.def.includes(tag));
  h += `<h4>Your wars (${wars.length})</h4>` + (wars.length ? wars.map(w => { const side = w.att.includes(tag) ? 'att' : 'def'; const other = side === 'att' ? 'def' : 'att'; return `<div class="front"><b>${w[side].map(t => G.esc(cname(G, t))).join(', ')}</b> vs <b>${w[other].map(t => G.esc(cname(G, t))).join(', ')}</b><div class="ld">Enemy territory held: ${w[other].filter(t => S.countries[t]?.alive).map(t => `${G.esc(cname(G, t))} ${Math.round(MIL.territoryShare(S, t) * 100)}%`).join(' · ')} — Force Peace at 10% or less for every enemy</div><div class="lv"><button data-peace="${w.id}">Offer white peace</button>${MIL.canForcePeace(S, w, side) ? `<button class="primary" data-force="${w.id}">Force Peace</button>` : ''}</div></div>`; }).join('') : '<div class="note">You are at peace.</div>');
  const just = S.justify.filter(j => j.tag === tag);
  if (just.length) h += `<h4>War goals</h4>` + just.map(j => `<div class="er"><span>${j.kind} vs ${G.esc(cname(G, j.target))}</span><b>${j.done ? '<button class="bb" data-declare="' + j.target + '">Declare war</button>' : j.days + ' days'}</b></div>`).join('');
  const t = G.diploTarget;
  if (t && t !== tag && S.countries[t]) {
    const C = S.countries[t]; const al = [...MIL.allies(S, t)].filter(x => S.countries[x]?.alive);
    h += `<h4>${G.esc(cname(G, t))}</h4><div class="er"><span>Ideology</span><b>${G.esc(C.ideology)}</b></div><div class="er"><span>Population</span><b>${G.fmt(countryPop(S, t))}</b></div>
      <div class="er"><span>Military strength</span><b>${Math.round(power(S, t) / Math.max(1, power(S, tag)) * 100)}% of yours</b></div>
      <div class="er"><span>Personality</span><b>${S.showAI && C.ai ? PERSONALITIES[C.ai.personality].name : 'Unknown'}</b></div>
      <div class="er"><span>Allies</span><b>${al.length ? al.slice(0, 8).map(x => G.esc(cname(G, x))).join(', ') + (al.length > 8 ? '…' : '') : 'None'}</b></div>
      ${C.overlord ? `<div class="er"><span>Puppet of</span><b>${G.esc(cname(G, C.overlord))}</b></div>` : ''}
      <div class="er"><span>Justification time</span><b>${MIL.justifyDays(S, t)} days</b></div>`;
    if (!MIL.atWar(S, tag, t)) h += `<div class="lv"><button data-ally title="50 Political Power — the AI decides based on its personality, ideology and threats">Propose alliance</button></div>`;
    if (!MIL.atWar(S, tag, t)) h += `<div class="lv"><button data-just="Conquest" title="25 Political Power — you keep the provinces you occupy">Justify: Conquest</button><button data-just="Subjugate" title="40 Political Power — the defeated country becomes your puppet and pays you 30% of its income">Justify: Subjugate</button><button data-just="Liberation" title="40 Political Power — frees every nation they conquered (Democracies justify 90% faster)">Justify: Liberation</button></div>`;
  } else h += `<div class="note">Click a foreign province, then “Diplomacy” in its panel, to act on that country.</div>`;
  const myAl = Object.entries(S.alliances).filter(([k, v]) => v.includes(tag));
  h += `<h4>Your alliances</h4>` + (myAl.length ? myAl.map(([k, v]) => `<div class="er"><span>${G.esc(k.startsWith('Pact') ? 'Defensive pact' : k)}</span><b>${v.filter(x => x !== tag).slice(0, 10).map(x => G.esc(cname(G, x))).join(', ')}${v.length > 11 ? '…' : ''}</b></div>`).join('') + `<div class="lv"><button id="leave-al">Leave all alliances</button></div>` : '<div class="note">None.</div>');
  const rows = Object.keys(S.countries).filter(t => S.countries[t].alive).map(t => { const C2 = S.countries[t]; const inc = C2.last ? C2.last.income.tax + C2.last.income.market + C2.last.income.trade + C2.last.income.resources : 0; return { t, inc, pop: countryPop(S, t), pw: power(S, t), prov: ownedProvinces(S, t).length, stab: C2.stability }; });
  const score = (r) => r.inc / 1e6 * 2 + r.pop / 2e6 + r.pw / 40 + r.stab / 10;
  rows.sort((a, b) => score(b) - score(a));
  const myRank = rows.findIndex(r => r.t === tag) + 1;
  h += `<h4>World ranking (you: #${myRank})</h4><table class="rt"><thead><tr><th>#</th><th>Nation</th><th>Income</th><th>Pop.</th><th>Army</th><th>Prov.</th></tr></thead><tbody>` +
    rows.slice(0, 12).map((r, i) => `<tr${r.t === tag ? ' class="me"' : ''}><td>${i + 1}</td><td>${G.esc(cname(G, r.t))}</td><td>$${G.fmt(r.inc)}</td><td>${G.fmt(r.pop)}</td><td>${Math.round(r.pw)}</td><td>${r.prov}</td></tr>`).join('') + `</tbody></table>`;
  h += `<h4>Options</h4><label class="diff"><span>Show AI personalities</span><input type="checkbox" id="show-ai" ${S.showAI ? 'checked' : ''}></label>`;
  return h;
}
function bindDiplomacy(G) {
  const S = G.S, tag = G.player;
  document.querySelectorAll('#mwin [data-just]').forEach(b => b.onclick = () => { const e = MIL.startJustify(S, tag, G.diploTarget, b.dataset.just); if (e) flash(b, e); else { G.log(`Justifying a war goal against ${cname(G, G.diploTarget)}`); refreshMil(G); G.updateTop(); } });
  document.querySelectorAll('#mwin [data-declare]').forEach(b => b.onclick = () => { const e = MIL.declareWar(S, tag, b.dataset.declare, G.log); if (e) flash(b, e); refreshMil(G); G.refreshOwners(); });
  document.querySelectorAll('#mwin [data-force]').forEach(b => b.onclick = () => { const w = S.wars.find(x => x.id === +b.dataset.force); if (!w) return; const side = w.att.includes(tag) ? 'att' : 'def'; const other = side === 'att' ? 'def' : 'att';
    G.peaceDraft = { war: w.id, side, rep: true, picking: null, terms: Object.fromEntries(w[other].map(t => [t, { mode: 'all', provs: new Set() }])) }; refreshMil(G); });
  document.querySelectorAll('#mwin [data-peace]').forEach(b => b.onclick = () => {
    const w = S.wars.find(x => x.id === +b.dataset.peace); if (!w) return;
    const side = w.att.includes(tag) ? 'att' : 'def'; const other = side === 'att' ? 'def' : 'att'; const L = S.countries[w[other][0]];
    const ours = w[side].reduce((s, t) => s + power(S, t), 0), theirs = w[other].reduce((s, t) => s + power(S, t), 0);
    if (L.warExhaustion > 18 || theirs < ours * 0.9) { MIL.endWar(S, w, null, G.meta, G.log); G.refreshOwners(); } else flash(b, 'Refused');
    refreshMil(G);
  });
  document.querySelectorAll('#mwin [data-pacc]').forEach(b => b.onclick = () => { const o = S.peaceOffers[+b.dataset.pacc]; const w = S.wars.find(x => x.id === o.war); if (w) MIL.endWar(S, w, null, G.meta, G.log); S.peaceOffers.splice(+b.dataset.pacc, 1); G.refreshOwners(); refreshMil(G); });
  document.querySelectorAll('#mwin [data-prej]').forEach(b => b.onclick = () => { S.peaceOffers.splice(+b.dataset.prej, 1); refreshMil(G); });
  document.querySelectorAll('#mwin [data-ally]').forEach(b => b.onclick = () => { const e = MIL.proposeAlliance(S, tag, G.diploTarget, power); if (e) flash(b, e); else G.log(`${cname(G, G.diploTarget)} accepted your alliance`); refreshMil(G); G.updateTop(); });
  $('#leave-al') && ($('#leave-al').onclick = () => { MIL.leaveAlliances(S, tag); G.log('You left your alliances'); refreshMil(G); });
  $('#show-ai') && ($('#show-ai').onchange = (e) => { S.showAI = e.target.checked; refreshMil(G); });
}
function flash(b, t) { const o = b.innerHTML; b.textContent = t; b.classList.add('err'); setTimeout(() => { b.innerHTML = o; b.classList.remove('err'); }, 1300); }

// ---------- map interaction ----------
export function counterAt(G, sx, sy) { for (const c of (G._counters || [])) if (sx >= c.x && sx <= c.x + c.w && sy >= c.y && sy <= c.y + c.h) return c; return null; }
export function milLeftClick(G, sx, sy, shift) {
  const c = counterAt(G, sx, sy); if (!c) return false;
  if (c.tag !== G.player) return false;
  if (!shift) { sel.clear(); fsel.clear(); }
  if (c.fleet) for (const id of c.ids) fsel.add(id); else for (const id of c.ids) sel.add(id);
  G.labelsDirty = true; refreshMil(G); return true;
}
export function boxSelect(G, x0, y0, x1, y1) {
  sel.clear(); fsel.clear();
  for (const c of (G._counters || [])) if (c.tag === G.player && !c.fleet && c.x + c.w / 2 >= Math.min(x0, x1) && c.x + c.w / 2 <= Math.max(x0, x1) && c.y + c.h / 2 >= Math.min(y0, y1) && c.y + c.h / 2 <= Math.max(y0, y1)) for (const id of c.ids) sel.add(id);
  G.labelsDirty = true; refreshMil(G);
}
export function milRightClick(G, prov) {
  const S = G.S; if (!S || !prov) return;
  if (pickObjective) { const f = S.fronts[pickObjective]; if (f) f.objective = prov; pickObjective = null; refreshMil(G); return; }
  if (fsel.size && MIL.isSeaId(prov)) { if (!MIL.orderFleet(S, [...fsel], prov)) G.log('No sea route there'); G.labelsDirty = true; return; }
  if (!sel.size) return;
  const ids = [...sel].filter(id => S.units[id]); const st = S.nextId++; for (const id of ids) S.units[id].stack = st; // moving together = one stack
  const n = MIL.orderMove(S, ids, prov);
  if (!n) G.log('No route to that province (you need to be at war or have access)');
  G.labelsDirty = true;
}

// ---------- drawing ----------
export function drawUnits(G, c, toScreen) {
  const S = G.S; if (!S) return;
  const z = G.cam.zoom;
  const groups = {};
  const farOut = z < 0.38;
  for (const u of Object.values(S.units)) { if (farOut && u.tag !== G.player && !MIL.atWar(S, G.player, u.tag)) continue; const k = u.prov + ':' + u.tag + ':' + (u.tag === G.player ? (u.stack || 0) : 0); (groups[k] = groups[k] || { prov: u.prov, tag: u.tag, us: [] }).us.push(u); }
  G._counters = [];
  // movement arrows for selected / player units
  c.lineWidth = 2;
  for (const u of Object.values(S.units)) {
    if (!u.path.length || (u.tag !== G.player && z < 0.6)) continue;
    const [ax, ay] = MIL.nodeXY(S, u.prov), [bx, by] = MIL.nodeXY(S, u.path[0]);
    const [x1, y1] = toScreen(ax, ay), [x2, y2] = toScreen(bx, by);
    const t = Math.min(1, u.prog / Math.max(1, MIL.travelHours(S, u, u.prov, u.path[0])));
    c.strokeStyle = u.tag === G.player ? (sel.has(u.id) ? 'rgba(120,230,120,.95)' : 'rgba(120,200,120,.6)') : 'rgba(230,90,80,.55)';
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    c.fillStyle = c.strokeStyle; c.beginPath(); c.arc(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 3, 0, 7); c.fill();
  }
  // battles
  for (const k in S.battles) {
    const b = S.battles[k]; const p = G.prov[b.prov]; const [x, y] = toScreen(p.x, p.y);
    c.font = '18px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#ffdf6b'; c.strokeStyle = '#000'; c.lineWidth = 3; c.strokeText('⚔', x, y - 26); c.fillText('⚔', x, y - 26);
    const w = 40; c.fillStyle = '#000a'; c.fillRect(x - w / 2, y - 14, w, 5); c.fillStyle = '#7cc36b'; c.fillRect(x - w / 2, y - 14, w * (b.progress ?? 0.5), 5); c.fillStyle = '#d65a4a'; c.fillRect(x - w / 2 + w * (b.progress ?? 0.5), y - 14, w * (1 - (b.progress ?? 0.5)), 5);
  }
  if (z < 0.22) return;
  const perProv = {};
  for (const k in groups) { const g = groups[k]; (perProv[g.prov] = perProv[g.prov] || []).push(g); }
  c.font = '600 11px Inter, Segoe UI, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const pid in perProv) {
    const list = perProv[pid]; const [qx, qy] = MIL.nodeXY(S, +pid); const [px, py] = toScreen(qx, qy);
    if (px < -60 || py < -40 || px > innerWidth + 60 || py > innerHeight + 40) continue;
    list.forEach((g, i) => {
      const w = 58, h = 30, x = px - w / 2 + (i - (list.length - 1) / 2) * (w + 3), y = py + 6;
      const col = G.countries[g.tag].color; const isSel = g.us.some(u => sel.has(u.id));
      const mine = g.tag === G.player; const n = g.us.length;
      const cnt = {}; for (const u of g.us) cnt[u.type] = (cnt[u.type] || 0) + 1;
      const types = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]);
      c.fillStyle = 'rgba(226,221,208,.95)'; c.fillRect(x, y, w, h);
      c.fillStyle = `rgb(${col})`; c.fillRect(x, y, 5, h);
      if (z >= 0.5) drawModel(c, types[0], x + 21, y + 13, 1.15, `rgb(${col})`);
      else { c.fillStyle = '#222'; c.fillText(MIL.UNITS[types[0]].icon, x + 20, y + 13); }
      c.fillStyle = '#16181c'; c.font = '700 12px Inter, Segoe UI, sans-serif'; c.fillText(String(n), x + 47, y + 10);
      if (types.length > 1) { c.font = '600 9px sans-serif'; c.fillStyle = '#444'; c.fillText(types.slice(1, 3).map(t => MIL.UNITS[t].icon + cnt[t]).join(''), x + 46, y + 20); }
      c.font = '600 11px Inter, Segoe UI, sans-serif';
      c.lineWidth = isSel ? 2.5 : 1; c.strokeStyle = isSel ? '#9cff8a' : mine ? '#f2e6c8' : '#111'; c.strokeRect(x, y, w, h);
      const str = g.us.reduce((s, u) => s + u.str, 0) / n, org = g.us.reduce((s, u) => s + u.org, 0) / n;
      c.fillStyle = '#000'; c.fillRect(x + 1, y + h - 5, w - 2, 4); c.fillStyle = '#7cc36b'; c.fillRect(x + 1, y + h - 5, (w - 2) * org, 2); c.fillStyle = '#e0b75e'; c.fillRect(x + 1, y + h - 3, (w - 2) * str, 2);
      if (g.us.some(u => u.landMs > 0)) { c.fillStyle = '#8fd0ff'; c.fillText('⚓', x - 7, y + 18); }
      if (g.us.some(u => !u.supplied && u.supplied !== undefined)) { c.fillStyle = '#ff5a4a'; c.fillText('!', x + w + 4, y + 6); }
      if (g.us.some(u => u.siege > 0)) { c.fillStyle = '#ffd35a'; c.fillText('⏳', x - 6, y + 6); }
      G._counters.push({ x, y, w, h, tag: g.tag, ids: g.us.map(u => u.id), prov: +pid });
    });
  }
  // fleets
  const fz = {};
  for (const f of Object.values(S.fleets || {})) { if (farOut && f.tag !== G.player && !MIL.atWar(S, G.player, f.tag)) continue; (fz[f.at] = fz[f.at] || []).push(f); }
  for (const z in fz) {
    const [qx, qy] = MIL.nodeXY(S, +z); const [px, py] = toScreen(qx, qy);
    if (px < -60 || py < -40 || px > innerWidth + 60 || py > innerHeight + 40) continue;
    fz[z].forEach((f, i) => {
      const n = Object.values(f.ships).reduce((a, b) => a + b, 0); if (!n) return;
      const w = 58, h = 28, x = px - w / 2 + (i - (fz[z].length - 1) / 2) * (w + 3), y = py - 14;
      const col = G.countries[f.tag].color; const isSel = fsel.has(f.id);
      const main = Object.keys(f.ships).filter(k => f.ships[k] > 0).sort((a, b) => (MIL.SHIPS[b].hp || 0) * f.ships[b] - (MIL.SHIPS[a].hp || 0) * f.ships[a])[0];
      c.fillStyle = 'rgba(205,222,238,.95)'; c.fillRect(x, y, w, h); c.fillStyle = `rgb(${col})`; c.fillRect(x, y, 5, h);
      if (z >= 0.5 && main) drawModel(c, main, x + 22, y + 15, 1.1, `rgb(${col})`); else { c.fillStyle = '#123'; c.fillText('⚓', x + 20, y + h / 2 + 1); }
      c.lineWidth = isSel ? 2.5 : 1; c.strokeStyle = isSel ? '#9cff8a' : f.tag === G.player ? '#f2e6c8' : '#111'; c.strokeRect(x, y, w, h);
      c.fillStyle = '#10161f'; c.fillText(String(n), x + 48, y + h / 2 + 1);
      if (f.path.length && (f.tag === G.player || z > 0.6)) { const [bx, by] = toScreen(...MIL.nodeXY(S, f.path[f.path.length - 1])); c.strokeStyle = 'rgba(140,200,255,.6)'; c.setLineDash([5, 4]); c.beginPath(); c.moveTo(px, py); c.lineTo(bx, by); c.stroke(); c.setLineDash([]); }
      G._counters.push({ x, y, w, h, tag: f.tag, ids: [f.id], prov: +z, fleet: true });
    });
  }
  // aircraft at their bases
  if (z >= 0.45) {
    const bases = {};
    for (const a of Object.values(S.air || {})) { if (!a.count || (a.tag !== G.player && !MIL.atWar(S, G.player, a.tag))) continue; const k = a.base + ':' + a.tag; (bases[k] = bases[k] || { base: a.base, tag: a.tag, t: {} }).t[a.type] = (bases[k]?.t[a.type] || 0) + a.count; }
    for (const b of Object.values(bases)) {
      const p = G.prov[b.base]; if (!p) continue; const [px, py] = toScreen(p.x, p.y); if (px < -60 || py < -40 || px > innerWidth + 60 || py > innerHeight + 40) continue;
      const col = `rgb(${G.countries[b.tag].color})`; let i = 0;
      for (const [t, n] of Object.entries(b.t)) { const x = px - 30 + i * 26, y = py - 30; c.fillStyle = 'rgba(226,221,208,.9)'; c.fillRect(x - 12, y - 10, 26, 20); drawModel(c, t, x, y, 0.85, col); c.fillStyle = '#111'; c.font = '600 9px Inter, sans-serif'; c.fillText(String(n), x + 8, y + 6); i++; }
    }
    c.font = '600 11px Inter, Segoe UI, sans-serif';
  }
  if (S.navalBattles) for (const z in S.navalBattles) { if (S.time - S.navalBattles[z] > 3 * 3600e3) { delete S.navalBattles[z]; continue; } const [qx, qy] = MIL.nodeXY(S, +z); const [px, py] = toScreen(qx, qy); c.font = '16px sans-serif'; c.fillStyle = '#9fd0ff'; c.strokeStyle = '#000'; c.lineWidth = 3; c.strokeText('💥', px, py - 22); c.fillText('💥', px, py - 22); }
}

// ---------- Force Peace terms ----------
function peaceHTML(G) {
  const S = G.S, D = G.peaceDraft; const w = S.wars.find(x => x.id === D.war);
  let h = `<div class="note">You take 75% of each enemy's treasury and stockpiled resources. Choose the territory you keep for every defeated nation.</div>`;
  for (const [t, T] of Object.entries(D.terms)) {
    if (!S.countries[t]?.alive) continue;
    const owned = Object.values(S.provinces).filter(p => p.owner === t).length;
    h += `<div class="front"><b>${G.esc(cname(G, t))}</b> <small>${owned} provinces</small><div class="lv">` +
      `<button data-pmode="${t}:all" class="${T.mode === 'all' ? 'on' : ''}">Annex everything</button>` +
      `<button data-pmode="${t}:select" class="${T.mode === 'select' ? 'on' : ''}">Select provinces</button>` +
      (w.goal === 'Subjugate' && t === w[D.side === 'att' ? 'def' : 'att'][0] ? `<button data-pmode="${t}:puppet" class="${T.mode === 'puppet' ? 'on' : ''}">Make puppet</button>` : '') + `</div>` +
      (T.mode === 'select' ? `<div class="ld">${T.provs.size} selected · ${D.picking === t ? '<b>Click provinces of ' + G.esc(cname(G, t)) + ' on the map to add or remove them</b>' : ''}</div><div class="lv"><button data-ppick="${t}" class="${D.picking === t ? 'on' : ''}">${D.picking === t ? 'Done selecting' : 'Pick on map'}</button><button data-pocc="${t}">Select occupied</button><button data-pclear="${t}">Clear</button></div>` : '') + `</div>`;
  }
  h += `<div class="er"><span><label><input type="checkbox" id="prep" ${D.rep ? 'checked' : ''}> Demand reparations (25% of their taxes for 1 year)</label></span></div>`;
  h += `<div class="lv"><button class="primary" id="pconfirm">Sign peace</button><button id="pcancel">Cancel</button></div>`;
  return h;
}
function previewPeace(G) {
  G.previewPeace = previewPeace;
  const S = G.S, D = G.peaceDraft;
  for (const id in S.provinces) G.owner[id] = S.provinces[id].owner;
  if (D) for (const [t, T] of Object.entries(D.terms)) for (const id in S.provinces) if (S.provinces[id].owner === t && (T.mode === 'all' || (T.mode === 'select' && T.provs.has(+id)))) G.owner[id] = G.player;
  G.applyMode && G.applyMode();
}
function endPeaceDraft(G) { G.peaceDraft = null; previewPeace(G); }
function bindPeace(G) {
  const S = G.S, D = G.peaceDraft;
  document.querySelectorAll('#mwin [data-pmode]').forEach(b => b.onclick = () => { const [t, m] = b.dataset.pmode.split(':'); D.terms[t].mode = m; if (m !== 'select' && D.picking === t) D.picking = null; previewPeace(G); refreshMil(G); });
  document.querySelectorAll('#mwin [data-ppick]').forEach(b => b.onclick = () => { D.picking = D.picking === b.dataset.ppick ? null : b.dataset.ppick; refreshMil(G); });
  document.querySelectorAll('#mwin [data-pocc]').forEach(b => b.onclick = () => { const t = b.dataset.pocc; const w = S.wars.find(x => x.id === D.war); for (const id in S.provinces) { const P = S.provinces[id]; if (P.owner === t && w[D.side].includes(P.controller)) D.terms[t].provs.add(+id); } previewPeace(G); refreshMil(G); });
  document.querySelectorAll('#mwin [data-pclear]').forEach(b => b.onclick = () => { D.terms[b.dataset.pclear].provs.clear(); previewPeace(G); refreshMil(G); });
  $('#prep').onchange = (e) => { D.rep = e.target.checked; };
  $('#pcancel').onclick = () => { endPeaceDraft(G); refreshMil(G); };
  $('#pconfirm').onclick = () => {
    const w = S.wars.find(x => x.id === D.war); if (!w) { endPeaceDraft(G); return refreshMil(G); }
    const terms = Object.fromEntries(Object.entries(D.terms).map(([t, T]) => [t, { mode: T.mode, provs: [...T.provs] }]));
    MIL.forcePeace(S, w, D.side, terms, D.rep, G.log); G.peaceDraft = null; G.refreshOwners(); refreshMil(G); G.updateTop();
  };
}
// map click while picking provinces for a peace deal; returns true if handled
export function peaceClick(G, id) {
  const D = G.peaceDraft; if (!D || !D.picking || !id) return false;
  const P = G.S.provinces[id]; if (!P || P.owner !== D.picking) return true;
  const set = D.terms[D.picking].provs; if (set.has(id)) set.delete(id); else set.add(id);
  previewPeace(G); refreshMil(G); return true;
}

// ---------- doctrine trees ----------
function doctrinesHTML(G, C) {
  const br = G.docTab || 'land'; const D = DOCTRINES[br]; const st = docState(C); const have = st[br];
  let h = `<h4>Doctrines</h4><div class="tabs">${Object.entries(DOCTRINES).map(([k, d]) => `<button data-dtab="${k}" class="${k === br ? 'on' : ''}">${d.name}</button>`).join('')}</div>`;
  h += `<div class="note">Pick one ${D.name.toLowerCase()} tree. The first doctrine is free (500 MP after a reset), the next ones cost 250 MP${br !== 'land' ? ' and the final one 500 MP' : ''}. Military Power: <b>${Math.floor(C.mp)}</b></div>`;
  const active = have.find(k => D.nodes[k]?.root);
  for (const [tk, tname] of Object.entries(D.trees)) {
    if (active && D.nodes[active].tree !== tk) { h += `<div class="doctree off"><b>${tname}</b> <small>— locked (another tree is active)</small></div>`; continue; }
    h += `<div class="doctree"><b>${tname}</b>${active ? ' <small class="pos">active</small>' : ''}`;
    for (const [k, n] of Object.entries(D.nodes)) {
      if (n.tree !== tk) continue;
      const own = have.includes(k); const why = own ? null : canDoctrine(C, br, k); const depth = n.root ? 0 : n.req.length && D.nodes[n.req[0]].root ? 1 : 2;
      h += `<div class="docn ${own ? 'own' : why ? 'lock' : 'avail'}" style="margin-left:${depth * 14}px"><div><b>${n.name}</b>${n.excl ? ' <small>(choose one)</small>' : ''} <small>${own ? '✔ adopted' : docCost(C, br, k) + ' MP'}</small><div class="ld">${n.desc ? G.esc(n.desc) + ' · ' : ''}${modText(n.mods)}</div></div>${own ? '' : `<button class="bb" data-dadopt="${br}:${k}" ${why ? `disabled title="${G.esc(why)}"` : ''}>Adopt</button>`}</div>`;
    }
    h += `</div>`;
  }
  if (have.length) h += `<div class="lv"><button data-dreset="${br}">Reset ${D.name} doctrines</button></div>`;
  return h;
}

// V: split the selected stack(s) in two halves (mixed stacks are split evenly by type); the new half stays selected
function splitSelection(G) {
  const S = G.S; const byProv = {};
  for (const id of sel) { const u = S.units[id]; if (u && u.tag === G.player) (byProv[u.prov] = byProv[u.prov] || []).push(u); }
  const moved = [];
  for (const list of Object.values(byProv)) {
    if (list.length < 2) continue;
    const st = S.nextId++; const byType = {};
    for (const u of list) (byType[u.type] = byType[u.type] || []).push(u);
    let flip = 0;
    for (const arr of Object.values(byType)) { const half = arr.length % 2 ? (flip++ % 2 ? Math.ceil(arr.length / 2) : Math.floor(arr.length / 2)) : arr.length / 2; for (const u of arr.slice(0, half)) { u.stack = st; moved.push(u.id); } }
  }
  if (!moved.length) return G.log('Select a stack with at least 2 divisions to split it (V)');
  sel.clear(); for (const id of moved) sel.add(id); G.labelsDirty = true; refreshMil(G);
}

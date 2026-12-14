// Step to Victory - economy UI panels
import * as SIM from './sim.js';
import { separatismRisk } from './military.js';
import { acceptInvestment, canInvest, investTypeName, INVEST_TYPES } from './investments.js';
import { RAW, MADE, PRICE, BUY_MULT, IM, IM_RATE, FACTORIES, ECON_LAWS, BUILD } from './data.js';

const $ = (s) => document.querySelector(s);
let open = null, bound = false;

export function initEconUI(G) {
  if (bound) return; bound = true;
  document.querySelectorAll('#dock button').forEach(b => b.onclick = () => toggle(G, b.dataset.panel));
  $('#win-close').onclick = () => toggle(G, null);
  addEventListener('keydown', e => {
    if (!G.S || e.target.tagName === 'INPUT' || e.ctrlKey) return;
    const k = e.key.toLowerCase();
    if (k === 'e') toggle(G, 'economy'); if (k === 'r') toggle(G, 'resources'); if (k === 'b') toggle(G, 'construction');
  });
}
function toggle(G, name) {
  if (document.querySelector('#win').classList.contains('hidden')) open = null;
  open = (open === name) ? null : name;
  document.querySelectorAll('#dock button').forEach(b => b.classList.toggle('on', b.dataset.panel === open));
  $('#win').classList.toggle('hidden', !open); if (open) for (const o of ['#win', '#mwin', '#pwin', '#obj']) if (o !== '#win') { document.querySelector(o)?.classList.add('hidden'); } if (open) document.querySelectorAll('#dock button').forEach(b => { if (!b.matches('[data-panel]')) b.classList.remove('on'); });
  refreshPanels(G);
}
export function refreshPanels(G) {
  if ($('#win').classList.contains('hidden')) open = null;
  if (!open || !G.S) return;
  const ae = document.activeElement; if (ae && ae.closest && ae.closest('#win') && ae.tagName === 'INPUT') return; // don't redraw while typing
  const body = $('#win-body');
  const scroll = body.scrollTop;
  if (open === 'economy') { $('#win-title').textContent = 'Economy'; body.innerHTML = economyHTML(G); bindEconomy(G); }
  if (open === 'resources') { $('#win-title').textContent = 'Resources & Trade'; body.innerHTML = resourcesHTML(G); bindResources(G); }
  if (open === 'construction') { $('#win-title').textContent = 'Construction'; body.innerHTML = constructionHTML(G); bindConstruction(G); }
  body.scrollTop = scroll;
}
const money = (G, n) => (n < 0 ? '-$' : '$') + G.fmt(Math.abs(n));
const n1 = (x) => (Math.abs(x) < 10 ? x.toFixed(2) : x.toFixed(1)).replace(/\.?0+$/, '') || '0';

function economyHTML(G) {
  const S = G.S, C = S.countries[G.player];
  const L = C.last || SIM.computeTick(S, G.meta, G.player, true);
  const row = (k, v, cls = '') => `<div class="er ${cls}"><span>${k}</span><b>${v}</b></div>`;
  const inc = Object.values(L.income).reduce((a, b) => a + b, 0), exp = Object.values(L.expense).reduce((a, b) => a + b, 0);
  let h = `<div class="ecosum"><div><span>Income</span><b class="pos">${money(G, inc)}</b></div><div><span>Expenses</span><b class="neg">${money(G, -exp)}</b></div><div><span>Balance</span><b class="${L.balance >= 0 ? 'pos' : 'neg'}">${money(G, L.balance)}</b></div></div><div class="ld" style="text-align:center">per 5 days · Treasury ${money(G, C.treasury)}</div>`;
  h += SIM.economyTips(S, G.player).map(t => `<div class="tip ${t.bad ? 'bad' : t.good ? 'good' : ''}">${t.bad ? '⚠' : t.good ? '✔' : '💡'} ${G.esc(t.t)}</div>`).join('');
  h += `<div class="lv"><button data-autotrade class="${C.autoTrade ? 'on' : ''}">Auto Trade: ${C.autoTrade ? 'ON' : 'OFF'}</button><button data-ecodet>${G.ecoDetails ? 'Hide details' : 'Show details'}</button></div><div class="ld">Auto Trade sells your surplus resources and buys what your factories are missing, every 5 days.</div>`;
  let d = `<div class="cols"><div><h4>Income / 5 days</h4>` +
    row('Tax', money(G, L.income.tax)) + row('Resources', money(G, L.income.resources)) + row('Trade', money(G, L.income.trade)) + row('Internal Market', money(G, L.income.market)) + row('Puppets & Reparations', money(G, L.income.puppets || 0)) +
    `</div><div><h4>Expenses / 5 days</h4>` + row('Economic Laws', money(G, L.expense.laws)) + row('Trade Imports', money(G, L.expense.trade)) + row('Military Upkeep', money(G, L.expense.military)) + row('Buildings', money(G, L.expense.buildings)) + row('Tribute & Reparations', money(G, L.expense.tribute || 0)) +
    `</div></div>` + row('Balance', money(G, L.balance), L.balance >= 0 ? 'pos big' : 'neg big') +
    row('Treasury', money(G, C.treasury)) +
    row('Stability', `${Math.round(C.stability)}% <small>(goal ${Math.round(C.stabilityGoal ?? C.stability)}%)</small>`) +
    row('Corruption', C.corruption.toFixed(1) + '%') + row('Consumer Goods', L.cgMet ? '<span class="pos">Demand met (+25% stability)</span>' : `<span class="neg">Shortage (need ${n1(L.cgNeed)} / 5 days)</span>`) +
    row('Ideology', G.esc(C.ideology));
  if (G.ecoDetails) h += d;
  const inv = (C.investments || []).filter(o => o.expires > S.day);
  h += `<h4>Investments (${inv.length})</h4>` + (inv.length ? inv.map(o => { const T = INVEST_TYPES.find(t => t.key === o.type); const why = canInvest(S, G.player, o); return `<div class="pol${o.shady ? ' shady' : ''}"><div><b>${investTypeName(o.type)}</b> in ${G.esc(G.prov[o.prov].name)} <small>by ${G.esc(o.company)}${o.shady ? ' · <span class="neg">shady deal: +corruption</span>' : ''} · expires in ${o.expires - S.day} days</small>
    <div class="ld">${T.kind === 'dev' ? 'City tier +1 · ' : T.kind === 'infra' ? 'Infrastructure +1 · ' : T.kind === 'mine' ? 'Builds a mine · ' : T.kind === 'factory' ? 'Builds a ' + o.sub + ' factory · ' : T.kind === 'airport' ? 'Builds an airport · ' : T.kind === 'shipyard' ? 'Builds a shipyard · ' : ''}${Object.entries(T.mod).map(([k, v]) => k.replace(/([A-Z])/g, ' $1').toLowerCase() + ' +' + (v * 100).toFixed(1).replace('.0', '') + '%').join(', ')} for ${T.days} days</div>
    <div class="ld">${money(G, o.money)} · ${o.pp} PP${Object.keys(o.res).length ? ' · ' + Object.entries(o.res).map(([r, a]) => a + ' ' + r).join(', ') : ''}</div></div><div class="col"><button class="bb" data-inv="${o.id}" ${why ? `disabled title="${G.esc(why)}"` : ''}>Invest</button><button class="bb" data-invx="${o.id}">Dismiss</button></div></div>`; }).join('') : '<div class="note">No offers right now — new ones appear every 15 days.</div>');
  h += `<h4>Economic Laws</h4>`;
  for (const key of ['taxation', 'factory', 'military']) {
    const Lw = ECON_LAWS[key]; const lv = C.econ[key];
    h += `<div class="law"><div class="ln">${Lw.name}</div><div class="lv">` + Lw.levels.map((n, i) => `<button data-law="${key}" data-lv="${i}" class="${i === lv ? 'on' : ''}" title="${G.esc(lawText(key, i))}">${n}</button>`).join('') + `</div><div class="ld">${G.esc(lawText(key, lv))}</div></div>`;
  }
  for (const key of ['security', 'government', 'healthcare', 'education', 'research', 'anticorruption']) {
    const Lw = ECON_LAWS[key]; const lv = C.econ[key];
    h += `<div class="law"><div class="ln">${Lw.name} <small>${money(G, SIM.spendingCost(S, G.player, key))}/5d</small></div><div class="lv">` +
      [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => `<button data-law="${key}" data-lv="${i}" class="${i === lv ? 'on' : ''} sq">${i || '✕'}</button>`).join('') + `</div><div class="ld">${G.esc(lawText(key, lv))}</div></div>`;
  }
  const subBlocked = C.ideology === 'Liberalism' || C.ideology === 'Democracy';
  h += `<div class="law"><div class="ln">Resource Subsidization (law)</div><div class="lv">` + ['Default', 'Limited', 'Moderate', 'Generous'].map((n, i) => `<button data-sub="${i}" class="${i === C.econ.subsidization ? 'on' : ''}" ${i && subBlocked ? 'disabled title="Not available under Liberalism/Democracy"' : `title="Internal Market ${Math.round(IM_RATE[i] * 100)}% · Tax Income -${Math.round(SIM.SUB_PENALTY[i] * 100)}% · Factory Output -${Math.round(SIM.SUB_PENALTY[i] * 100)}%"`}>${n} ${Math.round(IM_RATE[i] * 100)}%</button>`).join('') + `</div><div class="ld">Internal Market pays ${Math.round(IM_RATE[C.econ.subsidization] * 100)}% of the trade value${C.econ.subsidization ? ` · Tax Income -${Math.round(SIM.SUB_PENALTY[C.econ.subsidization] * 100)}% · Factory Output -${Math.round(SIM.SUB_PENALTY[C.econ.subsidization] * 100)}%` : ''}${subBlocked ? ' · Locked to Default under ' + C.ideology : ''}</div></div>`;
  h += `<div class="law"><div class="ln">Conscription (law)</div><div class="lv">` + SIM.CONSCRIPTION.map((c, i) => `<button data-consc="${i}" class="${i === C.conscription ? 'on' : ''}" ${c.war ? 'title="Only during war"' : ''}>${c.name}</button>`).join('') + `</div><div class="ld">Manpower pool: ${(SIM.CONSCRIPTION[C.conscription].rate * 100).toFixed(0)}% of population · Tax ${SIM.CONSCRIPTION[C.conscription].tax >= 0 ? '+' : ''}${Math.round(SIM.CONSCRIPTION[C.conscription].tax * 100)}%</div></div>`;
  h += factorySupplyHTML(G, L);
  return h;
}
function lawText(key, lv) {
  const L = ECON_LAWS[key];
  if (key === 'taxation') { const m = L.mods[lv]; return `Tax Income ${m.taxMult}x · Base Stability ${m.stability >= 0 ? '+' : ''}${m.stability}%`; }
  if (key === 'factory') { const m = L.mods[lv]; return `Factory Output ${m.fOut}x · Factory Input Cost ${m.fIn}x`; }
  if (key === 'military') { const m = L.mods[lv]; return `Military Upkeep ${m.milUpkeep}x · Readiness ${Math.round(m.readiness * 100)}% · Military Power Gain ${m.mpGain >= 0 ? '+' : ''}${Math.round(m.mpGain * 100)}%`; }
  if (!lv) return 'No spending';
  const names = { stability: 'Base Stability %', weGain: 'War Exhaustion Gain', unrest: 'Unrest Reduction', ppGain: 'Political Power Gain', popGrowth: 'Population Growth', research: 'Base Research', leaderXp: 'Leader XP Gain', corruption: 'Corruption Gain' };
  return Object.entries(L.per).map(([k, v]) => `${names[k] || k} ${v * lv >= 0 ? '+' : ''}${+(v * lv).toFixed(3)}`).join(' · ');
}
function bindEconomy(G) {
  bindFactorySupply(G);
  const C = G.S.countries[G.player];
  const at = document.querySelector('#win [data-autotrade]'); if (at) at.onclick = () => { C.autoTrade = !C.autoTrade; if (C.autoTrade) { SIM.autoTrade(G.S, G.player); G.log('Auto Trade turned on'); } refreshPanels(G); };
  const ed = document.querySelector('#win [data-ecodet]'); if (ed) ed.onclick = () => { G.ecoDetails = !G.ecoDetails; refreshPanels(G); };
  document.querySelectorAll('#win [data-law]').forEach(b => b.onclick = () => { C.econ[b.dataset.law] = +b.dataset.lv; refreshPanels(G); G.updateTop(); });
  document.querySelectorAll('#win [data-inv]').forEach(b => b.onclick = () => { const e = acceptInvestment(G.S, G.player, +b.dataset.inv); if (e) flash(b, e); else { G.log('Investment approved'); refreshPanels(G); G.updateTop(); } });
  document.querySelectorAll('#win [data-invx]').forEach(b => b.onclick = () => { C.investments = C.investments.filter(o => o.id !== +b.dataset.invx); refreshPanels(G); });
  document.querySelectorAll('#win [data-sub]').forEach(b => b.onclick = () => { if (+b.dataset.sub && (C.ideology === 'Liberalism' || C.ideology === 'Democracy')) return flash(b, 'Not available under ' + C.ideology); if (C.pp < 25 && +b.dataset.sub !== C.econ.subsidization) return flash(b, 'Needs 25 PP'); if (+b.dataset.sub !== C.econ.subsidization) C.pp -= 25; C.econ.subsidization = +b.dataset.sub; refreshPanels(G); G.updateTop(); });
  document.querySelectorAll('#win [data-consc]').forEach(b => b.onclick = () => {
    const i = +b.dataset.consc; if (SIM.CONSCRIPTION[i].war && !C.atWar) return flash(b, 'Only during war');
    if (i !== C.conscription) { if (C.pp < 40) return flash(b, 'Needs 40 PP'); C.pp -= 40; }
    C.conscription = i; refreshPanels(G); G.updateTop();
  });
}
function flash(b, t) { const o = b.textContent; b.textContent = t; b.classList.add('err'); setTimeout(() => { b.textContent = o; b.classList.remove('err'); }, 1200); }

function resourcesHTML(G) {
  const S = G.S, C = S.countries[G.player]; const L = C.last || SIM.computeTick(S, G.meta, G.player, true);
  let h = `<table class="rt"><thead><tr><th>Resource</th><th>Prod.</th><th>Used</th><th>Stock</th><th>Price</th><th title="Units sold to the Internal Market every 5 days">Internal Mkt</th><th title="Negative = sell abroad, positive = buy abroad (per 5 days)">Trade ±</th></tr></thead><tbody>`;
  for (const r of [...RAW, ...MADE]) {
    const p = L.prod[r] || 0, c = L.cons[r] || 0; const pm = (S.priceMult?.[r] || 1);
    const im = IM[r];
    h += `<tr><td><b>${r}</b>${im ? `<div class="imm">${G.esc(im.text)} at ≥${im.need}</div>` : ''}</td><td>${n1(p)}</td><td>${n1(c)}</td><td>${n1(C.stock[r] || 0)}</td><td>$${G.fmt(PRICE[r] * pm)}</td>
      <td><input type="number" step="0.5" min="0" data-im="${r}" value="${C.sellIM[r] || 0}"></td>
      <td><input type="number" step="0.5" data-tr="${r}" value="${C.trade[r] || 0}"></td></tr>`;
  }
  h += `</tbody></table><div class="note">Internal Market pays ${Math.round(IM_RATE[C.econ.subsidization] * 100)}% of the trade value and gives the listed bonus when you sell at least the demand amount. Buying abroad costs ${BUY_MULT}x the price.</div>`;
  h += factorySupplyHTML(G, L);
  return h;
}
function bindResources(G) {
  bindFactorySupply(G);
  const C = G.S.countries[G.player];
  document.querySelectorAll('#win [data-im]').forEach(i => i.onchange = () => { C.sellIM[i.dataset.im] = Math.max(0, +i.value || 0); i.blur(); refreshPanels(G); });
  document.querySelectorAll('#win [data-tr]').forEach(i => i.onchange = () => { C.trade[i.dataset.tr] = +i.value || 0; i.blur(); refreshPanels(G); });
}

function constructionHTML(G) {
  const S = G.S, C = S.countries[G.player];
  let h = `<div class="note">Select a province on the map to build. Each factory costs $25M, a mine $17.5M.</div><h4>In progress (${C.queue.length})</h4>`;
  if (!C.queue.length) h += `<div class="note">Nothing under construction.</div>`;
  for (const q of C.queue) {
    const p = G.prov[q.prov];
    h += `<div class="qi"><span>${BUILD[q.kind].name}${q.sub ? ': ' + FACTORIES[q.sub].name : ''}</span><small>${G.esc(p.name)}</small><div class="bar"><i style="width:${Math.round(100 * (1 - q.days / q.total))}%"></i></div><small>${q.days} days</small></div>`;
  }
  const provs = SIM.ownedProvinces(S, G.player);
  const facs = {}; let mines = 0, inst = 0;
  for (const p of provs) { for (const f of p.factories) facs[f] = (facs[f] || 0) + 1; if (p.mine) mines++; if (p.institute) inst++; }
  h += `<h4>Your buildings</h4>` + Object.entries(facs).map(([t, n]) => `<div class="er"><span>${FACTORIES[t].name}</span><b>${n}</b></div>`).join('') +
    `<div class="er"><span>Mines</span><b>${mines}</b></div><div class="er"><span>Research Institutes</span><b>${inst}</b></div>`;
  h += `<h4>Provinces with resources</h4>` + provs.filter(p => Object.keys(p.deposits).length).map(p => `<div class="er link" data-goto="${p.id}"><span>${G.esc(G.prov[p.id].name)}</span><b>${Object.entries(p.deposits).map(([r, a]) => r + ' ' + n1(a)).join(', ')}${p.mine ? ' ⛏' : ''}</b></div>`).join('');
  return h;
}
function bindConstruction(G) {
  document.querySelectorAll('#win [data-goto]').forEach(e => e.onclick = () => { const p = G.prov[+e.dataset.goto]; G.cam.x = p.x; G.cam.y = p.y; G.r.dirty = true; G.labelsDirty = true; });
}

export function provinceEconHTML(G, id) {
  const S = G.S, P = S.provinces[id], C = S.countries[G.player];
  let h = `<h4>Economy</h4><div><span>City tier</span><b>${'I II III IV V VI VII VIII'.split(' ')[P.tier - 1]}</b></div><div><span>Infrastructure</span><b>${P.infra}/10</b></div>`;
  const dep = Object.entries(P.deposits);
  h += `<div><span>Resources</span><b>${dep.length ? dep.map(([r, a]) => r + ' ' + n1(a)).join(', ') : 'None'}${P.mine ? ' (mine)' : ''}</b></div>`;
  const extra = [P.airport && 'Airport', P.shipyard && 'Shipyard', P.fort && 'Fort ' + P.fort, P.institute && 'Research Institute', P.blockaded && '⚠ Blockaded'].filter(Boolean);
  if (P.origin && P.origin !== P.owner && !S.countries[P.origin]?.alive) { const r = separatismRisk(S, P.owner, P.origin); h += `<div><span>Separatism (${G.esc(G.countries[P.origin]?.name || P.origin)})</span><b style="color:${r > 0.1 ? '#e66' : r > 0 ? '#db6' : '#9a9'}">${r ? Math.round(r * 100) + '% / month' : 'Calm'}</b></div>`; }
  if (extra.length) h += `<div><span>Buildings</span><b>${extra.join(', ')}</b></div>`;
  h += `<div><span>Factories</span><b>${P.factories.length ? P.factories.map(f => FACTORIES[f].name.split(' ')[0]).join(', ') : 'None'} (${P.factories.length}/${SIM.maxFactories(P)})</b></div>`;
  if (P.owner === G.player) {
    const q = C.queue.filter(x => x.prov === id);
    if (q.length) h += `<div><span>Building</span><b>${q.map(x => BUILD[x.kind].name + ' ' + x.days + 'd').join(', ')}</b></div>`;
    const btn = (kind, label, sub) => { const why = SIM.canBuild(S, G.player, P, kind, sub); const cost = SIM.buildCost(S, G.player, P, kind);
      const tip = sub ? `${FACTORIES[sub].name}: ${Object.entries(FACTORIES[sub].input).map(([r, a]) => a + ' ' + r).join(' + ')} → ${Object.entries(FACTORIES[sub].output).map(([r, a]) => a + ' ' + r)} per 5 days` : '';
      return `<button class="bb" data-build="${kind}" ${sub ? `data-sub="${sub}"` : ''} title="${G.esc((why ? why + ' — ' : '') + tip)}" ${why ? 'disabled' : ''}>${label}<small>${money(G, cost)}</small></button>`; };
    h += `<h4>Build</h4><div class="builds">` + btn('mine', 'Mine') + btn('infrastructure', 'Infrastructure') + btn('develop', 'Develop City') + btn('institute', 'Research Inst.') + btn('airport', 'Airport') + btn('fort', 'Fortification') + ((G.meta.provinces[id - 1].sea || []).length ? btn('shipyard', 'Shipyard') : '') + `</div>`;
    h += `<h4>Build factory</h4><div class="builds">` + Object.entries(FACTORIES).map(([k, f]) => btn('factory', f.name.replace(' Factory', '').replace(' Manufactory', '').replace(' Facility', ''), k)).join('') + `</div>`;

  }
  return h;
}
export function bindProvinceButtons(G, id, rerender) {
  setTimeout(() => document.querySelectorAll('#prov [data-build]').forEach(b => b.onclick = () => {
    const why = SIM.startBuild(G.S, G.player, G.S.provinces[id], b.dataset.build, b.dataset.sub);
    if (why) flash(b, why); else { rerender(); refreshPanels(G); G.updateTop(); }
  }), 0);
}

// Factory Supply: what every factory type needs each 5 days and what is missing
export function factorySupplyHTML(G, L) {
  if (!L?.factoryStatus || !Object.keys(L.factoryStatus).length) return '';
  const f1 = (x) => (Math.round(x * 10) / 10).toString();
  let h = `<h4>Factory Supply</h4>`;
  let anyMissing = false;
  for (const [t, f] of Object.entries(L.factoryStatus)) {
    const miss = Object.entries(f.missing || {}).filter(([, a]) => a > 0.05);
    if (miss.length) anyMissing = true;
    h += `<div class="er"><span>${FACTORIES[t].name} ×${f.count}<small class="fsub"> needs ${Object.entries(f.need || {}).map(([r, a]) => f1(a) + ' ' + r).join(' + ')} /5d</small></span><b class="${miss.length ? 'neg' : 'pos'}">${miss.length ? 'Missing ' + miss.map(([r, a]) => f1(a) + ' ' + r).join(', ') : 'Supplied'}</b></div>`;
  }
  if (anyMissing) h += `<div class="lv"><button class="bb" data-buymissing>Buy missing resources abroad</button></div>`;
  return h;
}
export function bindFactorySupply(G) {
  const C = G.S.countries[G.player]; const L = C.last; const b = document.querySelector('#win [data-buymissing]'); if (!b) return;
  b.onclick = () => {
    const tot = {}; for (const f of Object.values(L.factoryStatus)) for (const [r, a] of Object.entries(f.missing || {})) tot[r] = (tot[r] || 0) + a;
    for (const [r, a] of Object.entries(tot)) { if (a <= 0.05) continue; const cur = C.trade[r] || 0; C.trade[r] = Math.round((Math.max(0, cur) + a + 0.05) * 10) / 10; }
    G.log('Trade orders placed for the missing factory resources'); refreshPanels(G);
  };
}

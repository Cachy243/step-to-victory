// Step to Victory - politics & technology panels
import { BRANCHES, ALL_TECHS, techLevel, available, levelCost, capPerTick, techMods } from './techs.js';
import { FORMABLES, formableProgress, canForm, form } from './formables.js';
import { isAligned, PROJECTS, canProject, startProject, IDEOLOGIES, IDEO_PATH, ideologyCost, LAWS, POLICIES, LEADERS, leaderMods, canPolicy, rollCandidates, leaderCap, LEVEL_XP } from './politics.js';

const $ = (s) => document.querySelector(s);
let open = null, tab = 'laws';
const NAMES = { taxIncome: 'Tax Income', factoryOutput: 'Factory Output', resourceOutput: 'Resource Output', researchOutput: 'Research Output', researchEff: 'Research Efficiency', stability: 'Base Stability', ppGain: 'Political Power Gain',
  corruption: 'Corruption Gain', unrest: 'Unrest Reduction', integration: 'Integration Speed', manpowerIncrease: 'Manpower Increase', milUpkeep: 'Military Upkeep', justifyTime: 'Justification Time', weGain: 'War Exhaustion Gain',
  popGrowth: 'Population Growth', buildCost: 'Building Cost', buildSpeed: 'Building Speed', devCost: 'Development Cost', infraCost: 'Infrastructure Cost', mineCost: 'Mine Cost', factoryInput: 'Factory Input Cost', ideologyPower: 'Ideology Power',
  leaderCap: 'Leader Cap', devCap: 'Development Cap', cityResistance: 'City Resistance', groundAtk: 'Ground Attack', groundDef: 'Ground Defense', infAtk: 'Infantry Attack', infDef: 'Infantry Defense', tankAtk: 'Tank Attack', tankDef: 'Tank Defense',
  tankSpeed: 'Tank Speed', artAtk: 'Artillery Attack', aaAtk: 'Anti Aircraft Attack', airAtk: 'Air Attack', airDef: 'Air Defense', navalAtk: 'Naval Attack', navalDef: 'Naval Defense', spendingCost: 'Spending Cost', investmentCost: 'Investment Cost',
  investmentAvail: 'Investment Availability', leaderXp: 'Leader XP Gain', reinforceCost: 'Reinforcement Cost', mpGain: 'Military Power Gain', marketIncome: 'Internal Market Income', ecoEff: 'Economic Research Efficiency', polEff: 'Political Research Efficiency',
  milEff: 'Military Research Efficiency', tankEff: 'Tank Research Efficiency', navalEff: 'Naval Research Efficiency', airEff: 'Aerial Research Efficiency', diplomaticActions: 'Diplomatic Actions', fortCost: 'Fortification Cost', fortSpeed: 'Fortification Speed',
  groundSpeed: 'Ground Speed', milCost: 'Military Cost', fuelEff: 'Fuel Efficiency', securityCost: 'Security Spending Cost', healthCost: 'Healthcare Spending Cost', landDocCost: 'Land Doctrine Cost', startXp: 'Starting Experience', recruitTime: 'Recruitment Time',
  atkVsEnt: 'Attack vs Entrenched/Fortified', defAtk: 'Attack while Defending', entrench: 'Entrenchment', entrenchSpeed: 'Entrenchment Speed', infCost: 'Infantry Cost', infManpower: 'Infantry Manpower Cost', infUpkeep: 'Infantry Upkeep', tankUpkeep: 'Tank Upkeep', tankCost: 'Tank Cost',
  reinforce: 'Reinforcement Speed', infXp: 'Infantry Starting XP', tankXp: 'Tank Starting XP', groundXp: 'Ground Starting XP', weLoss: 'War Exhaustion from Losses', cas: 'Close Air Support', airVsFort: 'Air Attack vs Fortified',
  landing: 'Landing & River Penalty Reduction', biome_arid: 'Desert Attack & Defense', biome_winter: 'Winter/North Attack & Defense', biome_mountain: 'Mountain Attack & Defense', airCost: 'Aircraft Cost', airportPop: 'Airports from 250K population',
  airUpkeep: 'Aircraft Upkeep', airTime: 'Aircraft Recruitment Time', airRange: 'Aircraft Range', fighter: 'Fighter Attack', bomber: 'Bomber Attack', attacker: 'Attacker Attack', sub: 'Submarine Attack', subCost: 'Submarine Cost',
  light: 'Destroyer & Frigate Attack', lightCost: 'Destroyer & Frigate Cost', capital: 'Battleship & Carrier Attack', capitalCost: 'Battleship & Carrier Cost', carrier: 'Carrier Attack', bombard: 'Naval Bombardment', navalUpkeep: 'Naval Upkeep', navalSpeed: 'Naval Speed' };
const ABS = new Set(['stability', 'corruption', 'weGain', 'popGrowth', 'leaderCap', 'devCap', 'diplomaticActions', 'startXp', 'infXp', 'tankXp', 'groundXp', 'airRange', 'airportPop']);
export function modText(m) {
  return Object.entries(m).filter(([k, v]) => v && NAMES[k]).map(([k, v]) => {
    const pct = !ABS.has(k); const val = pct ? (v * 100).toFixed(Math.abs(v * 100) < 10 ? 1 : 0).replace(/\.0$/, '') + '%' : (k === 'stability' ? v.toFixed(1).replace(/\.0$/, '') + '%' : +v.toFixed(k === 'startXp' ? 0 : 3));
    const bad = ['corruption', 'milUpkeep', 'justifyTime', 'weGain', 'buildCost', 'devCost', 'infraCost', 'mineCost', 'factoryInput', 'spendingCost', 'investmentCost', 'reinforceCost', 'fortCost', 'milCost', 'securityCost', 'healthCost', 'landDocCost', 'recruitTime', 'infCost', 'infManpower', 'infUpkeep', 'tankUpkeep', 'tankCost', 'airCost', 'airUpkeep', 'airTime', 'subCost', 'lightCost', 'capitalCost', 'navalUpkeep', 'weLoss'].includes(k) ? v > 0 : v < 0;
    return `<span class="${bad ? 'neg' : 'pos'}">${NAMES[k]} ${v > 0 ? '+' : ''}${val}</span>`;
  }).join(' · ');
}

export function initPolUI(G) {
  if (G._polUI) return; G._polUI = true;
  document.querySelectorAll('#dock [data-pol]').forEach(b => b.onclick = () => toggle(G, b.dataset.pol));
  $('#pwin-close').onclick = () => toggle(G, null);
  addEventListener('keydown', e => {
    if (!G.S || e.target.tagName === 'INPUT') return;
    const k = e.key.toLowerCase(); if (k === 'l') toggle(G, 'politics'); if (k === 'k') toggle(G, 'tech');
  });
}
function toggle(G, name) {
  if (document.querySelector('#pwin').classList.contains('hidden')) open = null;
  open = open === name ? null : name;
  document.querySelectorAll('#dock [data-pol]').forEach(b => b.classList.toggle('on', b.dataset.pol === open));
  $('#pwin').classList.toggle('hidden', !open); if (open) for (const o of ['#win', '#mwin', '#pwin', '#obj']) if (o !== '#pwin') { document.querySelector(o)?.classList.add('hidden'); } if (open) document.querySelectorAll('#dock button').forEach(b => { if (!b.matches('[data-pol]')) b.classList.remove('on'); }); refreshPol(G);
}
export function refreshPol(G) {
  if ($('#pwin').classList.contains('hidden')) open = null;
  if (!open || !G.S) return;
  const body = $('#pwin-body'); const sc = body.scrollTop;
  if (open === 'politics') { $('#pwin-title').textContent = 'Politics'; body.innerHTML = politicsHTML(G); bindPolitics(G); }
  if (open === 'tech') { $('#pwin-title').textContent = 'Technology'; body.innerHTML = techHTML(G); bindTech(G); }
  body.scrollTop = sc;
}
function flash(b, t) { const o = b.innerHTML; b.textContent = t; b.classList.add('err'); setTimeout(() => { b.innerHTML = o; b.classList.remove('err'); }, 1300); }

function politicsHTML(G) {
  const C = G.S.countries[G.player];
  let h = `<div class="tabs">${['laws', 'policies', 'leaders', 'ideology', 'formables'].map(t => `<button data-tab="${t}" class="${tab === t ? 'on' : ''}">${t[0].toUpperCase() + t.slice(1)}</button>`).join('')}</div>`;
  h += `<div class="er"><span>Political Power</span><b>${Math.floor(C.pp)} <small class="${(C.last?.ppGain || 0) >= 0 ? 'pos' : 'neg'}">+${(C.last?.ppGain || 0).toFixed(2)}/5d</small></b></div>`;
  if (tab === 'ideology') {
    const I = IDEOLOGIES[C.ideology];
    h += `<h4>Current: ${G.esc(C.ideology)}</h4><div class="ld">${modText(I.mods) || 'No modifiers'}</div><h4>Change ideology</h4>`;
    for (const to of IDEO_PATH[C.ideology]) h += `<div class="front"><b>${to}</b> <small>${ideologyCost(to)} PP</small><div class="ld">${modText(IDEOLOGIES[to].mods) || 'No modifiers'}</div><div class="lv"><button data-ideo="${to}">Adopt ${to}</button></div></div>`;
    h += `<h4>Projects</h4>` + Object.entries(PROJECTS).map(([k, P]) => { const run = C.project?.key === k; const done = C.projDone?.[k]; const why = canProject(G.S, C, k);
      return `<div class="pol ${done ? 'act' : ''}"><div><b>${P.name}</b> <small>$${Math.round(P.money / 1e6)}M · ${P.days} days</small><div class="ld">${P.desc}</div>${run ? `<div class="bar"><i style="width:${Math.round(100 * (1 - C.project.days / P.days))}%"></i></div><div class="ld">${C.project.days} days left</div>` : ''}</div>${done ? '<b>Completed</b>' : run ? '' : `<button class="bb" data-proj="${k}" ${why ? `disabled title="${G.esc(why)}"` : ''}>Start project</button>`}</div>`; }).join('');
    h += `<div class="note">Ideologies follow a path: Non-Aligned → Socialism → Communism, Non-Aligned → Liberalism → Democracy, Non-Aligned → Nationalism → Fascism.</div>`;
  }
  if (tab === 'formables') {
    h += `<div class="note">Form a historical nation by owning at least 85% of the provinces (and the capital) of every listed country. Costs 100 Political Power and gives permanent bonuses.</div>`;
    const S = G.S; const mine = Object.entries(FORMABLES).map(([k, f]) => [k, f, formableProgress(S, G.player, k)]).filter(([k, f]) => f.req.includes(G.player) || f.req.some(t => S.provinces[S.capitals[t]]?.owner === G.player)).sort((a, b) => b[2].ratio - a[2].ratio);
    if (!mine.length) h += `<div class="note">Your nation has no formables yet — conquer more territory.</div>`;
    for (const [k, f, p] of mine) { const why = canForm(S, G.player, k); h += `<div class="pol ${C.formed?.includes(k) ? 'act' : ''}"><div><b>${f.name}</b> <small>${f.req.map(t => G.esc(G.countries[t]?.name || t)).join(', ')}</small><div class="ld">${modText(f.mods)}</div><div class="bar"><i style="width:${Math.round(p.ratio * 100)}%"></i></div></div><button class="bb" data-form="${k}" ${why ? `disabled title="${G.esc(why)}"` : ''}>${C.formed?.includes(k) ? 'Formed' : 'Form'}</button></div>`; }
  }
  if (tab === 'laws') {
    let cat = '';
    for (const [k, L] of Object.entries(LAWS)) {
      if (L.cat !== cat) { cat = L.cat; h += `<h4>${cat} laws</h4>`; }
      const lv = C.laws[k];
      h += `<div class="law"><div class="ln">${L.name} <small>${L.pp} PP per step</small></div><div class="lv">` + L.levels.map((l, i) => `<button data-law2="${k}" data-lv="${i}" class="${i === lv ? 'on' : ''}" title="${G.esc(l.n + ': ' + (modText(l.m) || 'no bonuses or penalties') + (Math.abs(i - lv) > 1 ? ' (change one step at a time)' : ''))}">${l.n}</button>`).join('') + `</div>` + L.levels.map((l, i) => `<div class="ld lvl${i === lv ? ' cur' : ''}"><b>${l.n}:</b> ${modText(l.m) || 'no bonuses or penalties'}</div>`).join('') + `</div>`;
    }
  }
  if (tab === 'policies') {
    let cat = '';
    for (const [k, P] of Object.entries(POLICIES)) {
      if (P.cat !== cat) { cat = P.cat; h += `<h4>${cat}</h4>`; }
      const on = C.policies.includes(k); const why = on ? null : canPolicy(G.S, C, k);
      h += `<div class="pol ${on ? 'act' : ''}"><div><b>${P.name}</b> <small>${P.pp} PP · ${P.upkeep} PP/5d${P.res ? ' · uses ' + Object.keys(P.res).join(', ') : ''}</small><div class="ld">${modText(P.m)}</div></div><button class="bb" data-pol2="${k}" ${!on && why ? `disabled title="${G.esc(why)}"` : ''}>${on ? 'Repeal' : 'Enact'}</button></div>`;
    }
  }
  if (tab === 'leaders') {
    const cap = leaderCap(C, techMods(C));
    h += `<h4>Active leaders (${C.leaders.length}/${cap})</h4>`;
    for (const [i, L] of C.leaders.entries()) {
      const nx = LEVEL_XP[L.level - 1];
      h += `<div class="pol act"><div><b>${G.esc(L.name)}</b> · ${LEADERS[L.key].name} <small>Lv ${L.level} · ${alignTag(L, C)}${L.corrupt ? ' · <span class="neg">Corrupt</span>' : ''} · ${L.upkeep} PP/5d</small><div class="ld">${modText(leaderMods(L, C.ideology))}</div>${nx ? `<div class="bar"><i style="width:${Math.min(100, L.xp / nx * 100)}%"></i></div>` : ''}</div><div class="col">${L.corrupt && L.level >= 3 ? `<button class="bb" data-deputy="${i}">Promote deputy</button>` : ''}<button class="bb" data-dismiss="${i}">Dismiss</button></div></div>`;
    }
    h += `<h4>Candidates</h4><div class="lv"><button id="reroll">Reshuffle candidates (${LAWS.partyLoyalty.levels[C.laws.partyLoyalty].m.reroll || 150} PP)</button></div>`;
    for (const [i, L] of C.candidates.entries()) h += `<div class="pol"><div><b>${G.esc(L.name)}</b> · ${LEADERS[L.key].name} <small>Lv ${L.level} · ${alignTag(L, C)} · ${L.upkeep} PP/5d</small><div class="ld">${modText(leaderMods(L, C.ideology))}</div></div><button class="bb" data-hire="${i}" ${C.leaders.length >= cap || C.leaders.some(x => x.key === L.key) ? 'disabled title="Leader cap reached or same role already active"' : ''}>Hire ${L.cost} PP</button></div>`;
  }
  return h;
}
function bindPolitics(G) {
  const S = G.S, C = S.countries[G.player];
  document.querySelectorAll('#pwin [data-tab]').forEach(b => b.onclick = () => { tab = b.dataset.tab; refreshPol(G); });
  document.querySelectorAll('#pwin [data-form]').forEach(b => b.onclick = () => { const e = form(S, G.player, b.dataset.form, G.countries); if (e) return flash(b, e); G.log(`You formed the ${FORMABLES[b.dataset.form].name}!`); G.refreshOwners(); refreshPol(G); });
  document.querySelectorAll('#pwin [data-proj]').forEach(b => b.onclick = () => { if (startProject(G.S, C, b.dataset.proj)) { G.log(`Started project: ${PROJECTS[b.dataset.proj].name}`); refreshPol(G); G.updateTop(); } });
  document.querySelectorAll('#pwin [data-ideo]').forEach(b => b.onclick = () => { const to = b.dataset.ideo, cost = ideologyCost(to); if (C.pp < cost) return flash(b, `Needs ${cost} PP`); C.pp -= cost; C.ideology = to; G.log(`Your nation adopted ${to}`); refreshPol(G); G.updateTop(); });
  document.querySelectorAll('#pwin [data-law2]').forEach(b => b.onclick = () => {
    const k = b.dataset.law2, to = +b.dataset.lv, L = LAWS[k], cur = C.laws[k]; if (to === cur) return;
    if (Math.abs(to - cur) > 1) return flash(b, 'One step at a time');
    if (L.levels[to].war && !C.atWar) return flash(b, 'Only during war');
    if (L.levels[to].noIdeo?.includes(C.ideology)) return flash(b, 'Not for ' + C.ideology);
    if (C.pp < L.pp) return flash(b, `Needs ${L.pp} PP`);
    C.pp -= L.pp; C.laws[k] = to; refreshPol(G); G.updateTop();
  });
  document.querySelectorAll('#pwin [data-pol2]').forEach(b => b.onclick = () => {
    const k = b.dataset.pol2; if (C.policies.includes(k)) { C.policies = C.policies.filter(x => x !== k); refreshPol(G); return; }
    const why = canPolicy(S, C, k); if (why) return flash(b, why); C.pp -= POLICIES[k].pp; C.policies.push(k); refreshPol(G); G.updateTop();
  });
  document.querySelectorAll('#pwin [data-hire]').forEach(b => b.onclick = () => { const L = C.candidates[+b.dataset.hire]; if (C.pp < L.cost) return flash(b, `Needs ${L.cost} PP`); C.pp -= L.cost; C.leaders.push(L); C.candidates.splice(+b.dataset.hire, 1); refreshPol(G); G.updateTop(); });
  document.querySelectorAll('#pwin [data-dismiss]').forEach(b => b.onclick = () => { C.leaders.splice(+b.dataset.dismiss, 1); refreshPol(G); });
  document.querySelectorAll('#pwin [data-deputy]').forEach(b => b.onclick = () => { const L = C.leaders[+b.dataset.deputy]; const cost = Math.round(30 + Math.random() * 50); if (C.pp < cost) return flash(b, `Needs ${cost} PP`); C.pp -= cost; L.corrupt = false; L.level = Math.max(1, L.level - 2); L.xp = L.level > 1 ? LEVEL_XP[L.level - 2] : 0; refreshPol(G); });
  $('#reroll') && ($('#reroll').onclick = (e) => { const cost = LAWS.partyLoyalty.levels[C.laws.partyLoyalty].m.reroll || 150; if (C.pp < cost) return flash(e.target, `Needs ${cost} PP`); C.pp -= cost; C.candidates = rollCandidates(C, Math.random, 10); refreshPol(G); G.updateTop(); });
}

function techHTML(G) {
  const C = G.S.countries[G.player]; C.techQueue = C.techQueue || []; const tm = techMods(C);
  let h = `<div class="er"><span>Research Power</span><b>${Math.floor(C.rp)}</b></div><div class="note">Every 5 days your Research Power is spent on the queue in order. Each technology can absorb a limited amount per 5 days (raised by Research Efficiency). Queue up to 6. Research, Economic and Political technologies can be researched in any order; military branches require the previous technology at level 2.</div>`;
  h += `<h4>Queue (${C.techQueue.length}/6)</h4>` + (C.techQueue.length ? C.techQueue.map((id, i) => { const t = ALL_TECHS[id], lv = techLevel(C, id), cost = levelCost(t, lv), p = (C.techProg?.[id] || 0); return `<div class="qi"><span>${t.name} → Lv ${lv + 1}</span><small><button class="mini" data-up="${i}">▲</button><button class="mini" data-rm="${i}">✕</button></small><div class="bar"><i style="width:${Math.round(p / cost * 100)}%"></i></div><small>${Math.floor(p)}/${cost} RP · max ${capPerTick(t, lv, tm.researchEff || 0)}/5d</small></div>`; }).join('') : '<div class="note">Empty — click a technology below.</div>');
  for (const [b, B] of Object.entries(BRANCHES)) {
    h += `<h4>${B.name}${B.sub ? ' (Political sub-branch)' : ''}</h4><div class="techs">`;
    for (const t of B.techs) {
      const lv = techLevel(C, t.id), why = available(C, t.id), q = C.techQueue.includes(t.id);
      h += `<button class="tech ${lv >= t.max ? 'done' : ''} ${q ? 'q' : ''}" data-tech="${t.id}" ${why && lv < t.max ? 'disabled' : ''} title="${G.esc((why && lv < t.max ? why + ' — ' : '') + (t.desc || ''))}"><b>${t.name}</b><small>Lv ${lv}/${t.max}${lv < t.max ? ' · ' + levelCost(t, lv) + ' RP' : ''}</small><span class="ld">${modText(t.mods)} /lvl</span></button>`;
    }
    h += `</div>`;
  }
  return h;
}
function bindTech(G) {
  const C = G.S.countries[G.player];
  document.querySelectorAll('#pwin [data-tech]').forEach(b => b.onclick = () => { const id = b.dataset.tech; if (C.techQueue.includes(id)) C.techQueue = C.techQueue.filter(x => x !== id); else if (C.techQueue.length < 6) C.techQueue.push(id); else return flash(b, 'Queue full'); refreshPol(G); });
  document.querySelectorAll('#pwin [data-rm]').forEach(b => b.onclick = () => { C.techQueue.splice(+b.dataset.rm, 1); refreshPol(G); });
  document.querySelectorAll('#pwin [data-up]').forEach(b => b.onclick = () => { const i = +b.dataset.up; if (i > 0) { const q = C.techQueue; [q[i - 1], q[i]] = [q[i], q[i - 1]]; } refreshPol(G); });
}

function alignTag(L, C) { const a = isAligned(L, C.ideology); return `<span style="color:${a ? '#7c7' : '#999'}" title="${a ? 'Aligned with your ideological wing: +50% XP, +25% bonuses' : 'Not aligned with your ideology'}">${L.align}${a ? ' ✔' : ''}</span>`; }

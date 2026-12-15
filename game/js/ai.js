// Step to Victory - AI with HOI4-style strategies and random personalities
import { ownedProvinces, countryPop, aiEconomy, startBuild } from './sim.js';
import { aiResearch } from './techs.js';
import { aiPolitics } from './politics.js';
import { aiForm } from './formables.js';
import { acceptInvestment, canInvest } from './investments.js';
import { rollEvent, applyEvent, EVENTS } from './events.js';
import { aiDoctrines } from './doctrines.js';
import { canForcePeace, forcePeace, proposeAlliance, hireGeneral, SHIPS, recruitShip, orderFleet, isSeaId, findPath, UNITS, AIR, atWar, allies, startJustify, declareWar, endWar, createFront, borderProvinces, recruit, recruitCost } from './military.js';

export const PERSONALITIES = {
  conqueror: { name: 'Conqueror', aggression: 9, patience: 3, loyalty: 5, risk: 7, ambition: 9, army: 1.5 },
  defensive: { name: 'Defensive', aggression: 2, patience: 7, loyalty: 7, risk: 2, ambition: 2, army: 1.2, forts: true },
  industrial: { name: 'Industrialist', aggression: 4, patience: 9, loyalty: 6, risk: 4, ambition: 5, army: 0.8, econ: 1.5 },
  opportunist: { name: 'Opportunist', aggression: 6, patience: 8, loyalty: 3, risk: 5, ambition: 7, army: 1.0, opportunist: true },
  diplomat: { name: 'Diplomat', aggression: 3, patience: 6, loyalty: 9, risk: 3, ambition: 4, army: 1.0, pacts: true },
  pacifist: { name: 'Pacifist', aggression: 1, patience: 9, loyalty: 6, risk: 1, ambition: 1, army: 0.6, econ: 1.3 },
  revanchist: { name: 'Revanchist', aggression: 7, patience: 5, loyalty: 6, risk: 6, ambition: 6, army: 1.3, claims: true },
  naval: { name: 'Naval Power', aggression: 5, patience: 6, loyalty: 6, risk: 5, ambition: 6, army: 0.9, navy: 2.2 },
};
// national objectives / old rivalries (2019)
export const CLAIMS = { TUR: ['CYP', 'GRC', 'SYR'], GRC: ['TUR', 'NCY'], SRB: ['XKX', 'BIH'], RUS: ['UKR', 'GEO', 'EST', 'LVA', 'LTU'], UKR: ['RUS'], ARM: ['AZE'], AZE: ['ARM'],
  ISR: ['PSE', 'SYR', 'LBN'], SYR: ['ISR', 'TUR'], IRQ: ['KWT', 'SYR'], MAR: ['DZA'], DZA: ['MAR'], EGY: ['LBY'], LBY: ['TUN', 'EGY'], CYP: ['NCY'], NCY: ['CYP'],
  HUN: ['ROU', 'SVK', 'SRB'], ROU: ['MDA', 'HUN'], ALB: ['XKX', 'MKD'], BGR: ['MKD'], DEU: ['POL', 'AUT', 'CZE'], ITA: ['MLT', 'SVN', 'ALB'], ESP: ['PRT', 'AND'], FRA: ['MCO', 'BEL', 'AND'], GBR: ['IRL'] };

function rngFor(tag, seed) { let s = [...tag].reduce((a, c) => a * 31 + c.charCodeAt(0), seed) >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

export function initAI(S, seed = Date.now() % 100000) {
  S.aiSeed = seed;
  const keys = Object.keys(PERSONALITIES);
  for (const tag in S.countries) {
    if (tag === S.player) continue;
    const R = rngFor(tag, seed); const C = S.countries[tag];
    let pick = keys[Math.floor(R() * keys.length)];
    if (['VAT', 'MCO', 'SMR', 'LIE', 'AND'].includes(tag) && R() < 0.8) pick = 'pacifist';
    if (pick === 'naval' && !S.meta.provinces.some(p => p.tag === tag && (p.sea || []).length)) pick = 'defensive';
    const P = PERSONALITIES[pick];
    const j = (v) => Math.max(1, Math.min(10, Math.round(v + (R() - 0.5) * 4)));
    C.ai = { personality: pick, aggression: j(P.aggression), patience: j(P.patience), loyalty: j(P.loyalty), risk: j(P.risk), ambition: j(P.ambition), next: Math.floor(R() * 5), memory: {} };
  }
}
export function power(S, tag) {
  let p = 0;
  for (const u of Object.values(S.units)) if (u.tag === tag) { const U = UNITS[u.type]; p += (U.soft + U.def + U.brk * 0.5) * u.str; }
  for (const a of Object.values(S.air)) if (a.tag === tag) p += a.count * (AIR[a.type].air + AIR[a.type].ground) * 0.3;
  return p + 1;
}
function neighbours(S, tag) {
  const out = new Set();
  for (const id in S.provinces) { const P = S.provinces[id]; if (P.owner !== tag) continue; for (const a of S.meta.provinces[id - 1].adj) { const o = S.provinces[a].owner; if (o !== tag && S.countries[o]?.alive) out.add(o); } }
  return [...out];
}
function enemies(S, tag) { const out = new Set(); for (const w of S.wars) { if (w.att.includes(tag)) w.def.forEach(t => out.add(t)); if (w.def.includes(tag)) w.att.forEach(t => out.add(t)); } return [...out]; }

// runs once per in-game day for a few countries (staggered)
export function aiDaily(S, day, log) {
  // national events (about one every ~80 days per country)
  for (const tag in S.countries) {
    const C = S.countries[tag]; if (!C.alive || Math.random() > 1 / 80) continue;
    const ev = rollEvent(S, tag, Math.random); if (!ev) continue;
    if (tag === S.player) { S.pendingEvents = S.pendingEvents || []; if (S.pendingEvents.length < 3) S.pendingEvents.push(ev); }
    else { const E = EVENTS.find(e => e.key === ev.key); applyEvent(S, tag, ev, Math.floor(Math.random() * E.options.length)); }
  }
  for (const tag in S.countries) {
    const C = S.countries[tag]; if (!C.alive || tag === S.player || !C.ai) continue;
    if ((day + C.ai.next) % 5 !== 0) continue;
    aiEconomy(S, S.meta, tag);
    aiResearch(C, C.ai.personality); aiPolitics(S, tag, Math.random, C.ai.personality);
    aiMilitary(S, tag);
    if ((day + C.ai.next) % 15 === 0) aiDoctrines(C, C.ai.personality);
    aiWar(S, tag, log);
    if ((day + C.ai.next) % 30 === 0) aiDiplomacy(S, tag);
    if ((C.investments || []).length && (C.last?.balance || 0) > 0) { const o = C.investments.filter(o => !o.shady || C.ai.personality === 'opportunist').find(o => !canInvest(S, tag, o) && C.treasury - o.money > 40e6); if (o) acceptInvestment(S, tag, o.id); }
    if (day % 30 === (C.ai.next * 6) % 30 && aiForm(S, tag, S.cmap, log)) S.ownerDirty = true;
  }
}

function aiMilitary(S, tag) {
  const C = S.countries[tag], A = C.ai, P = PERSONALITIES[A.personality];
  const pop = countryPop(S, tag);
  const myUnits = Object.values(S.units).filter(u => u.tag === tag);
  const threat = enemies(S, tag).reduce((s, e) => s + power(S, e), 0) / Math.max(1, power(S, tag));
  const L = C.last; const bal = L ? L.balance : 0;
  const afford = Math.floor(((L?.income.tax || 0) + (L?.income.market || 0) + (L?.income.trade || 0)) * (C.atWar ? 0.7 : 0.4) / 32000);
  const target = Math.min(afford, Math.round(Math.max(2, pop / 2.2e6) * P.army * (1 + A.aggression / 20) * (C.atWar ? 1.6 + Math.min(1, threat * 0.3) : 1)));
  if (myUnits.length < target && C.recruits.length < 4 && (bal > 0 || C.atWar) && C.treasury > 15e6) {
    const cap = S.capitals[tag]; let at = S.provinces[cap]?.controller === tag ? cap : ownedProvinces(S, tag).find(p => p.controller === tag)?.id;
    if (at) {
      const tanks = myUnits.filter(u => u.type === 'tank').length, arts = myUnits.filter(u => u.type === 'artillery').length;
      let type = 'infantry';
      if (tanks < myUnits.length * 0.2 && (C.stock['Motor Parts'] || 0) >= 1 && (C.stock.Steel || 0) >= 0.25) type = 'tank';
      else if (arts < myUnits.length * 0.12 && C.treasury > 40e6) type = 'artillery';
      else if (myUnits.filter(u => u.type === 'antiair').length < myUnits.length * 0.06 && C.treasury > 50e6 && myUnits.length > 10) type = 'antiair';
      // tanks need Motor Parts and Steel: import them when the treasury allows
      if (tanks < myUnits.length * 0.2 && countryPop(S, tag) > 4e6 && C.treasury > 60e6 && bal > 0) for (const [r, a] of [['Motor Parts', 1.5], ['Steel', 0.5]]) if ((C.stock[r] || 0) < 3 && !(C.trade[r] > 0)) C.trade[r] = a;
      if (recruit(S, tag, type, at, false) && type !== 'infantry') recruit(S, tag, 'infantry', at, false);
    }
  }
  // air force
  const airport = ownedProvinces(S, tag).find(p => p.airport && p.controller === tag);
  const myAir = Object.values(S.air).filter(a => a.tag === tag).reduce((n, a) => n + a.count, 0); const airCap = myUnits.length * 0.4;
  if (myAir < airCap && airport && C.treasury > 80e6 && bal > 0 && (C.stock['Aircraft Parts'] || 0) < 5 && !(C.trade['Aircraft Parts'] > 0)) C.trade['Aircraft Parts'] = 2; // import parts for the air force
  if (C.trade['Aircraft Parts'] > 0 && myAir >= airCap) C.trade['Aircraft Parts'] = 0;
  if (myAir < airCap && airport && C.treasury > 60e6 && bal > 0 && (C.stock['Aircraft Parts'] || 0) >= 5 && C.recruits.filter(r => r.air).length < 1) recruit(S, tag, Math.random() < 0.6 ? 'fighter' : 'attacker', airport.id, true, 5);
  // demobilise a bit in long peace with a deficit
  if (bal < 0 && (!C.atWar || C.treasury < 0)) {
    const navy = Object.values(S.fleets).filter(f => f.tag === tag && !f.path.length);
    const exp = ['carrier', 'battleship', 'submarine', 'destroyer', 'frigate'];
    let scrapped = false;
    for (const k of exp) { const f = navy.find(f => f.ships[k] > 0); if (f && (L?.expense.military || 0) > (L?.income.tax || 0) * 0.5) { f.ships[k]--; scrapped = true; break; } }
    if (!scrapped && myUnits.length > target && myUnits.length > 0) { const u = myUnits.find(u => u.type !== 'infantry' && !u.battle) || myUnits.find(u => !u.battle); if (u) delete S.units[u.id]; }
    for (const k of ['research', 'education', 'healthcare', 'government', 'security']) if (C.econ[k] > 1) { C.econ[k]--; break; }
    if (C.econ.military > 3 && !C.atWar) C.econ.military--;
  } else if (bal > (L?.income.tax || 0) * 0.3 && C.treasury > 50e6) { for (const k of ['research', 'education', 'security', 'government', 'healthcare']) if (C.econ[k] < 4) { C.econ[k]++; break; } }
  // forts for defensive personalities on threatened borders
  if (P.forts && C.treasury > 50e6 && (C.stock.Steel || 0) >= 2) {
    const threatProv = ownedProvinces(S, tag).find(p => p.fort < 3 && S.meta.provinces[p.id - 1].adj.some(a => S.provinces[a].owner !== tag));
    if (threatProv) startBuild(S, tag, threatProv, 'fort');
  }
  // navy: coastal countries keep a small fleet
  const coastal = ownedProvinces(S, tag).filter(p => p.controller === tag && (S.meta.provinces[p.id - 1].sea || []).length);
  const fleetSize = Object.values(S.fleets).filter(f => f.tag === tag).reduce((s, f) => s + Object.values(f.ships).reduce((a, b) => a + b, 0), 0);
  if (coastal.length && bal > (L?.income.tax || 0) * 0.15 && C.treasury > 80e6 && fleetSize < Math.min(14 * (P.navy || 1), coastal.length * (P.navy || 1)) && !C.recruits.some(r => r.ship)) {
    const port = coastal.sort((a, b) => b.pop - a.pop)[0];
    recruitShip(S, tag, P.navy && C.treasury > 300e6 && Math.random() < 0.25 ? 'battleship' : C.treasury > 200e6 && Math.random() < 0.3 ? 'destroyer' : Math.random() < 0.3 ? 'submarine' : 'frigate', port.id, 1);
  }
  // fronts during war
  const ens = enemies(S, tag);
  if (!ens.length) { for (const u of myUnits) if (u.front) u.front = null; for (const f of Object.values(S.fronts)) if (f.tag === tag) delete S.fronts[f.id]; return; }
  const active = ens.filter(e => borderProvinces(S, tag, e).length);
  // fleets hunt enemy fleets / sit off enemy coasts
  for (const f of Object.values(S.fleets).filter(f => f.tag === tag && !f.path.length)) {
    const e = ens[0]; const cap = S.capitals[e]; const zs = S.meta.provinces[cap - 1]?.sea || [];
    const target = zs.length ? 60000 + zs[0] : null; if (target && target !== f.at && Math.random() < 0.3) orderFleet(S, [f.id], target);
  }
  // naval invasion when an enemy cannot be reached over land
  const overseas = ens.filter(e => !borderProvinces(S, tag, e).length);
  if (overseas.length && Math.random() < (P.navy ? 0.5 : 0.25)) {
    const e = overseas[0];
    const targets = ownedProvinces(S, e).filter(p => p.controller === e && (S.meta.provinces[p.id - 1].sea || []).length);
    const free = myUnits.filter(u => !u.battle && !u.path.length && !isSeaId(u.prov) && (!u.front || !S.fronts[u.front]) && !UNITS[u.type].defensive);
    const myNav = Object.values(S.fleets).filter(f => f.tag === tag).reduce((s, f) => s + Object.values(f.ships).reduce((a, b) => a + b, 0), 0);
    const theirNav = Object.values(S.fleets).filter(f => f.tag === e).reduce((s, f) => s + Object.values(f.ships).reduce((a, b) => a + b, 0), 0);
    if (targets.length && free.length >= 3 && myNav >= theirNav * 0.8) {
      const t = targets.sort((a, b) => a.pop - b.pop)[0];
      for (const u of free.slice(0, Math.ceil(free.length * 0.6))) { const p = findPath(S, u, t.id); if (p) { u.path = p; u.prog = 0; } }
    }
  }
  if (!active.length) return;
  const free = myUnits.filter(u => !u.front || !S.fronts[u.front]);
  for (let i = 0; i < active.length; i++) {
    const e = active[i];
    let f = Object.values(S.fronts).find(f => f.tag === tag && f.enemy === e);
    const share = free.filter((_, k) => k % active.length === i).map(u => u.id);
    if (!f && share.length) f = createFront(S, tag, share, e);
    else if (f && share.length) { for (const id of share) { S.units[id].front = f.id; f.units.push(id); } }
    if (f) {
      const ratio = power(S, tag) / Math.max(1, power(S, e));
      const need = 1.45 - A.aggression * 0.04 - A.risk * 0.03;
      f.offensive = ratio > need || (f.offensive && ratio > need - 0.25);
      f.aggr = 0.8 + A.aggression * 0.04;
      f.objective = S.capitals[e];
      if (!f.general && C.mp >= 300 && f.units.length >= 4) hireGeneral(S, tag, f.id);
    }
  }
}

function aiWar(S, tag, log) {
  const C = S.countries[tag], A = C.ai, P = PERSONALITIES[A.personality];
  const myP = power(S, tag);
  // peace
  for (const w of S.wars) {
    const mine = w.att.includes(tag) ? 'att' : w.def.includes(tag) ? 'def' : null; if (!mine) continue;
    if (w[mine][0] !== tag) continue; // only war leaders sign peace
    const other = mine === 'att' ? 'def' : 'att';
    if (canForcePeace(S, w, mine)) {
      const greedy = ['conqueror', 'revanchist', 'opportunist'].includes(A.personality) || Math.random() < 0.4;
      const terms = {};
      for (const t of w[other]) {
        if (w.goal === 'Subjugate' && t === w[other][0] && t !== S.player) terms[t] = { mode: 'puppet' };
        else if (greedy || t === S.player) terms[t] = { mode: 'all' };
        else terms[t] = { mode: 'select', provs: Object.values(S.provinces).filter(p => p.owner === t && w[mine].includes(p.controller)).map(p => p.id) };
      }
      forcePeace(S, w, mine, terms, greedy, log); break;
    }
    const ourP = w[mine].reduce((s, t) => s + power(S, t), 0), theirP = w[other].reduce((s, t) => s + power(S, t), 0);
    const tired = C.warExhaustion > 30 + A.patience * 3 || (ourP < theirP * 0.4 && C.warExhaustion > 10) || C.treasury < -60e6;
    const days = (S.time - w.start) / 864e5;
    if (tired && days > 60) {
      const leader = w[other][0];
      if (leader === S.player) { if (!S.peaceOffers.some(o => o.war === w.id)) { S.peaceOffers.push({ war: w.id, from: tag }); log(`${tag} offers you a white peace`, tag); } }
      else { const L = S.countries[leader]; if (L.warExhaustion > 20 || theirP < ourP * 1.3) endWar(S, w, null, S.meta, log); }
    }
  }
  if (C.overlord) return; // puppets don't start wars
  if (C.atWar && P.aggression < 8) return;
  if (S.wars.some(w => w.att.includes(tag) || w.def.includes(tag)) && A.ambition < 8) return;
  // declare when justified
  const ready = S.justify.find(j => j.tag === tag && j.done);
  if (ready) {
    const tP = power(S, ready.target) + [...allies(S, ready.target)].reduce((s, t) => s + power(S, t) * (S.countries[t]?.ai?.loyalty ?? 6) / 10, 0);
    if (myP > tP * (1.35 - A.risk * 0.06)) declareWar(S, tag, ready.target, log);
    else if (Math.random() < 0.05) S.justify = S.justify.filter(j => j !== ready);
    return;
  }
  if (S.justify.some(j => j.tag === tag)) return;
  // choose a target
  if (S.day < 45) return; // peaceful start
  const demo = C.ideology === 'Democracy' || C.ideology === 'Liberalism';
  const chance = (A.aggression + A.ambition) / 1100 * (demo ? 0.45 : 1) * (S.difficulty === 'Hard' ? 1.3 : S.difficulty === 'Easy' ? 0.7 : 1) * (S.day < 365 ? 0.5 : 1);
  if (Math.random() > chance) return;
  const cands = neighbours(S, tag).filter(t => S.countries[t].overlord !== tag && C.overlord !== t && !allies(S, tag).has(t) && !atWar(S, tag, t));
  let best = null, bs = 0;
  const totalPop = Object.keys(S.countries).reduce((s, t) => s + (S.countries[t].alive ? countryPop(S, t) : 0), 0);
  for (const t of cands) {
    const tP = power(S, t) + [...allies(S, t)].reduce((s, x) => s + power(S, x) * 0.5, 0);
    let sc = myP / tP;
    if ((CLAIMS[tag] || []).includes(t)) sc *= P.claims ? 2.2 : 1.4;
    if (P.opportunist && S.countries[t].atWar) sc *= 2;
    if (countryPop(S, t) / totalPop > 0.18) sc *= 1.5; // coalition against a superpower
    if (t === S.player && S.difficulty === 'Hard') sc *= 1.2;
    if (A.memory[t]) sc *= 1.3;
    if (sc > bs) { bs = sc; best = t; }
  }
  if (best && bs > 1.6 - A.risk * 0.07) { if (!startJustify(S, tag, best, (P.pacts || A.personality === 'diplomat' || countryPop(S, best) > countryPop(S, tag) * 0.6 || countryPop(S, best) < countryPop(S, tag) * 0.15) && Math.random() < 0.6 ? 'Subjugate' : 'Conquest') && best === S.player) log(`${tag} started justifying a war against you!`, tag); }
}

// alliances are built during the game: AI looks for partners of the same ideological wing,
// threatened nations look for protectors, aggressive ones look for co-belligerents
const WING = (i) => ({ Socialism: 'L', Communism: 'L', Liberalism: 'C', Democracy: 'C', Nationalism: 'R', Fascism: 'R' }[i] || 'N');
function aiDiplomacy(S, tag) {
  const C = S.countries[tag]; const A = C.ai; if (C.pp < 90 || C.atWar) return;
  const mine = allies(S, tag); if (mine.size >= 4) return;
  const want = { diplomat: 0.5, defensive: 0.4, pacifist: 0.3, naval: 0.25, industrial: 0.2, opportunist: 0.2, revanchist: 0.15, conqueror: 0.1 }[A.personality] || 0.2;
  const threatened = S.justify.some(j => j.target === tag && !j.done) || S.justify.some(j => j.target === tag);
  if (Math.random() > want + (threatened ? 0.5 : 0) + (countryPop(S, tag) < 3e6 ? 0.25 : 0)) return;
  const near = new Set(neighbours(S, tag)); for (const n of [...near]) for (const m of neighbours(S, n)) near.add(m);
  near.delete(tag);
  const cands = [...near].filter(t => S.countries[t]?.alive && t !== S.player && !mine.has(t) && !atWar(S, tag, t) && !S.justify.some(j => (j.tag === tag && j.target === t) || (j.tag === t && j.target === tag)));
  if (!cands.length) return;
  const score = (t) => (WING(S.countries[t].ideology) === WING(C.ideology) ? 3 : 0) + Math.log10(power(S, t) + 10) + (threatened ? 1 : 0) + Math.random() * 2;
  cands.sort((a, b) => score(b) - score(a));
  proposeAlliance(S, tag, cands[0], power);
}

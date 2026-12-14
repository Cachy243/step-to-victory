// Step to Victory - military: divisions, HOI4-style movement and hourly combat, fronts, air wings, wars
import { ownedProvinces, countryPop } from './sim.js';

// Unit costs follow the Rise of Nations (Roblox) wiki. Combat stats are our own HOI4-style values.
export const UNITS = {
  infantry: { name: 'Infantry', men: 10000, cost: 1e6, manpower: 10000, upkeep: 30000, days: 8, res: {}, oil: 0,
    soft: 10, hard: 2, def: 22, brk: 4, armor: 0, pierce: 4, org: 40, hardness: 0.05, speed: 4.5, icon: '⚑' },
  tank: { name: 'Tank', men: 200, cost: 5e6, manpower: 10000, upkeep: 160000, days: 20, res: { 'Motor Parts': 1, Steel: 0.25 }, oil: 1,
    soft: 24, hard: 18, def: 9, brk: 32, armor: 45, pierce: 40, org: 30, hardness: 0.75, speed: 9, icon: '◆' },
  artillery: { name: 'Artillery', men: 50, cost: 12.5e6, manpower: 2000, upkeep: 125000, days: 20, res: {}, oil: 0,
    soft: 34, hard: 6, def: 6, brk: 6, armor: 0, pierce: 8, org: 20, hardness: 0.1, speed: 3.2, icon: '✹', ranged: true },
  antiair: { name: 'Anti Aircraft', men: 10, cost: 15e6, manpower: 2500, upkeep: 32000, days: 25, res: {}, oil: 0,
    soft: 5, hard: 4, def: 8, brk: 2, armor: 0, pierce: 10, org: 20, hardness: 0.2, speed: 4, icon: '⌖', aa: 12 },
};
export const AIR = {
  fighter: { name: 'Fighter', cost: 4e6, upkeep: 28000, oil: 0.2, days: 30, res: { 'Aircraft Parts': 1 }, range: 4, air: 10, ground: 0.5 },
  attacker: { name: 'Attacker', cost: 8.5e6, upkeep: 54000, oil: 0.5, days: 45, res: { 'Aircraft Parts': 1 }, range: 3, air: 3, ground: 4, manpower: 1500 },
  bomber: { name: 'Bomber', cost: 22.5e6, upkeep: 90000, oil: 1, days: 90, res: { 'Aircraft Parts': 2 }, range: 7, air: 2, ground: 1.5, bomb: 1 },
};
export const SHIPS = {
  frigate: { name: 'Frigate', cost: 4e6, manpower: 2500, upkeep: 54000, oil: 0.15, days: 18, res: {}, atk: 4, hp: 10, asw: 4, speed: 30 },
  destroyer: { name: 'Destroyer', cost: 20e6, manpower: 7500, upkeep: 250000, oil: 2, days: 32, res: {}, atk: 12, hp: 30, asw: 8, speed: 32 },
  submarine: { name: 'Submarine', cost: 30e6, manpower: 5000, upkeep: 340000, oil: 0.5, days: 30, res: {}, atk: 22, hp: 14, asw: 0, speed: 22, sub: true },
  battleship: { name: 'Battleship', cost: 75e6, manpower: 12500, upkeep: 1615000, oil: 8, days: 60, res: { Steel: 10 }, atk: 45, hp: 140, asw: 1, speed: 24, shipyard: true, bombard: 0.06 },
  carrier: { name: 'Aircraft Carrier', cost: 150e6, manpower: 15000, upkeep: 4200000, oil: 30, days: 120, res: { Steel: 10, 'Aircraft Parts': 10 }, atk: 36, hp: 120, asw: 3, speed: 26, shipyard: true, bombard: 0.05 },
};
export const GEN_TRAITS = {
  aggressive: { name: 'Aggressive', m: { atk: 0.10, vsEntrenched: 0.10 } }, defensive: { name: 'Defensive', m: { def: 0.12 } },
  organizer: { name: 'Organizer', m: { speed: 0.10 } }, logistician: { name: 'Logistician', m: { upkeep: -0.10 } },
  frontline: { name: 'Frontline Leader', m: { xp: 0.5 } }, panzer: { name: 'Panzer Commander', m: { tankAtk: 0.15 } },
  infantryExpert: { name: 'Infantry Expert', m: { infAtk: 0.12 } }, mountaineer: { name: 'Mountaineer', m: { rough: 0.20 } },
  desertFox: { name: 'Desert Fox', m: { desert: 0.20 } }, entrencher: { name: 'Trench Master', m: { entrench: 0.25 } },
};
const GEN_FIRST = ['Viktor', 'Hans', 'Pierre', 'Giorgio', 'Mehmet', 'Juan', 'Ivan', 'Erik', 'Andrzej', 'Omar', 'Nikos', 'Lars', 'Karl', 'Luis', 'Ahmed', 'Petr'];
const GEN_LAST = ['Novak', 'Weber', 'Laurent', 'Ricci', 'Demir', 'Herrera', 'Volkov', 'Lindqvist', 'Nowak', 'Haddad', 'Pappas', 'Berg', 'Schmidt', 'Moreno', 'Farouk', 'Horak'];
const RANKS = ['Brigadier', 'Major General', 'Lieutenant General', 'General', 'Field Marshal'];
export function hireGeneral(S, tag, frontId) {
  const C = S.countries[tag]; const f = S.fronts[frontId]; if (!f) return 'No front';
  if (f.general) return 'This army already has a general';
  if (C.mp < 300) return 'Needs 300 Military Power';
  C.mp -= 300; const R = Math.random; const keys = Object.keys(GEN_TRAITS);
  f.general = { name: GEN_FIRST[Math.floor(R() * GEN_FIRST.length)] + ' ' + GEN_LAST[Math.floor(R() * GEN_LAST.length)], rank: 0, xp: 0,
    atk: +(0.04 + R() * 0.10).toFixed(3), def: +(0.03 + R() * 0.07).toFixed(3), traits: [keys[Math.floor(R() * keys.length)]] };
  return null;
}
export function generalMods(g) { const m = { atk: g.atk, def: g.def }; for (const t of g.traits) for (const k in GEN_TRAITS[t].m) m[k] = (m[k] || 0) + GEN_TRAITS[t].m[k]; return m; }
export function generalRankName(g) { return RANKS[Math.min(4, g.rank)]; }
export const isSeaId = (id) => id >= 60000;
export function nodeXY(S, id) { if (isSeaId(id)) { const z = S.seaMap[id]; return z ? [z.x, z.y] : [0, 0]; } const p = S.meta.provinces[id - 1]; return [p.x, p.y]; }
export function neighbors(S, id) {
  if (isSeaId(id)) { const z = S.seaMap[id]; return z ? z.nb : []; }
  const p = S.meta.provinces[id - 1]; return p._nb || (p._nb = [...p.adj, ...(p.sea || []).map(z => 60000 + z)]);
}
export const LAND_DOCTRINES = {
  none: { name: 'None', mods: {} },
  static: { name: 'Static Lines', desc: 'Defense, entrenchment and fortifications', mods: { groundDef: 0.15, artAtk: 0.1, entrench: 0.25, fortCost: -0.2, manpower: 0.05, stability: 3, mpGain: 0.1, atkVsEntrenched: -0.15 } },
  massed: { name: 'Massed Attack', desc: 'Cheap, numerous infantry', mods: { infCost: -0.2, infManpower: -0.25, infUpkeep: -0.2, recruitTime: -0.25, reinforce: 0.3, manpower: 0.15, weGain: -0.2, infXp: -25 } },
  special: { name: 'Specialization', desc: 'Elite infantry: quality over quantity', mods: { infAtk: 0.2, infDef: 0.15, infXp: 30, terrainAtk: 0.15, infManpower: 0.2, infUpkeep: 0.2, recruitTime: 0.35, manpower: -0.1 } },
  manoeuvre: { name: 'Manoeuvre Warfare', desc: 'Tanks, speed and breakthroughs', mods: { tankAtk: 0.25, tankSpeed: 0.2, tankXp: 20, groundAtk: 0.05, atkVsEntrenched: 0.15, mpGain: 0.1, groundDef: -0.08, tankUpkeep: 0.25, weGain: 0.15 } },
};
export const AIR_DOCTRINES = {
  none: { name: 'None', m: {} },
  mass: { name: 'Mass Production', desc: 'Airports need only 250K people, aircraft 20% cheaper', m: { airCost: -0.2 } },
  supremacy: { name: 'Special Training: Aerial Supremacy', desc: 'Fighters +25% air combat', m: { fighter: 0.25, airAtk: 0.05 } },
  bombing: { name: 'Special Training: Strategic Bombing', desc: 'Bombers +35% damage', m: { bomber: 0.35 } },
  cas: { name: 'Special Training: Close Air Support', desc: 'Attackers +30% ground support', m: { attacker: 0.30 } },
};
export const NAVAL_DOCTRINES = {
  none: { name: 'None', m: {} },
  grand: { name: 'Grand Fleet', desc: 'Battleships and carriers +20% attack, 15% cheaper', m: { capital: 0.20, capitalCost: -0.15 } },
  light: { name: 'Light Flotilla', desc: 'Destroyers and frigates +25% attack, 20% cheaper', m: { light: 0.25, lightCost: -0.20 } },
  sub: { name: 'Submarine Warfare', desc: 'Submarines +35% attack and harder to hit', m: { sub: 0.35 } },
};
const TERRAIN = { // attacker attack multiplier, tank extra, movement cost, defender entrench bonus
  plains: { atk: 1, tank: 1, move: 1, ent: 1 }, desert: { atk: 1, tank: 1, move: 1.1, ent: 1, attr: 0.002 }, forest: { atk: 0.85, tank: 0.75, move: 1.35, ent: 1.15 },
  hills: { atk: 0.8, tank: 0.8, move: 1.4, ent: 1.25 }, mountains: { atk: 0.6, tank: 0.55, move: 1.9, ent: 1.5 }, urban: { atk: 0.75, tank: 0.6, move: 1.2, ent: 1.3 },
};
// XP -> attack bonus (Rise of Nations ranks)
export function rank(xp) {
  if (xp < 60) return { name: 'Clover', atk: -1 + 0.59 * xp / 59 };
  if (xp < 100) return { name: 'Regular', atk: -0.4 + 0.39 * (xp - 60) / 39 };
  if (xp < 150) return { name: 'Trained', atk: 0.49 * (xp - 100) / 49 };
  if (xp < 250) return { name: 'Seasoned', atk: 0.5 + 0.99 * (xp - 150) / 99 };
  return { name: 'Veteran', atk: 1.5 + 0.5 * Math.min(50, xp - 250) / 50 };
}

export function attachMeta(S, meta) {
  Object.defineProperty(S, 'meta', { value: meta, enumerable: false, writable: true, configurable: true });
  S.capitals = Object.fromEntries(meta.countries.map(c => [c.tag, c.capital]));
  for (const u of Object.values(S.units || {})) if (!UNITS[u.type]) u.type = 'infantry'; // old saves: Home Guard removed
  const seaMap = {}; const base = meta.seaBase || 60000;
  for (const z of (meta.seaZones || [])) seaMap[base + z.id] = { ...z, id: base + z.id, coast: [], nb: z.adj.map(a => base + a) };
  for (const p of meta.provinces) for (const z of (p.sea || [])) { const Z = seaMap[base + z]; if (Z) { Z.coast.push(p.id); Z.nb.push(p.id); } }
  Object.defineProperty(S, 'seaMap', { value: seaMap, enumerable: false, writable: true, configurable: true });
  S.fleets = S.fleets || {};
  Object.defineProperty(S, 'cmap', { value: Object.fromEntries(meta.countries.map(c => [c.tag, c])), enumerable: false, writable: true, configurable: true });
  for (const id in (S.provinces || {})) if (!S.provinces[id].origin) S.provinces[id].origin = meta.provinces[id - 1].tag;
  for (const t in (S.countries || {})) { const C = S.countries[t]; if (C.displayName && S.cmap[t]) { S.cmap[t].name = C.displayName; S.cmap[t].color = C.displayColor; } }
}
export function initMilitary(S, meta) {
  attachMeta(S, meta);
  S.units = {}; S.air = {}; S.fleets = {}; S.nextId = 1; S.battles = {}; S.wars = []; S.justify = []; S.fronts = {}; S.relations = {};
  S.alliances = {}; S.blocs = {}; // every nation starts without allies or organizations
  for (const tag in S.countries) { const C = S.countries[tag]; C.recruits = []; C.doctrine = 'none'; C.atWar = false; }
  // starting armies scaled to population (roughly 2019 force sizes)
  const big = { RUS: 60, TUR: 40, UKR: 22, FRA: 22, GBR: 18, DEU: 18, ITA: 18, EGY: 30, POL: 14, ESP: 14, GRC: 12, DZA: 18, MAR: 12, SYR: 14, IRQ: 16, ISR: 14, IRL: 2 };
  for (const tag in S.countries) {
    const provs = ownedProvinces(S, tag); if (!provs.length) continue;
    const pop = countryPop(S, tag);
    let n = big[tag] ?? Math.max(1, Math.min(12, Math.round(pop / 2.5e6)));
    const tax = S.countries[tag].last?.income?.tax ?? (S.countries[tag]._taxEst || 0);
    n = Math.min(n, Math.floor(tax * 0.4 / 30000));
    if (n <= 0) { if (tax > 30000 * 2) addUnit(S, tag, 'infantry', S.provinces[meta.countries.find(c => c.tag === tag).capital].id); continue; }
    const cap = meta.countries.find(c => c.tag === tag).capital;
    const sorted = provs.sort((a, b) => b.pop - a.pop);
    for (let i = 0; i < n; i++) {
      const p = i < 2 ? S.provinces[cap] : sorted[i % Math.min(sorted.length, 8)];
      const type = i % 5 === 3 && pop > 8e6 ? 'tank' : i % 7 === 5 && pop > 8e6 ? 'artillery' : 'infantry';
      addUnit(S, tag, type, p.id);
    }
    if (pop > 5e6) addAir(S, tag, 'fighter', cap, Math.min(30, Math.round(pop / 2.5e6)));
    const NAVY = { GBR: { destroyer: 3, frigate: 6, submarine: 2 }, FRA: { destroyer: 2, frigate: 6, submarine: 2 }, ITA: { destroyer: 2, frigate: 6, submarine: 2 }, RUS: { destroyer: 2, frigate: 4, submarine: 3 },
      TUR: { frigate: 8, submarine: 3 }, ESP: { frigate: 5, submarine: 1 }, GRC: { frigate: 6, submarine: 2 }, DEU: { frigate: 5, submarine: 2 }, EGY: { frigate: 4, submarine: 2 }, DZA: { frigate: 3, submarine: 1 },
      NLD: { frigate: 4, submarine: 1 }, NOR: { frigate: 3, submarine: 2 }, SWE: { frigate: 3, submarine: 2 }, POL: { frigate: 1, submarine: 1 }, ISR: { frigate: 2, submarine: 2 }, PRT: { frigate: 3 }, DNK: { frigate: 3 }, UKR: { frigate: 1 } };
    const nv = NAVY[tag];
    if (nv) { let navyUp = 0; for (const k in nv) navyUp += SHIPS[k].upkeep * nv[k]; if (navyUp > tax * 0.15) { const f = tax * 0.15 / navyUp; for (const k in nv) nv[k] = Math.floor(nv[k] * f); } }
    if (nv && Object.values(nv).some(x => x > 0)) { const port = [S.provinces[cap], ...sorted].find(p => (meta.provinces[p.id - 1].sea || []).length); if (port) { const f = addFleet(S, tag, 60000 + meta.provinces[port.id - 1].sea[0]); for (const k in nv) f.ships[k] = nv[k]; S.provinces[port.id].shipyard = true; } }
    if (pop > 30e6) addAir(S, tag, 'attacker', cap, Math.round(pop / 4e6));
  }
}
export function addUnit(S, tag, type, prov) {
  const U = UNITS[type]; const id = S.nextId++;
  const C = S.countries[tag]; const dm = LAND_DOCTRINES[C.doctrine || 'none'].mods;
  let xp = U.xp || 75; if (type === 'infantry') xp += dm.infXp || 0; if (type === 'tank') xp += dm.tankXp || 0;
  S.units[id] = { id, tag, type, prov, str: 1, org: 1, xp, path: [], prog: 0, ent: 0, siege: 0, front: null };
  return S.units[id];
}
export function addFleet(S, tag, at) { const id = S.nextId++; S.fleets[id] = { id, tag, at, ships: {}, dmg: {}, path: [], prog: 0 }; return S.fleets[id]; }
export function fleetPower(S, f) { const C = S.countries[f.tag]; const m = 1 + ((C.milMods || {}).navalAtk || 0); const nd = NAVAL_DOCTRINES[C.navalDoctrine || 'none'].m; let a = 0, hp = 0; for (const k in f.ships) { const dm = 1 + ((k === 'battleship' || k === 'carrier') ? nd.capital || 0 : (k === 'destroyer' || k === 'frigate') ? nd.light || 0 : k === 'submarine' ? nd.sub || 0 : 0); a += SHIPS[k].atk * f.ships[k] * m * dm; hp += SHIPS[k].hp * f.ships[k]; } return { atk: a, hp }; }
export function addAir(S, tag, type, base, count) {
  const ex = Object.values(S.air).find(a => a.tag === tag && a.type === type && a.base === base);
  if (ex) { ex.count += count; return ex; }
  const id = S.nextId++; S.air[id] = { id, tag, type, base, count, mission: 'auto' }; return S.air[id];
}

// ---------- wars & relations ----------
export function atWar(S, a, b) { if (a === b) return false; for (const w of S.wars) if ((w.att.includes(a) && w.def.includes(b)) || (w.att.includes(b) && w.def.includes(a))) return true; return false; }
export function allies(S, a) { const out = new Set(); for (const k in S.alliances) if (S.alliances[k].includes(a)) for (const t of S.alliances[k]) if (t !== a) out.add(t); for (const w of S.wars) { if (w.att.includes(a)) w.att.forEach(t => t !== a && out.add(t)); if (w.def.includes(a)) w.def.forEach(t => t !== a && out.add(t)); } return out; }
function friendly(S, a, b) { if (a === b) return true; for (const w of S.wars) if ((w.att.includes(a) && w.att.includes(b)) || (w.def.includes(a) && w.def.includes(b))) return true; return false; }
export function canEnter(S, tag, prov) { if (isSeaId(prov)) return true; const c = S.provinces[prov].controller; return c === tag || friendly(S, tag, c) || atWar(S, tag, c); }
export function justifyDays(S, target, tag) { const p = countryPop(S, target); const m = (tag && S.countries[tag]._mods) || {}; return Math.max(5, Math.round((20 + Math.min(55, Math.sqrt(p / 1e6) * 6)) * Math.max(0.1, 1 + (m.justifyTime || 0)))); }
export function proposeAlliance(S, tag, target, powerFn) {
  if (allies(S, tag).has(target)) return 'Already allied';
  if (atWar(S, tag, target)) return 'You are at war';
  const C = S.countries[tag], T = S.countries[target]; if (C.pp < 50) return 'Needs 50 Political Power';
  C.pp -= 50;
  const A = T.ai || { personality: 'diplomat', loyalty: 6 };
  const wing = (i) => ({ Socialism: 'L', Communism: 'L', Liberalism: 'C', Democracy: 'C', Nationalism: 'R', Fascism: 'R' }[i] || 'N');
  let score = (A.personality === 'diplomat' ? 3 : A.personality === 'defensive' ? 2 : A.personality === 'conqueror' ? -1 : 0) + (A.loyalty - 5) * 0.4;
  if (wing(C.ideology) === wing(T.ideology)) score += 1.5;
  if (S.justify.some(j => j.target === target)) score += 2; // threatened
  for (const w of S.wars) if ((w.att.includes(target) || w.def.includes(target)) && !w.att.includes(tag) && !w.def.includes(tag)) score += 1;
  if (powerFn) score += Math.min(2, Math.log2((powerFn(S, tag) + 1) / (powerFn(S, target) + 1)));
  if (S.justify.some(j => j.tag === tag && j.target === target)) score -= 5;
  if (score < 1.5) return 'Refused';
  const key = 'Pact-' + (S.nextId++); S.alliances[key] = [tag, target];
  return null;
}
export function leaveAlliances(S, tag) { let n = 0; for (const k in S.alliances) { if (S.alliances[k].includes(tag)) { S.alliances[k] = S.alliances[k].filter(t => t !== tag); n++; if (S.alliances[k].length < 2) delete S.alliances[k]; } } return n; }
export function startJustify(S, tag, target, kind = 'Conquest') {
  if (S.justify.some(j => j.tag === tag && j.target === target)) return 'Already justifying';
  if (allies(S, tag).has(target)) return 'You are allied — leave the alliance first';
  const C = S.countries[tag]; const cost = kind === 'Conquest' ? 25 : 40;
  if (kind === 'Liberation' && !Object.values(S.provinces).some(p => p.owner === target && p.origin && p.origin !== target)) return 'They hold no conquered nations';
  if (C.pp < cost) return `Needs ${cost} Political Power`;
  C.pp -= cost; const d = justifyDays(S, target, tag);
  const dd = kind === 'Liberation' && (C.ideology === 'Democracy' || C.ideology === 'Liberalism') ? Math.max(3, Math.round(d * 0.1)) : d;
  S.justify.push({ tag, target, kind, days: dd, total: dd, done: false });
  return null;
}
export function declareWar(S, tag, target, log) {
  const j = S.justify.find(j => j.tag === tag && j.target === target && j.done);
  if (!j) return 'You must justify a war goal first';
  if (atWar(S, tag, target)) return 'Already at war';
  if (S.countries[target].overlord === tag) return 'Your puppet';
  S.justify = S.justify.filter(x => x !== j);
  const w = { id: S.nextId++, att: [tag], def: [target], start: S.time, goal: j.kind, leaderA: tag, leaderD: target };
  S.wars.push(w);
  // call alliances: defenders' allies join if loyal enough; attacker allies only if same alliance and aggressive
  for (const k in S.alliances) {
    const A = S.alliances[k];
    if (A.includes(target) && !A.includes(tag)) for (const t of A) if (t !== target && !w.def.includes(t) && !w.att.includes(t) && S.countries[t]?.alive && (S.countries[t].ai?.loyalty ?? 6) >= 4) w.def.push(t);
  }
  for (const [t, C2] of Object.entries(S.countries)) if (C2.alive && C2.overlord) { if (w.att.includes(C2.overlord) && !w.att.includes(t) && !w.def.includes(t)) w.att.push(t); else if (w.def.includes(C2.overlord) && !w.def.includes(t) && !w.att.includes(t)) w.def.push(t); }
  if (S.countries[target].overlord && !w.def.includes(S.countries[target].overlord) && S.countries[target].overlord !== tag) w.def.push(S.countries[target].overlord);
  for (const t of [...w.att, ...w.def]) S.countries[t].atWar = true;
  log && log(`${tag} declared war on ${target}${w.def.length > 1 ? ' (' + (w.def.length - 1) + ' allies joined)' : ''}`);
  return null;
}
export function endWar(S, w, winner, meta, log, silent) {
  // transfer occupied provinces: winner side keeps what it controls of the loser side
  const loserSide = winner === 'att' ? w.def : w.att; const winSide = winner === 'att' ? w.att : w.def;
  const subjugate = winner === 'att' && w.goal === 'Subjugate';
  const liberation = winner === 'att' && w.goal === 'Liberation';
  if (liberation) {
    // free every nation the defender had conquered (all its provinces whose original owner is someone else)
    const freed = new Set();
    for (const id in S.provinces) { const p = S.provinces[id]; if (loserSide.includes(p.owner) && p.origin && p.origin !== p.owner && S.countries[p.origin]) { p.owner = p.origin; p.controller = p.origin; freed.add(p.origin); } }
    for (const t of freed) { const C = S.countries[t]; C.alive = true; C.atWar = false; C.warExhaustion = 0; if (C.treasury < 20e6) C.treasury = 20e6; const cap = S.capitals[t]; if (S.provinces[cap]?.owner === t) addUnit(S, t, 'infantry', cap); }
    if (freed.size) log && log(`Liberated: ${[...freed].join(', ')}`);
  }
  if (winner && !subjugate && !liberation) for (const id in S.provinces) { const p = S.provinces[id]; if (loserSide.includes(p.owner) && winSide.includes(p.controller)) { p.owner = p.controller; p.conq = S.day; } }
  if (winner) {
    const wl = winSide[0];
    for (const t of loserSide) {
      const L = S.countries[t], Wc = S.countries[wl]; if (!L || !Wc) continue;
      if (L.treasury > 0) { const take = L.treasury * 0.5; L.treasury -= take; Wc.treasury += take; }
      S.reparations = S.reparations || []; S.reparations.push({ from: t, to: wl, until: S.time + 365 * 864e5, rate: 0.25 });
      if (subjugate && t === w.def[0]) { L.overlord = wl; for (const id in S.provinces) { const p = S.provinces[id]; if (p.owner === t) p.controller = t; } log && log(`${t} became a puppet of ${wl}`); }
    }
  }
  for (const id in S.provinces) { const p = S.provinces[id]; if ([...w.att, ...w.def].includes(p.owner) && p.controller !== p.owner && !S.wars.some(x => x !== w && atWar(S, p.owner, p.controller))) p.controller = p.owner; }
  S.wars = S.wars.filter(x => x !== w);
  for (const t of [...w.att, ...w.def]) {
    const C = S.countries[t]; C.atWar = S.wars.some(x => x.att.includes(t) || x.def.includes(t));
    if (!ownedProvinces(S, t).length) { C.alive = false; for (const u of Object.values(S.units)) if (u.tag === t) delete S.units[u.id]; for (const a of Object.values(S.air)) if (a.tag === t) delete S.air[a.id]; for (const f of Object.values(S.fleets)) if (f.tag === t) delete S.fleets[f.id]; }
    if (!C.atWar) C.warExhaustion = Math.max(0, C.warExhaustion * 0.5);
  }
  // units standing in foreign territory go home
  for (const u of Object.values(S.units)) { const c = isSeaId(u.prov) ? null : S.provinces[u.prov].controller; if (c !== u.tag && !friendly(S, u.tag, c)) { const home = nearestOwn(S, u.tag, u.prov); if (home) { u.prov = home; u.path = []; u.battle = null; } else delete S.units[u.id]; } }
  for (const k in S.battles) delete S.battles[k];
  if (!silent) log && log(winner ? `Peace: ${winSide.join(', ')} won the war against ${loserSide.join(', ')}` : `White peace between ${w.att[0]} and ${w.def[0]}`);
}
function nearestOwn(S, tag, from) { const seen = new Set([from]); let q = [from]; let it = 0; while (q.length && it++ < 400) { const n = []; for (const id of q) { if (!isSeaId(id) && S.provinces[id].controller === tag) return id; for (const a of neighbors(S, id)) if (!seen.has(a)) { seen.add(a); n.push(a); } } q = n; } return null; }
export const LAND_MS = 8000, SEA_MULT = 0.6;
// 'dead' = enemy warships and none of ours; 'hold' = both present (naval battle decides); null = safe
function seaThreat(S, tag, zone) {
  let mine = false, theirs = false;
  for (const f of Object.values(S.fleets)) if (f.at === zone && Object.values(f.ships).some(n => n > 0)) { if (f.tag === tag || friendly(S, tag, f.tag)) mine = true; else if (atWar(S, tag, f.tag)) theirs = true; }
  return theirs ? (mine ? 'hold' : 'dead') : null;
}
// real-time landing countdown (called from the render loop while the game is running)
export function landingTick(S, ms) { for (const id in S.units) { const u = S.units[id]; if (u.landMs > 0) u.landMs -= ms; } }
function seaDanger(S, tag, zone) {
  let mine = 0, theirs = 0;
  for (const f of Object.values(S.fleets)) if (f.at === zone) { const p = fleetPower(S, f).atk; if (f.tag === tag || friendly(S, tag, f.tag)) mine += p; else if (atWar(S, tag, f.tag)) theirs += p; }
  return theirs > mine ? Math.min(1, (theirs - mine) / (theirs + 10)) : 0;
}

// ---------- movement ----------
const KM_PER_PX = (y, meta) => { const lat = 2 * Math.atan(Math.exp(Math.log(Math.tan(Math.PI / 4 + meta.lat1 * Math.PI / 360)) - y / meta.height * (Math.log(Math.tan(Math.PI / 4 + meta.lat1 * Math.PI / 360)) - Math.log(Math.tan(Math.PI / 4 + meta.lat0 * Math.PI / 360))))) - Math.PI / 2; return 111.32 * Math.cos(lat) * (meta.lon1 - meta.lon0) / meta.width; };
export function travelHours(S, u, from, to) {
  const m = S.meta;
  if (isSeaId(from) || isSeaId(to)) {
    const [ax, ay] = nodeXY(S, from), [bx, by] = nodeXY(S, to);
    const dist = Math.hypot(ax - bx, ay - by) * KM_PER_PX((ay + by) / 2, m);
    return Math.max(4, dist / 16) + (!isSeaId(from) && isSeaId(to) ? 14 : 0);
  }
  const a = m.provinces[from - 1], b = m.provinces[to - 1];
  const dist = Math.hypot(a.x - b.x, a.y - b.y) * KM_PER_PX((a.y + b.y) / 2, m);
  const C = S.countries[u.tag]; const dm = LAND_DOCTRINES[C.doctrine || 'none'].mods;
  let spd = UNITS[u.type].speed * (u.type === 'tank' ? 1 + (dm.tankSpeed || 0) : 1);
  const P = S.provinces[to]; spd *= 0.75 + 0.05 * P.infra;
  const gen = u.front && S.fronts[u.front]?.general; if (gen) spd *= 1 + (generalMods(gen).speed || 0);
  spd *= 1 + ((C.milMods || {}).groundSpeed || 0);
  return Math.max(4, dist / spd * TERRAIN[m.provinces[to - 1].terrain].move);
}
export function findPath(S, u, target) {
  if (u.prov === target) return [];
  const m = S.meta; const dist = new Map([[u.prov, 0]]); const prev = new Map(); const open = [[0, u.prov]];
  while (open.length) {
    open.sort((a, b) => a[0] - b[0]); const [d, cur] = open.shift();
    if (cur === target) break; if (d > (dist.get(cur) ?? 1e9)) continue;
    for (const nb of neighbors(S, cur)) {
      if (!canEnter(S, u.tag, nb)) continue;
      const nd = d + travelHours(S, u, cur, nb) + (!isSeaId(nb) && S.provinces[nb].controller !== u.tag && atWar(S, u.tag, S.provinces[nb].controller) ? 30 : 0) + (isSeaId(nb) ? 8 : 0);
      if (nd < (dist.get(nb) ?? 1e9)) { dist.set(nb, nd); prev.set(nb, cur); open.push([nd, nb]); }
    }
    if (open.length > 6000) break;
  }
  if (!prev.has(target)) return null;
  const path = []; let c = target; while (c !== u.prov) { path.unshift(c); c = prev.get(c); }
  return path;
}
export function orderMove(S, ids, target) {
  let ok = 0;
  for (const id of ids) { const u = S.units[id]; if (!u) continue; const p = findPath(S, u, target); if (p) { u.path = p; u.prog = 0; u.front = null; u.siege = 0; ok++; } }
  return ok;
}

// ---------- supply ----------
function supplied(S) {
  // provinces connected (through friendly controlled land) to the owner's capital
  const out = {};
  for (const tag in S.countries) {
    const C = S.countries[tag]; if (!C.alive) continue;
    const cap = S.capitals[tag]; const set = new Set();
    let start = S.provinces[cap]?.controller === tag ? [cap] : ownedProvinces(S, tag).filter(p => p.controller === tag).map(p => p.id).slice(0, 1);
    const q = [...start]; start.forEach(x => set.add(x));
    while (q.length) { const id = q.pop(); for (const a of S.meta.provinces[id - 1].adj) { if (set.has(a)) continue; const c = S.provinces[a].controller; if (c === tag || friendly(S, tag, c)) { set.add(a); q.push(a); } } }
    out[tag] = set;
  }
  return out;
}

// ---------- combat ----------
function unitPower(S, u, role, prov) {
  const U = UNITS[u.type], C = S.countries[u.tag];
  const dm = LAND_DOCTRINES[C.doctrine || 'none'].mods; const mm = C.milMods || {};
  const rd = C.readiness ?? 1;
  const xp = 1 + rank(u.xp).atk * 0.5;
  const ter = TERRAIN[S.meta.provinces[prov - 1].terrain];
  const gen = u.front && S.fronts[u.front]?.general; const gm = gen ? generalMods(gen) : {};
  const terName = S.meta.provinces[prov - 1].terrain;
  let atkMul = rd * xp * (1 + (dm.groundAtk || 0) + (mm.groundAtk || 0) + (gm.atk || 0) + (u.type === 'tank' ? gm.tankAtk || 0 : 0) + (u.type === 'infantry' ? gm.infAtk || 0 : 0) + ((terName === 'mountains' || terName === 'hills' || terName === 'forest') ? gm.rough || 0 : 0) + (terName === 'desert' ? gm.desert || 0 : 0));
  if (u.type === 'infantry') atkMul *= 1 + (dm.infAtk || 0) + (mm.infAtk || 0);
  if (u.type === 'tank') atkMul *= 1 + (dm.tankAtk || 0) + (mm.tankAtk || 0);
  if (u.type === 'artillery') atkMul *= 1 + (dm.artAtk || 0) + (mm.artAtk || 0);
  if (u.type === 'antiair') atkMul *= 1 + (mm.aaAtk || 0);
  let defMul = rd * (1 + (dm.groundDef || 0) + (mm.groundDef || 0) + (gm.def || 0)) * (u.type === 'infantry' ? 1 + (dm.infDef || 0) + (mm.infDef || 0) : u.type === 'tank' ? 1 + (mm.tankDef || 0) : 1);
  if (role === 'A') { atkMul *= ter.atk * (u.type === 'tank' ? ter.tank : 1) * (1 + (dm.terrainAtk || 0) * (ter.atk < 1 ? 1 : 0)); }
  else { atkMul *= 1 + 0.25 * u.ent * ter.ent * (1 + (dm.entrench || 0) + (gm.entrench || 0)); defMul *= 1 + 0.15 * u.ent + 0.1 * (S.provinces[prov].fort || 0); }
  if (isSeaId(u.prov) && !(u.landMs <= 0)) { atkMul *= SEA_MULT; defMul *= SEA_MULT; } // still at sea / landing
  const s = Math.max(0.05, u.str);
  return { soft: U.soft * atkMul * s, hard: U.hard * atkMul * s, def: U.def * defMul * s, brk: U.brk * atkMul * s, armor: U.armor, pierce: U.pierce, hardness: U.hardness };
}
function sideStats(list) { const t = { soft: 0, hard: 0, def: 0, brk: 0, armor: 0, pierce: 0, hardness: 0, n: list.length }; for (const x of list) { for (const k of ['soft', 'hard', 'def', 'brk']) t[k] += x.p[k]; t.armor = Math.max(t.armor, x.p.armor); t.pierce = Math.max(t.pierce, x.p.pierce); t.hardness += x.p.hardness; } t.hardness /= Math.max(1, list.length); return t; }
function hits(att, tgtDefense, tgt) {
  const a = att.soft * (1 - tgt.hardness) + att.hard * tgt.hardness;
  const blocked = Math.min(a, tgtDefense); return blocked * 0.1 + (a - blocked) * 0.4;
}
export function battleStep(S, b, log) {
  const prov = b.prov; const P = S.provinces[prov];
  const defTag = P.controller;
  let A = b.att.map(id => S.units[id]).filter(u => u && u.battle === prov && u.org > 0.05);
  const D = (S._byProv?.get(prov) || Object.values(S.units)).filter(u => S.units[u.id] && u.prov === prov && (u.tag === defTag || friendly(S, u.tag, defTag)) && A.some(a => atWar(S, a.tag, u.tag)));
  b.att = A.map(u => u.id);
  if (!A.length) { for (const u of D) u.battle = null; delete S.battles[prov]; return; }
  if (!D.length) { // attackers win -> advance
    for (const u of A) { u.battle = null; }
    delete S.battles[prov]; return;
  }
  for (const u of D) u.battle = prov;
  // ranged support: artillery in adjacent friendly provinces
  const dirs = new Set(A.map(u => u.prov)).size;
  const width = 6 + 3 * dirs;
  A.sort((x, y) => y.org * y.str - x.org * x.str); D.sort((x, y) => y.org * y.str - x.org * x.str);
  const Af = A.slice(0, width).map(u => ({ u, p: unitPower(S, u, 'A', prov) }));
  const Df = D.slice(0, width + 2).map(u => ({ u, p: unitPower(S, u, 'D', prov) }));
  const sa = sideStats(Af), sd = sideStats(Df);
  const flank = 1 + 0.1 * (dirs - 1);
  const cas = airSupport(S, A[0].tag, prov, defTag);
  const casD = airSupport(S, defTag, prov, A[0].tag);
  const mmA = S.countries[A[0].tag].milMods || {};
  const river = (b.river ? Math.min(1, 0.75 + (mmA.river || 0)) : 1);
  let bomb = 0; for (const z of (S.meta.provinces[prov - 1].sea || [])) for (const f of Object.values(S.fleets)) if (f.at === 60000 + z && f.tag === A[0].tag) for (const k in f.ships) bomb += (SHIPS[k].bombard || 0) * f.ships[k];
  sa.soft *= 1 + Math.min(0.3, bomb); sa.hard *= 1 + Math.min(0.3, bomb);
  sa.soft *= flank * river * (1 + cas); sa.hard *= flank * river * (1 + cas);
  sd.soft *= 1 + casD; sd.hard *= 1 + casD;
  const hitD = hits(sa, sd.def, sd) * (sa.pierce < sd.armor ? 0.5 : 1) * (sd.pierce < sa.armor ? 1 : 1);
  const hitA = hits(sd, sa.brk, sa) * (sd.pierce < sa.armor ? 0.5 : 1);
  const dmg = (list, h) => {
    const per = h / Math.max(1, list.length);
    for (const x of list) {
      const U = UNITS[x.u.type];
      x.u.org = Math.max(0, x.u.org - per * 0.0042 / (U.org / 30));
      const loss = per * 0.0011 / Math.sqrt(U.men / 4000 + 1) * (x.u.type === 'tank' ? 0.7 : 1);
      x.u.str = Math.max(0, x.u.str - loss);
      x.u.xp = Math.min(300, x.u.xp + 0.02);
      const gg = x.u.front && S.fronts[x.u.front]?.general; if (gg) { gg.xp += 0.05 * (1 + (generalMods(gg).xp || 0)); const need = 40 * Math.pow(2.2, gg.rank); if (gg.xp >= need && gg.rank < 4) { gg.xp -= need; gg.rank++; gg.atk = +(gg.atk * 1.15).toFixed(3); gg.def = +(gg.def * 1.15).toFixed(3); const keys = Object.keys(GEN_TRAITS).filter(k => !gg.traits.includes(k)); if (keys.length) gg.traits.push(keys[Math.floor(Math.random() * keys.length)]); if (x.u.tag === S.player) log && log(`General ${gg.name} promoted to ${RANKS[gg.rank]}`); } }
      const C = S.countries[x.u.tag]; C.warExhaustion = Math.min(100, C.warExhaustion + loss * 1.6 * (1 + (LAND_DOCTRINES[C.doctrine || 'none'].mods.weGain || 0) + ((C.milMods || {}).weGain || 0) * 20));
      C.lossesMen = (C.lossesMen || 0) + loss * U.men;
    }
  };
  dmg(Df, hitD); dmg(Af, hitA);
  b.hours = (b.hours || 0) + 1;
  const orgA = Af.reduce((s, x) => s + x.u.org, 0) / Af.length, orgD = Df.reduce((s, x) => s + x.u.org, 0) / Df.length;
  b.progress = orgA / (orgA + orgD + 1e-6);
  // destroyed units
  for (const x of [...Af, ...Df]) if (x.u.str <= 0.02) { delete S.units[x.u.id]; }
  // defender retreat
  for (const x of Df) {
    const u = x.u; if (!S.units[u.id] || u.org > 0.06) continue;
    const back = S.meta.provinces[prov - 1].adj.filter(a => { const c = S.provinces[a].controller; return (c === u.tag || friendly(S, u.tag, c)) && !S.battles[a]; });
    if (back.length) { u.prov = back[(u.id) % back.length]; u.battle = null; u.ent = 0; u.path = []; u.prog = 0; }
    else { delete S.units[u.id]; log && log(`A ${UNITS[u.type].name} division of ${u.tag} was destroyed (encircled)`, u.tag); }
  }
  for (const x of Af) { if (S.units[x.u.id] && x.u.org <= 0.06) { x.u.battle = null; x.u.path = []; x.u.prog = 0; } }
}
function airSupport(S, tag, prov, enemy) {
  const m = S.airCache; if (!m) return 0;
  const mine = (m[tag]?.[prov]?.ground || 0), theirAir = (m[enemy]?.[prov]?.air || 0), aa = S.aaCache?.[enemy]?.[prov] || 0;
  const eff = mine * Math.max(0.2, 1 - theirAir / (mine * 2 + theirAir + 1e-6)) * Math.max(0.3, 1 - aa / 60);
  return Math.min(0.35, eff / 400);
}
function rebuildAirCache(S) {
  const cache = {}; const aa = {};
  for (const a of Object.values(S.air)) {
    const A = AIR[a.type]; const t = cache[a.tag] = cache[a.tag] || {};
    const ad = AIR_DOCTRINES[S.countries[a.tag]?.airDoctrine || 'none'].m; const mm = S.countries[a.tag]?.milMods || {};
    const airMul = (1 + (ad.airAtk || 0) + (mm.airAtk || 0) + (a.type === 'fighter' ? (ad.fighter || 0) + (mm.fighterAtk || 0) : 0));
    const gMul = (1 + (mm.airAtk || 0) + (a.type === 'attacker' ? (ad.attacker || 0) + (mm.attackerAtk || 0) : 0) + (a.type === 'bomber' ? (ad.bomber || 0) + (mm.bomberAtk || 0) : 0));
    // BFS range from base
    let front = [a.base]; const seen = new Set(front);
    for (let r = 0; r <= A.range + Math.round(mm.airRange || 0); r++) {
      const nf = [];
      for (const id of front) { const c = t[id] = t[id] || { air: 0, ground: 0 }; c.air += a.count * A.air * airMul; c.ground += a.count * A.ground * gMul; for (const n of S.meta.provinces[id - 1].adj) if (!seen.has(n)) { seen.add(n); nf.push(n); } }
      front = nf;
    }
  }
  for (const u of Object.values(S.units)) if (UNITS[u.type].aa) { const t = aa[u.tag] = aa[u.tag] || {}; t[u.prov] = (t[u.prov] || 0) + UNITS[u.type].aa * u.str; for (const n of S.meta.provinces[u.prov - 1].adj) t[n] = (t[n] || 0) + UNITS[u.type].aa * u.str * 0.5; }
  S.airCache = cache; S.aaCache = aa;
}

// ---------- hourly update ----------
function indexUnits(S) { const m = new Map(); for (const u of Object.values(S.units)) { let a = m.get(u.prov); if (!a) m.set(u.prov, a = []); a.push(u); } S._byProv = m; return m; }
export function hourly(S, log) {
  const meta = S.meta;
  const byProv = indexUnits(S);
  for (const id in S.units) {
    const u = S.units[id]; if (!u) continue;
    if (!S.realTime && u.landMs > 0) u.landMs -= LAND_MS / 20; // headless sims: ~20 game hours
    if (isSeaId(u.prov)) { // at sea: any enemy warship annihilates transports unless our own ships are there to fight it
      const th = seaThreat(S, u.tag, u.prov);
      if (th === 'dead') { if (u.battle && S.battles[u.battle]) S.battles[u.battle].att = S.battles[u.battle].att.filter(x => x !== u.id); delete S.units[u.id]; log && log(`A ${UNITS[u.type].name} division of ${u.tag} was annihilated at sea`, u.tag); continue; }
      if (th === 'hold') continue; // waiting for the naval battle to be decided
      if (!u.path.length && !u.battle) { const home = nearestOwn(S, u.tag, u.prov); if (home) { const p = findPath(S, u, home); if (p) u.path = p; } }
    }
    if (u.battle) { if (S.battles[u.battle]) continue; u.battle = null; }
    if (u.siege > 0) {
      u.siege--;
      const P = S.provinces[u.prov];
      if (!atWar(S, u.tag, P.controller)) { u.siege = 0; continue; }
      if (u.siege <= 0) { const winner = warLeaderFor(S, u.tag, P.owner); P.controller = winner; onControlChange(S, u.prov, log); }
      continue;
    }
    if (!u.path.length) { u.ent = Math.min(1, u.ent + 1 / 120); u.org = Math.min(1, u.org + 0.004); continue; }
    const next = u.path[0];
    if (!canEnter(S, u.tag, next)) { u.path = []; continue; }
    const nc = isSeaId(next) ? null : S.provinces[next].controller;
    const there = byProv.get(next) || [];
    const landing = isSeaId(u.prov) && !isSeaId(next);
    if (landing && u.landMs == null) u.landMs = LAND_MS; // landing takes 8 real seconds (stats x0.6 until done)
    if (!isSeaId(next) && there.some(o => atWar(S, u.tag, o.tag))) {
      // attack: join or create battle
      if (UNITS[u.type].defensive) { u.path = []; continue; }
      const b = S.battles[next] || (S.battles[next] = { prov: next, att: [], start: S.time, hours: 0, river: false, amph: false });
      if (isSeaId(u.prov)) b.amph = true;
      if ((S.meta.provinces[next - 1].riv || []).includes(u.prov)) b.river = true;
      if (!b.att.includes(u.id)) b.att.push(u.id); u.battle = next; u.ent = 0; continue;
    }
    if (landing && u.landMs > 0) continue; // still landing
    u.prog += 1;
    const need = landing ? 1 : travelHours(S, u, u.prov, next);
    if (u.prog >= need) {
      u.prov = next; u.path.shift(); u.prog = 0; u.ent = 0; if (!isSeaId(next)) u.landMs = null;
      if (nc && atWar(S, u.tag, nc)) { // occupy
        const P = S.provinces[next];
        u.siege = Math.round(4 + Math.min(72, P.pop / 120000) + P.fort * 24);
        u.path = [];
      }
    }
  }
  for (const k in S.battles) battleStep(S, S.battles[k], log);
  fleetsHourly(S, log);
}
function fleetsHourly(S, log) {
  const byZone = {};
  for (const f of Object.values(S.fleets)) {
    if (!Object.values(f.ships).some(n => n > 0)) { delete S.fleets[f.id]; continue; }
    if (f.path.length) {
      const next = f.path[0]; f.prog += 1;
      const [ax, ay] = nodeXY(S, f.at), [bx, by] = nodeXY(S, next);
      const spd = Math.min(...Object.keys(f.ships).filter(k => f.ships[k] > 0).map(k => SHIPS[k].speed));
      if (f.prog >= Math.max(3, Math.hypot(ax - bx, ay - by) * KM_PER_PX((ay + by) / 2, S.meta) / spd)) { f.at = next; f.path.shift(); f.prog = 0; }
    }
    (byZone[f.at] = byZone[f.at] || []).push(f);
  }
  for (const z in byZone) {
    const fs = byZone[z]; if (fs.length < 2) continue;
    for (const a of fs) for (const b of fs) {
      if (a === b || !atWar(S, a.tag, b.tag)) continue;
      const pa = fleetPower(S, a); const pb = fleetPower(S, b); if (pb.hp <= 0) continue;
      let dmg = pa.atk * 0.03; // damage dealt by a to b this hour, spread by hull points
      for (const k in b.ships) { if (!b.ships[k]) continue; const share = SHIPS[k].hp * b.ships[k] / pb.hp; b.dmg[k] = (b.dmg[k] || 0) + dmg * share * (SHIPS[k].sub ? 0.6 : 1); while (b.ships[k] > 0 && b.dmg[k] >= SHIPS[k].hp) { b.dmg[k] -= SHIPS[k].hp; b.ships[k]--; S.countries[b.tag].warExhaustion += 0.3; if (b.tag === S.player || a.tag === S.player) log && log(`${b.tag} lost a ${SHIPS[k].name} in ${S.seaMap[z]?.name || 'battle'}`, b.tag === S.player ? b.tag : null); } }
      S.navalBattles = S.navalBattles || {}; S.navalBattles[z] = S.time;
    }
  }
}
export function orderFleet(S, ids, target) {
  let ok = 0;
  for (const id of ids) {
    const f = S.fleets[id]; if (!f) continue;
    const dist = new Map([[f.at, 0]]), prev = new Map(), open = [[0, f.at]];
    while (open.length) { open.sort((a, b) => a[0] - b[0]); const [d, cur] = open.shift(); if (cur === target) break; for (const nb of (S.seaMap[cur]?.nb || []).filter(isSeaId)) { const [ax, ay] = nodeXY(S, cur), [bx, by] = nodeXY(S, nb); const nd = d + Math.hypot(ax - bx, ay - by); if (nd < (dist.get(nb) ?? 1e12)) { dist.set(nb, nd); prev.set(nb, cur); open.push([nd, nb]); } } if (open.length > 3000) break; }
    if (!prev.has(target)) continue;
    const path = []; let c = target; while (c !== f.at) { path.unshift(c); c = prev.get(c); }
    f.path = path; f.prog = 0; ok++;
  }
  return ok;
}
export function blockadeUpdate(S) {
  // a coastal province is blockaded when enemies dominate every sea zone next to it
  const power = {};
  for (const f of Object.values(S.fleets)) { const p = fleetPower(S, f).atk; (power[f.at] = power[f.at] || {})[f.tag] = ((power[f.at] || {})[f.tag] || 0) + p; }
  for (const id in S.provinces) {
    const P = S.provinces[id]; const zs = S.meta.provinces[id - 1].sea || []; if (!zs.length) { P.blockaded = false; continue; }
    let all = true;
    for (const z of zs) { const pw = power[60000 + z] || {}; let mine = 0, en = 0; for (const t in pw) { if (t === P.controller || friendly(S, t, P.controller)) mine += pw[t]; else if (atWar(S, t, P.controller)) en += pw[t]; } if (!(en > mine && en > 0)) { all = false; break; } }
    P.blockaded = all;
  }
}
function warLeaderFor(S, tag, enemyOwner) { // occupier is the unit's own country unless liberating an ally's land
  const P = null; if (friendly(S, tag, enemyOwner)) return enemyOwner; return tag;
}
function onControlChange(S, prov, log) {
  const P = S.provinces[prov];
  if (P.controller === P.owner) return;
  P.infra = Math.max(1, P.infra - 1);
  S.ownerDirty = true;
}

// ---------- daily ----------
export function daily(S, log) {
  const meta = S.meta;
  if (S.day % 30 === 15) separatism(S, log);
  // justifications
  for (const j of S.justify) if (!j.done) { j.days--; if (j.days <= 0) { j.done = true; if (j.tag === S.player) log(`War goal against ${j.target} justified — you can now declare war`); if (j.target === S.player) log(`${j.tag} has justified a war goal against you!`, j.tag); } }
  // recruitment queues
  for (const tag in S.countries) {
    const C = S.countries[tag]; if (!C.alive || !C.recruits) continue;
    for (const r of C.recruits) r.days--;
    for (const r of C.recruits.filter(r => r.days <= 0)) {
      const P = S.provinces[r.prov]; const at = P.controller === tag ? r.prov : (S.capitals[tag] || r.prov);
      if (r.ship) { const zs = S.meta.provinces[r.prov - 1].sea || []; if (zs.length) { const zone = 60000 + zs[0]; let f = Object.values(S.fleets).find(x => x.tag === tag && x.at === zone && !x.path.length); if (!f) f = addFleet(S, tag, zone); f.ships[r.type] = (f.ships[r.type] || 0) + r.count; } if (tag === S.player) log(`${r.count} ${SHIPS[r.type].name}${r.count > 1 ? 's' : ''} launched`); continue; }
      if (r.air) addAir(S, tag, r.type, at, r.count); else addUnit(S, tag, r.type, at);
      if (tag === S.player) log(`${r.air ? r.count + ' ' + AIR[r.type].name + 's' : UNITS[r.type].name + ' division'} ready`);
    }
    C.recruits = C.recruits.filter(r => r.days > 0);
  }
  rebuildAirCache(S);
  blockadeUpdate(S);
  // supply, reinforcement, attrition
  const sup = supplied(S);
  for (const u of Object.values(S.units)) {
    const C = S.countries[u.tag]; const U = UNITS[u.type];
    if (isSeaId(u.prov)) { u.supplied = true; continue; }
    const ok = sup[u.tag]?.has(u.prov) || S.provinces[u.prov].controller === u.tag;
    u.supplied = ok;
    if (ok) {
      if (!u.battle) u.org = Math.min(1, u.org + 0.05);
      if (u.str < 1 && C.manpower > 0 && C.treasury > 0) {
        const add = Math.min(1 - u.str, 0.03); const men = add * U.men;
        if (C.manpower >= men) { C.manpower -= men; C.treasury -= add * U.cost * 0.4; u.str += add; }
      }
    } else { u.str = Math.max(0, u.str - 0.012); u.org = Math.max(0, u.org - 0.03); if (u.str <= 0.02) delete S.units[u.id]; }
    const ter = TERRAIN[meta.provinces[u.prov - 1].terrain]; if (ter.attr && u.path.length) u.str = Math.max(0.05, u.str - ter.attr);
  }
  // bombing: bombers hit enemy provinces in range
  for (const a of Object.values(S.air)) {
    if (a.type !== 'bomber' || !S.countries[a.tag].atWar) continue;
    const t = S.airCache[a.tag]; if (!t) continue;
    for (const pid in t) { const P = S.provinces[pid]; if (!atWar(S, a.tag, P.controller)) continue;
      if (Math.random() < a.count / 400) { P.infra = Math.max(1, P.infra - 1); S.countries[P.controller].warExhaustion += 0.05; }
    }
  }
  // air attrition vs enemy AA/fighters
  for (const a of Object.values(S.air)) {
    const C = S.countries[a.tag]; if (!C.atWar) continue;
    let enemyAir = 0; for (const t in S.airCache) if (atWar(S, a.tag, t)) enemyAir += S.airCache[t][a.base]?.air || 0;
    if (enemyAir > 0) { const loss = Math.min(a.count, Math.ceil(a.count * 0.01 * enemyAir / (enemyAir + a.count * AIR[a.type].air))); a.count -= loss; }
    if (a.count <= 0) delete S.air[a.id];
  }
  // fronts (AI and player armies)
  indexUnits(S);
  for (const f of Object.values(S.fronts)) frontLogic(S, f);
  // wars end only by Force Peace (enemy reduced to 10% of its territory) or white peace
  // war exhaustion & readiness
  for (const tag in S.countries) { const C = S.countries[tag]; if (!C.atWar) C.warExhaustion = Math.max(0, C.warExhaustion - 0.05); }
}

// fronts: assign units along the border with an enemy country and push forward when offensive is on
export function createFront(S, tag, unitIds, enemy) {
  const id = S.nextId++; S.fronts[id] = { id, tag, enemy, units: unitIds.slice(), offensive: false, objective: null };
  for (const uid of unitIds) { const u = S.units[uid]; if (u) { if (u.front && S.fronts[u.front]) S.fronts[u.front].units = S.fronts[u.front].units.filter(x => x !== uid); u.front = id; u.path = []; } }
  frontLogic(S, S.fronts[id], true);
  return S.fronts[id];
}
export function borderProvinces(S, tag, enemy) {
  const out = [];
  for (const id in S.provinces) { const P = S.provinces[id]; if (P.controller !== tag) continue; const adj = S.meta.provinces[id - 1].adj; if (adj.some(a => { const c = S.provinces[a].controller; return c === enemy || (atWar(S, tag, c) && friendly(S, c, enemy)); })) out.push(+id); }
  return out;
}
function enemyStrengthAt(S, tag, prov) { let s = 0; for (const u of (S._byProv?.get(prov) || [])) if (S.units[u.id] && u.prov === prov && atWar(S, tag, u.tag)) s += (UNITS[u.type].def + UNITS[u.type].soft) * u.str * (0.3 + u.org); return s; }
function frontLogic(S, f, force) {
  f.units = f.units.filter(id => S.units[id] && S.units[id].front === f.id);
  if (!f.units.length) { delete S.fronts[f.id]; return; }
  const border = borderProvinces(S, f.tag, f.enemy);
  if (!border.length) return;
  const meta = S.meta;
  // weight border provinces by enemy strength next to them
  const weight = border.map(b => 1 + meta.provinces[b - 1].adj.reduce((s, a) => s + enemyStrengthAt(S, f.tag, a), 0) / 50);
  const total = weight.reduce((a, b) => a + b, 0);
  const want = border.map((b, i) => Math.max(0, Math.round(f.units.length * weight[i] / total)));
  // count present / assigned
  const assigned = {}; for (const id of f.units) { const u = S.units[id]; const tgt = u.path.length ? u.path[u.path.length - 1] : u.prov; assigned[tgt] = (assigned[tgt] || 0) + 1; }
  const idle = f.units.map(id => S.units[id]).filter(u => !u.battle && !u.siege && (!u.path.length) && !border.includes(u.prov));
  for (const u of idle) {
    let bi = -1, best = -1e9;
    const [ux, uy] = nodeXY(S, u.prov);
    border.forEach((b, i) => { const need = want[i] - (assigned[b] || 0); const d = Math.hypot(meta.provinces[b - 1].x - ux, meta.provinces[b - 1].y - uy); const sc = need * 200 - d; if (sc > best) { best = sc; bi = i; } });
    if (bi >= 0) { const p = findPath(S, u, border[bi]); if (p) { u.path = p; assigned[border[bi]] = (assigned[border[bi]] || 0) + 1; } }
  }
  if (!f.offensive || !atWar(S, f.tag, f.enemy)) return;
  // offensive (HOI4 style): every enemy province next to the front is scored; all ready divisions that touch it
  // can join the same attack from several directions, so big defensive stacks get broken by concentration
  const ready = f.units.map(id => S.units[id]).filter(u => !u.battle && !u.path.length && !u.siege && u.org > 0.65 && u.str > 0.45 && !isSeaId(u.prov) && border.includes(u.prov) && !UNITS[u.type].defensive);
  if (!ready.length) return;
  const agg = f.aggr ?? 1.0;
  const targets = new Map();
  for (const u of ready) for (const a of meta.provinces[u.prov - 1].adj) { if (!atWar(S, f.tag, S.provinces[a].controller) && !(S._byProv?.get(a) || []).some(o => atWar(S, f.tag, o.tag))) continue; (targets.get(a) || targets.set(a, []).get(a)).push(u); }
  const used = new Set();
  const scored = [...targets.entries()].map(([t, us]) => {
    const es = enemyStrengthAt(S, f.tag, t);
    const my = us.reduce((s, u) => s + (UNITS[u.type].soft + UNITS[u.type].brk) * u.str * (0.5 + u.org / 2), 0);
    let sc = my / (es + 1);
    if (f.objective) { const o = meta.provinces[f.objective - 1]; const d = Math.hypot(meta.provinces[t - 1].x - o.x, meta.provinces[t - 1].y - o.y); sc *= 1 + 300 / (d + 100); }
    return { t, us, es, my, sc };
  }).sort((a, b) => b.sc - a.sc);
  for (const x of scored) {
    const us = x.us.filter(u => !used.has(u.id)); if (!us.length) continue;
    const my = us.reduce((s, u) => s + (UNITS[u.type].soft + UNITS[u.type].brk) * u.str * (0.5 + u.org / 2), 0);
    if (x.es === 0 || my > x.es * 0.9 / agg) {
      // keep one guard in each province that would otherwise be left empty facing the enemy
      const byP = {}; for (const u of us) (byP[u.prov] = byP[u.prov] || []).push(u);
      for (const pid in byP) { const g = byP[pid]; const stay = g.length > 1 && x.es > 0 ? 1 : 0; for (const u of g.slice(stay)) { u.path = [x.t]; u.prog = 0; used.add(u.id); } }
    }
  }
}

export function recruitCost(S, tag, type, air, count = 1) {
  const C = S.countries[tag]; const dm = LAND_DOCTRINES[C.doctrine || 'none'].mods;
  if (air) { const A = AIR[type]; return { money: A.cost * count * (1 + (AIR_DOCTRINES[C.airDoctrine || 'none'].m.airCost || 0)), manpower: (A.manpower || 0) * count, res: Object.fromEntries(Object.entries(A.res).map(([r, a]) => [r, a * count])), days: A.days }; }
  const U = UNITS[type];
  let money = U.cost, mp = U.manpower, days = U.days;
  if (type === 'infantry') { money *= 1 + (dm.infCost || 0); mp *= 1 + (dm.infManpower || 0); }
  days = Math.max(2, Math.round(days * (1 + (dm.recruitTime || 0))));
  return { money: money * count, manpower: mp * count, res: Object.fromEntries(Object.entries(U.res).map(([r, a]) => [r, a * count])), days };
}
export function recruitShip(S, tag, type, prov, count = 1) {
  const C = S.countries[tag]; const P = S.provinces[prov]; const Sh = SHIPS[type];
  if (!P || P.controller !== tag) return 'Choose one of your coastal provinces';
  if (!(S.meta.provinces[prov - 1].sea || []).length) return 'Ships need a coastal province';
  if (Sh.shipyard && !P.shipyard) return 'Needs a Shipyard in this province';
  const nd = NAVAL_DOCTRINES[C.navalDoctrine || 'none'].m;
  const money = Sh.cost * count * (1 + ((type === 'battleship' || type === 'carrier') ? nd.capitalCost || 0 : (type === 'destroyer' || type === 'frigate') ? nd.lightCost || 0 : 0)), mp = Sh.manpower * count;
  if (C.treasury < money) return 'Not enough money'; if (C.manpower < mp) return 'Not enough manpower';
  for (const r in Sh.res) if ((C.stock[r] || 0) < Sh.res[r] * count) return `Needs ${Sh.res[r] * count} ${r}`;
  C.treasury -= money; C.manpower -= mp; for (const r in Sh.res) C.stock[r] -= Sh.res[r] * count;
  C.recruits.push({ type, prov, days: Sh.days, total: Sh.days, ship: true, count });
  return null;
}
export function recruit(S, tag, type, prov, air, count = 1) {
  const C = S.countries[tag]; const P = S.provinces[prov];
  if (!P || P.controller !== tag) return 'Choose one of your controlled provinces';
  if (air && !P.airport) return 'Aircraft need an Airport in this province';
  const c = recruitCost(S, tag, type, air, count);
  if (C.treasury < c.money) return 'Not enough money';
  if (C.manpower < c.manpower) return 'Not enough manpower';
  for (const r in c.res) if ((C.stock[r] || 0) < c.res[r]) return `Needs ${c.res[r]} ${r}`;
  C.treasury -= c.money; C.manpower -= c.manpower; for (const r in c.res) C.stock[r] -= c.res[r];
  C.recruits.push({ type, prov, days: c.days, total: c.days, air: !!air, count });
  return null;
}
export function upkeep(S, tag) {
  const C = S.countries[tag]; const dm = LAND_DOCTRINES[C.doctrine || 'none'].mods;
  let money = 0, oil = 0;
  for (const u of Object.values(S.units)) if (u.tag === tag) { const U = UNITS[u.type]; let m = U.upkeep; if (u.type === 'infantry') m *= 1 + (dm.infUpkeep || 0); if (u.type === 'tank') m *= 1 + (dm.tankUpkeep || 0); money += m; oil += U.oil; }
  for (const a of Object.values(S.air)) if (a.tag === tag) { money += AIR[a.type].upkeep * a.count; oil += AIR[a.type].oil * a.count; }
  for (const f of Object.values(S.fleets || {})) if (f.tag === tag) for (const k in f.ships) { money += SHIPS[k].upkeep * f.ships[k]; oil += SHIPS[k].oil * f.ships[k]; }
  return { money, oil };
}

// Separatism (Rise of Nations style unrest): annexed nations whose state is gone may rise again when the
// occupier is unstable and has no troops there. Risk grows with low stability and fades after ~6 years.
export function separatismRisk(S, owner, origin) {
  const C = S.countries[owner]; if (!C || S.countries[origin]?.alive) return 0;
  const provs = Object.values(S.provinces).filter(p => p.owner === owner && p.origin === origin);
  if (!provs.length) return 0;
  const age = Math.max(0, S.day - Math.min(...provs.map(p => p.conq ?? S.day)));
  if (age < 120 || age > 2200) return 0;
  let r = 0.03 + Math.max(0, 50 - C.stability) / 250 + Math.min(0.08, (C.warExhaustion || 0) / 400);
  const byP = S._byProv || new Map();
  const garrison = provs.filter(p => (byP.get(p.id) || []).some(u => u.tag === owner)).length / provs.length;
  r *= 1 - 0.8 * garrison;
  if ((C.formed || []).length) r *= 0.5;
  return Math.min(0.35, r);
}
function separatism(S, log) {
  const pairs = new Map();
  for (const id in S.provinces) { const p = S.provinces[id]; if (!p.origin || p.origin === p.owner || !S.countries[p.owner]?.alive) continue; if (p.conq == null) p.conq = S.day; pairs.set(p.owner + '>' + p.origin, [p.owner, p.origin]); }
  for (const [owner, origin] of pairs.values()) {
    if (S.wars.some(w => w.att.includes(owner) || w.def.includes(owner)) && owner !== S.player && Math.random() < 0.5) continue;
    const r = separatismRisk(S, owner, origin);
    if (!r || Math.random() > r) continue;
    const free = Object.values(S.provinces).filter(p => p.owner === owner && p.origin === origin && p.controller === owner && !Object.values(S.battles).some(b => b.prov === p.id));
    if (!free.length) continue;
    for (const p of free) { p.owner = origin; p.controller = origin; p.conq = null; }
    for (const u of Object.values(S.units)) if (u.tag === owner && free.some(p => p.id === u.prov)) { const home = nearestOwn(S, owner, u.prov); if (home) { u.prov = home; u.path = []; u.battle = null; } else delete S.units[u.id]; }
    const C = S.countries[origin]; C.alive = true; C.atWar = false; C.warExhaustion = 0; C.overlord = null; if (C.treasury < 15e6) C.treasury = 15e6;
    const cap = free.some(p => p.id === S.capitals[origin]) ? S.capitals[origin] : free[0].id;
    for (let i = 0; i < Math.min(4, 1 + Math.floor(free.length / 2)); i++) addUnit(S, origin, 'infantry', cap);
    S.ownerDirty = true;
    log && log(`✊ ${origin} declared independence from ${owner} (${free.length} provinces)`, owner === S.player ? origin : origin);
  }
}

// ---------- Force Peace ----------
// share of its own provinces a country still controls (allies holding them count as its own)
export function territoryShare(S, tag) {
  let own = 0, held = 0;
  for (const id in S.provinces) { const P = S.provinces[id]; if (P.owner !== tag) continue; own++; if (P.controller === tag || friendly(S, tag, P.controller)) held++; }
  return own ? held / own : 0;
}
export function canForcePeace(S, w, side) {
  const other = side === 'att' ? w.def : w.att;
  const alive = other.filter(t => S.countries[t]?.alive);
  if (!alive.length) return true;
  return alive.every(t => territoryShare(S, t) <= 0.10 + 1e-9);
}
// terms: { [loserTag]: { mode: 'all' | 'select' | 'puppet', provs: [ids] } }, reparations: bool
export function forcePeace(S, w, side, terms, reparations, log) {
  const winSide = side === 'att' ? w.att : w.def, loseSide = side === 'att' ? w.def : w.att;
  const lead = winSide[0];
  const gainer = (P) => winSide.includes(P.controller) ? P.controller : lead;
  for (const t of loseSide) {
    const L = S.countries[t]; if (!L) continue;
    const tm = terms?.[t] || { mode: 'all' };
    // 75% of treasury and stockpiles
    const W = S.countries[lead];
    if (L.treasury > 0) { const take = L.treasury * 0.75; L.treasury -= take; W.treasury += take; }
    for (const r in L.stock) { const a = Math.max(0, L.stock[r]) * 0.75; if (a > 0) { L.stock[r] -= a; W.stock[r] = (W.stock[r] || 0) + a; } }
    if (reparations) { S.reparations = S.reparations || []; S.reparations.push({ from: t, to: lead, until: S.time + 365 * 864e5, rate: 0.25 }); }
    if (tm.mode === 'puppet') { L.overlord = lead; log && log(`${t} became a puppet of ${lead}`); continue; }
    const pick = tm.mode === 'select' ? new Set(tm.provs || []) : null;
    for (const id in S.provinces) { const P = S.provinces[id]; if (P.owner !== t) continue; if (!pick || pick.has(+id)) { P.owner = gainer(P); P.controller = P.owner; P.conq = S.day; } else P.controller = t; }
  }
  if (w.goal === 'Liberation') endWarLiberation(S, loseSide, log);
  log && log(`Peace: ${winSide.join(', ')} forced peace on ${loseSide.join(', ')}`);
  endWar(S, w, null, S.meta, log, true);
  S.ownerDirty = true;
}
function endWarLiberation(S, loseSide, log) {
  const freed = new Set();
  for (const id in S.provinces) { const p = S.provinces[id]; if (loseSide.includes(p.owner) && p.origin && p.origin !== p.owner && S.countries[p.origin] && !S.countries[p.origin].alive) { p.owner = p.origin; p.controller = p.origin; freed.add(p.origin); } }
  for (const t of freed) { const C = S.countries[t]; C.alive = true; C.atWar = false; C.warExhaustion = 0; if (C.treasury < 20e6) C.treasury = 20e6; const cap = S.capitals[t]; if (S.provinces[cap]?.owner === t) addUnit(S, t, 'infantry', cap); }
  if (freed.size) log && log(`Liberated: ${[...freed].join(', ')}`);
}

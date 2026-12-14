// Step to Victory - ideologies, laws, policies and political leaders (Rise of Nations rules)
// Ideology values are the exact wiki values; policy values follow the wiki tables.
export const IDEOLOGIES = {
  'Non-Aligned': { wing: 'neutral', tier: 1, mods: {} },
  Socialism: { wing: 'left', tier: 2, mods: { stability: 3, popGrowth: -0.0025, weGain: -0.0125, taxIncome: -0.10, factoryOutput: 0.5, manpowerIncrease: 0.4, reinforceCost: -0.15, justifyTime: -0.15 } },
  Communism: { wing: 'left', tier: 3, mods: { stability: 8, popGrowth: -0.005, unrest: -0.10, weGain: -0.025, corruption: 0.1, factoryOutput: 1.25, taxIncome: -0.25, manpowerIncrease: 1.0, reinforceCost: -0.40, justifyTime: -0.25 }, offensiveHit: 1 },
  Liberalism: { wing: 'center', tier: 2, mods: { unrest: 0.25, taxIncome: 0.40, milUpkeep: 0.05, investmentCost: -0.20, justifyTime: 0.30 }, offensiveHit: -1 },
  Democracy: { wing: 'center', tier: 3, mods: { unrest: 0.40, weGain: -0.01, manpowerIncrease: -0.10, taxIncome: 1.10, milUpkeep: 0.15, investmentCost: -0.40, justifyTime: 0.75 }, offensiveHit: -3 },
  Nationalism: { wing: 'right', tier: 2, mods: { stability: 5, manpowerIncrease: 0.15, milUpkeep: -0.25, justifyTime: -0.25 } },
  Fascism: { wing: 'right', tier: 3, mods: { stability: 12, unrest: -0.20, taxIncome: -0.10, manpowerIncrease: 0.35, milUpkeep: -0.50, justifyTime: -0.50, diplomaticActions: 1 } },
};
export const IDEO_PATH = { 'Non-Aligned': ['Socialism', 'Liberalism', 'Nationalism'], Socialism: ['Non-Aligned', 'Communism'], Communism: ['Socialism'], Liberalism: ['Non-Aligned', 'Democracy'], Democracy: ['Liberalism'], Nationalism: ['Non-Aligned', 'Fascism'], Fascism: ['Nationalism'] };
export function ideologyCost(to) { return IDEOLOGIES[to].tier === 3 ? 500 : 250; }

// Laws: levels with modifiers. pp = political power to change one step. war = level only during war
const L = (name, cat, levels, def, pp = 30) => ({ name, cat, levels, def, pp });
export const LAWS = {
  partyLoyalty: L('Party Loyalty', 'Government', [
    { n: 'Minimum', m: { leaderXp: 0.25, ppGain: 0.10, taxIncome: 0.05, ideologyPower: -0.10, reroll: 100 } },
    { n: 'Low', m: { leaderXp: 0.12, ppGain: 0.05, taxIncome: 0.02, ideologyPower: -0.05, reroll: 125 } },
    { n: 'Balanced', m: {} },
    { n: 'High', m: { loyalLeaders: 0.125, leaderXp: -0.12, ppGain: -0.05, taxIncome: -0.02, ideologyPower: 0.05 } },
    { n: 'Maximum', m: { loyalLeaders: 0.25, leaderXp: -0.25, ppGain: -0.10, taxIncome: -0.05, ideologyPower: 0.10 } }], 2, 40),
  press: L('Press Regulation', 'Social', [
    { n: 'Free Press', m: { ppGain: -0.05, taxIncome: 0.06, corruption: -0.04, integration: 0.10, unrest: -0.10 } },
    { n: 'Laxed', m: { ppGain: -0.02, taxIncome: 0.03, corruption: -0.02, integration: 0.05, unrest: -0.05 } },
    { n: 'Mixed', m: {} },
    { n: 'State Focus', m: { ppGain: 0.10, stability: 3, weGain: -0.01, taxIncome: -0.03, integration: -0.05 } },
    { n: 'Propaganda Only', m: { ppGain: 0.20, stability: 6, weGain: -0.025, taxIncome: -0.06, integration: -0.10 } }], 2, 35),
  firearms: L('Firearm Regulation', 'Social', [
    { n: 'No Restrictions', m: { taxIncome: 0.04, cityResistance: 0.25, stability: -4, unrest: -0.10 } },
    { n: 'Reduced', m: { taxIncome: 0.02, cityResistance: 0.12, stability: -2, unrest: -0.05 } },
    { n: 'Standard', m: {} },
    { n: 'Expanded', m: { stability: 2, unrest: 0.05, cityResistance: -0.10 } },
    { n: 'Illegal', m: { stability: 4, unrest: 0.10, cityResistance: -0.20 } }], 2, 25),
  religion: L('Religious Emphasis', 'Social', [
    { n: 'State Atheism', m: { ideologyPower: 0.03, integration: 0.05, researchOutput: 0.05, taxIncome: 0.03, unrest: -0.10 }, noIdeo: [] },
    { n: 'Secular', m: {} },
    { n: 'State Religion', m: { popGrowth: 0.002, stability: 4, manpowerIncrease: 0.05, unrest: 0.05, weGain: -0.005, ideologyPower: -0.03, integration: -0.05, researchOutput: -0.05, taxIncome: -0.03 }, noIdeo: ['Communism'] }], 1, 30),
  population: L('Population Growth', 'Social', [
    { n: 'Standard', m: {} }, { n: 'Encouraged', m: { popGrowth: 0.003, taxIncome: -0.03, factoryOutput: -0.03, resourceOutput: -0.03, manpowerIncrease: -0.05 } },
    { n: 'Mandatory', m: { popGrowth: 0.006, taxIncome: -0.06, factoryOutput: -0.06, resourceOutput: -0.06, manpowerIncrease: -0.10 } }], 0, 30),
  immigration: L('Immigration', 'Social', [
    { n: 'Open', m: { taxIncome: 0.06, popGrowth: 0.003, stability: -4 } }, { n: 'Relaxed', m: { taxIncome: 0.03, popGrowth: 0.0015, stability: -2 } }, { n: 'Balanced', m: {} },
    { n: 'Restricted', m: { stability: 2, taxIncome: -0.03, popGrowth: -0.0015 } }, { n: 'Closed', m: { stability: 4, taxIncome: -0.06, popGrowth: -0.003 } }], 2, 25),
  industry: L('Industrial Specialization', 'Economy', [
    { n: 'Extraction', m: { resourceOutput: 0.20, factoryOutput: -0.10, taxIncome: -0.03 } }, { n: 'Balanced', m: {} },
    { n: 'Manufacturing', m: { factoryOutput: 0.20, resourceOutput: -0.10, taxIncome: -0.03 } }], 1, 35),
  hours: L('Working Hours', 'Economy', [
    { n: 'Minimum', m: { popGrowth: 0.002, stability: 5, unrest: 0.10, factoryOutput: -0.15, resourceOutput: -0.15, taxIncome: -0.10 } },
    { n: 'Reduced', m: { popGrowth: 0.001, stability: 2.5, unrest: 0.05, factoryOutput: -0.07, resourceOutput: -0.07, taxIncome: -0.05 } },
    { n: 'Standard', m: {} },
    { n: 'Extended', m: { buildSpeed: 0.05, factoryOutput: 0.07, resourceOutput: 0.07, taxIncome: 0.05, popGrowth: -0.001, stability: -2.5, unrest: -0.05 } },
    { n: 'Unlimited', m: { buildSpeed: 0.10, factoryOutput: 0.15, resourceOutput: 0.15, taxIncome: 0.10, popGrowth: -0.002, stability: -5, unrest: -0.10 } }], 2, 35),
  researchFocus: L('Research Focus', 'Economy', [
    { n: 'None', m: {} }, { n: 'Civilian', m: { ecoEff: 0.3, polEff: 0.3, researchOutput: -0.25 } }, { n: 'Military', m: { milEff: 0.3, tankEff: 0.3, navalEff: 0.3, airEff: 0.3, researchOutput: -0.25 } }], 0, 40),
  warBonds: L('War Bonds', 'Military', [
    { n: 'None', m: {} }, { n: 'Moderate', m: { taxIncome: 0.20, milUpkeep: -0.10, stability: -5, unrest: -0.10, weGain: 0.01 }, war: true },
    { n: 'Maximum', m: { taxIncome: 0.40, milUpkeep: -0.20, stability: -10, unrest: -0.20, weGain: 0.02 }, war: true }], 0, 15),
};

// Policies (exact wiki values). pp = activation, upkeep = political power every 5 days
export const POLICIES = {
  expulsion: { name: 'Expulsion Act', cat: 'Domestic', pp: 30, upkeep: 0.41, m: { unrest: -0.65, integration: 0.5 }, ideo: ['Fascism'], not: ['liberation'] },
  forcedLabour: { name: 'Forced Labour for Dissidents', cat: 'Domestic', pp: 35, upkeep: 0.61, m: { taxIncome: 0.15, factoryOutput: 0.4, resourceOutput: 0.5, popGrowth: -0.02, corruption: -0.05 }, ideo: ['Communism'] },
  centralAuthority: { name: 'Strengthen Central Authority', cat: 'Domestic', pp: 50, upkeep: 0.5, m: { unrest: -0.333, integration: 0.25 }, not: ['liberation'] },
  liberation: { name: 'The Liberation Act', cat: 'Domestic', pp: 40, upkeep: 0.75, m: { unrest: 0.10 }, not: ['centralAuthority'], noIdeo: ['Fascism'] },
  neutrality: { name: 'The Neutrality Act', cat: 'Domestic', pp: 40, upkeep: 0.75, m: { taxIncome: 0.25, stability: 25, justifyTime: 3.0, cityResistance: 0.75 }, ideo: ['Non-Aligned'] },
  agricultural: { name: 'Agricultural Act', cat: 'Economy', pp: 35, upkeep: 0.35, m: { taxIncome: 0.075, manpowerIncrease: 0.15 }, res: { Fertilizer: 1 } },
  aircraftSub: { name: 'Aircraft Subsidization Act', cat: 'Economy', pp: 40, upkeep: 0.21, m: { factoryOutput: 0.05, taxIncome: 0.05, groundSpeed: 0.10 }, res: { 'Aircraft Parts': 1 } },
  development: { name: 'Encourage Development', cat: 'Economy', pp: 75, upkeep: 0.5, m: { taxIncome: -0.10, investmentAvail: 0.5 } },
  hardCurrency: { name: 'Hard Currency Initiative', cat: 'Economy', pp: 30, upkeep: 0.3, m: { taxIncome: 0.15, spendingCost: -0.10 }, res: { Gold: 1 } },
  infrastructure: { name: 'Improve Infrastructure', cat: 'Economy', pp: 40, upkeep: 0.75, m: { taxIncome: 0.10, buildCost: -0.10, buildSpeed: 0.05, infraCost: -0.10 } },
  massConstruction: { name: 'Mass Construction Act', cat: 'Economy', pp: 40, upkeep: 0.21, m: { buildSpeed: 0.25, taxIncome: 0.05, buildCost: -0.15 }, res: { Steel: 1 } },
  powerGeneration: { name: 'Power Generation Act', cat: 'Economy', pp: 50, upkeep: 0.21, m: { taxIncome: 0.20, resourceOutput: 0.10, factoryOutput: 0.25 }, res: { Oil: 2 } },
  taxReform: { name: 'Tax Reform', cat: 'Economy', pp: 60, upkeep: 0.61, m: { taxIncome: 0.25 }, ideo: ['Democracy'] },
  prosperity: { name: 'The Prosperity Act', cat: 'Economy', pp: 20, upkeep: 0.21, m: { taxIncome: 0.10 }, minStab: 75 },
  publicService: { name: 'The Public Service Act', cat: 'Economy', pp: 55, upkeep: 0.81, m: { factoryOutput: 0.20, resourceOutput: 0.20 } },
  welfare: { name: 'The Welfare Act', cat: 'Economy', pp: 40, upkeep: 0.61, m: { stability: 5, taxIncome: -0.05 } },
  transport: { name: 'Transport Act', cat: 'Economy', pp: 40, upkeep: 0.21, m: { groundSpeed: 0.10, taxIncome: 0.05, resourceOutput: 0.0701, factoryOutput: 0.10 }, res: { 'Motor Parts': 1 } },
  warFund: { name: 'Emergency War Fund', cat: 'Emergency', pp: 100, upkeep: 0.5, m: { taxIncome: 0.40, milUpkeep: -0.25, stability: -10, unrest: -0.15, weGain: 0.01 }, war: true },
  martialLaw: { name: 'Martial Law', cat: 'Emergency', pp: 100, upkeep: 2, m: { taxIncome: -0.25, stability: 60, unrest: -0.33, factoryOutput: -0.20, integration: -0.15, resourceOutput: -0.20 }, maxStab: 55 },
  politicalElite: { name: 'Favour the Political Elite', cat: 'Illegal', pp: 0, upkeep: 0.05, m: { corruption: 0.35, ppGain: 0.40, leaderXp: 0.5 } },
  prospecting: { name: 'Grant Illegal Prospecting Licenses', cat: 'Illegal', pp: 0, upkeep: 0.05, m: { corruption: 0.35, resourceOutput: 0.40 } },
  safety: { name: 'Ignore Safety Regulations', cat: 'Illegal', pp: 0, upkeep: 0.05, m: { corruption: 0.25, factoryOutput: 0.35, buildCost: -0.20 } },
  sinaloa: { name: 'Sinaloa Protocol', cat: 'Illegal', pp: 0, upkeep: 0.05, m: { corruption: 0.5, taxIncome: 0.40, manpowerIncrease: 0.25, milCost: -0.05 } },
  undergroundLabs: { name: 'Underground Labs', cat: 'Illegal', pp: 0, upkeep: 0.05, m: { corruption: 0.65, researchOutput: 0.25 } },
  fortification: { name: 'Fortification Act', cat: 'Military', pp: 40, upkeep: 0.21, m: { fortSpeed: 0.5, fortCost: -0.25, cityResistance: 0.35 }, res: { Steel: 1 } },
  militaryService: { name: 'The Military Service Act', cat: 'Military', pp: 40, upkeep: 0.75, m: { milUpkeep: -0.10, manpowerIncrease: 0.20 } },
  researchBureau: { name: 'Advance the Research Bureau', cat: 'Research', pp: 55, upkeep: 0.81, m: { researchOutput: 0.20 } },
  computerAct: { name: 'Computer Advancement Act', cat: 'Research', pp: 36, upkeep: 0.25, m: { researchOutput: 0.15 }, res: { Electronics: 1 } },
  isotope: { name: 'Isotope Research Act', cat: 'Research', pp: 40, upkeep: 0.21, m: { researchOutput: 0.10 }, res: { Uranium: 0.2 } },
};

// Political leaders: base modifiers (Max Base at level 1, wiki), unlocks by level
export const LEADERS = {
  headGov: { name: 'Head of Government', cat: 'Government', m: { ppGain: 0.15, stability: 5 }, l2: { spendingCost: -0.05 } },
  reformer: { name: 'Political Reformer', cat: 'Government', m: { ppGain: 0.15 }, l2: { ideologyPower: 0.05 } },
  interior: { name: 'Interior Minister', cat: 'Government', m: { unrest: 0.10, stability: 4 }, l2: { integration: 0.10 }, l3: { cityResistance: 0.10 }, l4: { manpowerIncrease: 0.05 } },
  judge: { name: 'Chief Judge', cat: 'Government', m: { corruption: -0.2, ppGain: -0.03, stability: 3 }, l2: { unrest: 0.05 } },
  propaganda: { name: 'Propaganda Minister', cat: 'Government', m: { unrest: 0.15, manpowerIncrease: 0.08 }, l2: { cityResistance: 0.10 } },
  ambassador: { name: 'Chief Ambassador', cat: 'Government', m: { justifyTime: -0.05 }, l2: { diplomaticActions: 1 } },
  theorist: { name: 'Political Theorist', cat: 'Government', m: { polEff: 0.24, ideologyPower: 0.02 } },
  security: { name: 'Chief of Security', cat: 'Government', m: { securityCost: -0.15, stability: 4 } },
  health: { name: 'Healthcare Minister', cat: 'Government', m: { popGrowth: 0.005 }, l2: { healthCost: -0.10 } },
  finance: { name: 'Finance Minister', cat: 'Economy', m: { devCost: -0.10, taxIncome: 0.15 } },
  corporate: { name: 'Corporate Representative', cat: 'Economy', m: { taxIncome: 0.10, ppGain: -0.03, factoryOutput: 0.08 }, l2: { buildSpeed: 0.05, resourceOutput: 0.05 } },
  infraMin: { name: 'Infrastructure Minister', cat: 'Economy', m: { buildSpeed: 0.10, buildCost: -0.08 }, l2: { infraCost: -0.10 } },
  industryMin: { name: 'Industry Minister', cat: 'Economy', m: { factoryOutput: 0.10, buildCost: -0.10 }, l2: { mineCost: -0.10, resourceOutput: 0.05 } },
  geologist: { name: 'Chief Geologist', cat: 'Economy', m: { mineCost: -0.15, resourceOutput: 0.10 }, l2: { ecoEff: 0.10 } },
  analyst: { name: 'Financial Analyst', cat: 'Economy', m: { spendingCost: -0.08, ecoEff: 0.15 }, l2: { marketIncome: 0.10, devCost: -0.05 } },
  auditor: { name: 'Auditor General', cat: 'Economy', m: { ppGain: 0.05, spendingCost: -0.05, corruption: -0.1 } },
  investment: { name: 'Chief Investment Officer', cat: 'Economy', m: { investmentAvail: 0.25, investmentCost: -0.15 } },
  education: { name: 'Education Minister', cat: 'Technology', m: { researchOutput: 0.10 }, l2: { researchEff: 0.05 } },
  headResearch: { name: 'Head of Research', cat: 'Technology', m: { researchEff: 0.05 }, l2: { tankEff: 0.10, navalEff: 0.10 } },
  panzer: { name: 'Panzerkrieg Expert', cat: 'Technology', m: { tankEff: 0.25 } },
  navalTheorist: { name: 'Naval Theorist', cat: 'Technology', m: { navalEff: 0.25 } },
  aeroTheorist: { name: 'Aeronautical Theorist', cat: 'Technology', m: { airEff: 0.25 } },
  computing: { name: 'Advanced Computing Strategist', cat: 'Technology', m: { researchEff: 0.10 } },
  nuclearTheorist: { name: 'Energy Theorist', cat: 'Technology', m: { taxIncome: 0.05, ecoEff: 0.10 } },
  chiefStaff: { name: 'Chief of Staff', cat: 'Military', m: { groundAtk: 0.05, startXp: 10, mpGain: 0.10 } },
  generalArmy: { name: 'General of the Army', cat: 'Military', m: { groundAtk: 0.06, groundDef: 0.04, landDocCost: -0.15 }, l2: { recruitTime: -0.10 } },
  admiral: { name: 'Admiral of the Fleet', cat: 'Military', m: { navalAtk: 0.06, navalDef: 0.04 } },
  marshalAir: { name: 'Marshal of the Air Force', cat: 'Military', m: { airAtk: 0.06, airDef: 0.04 } },
  fortExpert: { name: 'Fortifications Expert', cat: 'Military', m: { fortCost: -0.15, groundDef: 0.05, cityResistance: 0.10 } },
  conscription: { name: 'Head of Conscription', cat: 'Military', m: { manpowerIncrease: 0.10, taxIncome: -0.02 } },
  procurement: { name: 'Procurement Minister', cat: 'Military', m: { milCost: -0.10, milUpkeep: -0.08 } },
};
export const LEVEL_XP = [1000, 3000, 6500, 11500, 19500, 31500, 51500, 81500, 126500];
export const LEADER_ALIGN = { Moderate: null, Socialist: ['Socialism', 'Communism'], Liberal: ['Liberalism', 'Democracy'], Nationalist: ['Nationalism', 'Fascism'] };
const FIRST = ['Alex', 'Marta', 'Jonas', 'Elena', 'Viktor', 'Sofia', 'Omar', 'Lucia', 'Pavel', 'Ines', 'Mehmet', 'Clara', 'Hugo', 'Yara', 'Nikos', 'Anna', 'Karim', 'Laura', 'Stefan', 'Leila', 'Tomas', 'Irina', 'Marco', 'Nadia'];
const LAST = ['Novak', 'Garcia', 'Müller', 'Rossi', 'Petrov', 'Dubois', 'Kaya', 'Haddad', 'Kowalski', 'Silva', 'Jensen', 'Popescu', 'Ivanov', 'Martin', 'Nagy', 'Costa', 'Weber', 'Ferrari', 'Yilmaz', 'Benali', 'Larsen', 'Horvat'];

export const ALIGN_CHANCE = [0.10, 0.20, 0.30, 0.45, 0.60]; // chance a candidate shares the nation's ideological wing, by Party Loyalty level
export function wingAlign(ideology) { return Object.keys(LEADER_ALIGN).find(a => LEADER_ALIGN[a]?.includes(ideology)) || 'Moderate'; }
export function isAligned(L, ideology) { return L.align === wingAlign(ideology); }
export function makeCandidate(R, key, ideology, chance = 0.3) {
  const own = wingAlign(ideology); const others = Object.keys(LEADER_ALIGN).filter(a => a !== own);
  const align = R() < chance ? own : others[Math.floor(R() * others.length)];
  const lvl = R() < 0.3 ? 2 : 1; const roll = 0.6 + R() * 0.4;
  return { key, name: FIRST[Math.floor(R() * FIRST.length)] + ' ' + LAST[Math.floor(R() * LAST.length)], align, level: lvl, xp: lvl === 2 ? 1000 : 0, roll, cost: Math.round((40 + R() * 60) * (lvl === 2 ? 1.3 : 1)), upkeep: +(0.15 + R() * 0.35).toFixed(2), corrupt: false };
}
export function leaderMods(L, ideology, ideoPowerLoyal = 0) {
  const D = LEADERS[L.key]; const m = {};
  let mult = L.roll * Math.pow(1.15, L.level - 1);
  if (isAligned(L, ideology)) mult *= 1.25 * (1 + ideoPowerLoyal); // aligned leaders (same ideological wing) give +25%
  const add = (o) => { for (const k in o) m[k] = (m[k] || 0) + o[k] * ((k === 'diplomaticActions' || k === 'corruption') ? 1 : mult); };
  add(D.m); if (L.level >= 2 && D.l2) add(D.l2); if (L.level >= 3 && D.l3) add(D.l3); if (L.level >= 4 && D.l4) add(D.l4);
  if (L.corrupt) m.corruption = (m.corruption || 0) + 0.15;
  return m;
}

// ----- state helpers -----
export function initPolitics(S, R) {
  for (const tag in S.countries) {
    const C = S.countries[tag];
    C.laws = Object.fromEntries(Object.entries(LAWS).map(([k, l]) => [k, l.def]));
    C.policies = []; C.leaders = []; C.candidates = rollCandidates(C, R, 10);
    // AI starts with a couple of leaders
    if (tag !== S.player) { for (let i = 0; i < 3 && C.candidates.length; i++) C.leaders.push(C.candidates.shift()); }
  }
}
export function rollCandidates(C, R, n) {
  const keys = Object.keys(LEADERS).filter(k => !(C.leaders || []).some(l => l.key === k));
  const out = []; const used = new Set();
  const chance = ALIGN_CHANCE[C.laws?.partyLoyalty ?? 2];
  while (out.length < n && used.size < keys.length) { const k = keys[Math.floor(R() * keys.length)]; if (used.has(k)) continue; used.add(k); out.push(makeCandidate(R, k, C.ideology, chance)); }
  return out;
}
export function leaderCap(C, tm) { return 7 + Math.round(tm.leaderCap || 0); }
export function politicsMods(C) {
  const m = {}; const add = (o, f = 1) => { for (const k in o) m[k] = (m[k] || 0) + o[k] * f; };
  const ideo = IDEOLOGIES[C.ideology] || IDEOLOGIES['Non-Aligned'];
  for (const k in (C.laws || {})) { const lv = LAWS[k]?.levels[C.laws[k]]; if (lv) add(lv.m); }
  for (const p of (C.policies || [])) add(POLICIES[p].m);
  const pre = { ...m };
  const ip = 1 + (pre.ideologyPower || 0) + (C._techIdeo || 0);
  for (const k in ideo.mods) m[k] = (m[k] || 0) + ideo.mods[k] * (k === 'diplomaticActions' ? 1 : ip);
  for (const L of (C.leaders || [])) add(leaderMods(L, C.ideology, (pre.loyalLeaders || 0)));
  return m;
}
export function canPolicy(S, C, key) {
  const P = POLICIES[key];
  if (C.policies.includes(key)) return null;
  if (P.ideo && !P.ideo.includes(C.ideology)) return `Requires ${P.ideo.join('/')}`;
  if (P.noIdeo && P.noIdeo.includes(C.ideology)) return `Not available to ${C.ideology}`;
  if (P.not && P.not.some(x => C.policies.includes(x))) return `Incompatible with ${POLICIES[P.not.find(x => C.policies.includes(x))].name}`;
  if (P.war && !C.atWar) return 'Only during war';
  if (P.minStab && C.stability < P.minStab) return `Requires ${P.minStab}% stability`;
  if (P.maxStab && C.stability > P.maxStab) return `Only below ${P.maxStab}% stability`;
  if (C.pp < P.pp) return `Needs ${P.pp} Political Power`;
  return null;
}
// every 5 days: leader xp, policy upkeep/resources, invalid policies dropped
export function politicsTick(S, tag, R, log) {
  const C = S.countries[tag];
  let up = 0;
  for (const L of C.leaders) {
    up += L.upkeep;
    L.xp += 15 * (1 + ((politicsMods(C).leaderXp) || 0)) * (isAligned(L, C.ideology) ? 1.5 : 1);
    while (L.level < 10 && L.xp >= LEVEL_XP[L.level - 1]) { L.level++; if (tag === S.player) log(`${LEADERS[L.key].name} ${L.name} reached level ${L.level}`); }
    if (!L.corrupt && L.level >= 2 && R() < 0.004 * (1 + C.corruption / 20)) { L.corrupt = true; if (tag === S.player) log(`${L.name} (${LEADERS[L.key].name}) has become corrupt`, 'x'); }
  }
  for (const k of [...C.policies]) {
    const P = POLICIES[k]; up += P.upkeep;
    if ((P.war && !C.atWar) || (P.minStab && C.stability < P.minStab - 5) || (P.ideo && !P.ideo.includes(C.ideology))) { C.policies = C.policies.filter(x => x !== k); if (tag === S.player) log(`${P.name} was dismissed (requirements no longer met)`); continue; }
    if (P.res) for (const r in P.res) { const need = P.res[r] * Math.max(1, Math.sqrt(C._pop / 1e7)); if ((C.stock[r] || 0) < need) { C.policies = C.policies.filter(x => x !== k); if (tag === S.player) log(`${P.name} was dismissed: not enough ${r}`); } else C.stock[r] -= need; }
  }
  C.pp -= up;
  if (C.pp < 0) C.stability = Math.max(0, C.stability - 1);
}
export function newYear(S, R) { for (const tag in S.countries) { const C = S.countries[tag]; if (C.alive) C.candidates = rollCandidates(C, R, 10); } }
export function aiPolitics(S, tag, R, personality) {
  const C = S.countries[tag]; const cap = 7;
  if (aiIdeology(S, C, R, personality)) return; // saving political power for an ideology change
  if (C.leaders.length < 4 && C.pp > 120 && C.candidates.length) {
    const pref = { naval: 'Military', industrial: 'Economy', conqueror: 'Military', revanchist: 'Military', defensive: 'Military', diplomat: 'Government', pacifist: 'Economy', opportunist: 'Economy' }[personality];
    const sc = (x) => (LEADERS[x.key].cat === pref ? 1 : 0) + (isAligned(x, C.ideology) ? 1.5 : 0); const c = C.candidates.sort((a, b) => sc(b) - sc(a))[0];
    if (C.pp >= c.cost) { C.pp -= c.cost; C.leaders.push(c); C.candidates = C.candidates.filter(x => x !== c); }
  }
  if (C.pp > 200 && C.policies.length < 3) {
    const order = personality === 'conqueror' || personality === 'revanchist' ? ['militaryService', 'publicService', 'infrastructure'] : ['infrastructure', 'publicService', 'researchBureau', 'welfare'];
    for (const k of order) if (!canPolicy(S, C, k) && !C.policies.includes(k)) { C.pp -= POLICIES[k].pp; C.policies.push(k); break; }
  }
  if (C.atWar && C.laws.warBonds === 0 && C.pp > 100 && C.treasury < 0) { C.laws.warBonds = 1; C.pp -= 15; }
}
// each AI chooses an ideological goal from its personality (random), then walks there step by step
const IDEO_PREF = {
  conqueror: { Fascism: 4, Nationalism: 3, Communism: 2 }, revanchist: { Fascism: 3, Nationalism: 3, Communism: 3 },
  industrial: { Communism: 3, Socialism: 3, Liberalism: 2, Democracy: 1 }, diplomat: { Democracy: 4, Liberalism: 3, Socialism: 1 },
  pacifist: { Democracy: 3, Liberalism: 3, Socialism: 2 }, naval: { Liberalism: 3, Democracy: 2, Nationalism: 2 },
  defensive: { Nationalism: 3, Democracy: 2, Socialism: 2, Liberalism: 1 }, opportunist: { Nationalism: 2, Liberalism: 2, Socialism: 2, Fascism: 1, Communism: 1, Democracy: 1 },
};
const PARENT = { Communism: 'Socialism', Democracy: 'Liberalism', Fascism: 'Nationalism' };
function aiIdeology(S, C, R, personality) {
  if (!C.ai) return false;
  if (!C.ai.ideoGoal) {
    if (R() < 0.15) C.ai.ideoGoal = 'Non-Aligned';
    else { const w = IDEO_PREF[personality] || IDEO_PREF.opportunist; const tot = Object.values(w).reduce((a, b) => a + b, 0); let x = R() * tot; C.ai.ideoGoal = Object.keys(w).find(k => (x -= w[k]) <= 0) || 'Nationalism'; }
    C.ai.ideoDay = (S.day || 0) + 10 + Math.floor(R() * 150);
  }
  const goal = C.ai.ideoGoal; if (C.ideology === goal) return false;
  if (C.ideology === 'Non-Aligned' && goal !== 'Non-Aligned' && !C.projDone?.centralize && !C.project && C.treasury > PROJECTS.centralize.money + 5e6) startProject(S, C, 'centralize'); // first step: raise PP quickly
  if ((S.day || 0) < C.ai.ideoDay && C.ideology !== 'Non-Aligned') return false; // first step: start saving PP right away
  let next;
  if (C.ideology === 'Non-Aligned') next = PARENT[goal] || goal;
  else if (PARENT[goal] === C.ideology) next = goal;
  else next = IDEO_PATH[C.ideology].includes('Non-Aligned') ? 'Non-Aligned' : PARENT[C.ideology];
  if (!next || !IDEO_PATH[C.ideology].includes(next)) return false;
  const cost = Math.round(ideologyCost(next) * (C.ideology === 'Non-Aligned' ? 0.2 : 1)); // AI: cheaper first step so every nation has picked a side by the end of 2020
  if (C.pp < cost + 20 && !C.projDone?.centralize && !C.project && C.treasury > PROJECTS.centralize.money + 15e6) startProject(S, C, 'centralize');
  if (C.stability < 25) return false;
  if (C.pp < cost + 20) return true;
  C.pp -= cost; C.ideology = next; C.ai.ideoDay = S.day + 60 + Math.floor(R() * 120);
  if (S.logFn && C.tag !== S.player) S.logFn(`${C.tag} adopted ${next}`, C.tag);
  return false;
}

// one-time national projects
export const PROJECTS = {
  centralize: { name: 'Centralize The Political Elite', money: 25e6, days: 120, desc: 'Gain 250 Political Power when completed. One use per game.', done: (C) => { C.pp = Math.min(1000, C.pp + 250); } },
};
export function canProject(S, C, key) {
  const P = PROJECTS[key]; if (C.projDone?.[key]) return 'Already completed';
  if (C.project) return 'Another project is in progress';
  if (C.treasury < P.money) return `Needs $${Math.round(P.money / 1e6)}M`;
  return null;
}
export function startProject(S, C, key) { if (canProject(S, C, key)) return false; C.treasury -= PROJECTS[key].money; C.project = { key, days: PROJECTS[key].days }; return true; }
export function projectDaily(S, C, log) {
  if (!C.project) return; if (--C.project.days > 0) return;
  const P = PROJECTS[C.project.key]; P.done(C); C.projDone = { ...(C.projDone || {}), [C.project.key]: true };
  if (log && C.tag === S.player) log(`Project completed: ${P.name}`); C.project = null;
}

// Step to Victory - technology (Rise of Nations rules: Research Power every 5 days, levels, chronological order,
// per-tech consumption cap raised by Research Efficiency, stacking modifiers). Atomic tech removed on request.
// Each tech: [id, name, maxLevel, baseCost, costPerLevel, modsPerLevel, description]
const T = (id, name, max, cost, inc, mods, desc = '') => ({ id, name, max, cost, inc, mods, desc });
export const BRANCHES = {
  research: { name: 'Research', techs: [
    T('rs1', 'Research Methodology', 5, 150, 40, { researchOutput: 0.06 }),
    T('rs2', 'University Networks', 5, 220, 50, { researchOutput: 0.06, researchEff: 0.04 }),
    T('rs3', 'Computing', 5, 300, 60, { researchEff: 0.08 }, 'Faster progress on every technology'),
    T('rs4', 'Research Grants', 4, 350, 70, { researchOutput: 0.08 }),
    T('rs5', 'Electronic Warfare', 4, 420, 80, { groundAtk: 0.03, airAtk: 0.04 }),
    T('rs6', 'Artificial Intelligence', 5, 520, 90, { researchOutput: 0.1, researchEff: 0.05 }),
    T('rs7', 'Quantum Computing', 3, 700, 120, { researchOutput: 0.12, researchEff: 0.08 }),
  ] },
  economy: { name: 'Economic', techs: [
    T('ec1', 'Economic Improvements', 5, 150, 40, { taxIncome: 0.05 }, 'Tax income'),
    T('ec2', 'Tax Collection', 5, 200, 50, { taxIncome: 0.06, corruption: -0.02 }),
    T('ec3', 'Durable Equipment', 5, 200, 50, { resourceOutput: 0.08 }),
    T('ec4', 'Geological Surveying', 5, 250, 50, { resourceOutput: 0.08, mineCost: -0.05 }),
    T('ec5', 'Factory Output', 5, 250, 55, { factoryOutput: 0.08 }),
    T('ec6', 'Improved Refinement', 5, 300, 60, { factoryInput: -0.10 }, 'Factory Input Cost -10% per level (max -50%)'),
    T('ec7', 'Electronic Payments', 5, 320, 60, { taxIncome: 0.08 }),
    T('ec8', 'Modern Construction', 5, 320, 60, { buildCost: -0.05, buildSpeed: 0.06 }),
    T('ec9', 'Fuel Efficiency', 4, 350, 60, { fuelEff: 0.08 }),
    T('ec10', 'Digital Currency', 5, 450, 80, { taxIncome: 0.1, corruption: -0.02 }),
    T('ec11', 'Archology Architecture', 2, 700, 150, { devCap: 1 }, 'City development cap +1 tier per level (up to X)'),
  ] },
  political: { name: 'Political', techs: [
    T('po1', 'Political Administration', 5, 150, 40, { ppGain: 0.10 }),
    T('po2', 'Civil Service', 5, 200, 50, { corruption: -0.03, stability: 1 }),
    T('po3', 'Refined Political Theory', 6, 300, 50, { ideologyPower: 0.05 }, 'Ideology Power +5% per level (+30% at max)'),
    T('po4', 'Integration Policies', 5, 250, 50, { integration: 0.1, unrest: 0.05 }),
    T('po5', 'Urban Defense', 4, 280, 60, { cityResistance: 0.12 }),
    T('po6', 'Social Programs', 5, 320, 60, { stability: 1.5 }),
    T('po7', 'Diplomatic Corps', 3, 350, 80, { justifyTime: -0.08 }),
  ] },
  leadership: { name: 'Leadership', sub: 'political', techs: [
    T('ld1', 'Strong Cabinet', 3, 250, 60, { ppGain: 0.12, stability: 1 }, 'More Political Power'),
    T('ld2', 'Encourage Meritocracy', 2, 400, 100, { leaderCap: 1, stability: 1.5, ppGain: 0.05 }, 'Leader cap +1 per level, more stability'),
    T('ld3', 'Automated Administrative Agency', 3, 600, 120, { leaderCap: 1, stability: 2, ppGain: 0.08 }, 'Leader cap +1 per level (12 at max), stability and Political Power'),
  ] },
  infantry: { name: 'Infantry', techs: [
    T('in1', 'Infantry Weapons', 5, 150, 40, { infAtk: 0.06 }),
    T('in2', 'Body Armor', 5, 180, 45, { infDef: 0.06 }),
    T('in3', 'Anti-Tank Weapons', 5, 220, 50, { infVsTank: 0.08, pierce: 4 }),
    T('in4', 'Motorized Logistics', 4, 250, 50, { infSpeed: 0.06, attrition: -0.1 }),
    T('in5', 'Combat Engineers', 3, 280, 60, { river: 0.1, occupation: 0.15 }),
    T('in6', 'Modern Infantry Kit', 5, 350, 70, { infAtk: 0.07, infDef: 0.05 }),
    T('in7', 'Reinforcement Doctrine', 4, 320, 60, { reinforceCost: -0.08, infUpkeep: -0.05 }),
  ] },
  tank: { name: 'Tanks', techs: [
    T('tk1', 'Main Battle Tanks', 5, 200, 45, { tankAtk: 0.06 }),
    T('tk2', 'Composite Armor', 5, 230, 50, { tankDef: 0.07, armor: 3 }),
    T('tk3', 'Tank Engines', 4, 260, 55, { tankSpeed: 0.06 }),
    T('tk4', 'Fire Control Systems', 5, 320, 60, { tankAtk: 0.07 }),
    T('tk5', 'Active Protection', 4, 400, 80, { tankDef: 0.08, armor: 4 }),
    T('tk6', 'Tank Logistics', 4, 330, 60, { tankUpkeep: -0.06, river: 0.05 }),
  ] },
  support: { name: 'Support', techs: [
    T('su1', 'Artillery Pieces', 5, 160, 40, { artAtk: 0.07 }),
    T('su2', 'Self-Propelled Guns', 4, 220, 50, { artSpeed: 0.08 }),
    T('su3', 'Counter-Battery Radar', 4, 280, 60, { artAtk: 0.06, groundDef: 0.02 }),
    T('su4', 'Air Defense Systems', 5, 250, 55, { aaAtk: 0.1 }),
    T('su5', 'Guided Munitions', 5, 380, 70, { artAtk: 0.08, aaAtk: 0.06 }),
  ] },
  naval: { name: 'Naval', techs: [
    T('nv1', 'Naval Guns', 5, 180, 45, { navalAtk: 0.06 }),
    T('nv2', 'Hull Design', 5, 200, 45, { navalDef: 0.06 }),
    T('nv3', 'Sonar', 4, 250, 50, { asw: 0.1 }),
    T('nv4', 'Naval Engines', 4, 260, 55, { navalSpeed: 0.06 }),
    T('nv5', 'Amphibious Operations', 3, 320, 70, { embark: 0.15 }),
    T('nv6', 'Carrier Aviation', 3, 450, 90, { navalAtk: 0.05, airAtk: 0.03 }),
  ] },
  aerial: { name: 'Aerial', techs: [
    T('ai1', 'Jet Engines', 5, 180, 45, { airAtk: 0.05, airSpeed: 0.05 }),
    T('ai2', 'Air Superiority Fighters', 5, 230, 50, { fighterAtk: 0.08 }),
    T('ai3', 'Close Air Support', 5, 260, 55, { attackerAtk: 0.08 }),
    T('ai4', 'Strategic Bombers', 4, 300, 60, { bomberAtk: 0.1 }),
    T('ai5', 'Aerial Refueling', 4, 320, 60, { airRange: 1, airUpkeep: -0.05 }),
    T('ai6', 'Stealth Technology', 4, 500, 90, { airDef: 0.1 }),
  ] },
};
export const ALL_TECHS = {}; for (const b in BRANCHES) BRANCHES[b].techs.forEach((t, i) => { ALL_TECHS[t.id] = { ...t, branch: b, idx: i }; });
export const BRANCH_EFF = { research: 'researchEff', economy: 'ecoEff', political: 'polEff', leadership: 'polEff', infantry: 'milEff', tank: 'tankEff', support: 'milEff', naval: 'navalEff', aerial: 'airEff' };

export function levelCost(t, lvl) { return t.cost + t.inc * lvl; }      // cost of the next level (lvl = current level)
export function capPerTick(t, lvl, eff) { return Math.round((30 + 10 * lvl) * (1 + eff)); } // max RP a tech can absorb each 5 days
export function techLevel(C, id) { return (C.tech && C.tech[id]) || 0; }
export function available(C, id) {
  const t = ALL_TECHS[id]; const lvl = techLevel(C, id); if (lvl >= t.max) return 'Max level';
  const br = BRANCHES[t.branch];
  if (br.sub && techLevel(C, BRANCHES[br.sub].techs[1].id) < 2) return `Requires ${BRANCHES[br.sub].techs[1].name} level 2`;
  if (t.idx > 0) { const prev = br.techs[t.idx - 1]; const need = Math.min(2, prev.max); if (techLevel(C, prev.id) < need) return `Requires ${prev.name} level ${need}`; }
  return null;
}
export function techMods(C) {
  const m = {};
  for (const id in (C.tech || {})) { const t = ALL_TECHS[id]; if (!t) continue; const L = C.tech[id]; for (const k in t.mods) m[k] = (m[k] || 0) + t.mods[k] * L; }
  return m;
}
// distribute research power across the queue (called every 5 days)
export function researchTick(C, log, isPlayer) {
  C.tech = C.tech || {}; C.techQueue = C.techQueue || []; C.techProg = C.techProg || {};
  const m = techMods(C);
  for (const id of [...C.techQueue]) {
    const t = ALL_TECHS[id]; if (!t) continue;
    if (available(C, id)) { C.techQueue = C.techQueue.filter(x => x !== id); continue; }
    const lvl = techLevel(C, id); const need = levelCost(t, lvl) - (C.techProg[id] || 0);
    const cap = capPerTick(t, lvl, (m.researchEff || 0));
    const use = Math.min(C.rp, cap, need); if (use <= 0) break;
    C.rp -= use; C.techProg[id] = (C.techProg[id] || 0) + use;
    if (C.techProg[id] >= levelCost(t, lvl) - 0.01) {
      C.tech[id] = lvl + 1; C.techProg[id] = 0;
      if (isPlayer && log) log(`Researched ${t.name} level ${lvl + 1}`);
      if (C.tech[id] >= t.max) C.techQueue = C.techQueue.filter(x => x !== id);
    }
  }
}
// AI research: keep the queue filled according to personality
export function aiResearch(C, personality) {
  C.techQueue = C.techQueue || [];
  if (C.techQueue.length >= 3) return;
  const pref = { conqueror: ['infantry', 'tank', 'support', 'economy'], defensive: ['infantry', 'support', 'political', 'economy'], industrial: ['economy', 'research', 'political'],
    opportunist: ['economy', 'infantry', 'tank'], diplomat: ['political', 'economy', 'research'], naval: ['naval', 'economy', 'aerial'], pacifist: ['economy', 'political', 'research'], revanchist: ['infantry', 'tank', 'economy'] }[personality] || ['economy', 'infantry'];
  for (const b of [...pref, ...Object.keys(BRANCHES)]) {
    for (const t of BRANCHES[b].techs) if (!available(C, t.id) && !C.techQueue.includes(t.id)) { C.techQueue.push(t.id); if (C.techQueue.length >= 3) return; break; }
  }
}

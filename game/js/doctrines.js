// Step to Victory - military doctrine trees (land / aerial / naval), bought with Military Power.
// One tree per branch: the first doctrine of a branch is free (500 MP after a reset), the rest cost 250 MP,
// culminating doctrines 500 MP. Doctrines in the same exclusive group (excl) cannot be combined.
// National modifiers: manpowerIncrease, stability, mpGain, weGain, fortCost.
const N = (name, tree, req, mods, o = {}) => ({ name, tree, req, mods, ...o });

export const DOCTRINES = {
  land: {
    name: 'Land', trees: { static: 'Static Lines', massed: 'Massed Attack', special: 'Specialization', manoeuvre: 'Manoeuvre Warfare' },
    nodes: {
      static: N('Static Lines', 'static', [], { groundDef: 0.20, defAtk: 0.15, artAtk: 0.10, aaAtk: 0.10, entrench: 0.35, fortCost: -0.20, stability: 3, mpGain: 0.10, atkVsEnt: -0.20 }, { root: true, desc: 'Defense, entrenchment and fortifications' }),
      greater: N('Greater Support', 'static', ['static'], { manpowerIncrease: 0.10, artAtk: 0.15, aaAtk: 0.15, infDef: 0.10 }),
      planning: N('Military Planning', 'static', ['static'], { mpGain: 0.15, groundDef: 0.05 }),
      fortEffort: N('Fortification Effort', 'static', ['greater', 'planning'], { fortCost: -0.25, groundDef: 0.10, defAtk: 0.10 }),
      stalwart: N('Stalwart Defense', 'static', ['fortEffort'], { entrench: 0.40, defAtk: 0.10, weGain: -0.10, stability: 3, atkVsEnt: -0.20 }),

      massed: N('Massed Attack', 'massed', [], { manpowerIncrease: 0.25, infCost: -0.20, infManpower: -0.25, recruitTime: -0.25, reinforce: 0.30, infXp: -15 }, { root: true, desc: 'Quantity over quality: cheap, numerous infantry' }),
      peoples: N("People's Army", 'massed', ['massed'], { infManpower: -0.50, infUpkeep: -0.20, infXp: -5 }),
      fallen: N('Arms from the Fallen', 'massed', ['peoples'], { manpowerIncrease: 0.10, weLoss: -0.20, reinforce: 0.25 }),
      downfall: N('Downfall Initiative', 'massed', ['fallen'], { entrenchSpeed: 0.25, infManpower: -0.25, weLoss: -0.20 }),

      special: N('Specialization', 'special', [], { infAtk: 0.10, infDef: 0.08, infXp: 20, terrainAtk: 0.10, manpowerIncrease: -0.20, recruitTime: 0.40, infUpkeep: 0.15 }, { root: true, desc: 'Quality over quantity: elite infantry' }),
      adapt: N('Adaptability', 'special', ['special'], { groundXp: 15, infXp: 25, manpowerIncrease: -0.15, reinforce: -0.50 }),
      arid: N('Arid Specialization', 'special', ['adapt'], { biome_arid: 0.20 }, { excl: 'biome', desc: '+20% attack and defense in deserts, -50% desert attrition' }),
      winter: N('Winter Specialization', 'special', ['adapt'], { biome_winter: 0.20 }, { excl: 'biome', desc: '+20% attack and defense in the cold north and in winter (Dec-Feb)' }),
      mountain: N('Mountain Specialization', 'special', ['adapt'], { biome_mountain: 0.20 }, { excl: 'biome', desc: '+20% attack and defense in mountains and hills' }),
      advanced: N('Advanced Training', 'special', ['adapt'], { groundAtk: 0.08, atkVsEnt: 0.10, infXp: 15, recruitTime: 0.40, reinforce: -0.20 }, { reqAny: ['arid', 'winter', 'mountain'] }),

      manoeuvre: N('Manoeuvre Warfare', 'manoeuvre', [], { tankAtk: 0.15, groundSpeed: 0.10, atkVsEnt: 0.15, infDef: -0.10 }, { root: true, desc: 'Tanks, speed and breakthroughs' }),
      fist: N('Armored Fist', 'manoeuvre', ['manoeuvre'], { tankAtk: 0.20, atkVsEnt: 0.15 }),
      gbp: N('Grand Battle Plan', 'manoeuvre', ['manoeuvre'], { mpGain: 0.15, groundAtk: 0.05 }),
      combined: N('Combined Bombardment', 'manoeuvre', ['fist', 'gbp'], { artAtk: 0.15, cas: 0.20, airVsFort: 1.0 }),
      paradrop: N('Mass Paradrop', 'manoeuvre', ['combined'], { groundSpeed: 0.15, landing: 0.5 }, { excl: 'mw', desc: 'Faster movement; landing and river crossing penalties halved' }),
      steel: N('Steel Division', 'manoeuvre', ['combined'], { tankAtk: 0.25, tankXp: 40, tankCost: 0.10 }, { excl: 'mw' }),
    },
  },
  air: {
    name: 'Aerial', trees: { massprod: 'Mass Production', training: 'Special Training' },
    nodes: {
      massprod: N('Mass Production', 'massprod', [], { airCost: -0.20, airportPop: 1, airAtk: -0.05 }, { root: true, desc: 'Cheap aircraft; airports need only 250K people' }),
      assembly: N('Assembly Lines', 'massprod', ['massprod'], { airCost: -0.10, airUpkeep: -0.15 }),
      reserve: N('Reserve Pilots', 'massprod', ['assembly'], { airTime: -0.25, airRange: 1 }),
      streamline: N('Service Streamlining', 'massprod', ['reserve'], { airCost: -0.10, airUpkeep: -0.10, airAtk: 0.05 }, { final: true }),
      training: N('Special Training', 'training', [], { airAtk: 0.10, airCost: 0.10 }, { root: true, desc: 'Elite pilots' }),
      supremacy: N('Aerial Supremacy', 'training', ['training'], { fighter: 0.25 }, { excl: 'role' }),
      bombing: N('Strategic Bombing', 'training', ['training'], { bomber: 0.35 }, { excl: 'role' }),
      cas: N('Close Air Support', 'training', ['training'], { attacker: 0.30 }, { excl: 'role' }),
      coordination: N('Inter-Service Coordination', 'training', ['training'], { airAtk: 0.10, cas: 0.15 }, { final: true, reqAny: ['supremacy', 'bombing', 'cas'] }),
    },
  },
  naval: {
    name: 'Naval', trees: { subwar: 'Submarine Warfare', flotilla: 'Light Flotilla', grand: 'Grand Fleet' },
    nodes: {
      subwar: N('Submarine Warfare', 'subwar', [], { sub: 0.30, subCost: -0.15 }, { root: true, desc: 'Submarines hunt enemy fleets and transports' }),
      wolfpack: N('Wolfpack Tactics', 'subwar', ['subwar'], { sub: 0.20 }),
      silent: N('Silent Hunters', 'subwar', ['wolfpack'], { sub: 0.15, subCost: -0.10, navalUpkeep: -0.10 }),
      flotilla: N('Light Flotilla', 'flotilla', [], { light: 0.25, lightCost: -0.20 }, { root: true, desc: 'Fast, cheap destroyers and frigates' }),
      escort: N('Escort Doctrine', 'flotilla', ['flotilla'], { light: 0.15, navalDef: 0.10 }),
      raiders: N('Fast Raiders', 'flotilla', ['flotilla'], { light: 0.15, navalSpeed: 0.15 }),
      grand: N('Grand Fleet', 'grand', [], { capital: 0.20, capitalCost: -0.15 }, { root: true, desc: 'Battleships and carriers' }),
      fortress: N('Floating Fortress', 'grand', ['grand'], { capital: 0.20, bombard: 0.30 }),
      carrierStrike: N('Carrier Strike Group', 'grand', ['grand'], { carrier: 0.25 }),
      thalassocracy: N('Thalassocracy', 'grand', ['fortress', 'carrierStrike'], { navalAtk: 0.10, capitalCost: -0.10 }, { final: true }),
    },
  },
};
export const NATIONAL_DOC_MODS = ['manpowerIncrease', 'stability', 'mpGain', 'weGain', 'fortCost'];

export function docState(C) { if (!C.doc) C.doc = { land: [], air: [], naval: [], reset: {} }; return C.doc; }
export function docCost(C, branch, key) {
  const n = DOCTRINES[branch].nodes[key]; const st = docState(C);
  if (n.root) return st.reset[branch] ? 500 : 0;
  return n.final ? 500 : 250;
}
export function canDoctrine(C, branch, key) {
  const n = DOCTRINES[branch].nodes[key]; const st = docState(C); const have = st[branch];
  if (have.includes(key)) return 'Already adopted';
  const root = have.find(k => DOCTRINES[branch].nodes[k].root);
  if (n.root) { if (root) return 'Only one ' + DOCTRINES[branch].name.toLowerCase() + ' tree — reset to change'; }
  else {
    if (!root || DOCTRINES[branch].nodes[root].tree !== n.tree) return `Requires ${DOCTRINES[branch].nodes[n.tree].name}`;
    const miss = n.req.filter(r => !have.includes(r)); if (miss.length) return `Requires ${miss.map(r => DOCTRINES[branch].nodes[r].name).join(' and ')}`;
    if (n.reqAny && !n.reqAny.some(r => have.includes(r))) return `Requires one of ${n.reqAny.map(r => DOCTRINES[branch].nodes[r].name).join(', ')}`;
    if (n.excl && have.some(k => DOCTRINES[branch].nodes[k].excl === n.excl)) return 'Only one of this group can be chosen';
  }
  const cost = docCost(C, branch, key); if ((C.mp || 0) < cost) return `Needs ${cost} Military Power`;
  return null;
}
export function adoptDoctrine(C, branch, key) {
  const why = canDoctrine(C, branch, key); if (why) return why;
  C.mp -= docCost(C, branch, key); docState(C)[branch].push(key); return null;
}
export function resetDoctrines(C, branch) { const st = docState(C); if (!st[branch].length) return 'Nothing to reset'; st[branch] = []; st.reset[branch] = true; return null; }

// merged modifiers of a branch (cached per adopted set)
const cache = new WeakMap();
export function docMods(C, branch) {
  if (!C) return {};
  const st = docState(C); const sig = st[branch].join(',');
  let c = cache.get(C); if (!c) cache.set(C, c = {});
  if (c[branch] && c[branch].sig === sig) return c[branch].m;
  const m = {}; for (const k of st[branch]) { const n = DOCTRINES[branch].nodes[k]; if (n) for (const x in n.mods) m[x] = (m[x] || 0) + n.mods[x]; }
  c[branch] = { sig, m }; return m;
}
export function docTree(C, branch) { const st = docState(C); const r = st[branch].find(k => DOCTRINES[branch].nodes[k]?.root); return r || null; }

// AI: walk down the tree that fits its personality
const AI_LAND = { conqueror: 'manoeuvre', defensive: 'static', revanchist: 'massed', industrial: 'special', opportunist: 'manoeuvre', diplomat: 'static', pacifist: 'static', naval: 'special' };
export function aiDoctrines(C, personality, R = Math.random) {
  const st = docState(C);
  const want = { land: st.land.length ? null : (AI_LAND[personality] || 'static'), air: st.air.length ? null : (R() < 0.5 ? 'massprod' : 'training'), naval: st.naval.length ? null : (personality === 'naval' ? 'grand' : R() < 0.5 ? 'flotilla' : 'subwar') };
  for (const b of ['land', 'air', 'naval']) if (want[b]) adoptDoctrine(C, b, want[b]);
  if ((C.mp || 0) < 400) return;
  for (const b of ['land', 'naval', 'air']) {
    const opts = Object.keys(DOCTRINES[b].nodes).filter(k => !canDoctrine(C, b, k));
    if (opts.length) { adoptDoctrine(C, b, opts[Math.floor(R() * opts.length)]); return; }
  }
}

// Step to Victory - simulation (economy, construction, national values). Runs every in-game day; economy ticks every 5 days.
import { techMods, researchTick } from './techs.js';
import { politicsMods, politicsTick, newYear, projectDaily } from './politics.js';
import { formableMods } from './formables.js';
import { docMods, NATIONAL_DOC_MODS } from './doctrines.js';
import { genInvestments, localMod } from './investments.js';
import { timedMods } from './events.js';
import { RAW, MADE, ALL_RES, PRICE, BUY_MULT, IM, IM_RATE, FACTORIES, FACTORY_ORDER, BUILD, ECON_LAWS, DEPOSITS, START_TIER, IDEOLOGY, DEFAULT_IDEOLOGY } from './data.js';

// deterministic RNG
function rng(seed) { let s = seed >>> 0 || 1; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

export function newGame(meta, playerTag, difficulty) {
  const S = { version: 1, day: 0, time: Date.UTC(2019, 0, 1, 8), player: playerTag, difficulty, provinces: {}, countries: {}, log: [] };
  const R = rng(2019);
  for (const p of meta.provinces) {
    const capital = meta.countries.find(c => c.tag === p.tag).capital === p.id;
    let tier = (START_TIER[p.tag] || 1) + (capital ? 1 : 0);
    if (p.pop < 150000) tier = Math.max(1, tier - 1);
    S.provinces[p.id] = { id: p.id, origin: p.tag, owner: p.tag, controller: p.tag, pop: p.pop, tier: Math.min(8, tier), infra: Math.min(10, tier), factories: [], mine: false, institute: false, airport: capital || p.pop > 2e6, fort: 0, deposits: {} };
  }
  // distribute deposits
  const byTag = {};
  for (const p of meta.provinces) (byTag[p.tag] = byTag[p.tag] || []).push(p);
  for (const tag in byTag) {
    const dep = DEPOSITS[tag] || {};
    const ps = byTag[tag];
    for (const res in dep) {
      let amount = dep[res]; if (!amount) continue;
      const n = Math.max(1, Math.min(ps.length, Math.round(amount / 3) + 1));
      const pool = [...ps].sort((a, b) => (b.area * (0.5 + R())) - (a.area * (0.5 + R())));
      const picks = pool.slice(0, n);
      let w = picks.map(() => 0.4 + R()); const ws = w.reduce((a, b) => a + b, 0);
      picks.forEach((p, i) => { const d = S.provinces[p.id].deposits; d[res] = +((d[res] || 0) + amount * w[i] / ws).toFixed(2); });
    }
  }
  for (const c of meta.countries) {
    const pop = c.pop;
    S.countries[c.tag] = {
      tag: c.tag, treasury: 0, pp: 100, rp: 200, mp: 500, stability: 60, corruption: 2, manpower: 0, warExhaustion: 0,
      ideology: DEFAULT_IDEOLOGY, // every nation starts Non-Aligned; AI picks its path by personality
      econ: { taxation: 2, factory: 3, military: 4, security: 1, government: 1, healthcare: 1, education: 1, research: 1, anticorruption: 0, subsidization: 0 },
      conscription: 1, stock: Object.fromEntries(ALL_RES.map(r => [r, 0])), sellIM: {}, trade: {}, queue: [], last: null,
      alive: true,
    };
  }
  // starting treasury: ~ 30 ticks of tax
  for (const tag in S.countries) { const C = S.countries[tag]; const r = computeTick(S, meta, tag, true); C._taxEst = r.income.tax; C.treasury = Math.round(r.income.tax * 30); C.manpower = Math.round(maxManpower(S, tag) * 0.6); }
  return S;
}

export const SUB_PENALTY = [0, 0.05, 0.10, 0.20]; // Resource Subsidization: less tax and factory output
export function ownedProvinces(S, tag) { const out = []; for (const id in S.provinces) if (S.provinces[id].owner === tag) out.push(S.provinces[id]); return out; }
export function countryPop(S, tag) { let p = 0; for (const id in S.provinces) if (S.provinces[id].owner === tag) p += S.provinces[id].pop; return p; }
const CONSC = [{ name: 'Disarmed', rate: 0.01, tax: 0.05 }, { name: 'Volunteer', rate: 0.02, tax: 0 }, { name: 'Limited', rate: 0.04, tax: -0.05 }, { name: 'Extensive', rate: 0.08, tax: -0.15, war: true }, { name: 'Required', rate: 0.14, tax: -0.3, war: true }];
export const CONSCRIPTION = CONSC;
export function maxManpower(S, tag) { return countryPop(S, tag) * CONSC[S.countries[tag].conscription].rate; }

export function spendingCost(S, tag, key) {
  const L = ECON_LAWS[key]; const lvl = S.countries[tag].econ[key];
  if (!L.spending || !lvl) return 0;
  const C = S.countries[tag];
  return lvl * countryPop(S, tag) * L.k * (1 + C.corruption / 100);
}

// mods for the country: combine laws + internal market + stability etc.
export function countryMods(S, tag, stockAfter) {
  const C = S.countries[tag]; const m = { taxIncome: 0, factoryOutput: 0, resourceOutput: 0, researchOutput: 0, devCost: 0, infraCost: 0, stability: 0, ppGain: 0, research: 0, corruption: 0, popGrowth: 0, manpowerIncrease: 0, unrest: 0 };
  for (const k of ['security', 'government', 'healthcare', 'education', 'research', 'anticorruption']) {
    const lvl = C.econ[k]; if (!lvl) continue; const per = ECON_LAWS[k].per;
    for (const x in per) m[x] = (m[x] || 0) + per[x] * lvl;
  }
  for (const r in C.sellIM) {
    const amt = C.sellIM[r]; if (!amt || !IM[r] || amt < IM[r].need) continue;
    for (const x in IM[r].mod) m[x] = (m[x] || 0) + IM[r].mod[x];
  }
  const tm = techMods(C); C._techIdeo = tm.ideologyPower || 0;
  for (const x in tm) m[x] = (m[x] || 0) + tm[x];
  const pm = politicsMods(C); for (const x in pm) m[x] = (m[x] || 0) + pm[x];
  const fm = formableMods(C); for (const x in fm) m[x] = (m[x] || 0) + fm[x];
  const em = timedMods(S, C); for (const x in em) m[x] = (m[x] || 0) + em[x];
  const dl = docMods(C, 'land'); for (const x of NATIONAL_DOC_MODS) if (dl[x]) m[x] = (m[x] || 0) + dl[x];
  return m;
}

// one economy tick (5 days). dry=true computes without changing state
export function computeTick(S, meta, tag, dry = false) {
  const C = S.countries[tag]; const provs = ownedProvinces(S, tag);
  const mods = countryMods(S, tag); C._mods = mods; C.milMods = mods;
  if (C.stability < 30) { mods.taxIncome -= 0.2; mods.factoryOutput -= 0.25; mods.ppGain = (mods.ppGain || 0) - 0.25; }   // strikes and protests
  if (C.stability < 15) { mods.resourceOutput -= 0.3; mods.manpowerIncrease = (mods.manpowerIncrease || 0) - 0.5; }
  if (C.econ.subsidization && (C.ideology === 'Liberalism' || C.ideology === 'Democracy')) C.econ.subsidization = 0;
  { const pen = SUB_PENALTY[C.econ.subsidization] || 0; mods.taxIncome -= pen; mods.factoryOutput -= pen; }
  const taxLaw = ECON_LAWS.taxation.mods[C.econ.taxation];
  const facLaw = ECON_LAWS.factory.mods[C.econ.factory];
  const stock = { ...C.stock };
  const prod = Object.fromEntries(ALL_RES.map(r => [r, 0])), cons = Object.fromEntries(ALL_RES.map(r => [r, 0]));
  const income = { tax: 0, resources: 0, trade: 0, market: 0 }, expense = { laws: 0, trade: 0, military: 0, buildings: 0 };
  // raw
  let diamondNeed = 0;
  for (const p of provs) if (p.mine && Object.keys(p.deposits).length) diamondNeed += 0.2;
  const diamondOk = (stock.Diamond + sumDeposit(provs, 'Diamond')) >= diamondNeed;
  if (diamondOk) { cons.Diamond += diamondNeed; }
  for (const p of provs) {
    const occ = p.controller !== p.owner;
    const infraMult = 1 + (p.infra - 1) / 9;
    for (const r in p.deposits) {
      let a = p.deposits[r] * infraMult * (1 + mods.resourceOutput + localMod(S, p, 'resourceOutput'));
      if (p.mine) a *= diamondOk ? 2 : 1.25;
      if (occ) a *= 0.25;
      if (p.blockaded) a *= 0.6;
      prod[r] += a; income.resources += a * PRICE[r] * 0.06;
    }
  }
  for (const r of RAW) stock[r] += prod[r];
  stock.Diamond -= cons.Diamond;
  // factories in dependency order
  const factoryStatus = {};
  for (const type of FACTORY_ORDER) {
    const F = FACTORIES[type];
    let count = 0, popw = 0;
    for (const p of provs) for (const f of p.factories) if (f === type && p.controller === p.owner) { count++; popw += Math.min(1, p.pop / 1e6) * (1 + (p.infra - 1) / 9) * (1 + localMod(S, p, 'factoryOutput')); }
    if (!count) continue;
    let sat = 1; const need = {}, missing = {};
    for (const r in F.input) { const n = F.input[r] * count * facLaw.fIn * Math.max(0.5, 1 + (mods.factoryInput || 0)); need[r] = n; if (stock[r] < n) missing[r] = n - Math.max(0, stock[r]); sat = Math.min(sat, n > 0 ? Math.max(0, stock[r]) / n : 1); }
    const eff = sat >= 0.999 ? 1 : 0.25 * sat;
    for (const r in F.input) { const used = F.input[r] * count * facLaw.fIn * Math.max(0.5, 1 + (mods.factoryInput || 0)) * Math.min(1, sat); stock[r] -= used; cons[r] += used; }
    const outMult = facLaw.fOut * (1 + mods.factoryOutput) * (popw / count);
    for (const r in F.output) { const a = F.output[r] * count * outMult * eff; stock[r] += a; prod[r] += a; }
    if (sat >= 0.999) income.resources += 250000 * popw;
    factoryStatus[type] = { count, sat, need, missing };
  }
  // consumer goods demand: 1 per million people per tick (more for developed cities)
  let cgNeed = 0; for (const p of provs) cgNeed += p.pop / 1e6 * (1 + 0.12 * (p.tier - 1));
  const cgMet = stock['Consumer Goods'] >= cgNeed;
  const cgUse = Math.min(Math.max(0, stock['Consumer Goods']), cgNeed); stock['Consumer Goods'] -= cgUse; cons['Consumer Goods'] += cgUse;
  // internal market
  const rate = IM_RATE[C.econ.subsidization];
  for (const r in C.sellIM) {
    const want = C.sellIM[r] || 0; if (!want) continue;
    const a = Math.min(want, Math.max(0, stock[r])); stock[r] -= a; cons[r] += a; income.market += a * PRICE[r] * rate * (1 + (mods.marketIncome || 0));
  }
  // international trade with the world market
  for (const r in C.trade) {
    const t = C.trade[r] || 0; if (!t) continue;
    if (t < 0) { const a = Math.min(-t, Math.max(0, stock[r])); stock[r] -= a; cons[r] += a; income.trade += a * PRICE[r] * (S.priceMult?.[r] || 1); }
    else { const cost = t * PRICE[r] * BUY_MULT * (S.priceMult?.[r] || 1); stock[r] += t; prod[r] += t; expense.trade += cost; }
  }
  // military fuel
  const oilNeed = C.armyOil || 0;
  const oilUse = Math.min(oilNeed, Math.max(0, stock.Oil)); stock.Oil -= oilUse; cons.Oil += oilUse;
  const fuel = oilNeed > 0 ? oilUse / oilNeed : 1;
  // tax
  const stabF = 0.75 + 0.5 * (C.stability / 100);
  const conscTax = CONSC[C.conscription].tax;
  for (const p of provs) {
    if (p.controller !== p.owner) continue;
    income.tax += (p.blockaded ? 0.75 : 1) * p.pop * 0.04 * (1 + 0.3 * (p.tier - 1)) * taxLaw.taxMult * stabF * (1 + mods.taxIncome + conscTax + localMod(S, p, 'taxIncome')) * (1 - C.corruption / 200);
  }
  // expenses
  for (const k of ['security', 'government', 'healthcare', 'education', 'research', 'anticorruption']) expense.laws += spendingCost(S, tag, k) * Math.max(0.2, 1 + (mods.spendingCost || 0) + (k === 'security' ? mods.securityCost || 0 : 0) + (k === 'healthcare' ? mods.healthCost || 0 : 0));
  expense.military = (C.armyUpkeep || 0) * ECON_LAWS.military.mods[C.econ.military].milUpkeep * Math.max(0.2, 1 + (mods.milUpkeep || 0));
  expense.buildings = provs.reduce((a, p) => a + p.fort * 150000 + (p.institute ? 200000 : 0), 0);
  // puppets pay 30% of their tax income, war reparations 25% (Rise of Nations)
  income.puppets = 0; expense.tribute = 0;
  if (C.overlord && S.countries[C.overlord]?.alive) expense.tribute += income.tax * 0.30;
  for (const t in S.countries) { const P2 = S.countries[t]; if (P2.overlord === tag && P2.alive && P2.last) income.puppets += P2.last.income.tax * 0.30; }
  for (const r of (S.reparations || [])) { if (r.until < S.time) continue; if (r.from === tag) expense.tribute += income.tax * r.rate; if (r.to === tag && S.countries[r.from]?.last) income.puppets += S.countries[r.from].last.income.tax * r.rate; }
  const totalIn = income.tax + income.resources + income.trade + income.market + income.puppets;
  const totalOut = expense.laws + expense.trade + expense.military + expense.buildings + expense.tribute;
  if (!dry && S.day % 30 === 0 && S.reparations) S.reparations = S.reparations.filter(r => r.until >= S.time);
  const res = { fuel, income, expense, balance: totalIn - totalOut, prod, cons, stock, cgNeed, cgMet, mods, factoryStatus, diamondOk };
  if (dry) return res;
  // apply
  C.treasury += res.balance;
  for (const r of ALL_RES) C.stock[r] = Math.max(0, +stock[r].toFixed(3));
  // national values
  const pop = countryPop(S, tag);
  const ppGain = (1.8 + (mods.ppBase || 0)) * Math.max(0.2, 1 + (mods.ppGain || 0)) * (C.stability >= 50 ? 1 : 0.75);
  C.pp = Math.min(1000, C.pp + ppGain);
  C.rp += (15 + mods.research + provs.filter(p => p.institute).length * 6) * (1 + (mods.researchOutput || 0));
  C.mp += 3.5 * (1 + ECON_LAWS.military.mods[C.econ.military].mpGain + (mods.mpGain || 0));
  C._pop = pop;
  let goal = 45 + (cgMet ? 25 : 0) + taxLaw.stability + mods.stability - C.corruption * 0.4 - C.warExhaustion * 0.5 - (C.treasury < 0 ? 15 : 0);
  if (C.ideology === 'Democracy' || C.ideology === 'Liberalism') goal += 5;
  goal = Math.max(0, Math.min(100, goal));
  C.stabilityGoal = goal; C.stability += Math.sign(goal - C.stability) * Math.min(1.5, Math.abs(goal - C.stability));
  C.corruption = Math.max(0, Math.min(100, C.corruption + (-0.25 + pop / 2.5e8) + mods.corruption));
  const growth = 0.0006 + (mods.popGrowth || 0) * 0.05 + (cgMet ? 0.0002 : -0.0002);
  for (const p of provs) if (p.controller === p.owner) p.pop = Math.round(p.pop * (1 + growth / 2 + localMod(S, p, 'popGrowth') * 0.05));
  if (S.day % 15 === 0) genInvestments(S, tag, Math.random, provs);
  const mmax = maxManpower(S, tag) * (1 + Math.max(-0.5, (mods.manpowerIncrease || 0)) * 0.5);
  C.manpower = Math.min(mmax, C.manpower + mmax * 0.04 * (1 + (mods.manpowerIncrease || 0)) * (C.stability / 100 + 0.5));
  C.fuel = fuel; C.readiness = ECON_LAWS.military.mods[C.econ.military].readiness * (C.treasury < 0 ? 0.8 : 1);
  C.last = { fuel, income, expense, balance: res.balance, prod, cons, cgNeed, cgMet, factoryStatus, diamondOk, ppGain };
  return res;
}
function sumDeposit(provs, r) { let a = 0; for (const p of provs) a += p.deposits[r] || 0; return a; }

// construction
export function buildCost(S, tag, prov, kind) {
  const C = S.countries[tag]; const mods = countryMods(S, tag);
  const bc = Math.max(0.4, 1 + (mods.buildCost || 0));
  if (kind === 'factory') return Math.round(BUILD.factory.cost * bc);
  if (kind === 'mine') return Math.round(BUILD.mine.cost * bc * Math.max(0.4, 1 + (mods.mineCost || 0)));
  if (kind === 'institute') return BUILD.institute.cost;
  if (kind === 'airport') return BUILD.airport.cost;
  if (kind === 'shipyard') return BUILD.shipyard.cost;
  if (kind === 'fort') return Math.round(BUILD.fort.cost * (1 + prov.fort * 0.5) * (1 + (C.fortCostMod || 0) + (docMods(C, 'land').fortCost || 0)));
  if (kind === 'infrastructure') return Math.round((4e6 + prov.pop * 1.5) * prov.infra * 0.6 * (1 + (mods.infraCost || 0)));
  if (kind === 'develop') return Math.round(7.5 * Math.max(prov.pop, 2e5) * prov.tier * 0.9 * (1 + (mods.devCost || 0)));
  return 0;
}
export function maxFactories(prov) { return 1 + Math.floor(prov.tier / 2) + (prov.pop > 1e6 ? 1 : 0); }
export function canBuild(S, tag, prov, kind, sub) {
  if (prov.owner !== tag || prov.controller !== tag) return 'Not controlled';
  const C = S.countries[tag];
  const queued = C.queue.filter(q => q.prov === prov.id);
  if (kind === 'factory') { if (prov.factories.length + queued.filter(q => q.kind === 'factory').length >= maxFactories(prov)) return 'No free factory slots (develop the city)'; }
  if (kind === 'mine') { if (prov.mine || queued.some(q => q.kind === 'mine')) return 'Already has a mine'; if (!Object.keys(prov.deposits).length) return 'No natural resources here'; }
  if (kind === 'infrastructure') { if (prov.infra >= 10 || queued.some(q => q.kind === 'infrastructure')) return prov.infra >= 10 ? 'Max level' : 'Already building'; }
  if (kind === 'develop') { if (prov.tier >= 8 + Math.round(countryMods(S, tag).devCap || 0) || queued.some(q => q.kind === 'develop')) return prov.tier >= 8 ? 'Max tier' : 'Already developing'; }
  if (kind === 'shipyard') { if (prov.shipyard || queued.some(q => q.kind === 'shipyard')) return 'Already has a shipyard'; if (!(S.meta?.provinces[prov.id - 1].sea || []).length) return 'Needs a coastal province'; if ((C.stock.Steel || 0) < 5) return 'Needs 5 Steel'; }
  if (kind === 'airport') { if (prov.airport || queued.some(q => q.kind === 'airport')) return 'Already has an airport'; { const mp = docMods(C, 'air').airportPop; if (prov.pop < (mp ? 250000 : 500000)) return mp ? 'Needs 250K population' : 'Needs 500K population'; } }
  if (kind === 'fort') { if (prov.fort >= 5 || queued.some(q => q.kind === 'fort')) return prov.fort >= 5 ? 'Max level' : 'Already building'; if ((C.stock.Steel || 0) < 2) return 'Needs 2 Steel'; }
  if (kind === 'institute') { if (prov.institute || queued.some(q => q.kind === 'institute')) return 'Already has one'; if (prov.pop < 500000) return 'Needs 500K population'; }
  const cost = buildCost(S, tag, prov, kind);
  if (C.treasury < cost) return 'Not enough money';
  return null;
}
export function startBuild(S, tag, prov, kind, sub) {
  const why = canBuild(S, tag, prov, kind, sub); if (why) return why;
  const C = S.countries[tag]; const cost = buildCost(S, tag, prov, kind);
  C.treasury -= cost; if (kind === 'fort') C.stock.Steel -= 2; if (kind === 'shipyard') C.stock.Steel -= 5;
  const md = countryMods(S, tag); const speed = (1 + (prov.infra - 1) / 9 * 0.5) * Math.max(0.3, 1 + (md.buildSpeed || 0) + (kind === 'fort' ? md.fortSpeed || 0 : 0));
  C.queue.push({ prov: prov.id, kind, sub, days: Math.round(BUILD[kind].days / speed), total: Math.round(BUILD[kind].days / speed), cost });
  return null;
}
function finishBuild(S, tag, q) {
  const p = S.provinces[q.prov]; if (!p || p.owner !== tag) return;
  if (q.kind === 'factory') p.factories.push(q.sub);
  if (q.kind === 'mine') p.mine = true;
  if (q.kind === 'infrastructure') p.infra = Math.min(10, p.infra + 1);
  if (q.kind === 'develop') p.tier = Math.min(10, p.tier + 1);
  if (q.kind === 'institute') p.institute = true;
  if (q.kind === 'airport') p.airport = true;
  if (q.kind === 'shipyard') p.shipyard = true;
  if (q.kind === 'fort') p.fort = Math.min(5, p.fort + 1);
  if (tag === S.player) S.log.push({ t: S.time, msg: `${BUILD[q.kind].name}${q.sub ? ' (' + FACTORIES[q.sub].name + ')' : ''} completed` });
}

// called once per in-game day
export function dailyUpdate(S, meta) {
  S.day++;
  for (const tag in S.countries) {
    const C = S.countries[tag]; if (!C.alive) continue;
    for (const q of C.queue) q.days--;
    const done = C.queue.filter(q => q.days <= 0); C.queue = C.queue.filter(q => q.days > 0);
    for (const q of done) finishBuild(S, tag, q);
    projectDaily(S, C, S.logFn);
  }
  if (S.day % 5 === 0) {
    updatePrices(S);
    const R = Math.random;
    for (const tag in S.countries) if (S.countries[tag].alive) { computeTick(S, meta, tag); if (tag === S.player && S.countries[tag].autoTrade) autoTrade(S, tag); researchTick(S.countries[tag], S.logFn, tag === S.player); politicsTick(S, tag, R, S.logFn || (() => {})); }
  }
  const d = new Date(S.time); if (d.getUTCMonth() === 0 && d.getUTCDate() === 1) newYear(S, Math.random);
}

// world market prices react to supply/demand from all trades
function updatePrices(S) {
  S.priceMult = S.priceMult || {};
  const net = {};
  for (const tag in S.countries) { const t = S.countries[tag].trade; for (const r in t) net[r] = (net[r] || 0) + (t[r] || 0); }
  for (const r of ALL_RES) {
    const target = Math.max(0.6, Math.min(1.8, 1 + (net[r] || 0) / 200));
    const cur = S.priceMult[r] || 1; S.priceMult[r] = +(cur + (target - cur) * 0.1).toFixed(4);
  }
}

// ----- simple AI economy (personalities arrive with the full AI) -----
export function aiEconomy(S, meta, tag) {
  const C = S.countries[tag]; const L = C.last; if (!L) return;
  const provs = ownedProvinces(S, tag).filter(p => p.controller === tag);
  if (!provs.length) return;
  // sell surplus raw resources not used by own factories, keep a small reserve
  for (const r of [...RAW, ...MADE]) {
    const keep = RAW.includes(r) ? 30 : 80;
    const net = (L.prod[r] || 0) - (L.cons[r] || 0) + (C.trade[r] < 0 ? -C.trade[r] : 0) + (C.sellIM[r] || 0);
    const extra = C.stock[r] > keep * 4 ? (C.stock[r] - keep * 4) * 0.1 : 0;
    if (C.stock[r] > keep && (net > 0.5 || extra > 0)) C.trade[r] = -Math.round((Math.max(0, net) * 0.8 + extra) * 10) / 10; else if (C.trade[r] < 0 && net <= 0) C.trade[r] = 0;
  }
  { const center = C.ideology === 'Liberalism' || C.ideology === 'Democracy'; const raw = RAW.reduce((a, r) => a + (L.prod[r] || 0), 0); const want = center ? 0 : raw > 30 ? 2 : raw > 12 ? 1 : 0; if (C.econ.subsidization !== want && tag !== S.player) C.econ.subsidization = want; }
  if (L.balance < 0 && C.econ.taxation < 3 && C.stability > 55) C.econ.taxation++;
  if (L.balance > 0 && C.stability < 40 && C.econ.taxation > 1) C.econ.taxation--;
  const reserve = Math.max(5e6, L.income.tax * 3);
  if (C.treasury < reserve || C.queue.length >= 3) return;
  const pick = (arr) => arr.sort((a, b) => b.pop - a.pop)[0];
  // priorities: mines on deposits, factories whose inputs we produce, civilian if CG shortage, develop/infra
  const minable = provs.filter(p => !p.mine && Object.keys(p.deposits).length && !C.queue.some(q => q.prov === p.id && q.kind === 'mine'));
  if (minable.length && C.treasury > 17.5e6 + reserve) { startBuild(S, tag, pick(minable), 'mine'); return; }
  const have = (r) => (L.prod[r] || 0) - (L.cons[r] || 0);
  const free = provs.filter(p => !canBuild(S, tag, p, 'factory'));
  if (free.length && C.treasury > 25e6 + reserve) {
    const order = [];
    if (have('Iron') >= 4 && have('Titanium') >= 0.2) order.push('steel');
    if (have('Gold') >= 2 && have('Copper') >= 2) order.push('electronics');
    if (have('Phosphate') >= 3.5) order.push('fertilizer');
    if (have('Steel') >= 1 && have('Tungsten') >= 2) order.push('motor');
    if (have('Oil') >= 2.5 && !L.cgMet) order.push('petro');
    if (have('Electronics') >= 3 && have('Motor Parts') >= 2.5 && have('Fertilizer') >= 2.5) order.unshift('civilian');
    if (order.length) { startBuild(S, tag, pick(free), 'factory', order[0]); return; }
  }
  const dev = provs.filter(p => !canBuild(S, tag, p, 'develop'));
  if (dev.length && C.treasury > buildCost(S, tag, pick(dev), 'develop') + reserve) { startBuild(S, tag, pick(dev), 'develop'); return; }
  const inf = provs.filter(p => !canBuild(S, tag, p, 'infrastructure') && p.factories.length);
  if (inf.length) startBuild(S, tag, pick(inf), 'infrastructure');
}

export { ALL_RES, RAW, MADE };

// ----- player helpers: Auto Trade and economy tips -----
// sells what is left over and buys what the factories are missing (same rules the AI uses)
export function autoTrade(S, tag) {
  const C = S.countries[tag]; const L = C.last; if (!L) return;
  const missing = {};
  for (const f of Object.values(L.factoryStatus || {})) for (const [r, a] of Object.entries(f.missing || {})) missing[r] = (missing[r] || 0) + a;
  for (const r of [...RAW, ...MADE]) {
    const keep = RAW.includes(r) ? 30 : 80;
    const cur = C.trade[r] || 0;
    const net = (L.prod[r] || 0) - (L.cons[r] || 0) + (cur < 0 ? -cur : 0) - (cur > 0 ? cur : 0);
    if (missing[r] > 0.05 && C.treasury > 0) { C.trade[r] = Math.round((Math.max(0, cur) + missing[r] + 0.1) * 10) / 10; continue; }
    if (cur > 0 && (C.stock[r] || 0) > keep) { C.trade[r] = Math.max(0, Math.round((cur - Math.max(0, net)) * 10) / 10); continue; }
    const extra = C.stock[r] > keep * 4 ? (C.stock[r] - keep * 4) * 0.1 : 0;
    if (C.stock[r] > keep && (net > 0.5 || extra > 0)) C.trade[r] = -Math.round((Math.max(0, net) * 0.8 + extra) * 10) / 10;
    else if (cur < 0 && net <= 0 && !extra) C.trade[r] = 0;
  }
  if (C.treasury < 0) for (const r in C.trade) if (C.trade[r] > 0) C.trade[r] = 0; // no imports while in debt
}
// short, plain advice for the Economy panel
export function economyTips(S, tag) {
  const C = S.countries[tag]; const L = C.last; const tips = []; if (!L) return tips;
  const fm = (v) => '$' + (Math.abs(v) / 1e6).toFixed(1) + 'M';
  if (L.balance < 0) {
    const mil = L.expense.military || 0;
    tips.push({ bad: true, t: `You are losing ${fm(L.balance)} every 5 days: ${C.econ.taxation < 3 ? 'raise Taxation, ' : ''}${mil > -L.balance ? 'disband some divisions or ships, ' : ''}lower spending laws${!C.autoTrade ? ' or turn on Auto Trade' : ''}.` });
  }
  if (C.treasury < 0) tips.push({ bad: true, t: 'Your treasury is in debt: stability drops and nothing new can be built until you are back above $0.' });
  const minable = ownedProvinces(S, tag).filter(p => p.controller === tag && !p.mine && Object.keys(p.deposits).length && !C.queue.some(q => q.prov === p.id && q.kind === 'mine'));
  if (minable.length) tips.push({ t: `${minable.length} province${minable.length > 1 ? 's have' : ' has'} natural resources without a mine (Construction → mine, $17.5M).` });
  const short = Object.values(L.factoryStatus || {}).some(f => Object.values(f.missing || {}).some(a => a > 0.05));
  if (short && !C.autoTrade) tips.push({ bad: true, t: 'Some factories are missing resources: turn on Auto Trade or buy them in Factory Supply.' });
  if (!L.cgMet) tips.push({ t: 'Consumer Goods shortage: build a Consumer Goods factory or import them to gain +25% stability.' });
  if (C.stability < 40) tips.push({ bad: true, t: `Stability is low (${Math.round(C.stability)}%): lower taxes, adopt stability policies or avoid war.` });
  if (C.corruption > 5) tips.push({ t: `Corruption is ${C.corruption.toFixed(1)}%: raise the Anti-Corruption law.` });
  if (!tips.length) tips.push({ good: true, t: 'Your economy is healthy. Keep building factories and mines.' });
  return tips;
}

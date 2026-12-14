// Step to Victory - national events with choices (inspired by Rise of Nations events: 'Economic Growth', 'Strikers Make Demands'...)
import { ownedProvinces, countryPop } from './sim.js';
export const EVENTS = [
  { key: 'growth', title: 'Economic Growth', text: 'Our economy is booming. Investors are confident in the government.', when: (C) => C.stability >= 60, weight: 3,
    options: [{ t: 'Excellent!', fx: { mod: { taxIncome: 0.10 }, days: 180 } }] },
  { key: 'strike', title: 'Strikers Make Demands', text: 'Workers across the country have gone on strike, demanding higher wages.', when: (C) => C.stability < 50, weight: 3,
    options: [{ t: 'Meet their demands', fx: { moneyTax: 3 } }, { t: 'Ignore them', fx: { stability: -6, mod: { factoryOutput: -0.15 }, days: 90 } }] },
  { key: 'scandal', title: 'Corruption Scandal', text: 'Journalists uncovered bribes inside a ministry.', when: (C) => C.corruption > 4, weight: 2,
    options: [{ t: 'Launch an investigation', fx: { pp: -40, corruption: -3 } }, { t: 'Cover it up', fx: { corruption: 2, stability: -3 } }] },
  { key: 'breakthrough', title: 'Scientific Breakthrough', text: 'Our universities report a major breakthrough.', when: () => true, weight: 2,
    options: [{ t: 'Fund the research', fx: { rp: 120, moneyTax: 1 } }, { t: 'Publish it for prestige', fx: { pp: 30 } }] },
  { key: 'disaster', title: 'Natural Disaster', text: 'A severe flood has struck {prov}.', when: () => true, weight: 2, prov: true,
    options: [{ t: 'Send emergency aid', fx: { moneyTax: 2, stability: 2 } }, { t: 'Let the region recover alone', fx: { provPop: -0.03, provInfra: -1, stability: -4 } }] },
  { key: 'boom', title: 'Population Boom', text: 'Birth rates are rising in {prov}.', when: (C) => C.stability > 50, weight: 1, prov: true,
    options: [{ t: 'Wonderful news', fx: { provPop: 0.04 } }] },
  { key: 'protests', title: 'Mass Protests', text: 'Thousands march against the government in the capital.', when: (C) => C.stability < 35, weight: 3,
    options: [{ t: 'Negotiate', fx: { pp: -30, stability: 4 } }, { t: 'Disperse the crowds', fx: { stability: -5, mod: { taxIncome: -0.1 }, days: 60 } }] },
  { key: 'deposit', title: 'New Deposit Discovered', text: 'Geologists found new {res} reserves in {prov}.', when: () => true, weight: 1, prov: true, res: true,
    options: [{ t: 'Start extraction', fx: { deposit: 1.5 } }] },
  { key: 'volunteers', title: 'Volunteers Enlist', text: 'Patriotic citizens are volunteering for the armed forces.', when: (C) => C.atWar, weight: 2,
    options: [{ t: 'Welcome them', fx: { manpowerPct: 0.15 } }] },
  { key: 'warweary', title: 'War Weariness', text: 'The population is tired of the endless fighting.', when: (C) => C.atWar && C.warExhaustion > 25, weight: 3,
    options: [{ t: 'Promise a quick victory', fx: { pp: -25, warExhaustion: -5 } }, { t: 'Censor the news', fx: { stability: -5 } }] },
  { key: 'tourism', title: 'Tourism Season', text: 'A record number of tourists visited our country this year.', when: (C) => !C.atWar, weight: 1,
    options: [{ t: 'Great', fx: { moneyTax: -1.5 } }] },
  { key: 'brain', title: 'Brain Drain', text: 'Our best engineers are leaving for better salaries abroad.', when: (C) => C.stability < 55, weight: 2,
    options: [{ t: 'Offer research grants', fx: { moneyTax: 1.5 } }, { t: 'Let them go', fx: { mod: { researchOutput: -0.15 }, days: 180 } }] },
  { key: 'reform', title: 'Administrative Reform', text: 'Civil servants propose a plan to modernise the bureaucracy.', when: () => true, weight: 1,
    options: [{ t: 'Approve the reform', fx: { pp: -30, mod: { ppGain: 0.15, corruption: -0.5 }, days: 365 } }, { t: 'Not now', fx: {} }] },
  { key: 'harvest', title: 'Record Harvest', text: 'Farmers report the best harvest in a decade.', when: (C) => !C.atWar, weight: 2,
    options: [{ t: 'Sell the surplus', fx: { moneyTax: -1 } }, { t: 'Store it for hard times', fx: { stability: 3 } }] },
  { key: 'drought', title: 'Drought', text: 'A long drought is hurting the countryside around {prov}.', when: () => true, weight: 1, prov: true,
    options: [{ t: 'Subsidise the farmers', fx: { moneyTax: 1.5 } }, { t: 'Do nothing', fx: { stability: -3, provPop: -0.01 } }] },
  { key: 'factoryfire', title: 'Industrial Accident', text: 'An explosion at an industrial site shocked the nation.', when: () => true, weight: 1,
    options: [{ t: 'Tighten safety rules', fx: { mod: { factoryOutput: -0.05 }, days: 120, stability: 2 } }, { t: 'Blame the owners', fx: { stability: -2, pp: 10 } }] },
  { key: 'investors', title: 'Foreign Investors', text: 'A foreign consortium wants to build in {prov}.', when: (C) => C.stability >= 45 && !C.atWar, weight: 2, prov: true,
    options: [{ t: 'Welcome them', fx: { provInfra: 1, mod: { taxIncome: 0.05 }, days: 180 } }, { t: 'Protect local business', fx: { stability: 2 } }] },
  { key: 'pandemic', title: 'Epidemic Outbreak', text: 'A contagious disease is spreading through {prov}.', when: () => true, weight: 1, prov: true,
    options: [{ t: 'Impose a lockdown', fx: { mod: { taxIncome: -0.10, factoryOutput: -0.10 }, days: 60 } }, { t: 'Keep the economy open', fx: { provPop: -0.02, stability: -4 } }] },
  { key: 'hero', title: 'War Hero', text: 'Stories of a brave soldier are inspiring the nation.', when: (C) => C.atWar, weight: 2,
    options: [{ t: 'Award a medal', fx: { stability: 4, warExhaustion: -3 } }, { t: 'Use it for recruitment', fx: { manpowerPct: 0.10 } }] },
  { key: 'deserters', title: 'Desertions', text: 'Reports of soldiers deserting the front lines are growing.', when: (C) => C.atWar && C.stability < 40, weight: 2,
    options: [{ t: 'Raise soldier pay', fx: { moneyTax: 1.5 } }, { t: 'Harsh discipline', fx: { stability: -4, mod: { manpowerIncrease: -0.2 }, days: 90 } }] },
  { key: 'election', title: 'Election Fever', text: 'The opposition is gaining ground ahead of the next vote.', when: (C) => C.stability < 60, weight: 1,
    options: [{ t: 'Campaign hard', fx: { pp: -20, stability: 5 } }, { t: 'Postpone the vote', fx: { pp: 25, stability: -6 } }] },
  { key: 'olympics', title: 'International Games', text: 'We have been chosen to host an international sporting event.', when: (C) => !C.atWar && C.stability >= 50, weight: 1,
    options: [{ t: 'Host the games', fx: { moneyTax: 3, stability: 8, pp: 20 } }, { t: 'Decline politely', fx: {} }] },
  { key: 'smuggling', title: 'Smuggling Ring', text: 'Customs officers uncovered a large smuggling network.', when: (C) => C.corruption > 2, weight: 1,
    options: [{ t: 'Crack down', fx: { corruption: -2, pp: -15 } }, { t: 'Take a cut', fx: { moneyTax: -1, corruption: 2 } }] },
  { key: 'techfair', title: 'Technology Fair', text: 'Our capital hosts a successful technology exhibition.', when: (C) => !C.atWar, weight: 1,
    options: [{ t: 'Promote startups', fx: { mod: { researchOutput: 0.10 }, days: 180 } }, { t: 'Sell exhibition rights', fx: { moneyTax: -0.8 } }] },
  { key: 'refugees', title: 'Refugees Arrive', text: 'Refugees from nearby conflicts are crossing into {prov}.', when: () => true, weight: 1, prov: true,
    options: [{ t: 'Take them in', fx: { provPop: 0.02, stability: -2 } }, { t: 'Close the border', fx: { pp: -10 } }] },
];
const RES = ['Iron', 'Copper', 'Oil', 'Gold', 'Aluminum', 'Phosphate', 'Chromium', 'Tungsten', 'Titanium'];
export function rollEvent(S, tag, R) {
  const C = S.countries[tag]; if (!C.alive) return null;
  const list = EVENTS.filter(e => e.when(C)); const tot = list.reduce((s, e) => s + e.weight, 0); if (!tot) return null;
  let x = R() * tot; let ev = list[0]; for (const e of list) { x -= e.weight; if (x <= 0) { ev = e; break; } }
  const provs = ownedProvinces(S, tag).filter(p => p.controller === tag); if (!provs.length) return null;
  const P = provs[Math.floor(R() * provs.length)];
  return { key: ev.key, prov: ev.prov ? P.id : null, res: ev.res ? RES[Math.floor(R() * RES.length)] : null, id: S.nextId++ };
}
export function applyEvent(S, tag, inst, optIdx) {
  const C = S.countries[tag]; const ev = EVENTS.find(e => e.key === inst.key); const fx = ev.options[optIdx].fx;
  const tax = C.last?.income.tax || 0;
  if (fx.moneyTax) C.treasury -= fx.moneyTax > 0 ? tax * fx.moneyTax : 0, C.treasury += fx.moneyTax < 0 ? tax * -fx.moneyTax : 0;
  if (fx.stability) C.stability = Math.max(0, Math.min(100, C.stability + fx.stability));
  if (fx.pp) C.pp = Math.max(0, C.pp + fx.pp);
  if (fx.rp) C.rp += fx.rp;
  if (fx.corruption) C.corruption = Math.max(0, C.corruption + fx.corruption);
  if (fx.warExhaustion) C.warExhaustion = Math.max(0, C.warExhaustion + fx.warExhaustion);
  if (fx.manpowerPct) C.manpower += countryPop(S, tag) * 0.01 * fx.manpowerPct * 10;
  if (fx.mod) { C.timedMods = (C.timedMods || []).filter(m => m.until > S.day); C.timedMods.push({ mod: fx.mod, until: S.day + (fx.days || 180), name: ev.title }); }
  const P = inst.prov && S.provinces[inst.prov];
  if (P) { if (fx.provPop) P.pop = Math.round(P.pop * (1 + fx.provPop)); if (fx.provInfra) P.infra = Math.max(1, P.infra + fx.provInfra); if (fx.deposit && inst.res) P.deposits[inst.res] = +((P.deposits[inst.res] || 0) + fx.deposit).toFixed(2); }
}
export function eventText(S, G, inst) { const ev = EVENTS.find(e => e.key === inst.key); return { title: ev.title, text: ev.text.replace('{prov}', inst.prov ? G.prov[inst.prov].name : '').replace('{res}', inst.res || ''), options: ev.options.map(o => o.t) }; }
export function timedMods(S, C) { const m = {}; for (const t of (C.timedMods || [])) if (t.until > S.day) for (const k in t.mod) m[k] = (m[k] || 0) + t.mod[k]; return m; }

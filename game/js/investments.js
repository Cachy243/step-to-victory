// Step to Victory - investments (Rise of Nations): rotating city projects offered by companies
const COMPANIES = ['Atlas Group', 'Meridian Holdings', 'Northwind Industries', 'Helios Capital', 'Orion Partners', 'Vanguard Works', 'Solace Development', 'Ironbridge Co.', 'Blue Harbor Ltd.', 'Crescent Ventures', 'Pinnacle Infrastructure', 'Silverline Corp.'];
export const INVEST_TYPES = [
  { key: 'bridges', name: 'Bridges', kind: 'infra', res: { Steel: 2 }, mod: { resourceOutput: 0.10 }, days: 180 },
  { key: 'roads', name: 'Roads', kind: 'infra', res: { Steel: 1.5 }, mod: { resourceOutput: 0.08 }, days: 180 },
  { key: 'tunnels', name: 'Tunnels', kind: 'infra', res: { Steel: 2.5 }, mod: { resourceOutput: 0.12 }, days: 180 },
  { key: 'schools', name: 'Schools', kind: 'dev', res: { 'Consumer Goods': 3 }, mod: { taxIncome: 0.10 }, days: 365 },
  { key: 'housing', name: 'Housing', kind: 'dev', res: { 'Consumer Goods': 4 }, mod: { taxIncome: 0.08, popGrowth: 0.002 }, days: 365 },
  { key: 'incentives', name: 'Economic Incentives', kind: 'dev', res: { 'Consumer Goods': 3 }, mod: { taxIncome: 0.12 }, days: 365 },
  { key: 'power', name: 'Power Grids', kind: 'dev', res: { 'Consumer Goods': 3 }, mod: { factoryOutput: 0.10 }, days: 365 },
  { key: 'water', name: 'Water Supply', kind: 'dev', res: { Diamond: 1, 'Consumer Goods': 2 }, mod: { popGrowth: 0.003 }, days: 365 },
  { key: 'irrigation', name: 'Irrigation Systems', kind: 'dev', res: { Iron: 2, 'Consumer Goods': 2, Fertilizer: 2 }, mod: { popGrowth: 0.003, taxIncome: 0.05 }, days: 365 },
  { key: 'healthcare', name: 'Healthcare Centers', kind: 'dev', res: { Gold: 1, 'Consumer Goods': 2 }, mod: { popGrowth: 0.004 }, days: 365 },
  { key: 'mines', name: 'Additional Mines', kind: 'mine', res: {}, mod: { resourceOutput: 0.20 }, days: 365, needDeposit: true },
  { key: 'strip', name: 'Strip Mines', kind: 'mine', res: {}, mod: { resourceOutput: 0.25 }, days: 365, needDeposit: true },
  { key: 'production', name: 'Increased Production', kind: 'factory', res: {}, mod: { taxIncome: 0.05, factoryOutput: 0.05 }, days: 180 },
  { key: 'travel', name: 'Increased Travel', kind: 'airport', res: { 'Aircraft Parts': 1, Steel: 1 }, mod: { taxIncome: 0.08 }, days: 180 },
  { key: 'telecom', name: 'Telecom Modernization', kind: 'dev', res: { Electronics: 2 }, mod: { taxIncome: 0.06, factoryOutput: 0.05 }, days: 365 },
  { key: 'shipping', name: 'Increased Shipping', kind: 'shipyard', res: { Steel: 2 }, mod: { taxIncome: 0.08 }, days: 180, needCoast: true },
];
const FAC = ['steel', 'electronics', 'fertilizer', 'motor', 'aircraft', 'petro', 'civilian'];
export function genInvestments(S, tag, R, ownedProvs) {
  const C = S.countries[tag]; C.investments = (C.investments || []).filter(o => o.expires > S.day);
  const avail = 1 + ((C._mods || {}).investmentAvail || 0);
  const want = Math.max(1, Math.min(8, Math.round(ownedProvs.length / 8 * avail)));
  let tries = 0;
  while (C.investments.length < want && tries++ < 40) {
    const P = ownedProvs[Math.floor(R() * ownedProvs.length)]; if (!P || P.controller !== tag) continue;
    if ((P.lastInvest || -9999) > S.day - 365 || C.investments.some(o => o.prov === P.id)) continue;
    const opts = INVEST_TYPES.filter(t => (!t.needDeposit || Object.keys(P.deposits).length) && (!t.needCoast || (S.meta.provinces[P.id - 1].sea || []).length) && !(t.kind === 'airport' && P.airport) && !(t.kind === 'shipyard' && P.shipyard) && !(t.kind === 'mine' && P.mine));
    const T = opts[Math.floor(R() * opts.length)];
    const shady = R() < 0.12;
    const money = Math.round((6e6 + P.pop * 3.5) * (0.7 + R() * 0.6) * Math.max(0.3, 1 + ((C._mods || {}).investmentCost || 0)) * (shady ? 0.55 : 1));
    const res = Object.fromEntries(Object.entries(T.res).map(([r, a]) => [r, Math.round(a * (0.6 + R() * 0.8) * 10) / 10]));
    C.investments.push({ id: S.nextId++, prov: P.id, type: T.key, company: COMPANIES[Math.floor(R() * COMPANIES.length)], money, pp: Math.round(8 + R() * 22), res, shady, sub: T.kind === 'factory' ? FAC[Math.floor(R() * FAC.length)] : null, expires: S.day + 30 + Math.floor(R() * 30) });
  }
}
export function canInvest(S, tag, o) {
  const C = S.countries[tag]; const P = S.provinces[o.prov];
  if (!P || P.owner !== tag || P.controller !== tag) return 'Province lost';
  if (C.treasury < o.money) return 'Not enough money';
  if (C.pp < o.pp) return `Needs ${o.pp} Political Power`;
  for (const r in o.res) if ((C.stock[r] || 0) < o.res[r]) return `Needs ${o.res[r]} ${r}`;
  return null;
}
export function acceptInvestment(S, tag, id) {
  const C = S.countries[tag]; const o = (C.investments || []).find(x => x.id === id); if (!o) return 'Expired';
  const why = canInvest(S, tag, o); if (why) return why;
  const P = S.provinces[o.prov]; const T = INVEST_TYPES.find(t => t.key === o.type);
  C.treasury -= o.money; C.pp -= o.pp; for (const r in o.res) C.stock[r] -= o.res[r];
  if (T.kind === 'infra') P.infra = Math.min(10, P.infra + 1);
  if (T.kind === 'dev') P.tier = Math.min(10, P.tier + 1);
  if (T.kind === 'mine') P.mine = true;
  if (T.kind === 'factory') P.factories.push(o.sub);
  if (T.kind === 'airport') P.airport = true;
  if (T.kind === 'shipyard') P.shipyard = true;
  P.localMods = (P.localMods || []).filter(m => m.until > S.day); P.localMods.push({ mod: T.mod, until: S.day + T.days, name: T.name });
  P.lastInvest = S.day;
  if (o.shady) C.corruption = Math.min(100, C.corruption + 1 + P.pop / 2e6);
  C.investments = C.investments.filter(x => x !== o);
  return null;
}
export function localMod(S, P, key) { let v = 0; for (const m of (P.localMods || [])) if (m.until > S.day) v += m.mod[key] || 0; return v; }
export const investTypeName = (k) => INVEST_TYPES.find(t => t.key === k)?.name || k;

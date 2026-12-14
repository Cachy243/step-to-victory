// Step to Victory - player objectives (guided first steps with rewards)
import { ownedProvinces } from './sim.js';

const units = (S, tag) => { let n = 0; for (const id in S.units) if (S.units[id].tag === tag) n++; return n; };
const factories = (S, tag) => ownedProvinces(S, tag).reduce((a, p) => a + p.factories.length, 0);
const mines = (S, tag) => ownedProvinces(S, tag).reduce((a, p) => a + (p.mine ? 1 : 0), 0);
const allyCount = (S, tag) => { const o = new Set(); for (const k in S.alliances) if (S.alliances[k].includes(tag)) for (const x of S.alliances[k]) if (x !== tag) o.add(x); return o.size; };
const techs = (C) => Object.values(C.tech || {}).reduce((a, b) => a + b, 0);

export const MISSIONS = [
  { id: 'mine', name: 'Dig In', desc: 'Build a mine on a natural resource deposit (Construction).', check: (S, C, t) => mines(S, t) >= 1, reward: { pp: 25 } },
  { id: 'factory', name: 'Industrial Start', desc: 'Own at least one more factory than at the start.', check: (S, C, t, b) => factories(S, t) > b.factories, reward: { money: 20e6 } },
  { id: 'research', name: 'Knowledge Is Power', desc: 'Research 3 technology levels (Technology).', check: (S, C, t, b) => techs(C) >= b.techs + 3, reward: { rp: 150 } },
  { id: 'policy', name: 'A Clear Agenda', desc: 'Adopt a policy (Politics → Policies).', check: (S, C) => (C.policies || []).length >= 1, reward: { pp: 30 } },
  { id: 'leader', name: 'Cabinet Formed', desc: 'Appoint a political leader (Politics → Leaders).', check: (S, C) => (C.leaders || []).length >= 1, reward: { stability: 5 } },
  { id: 'army', name: 'Standing Army', desc: 'Have 5 more divisions than at the start (Military).', check: (S, C, t, b) => units(S, t) >= b.units + 5, reward: { mp: 150 } },
  { id: 'doctrine', name: 'Doctrine', desc: 'Choose a land doctrine (Military → Doctrines).', check: (S, C) => C.doctrine && C.doctrine !== 'none', reward: { mp: 100 } },
  { id: 'ally', name: 'Friends Abroad', desc: 'Gain a new ally (Diplomacy → Propose alliance).', check: (S, C, t, b) => allyCount(S, t) > (b.allies || 0), reward: { pp: 30 } },
  { id: 'rich', name: 'Prosperity', desc: 'Grow your treasury by 50% over the starting amount.', check: (S, C, t, b) => C.treasury >= b.treasury * 1.5 + 5e6, reward: { stability: 5, pp: 20 } },
  { id: 'expand', name: 'Expansion', desc: 'Own 3 more provinces than at the start.', check: (S, C, t, b) => ownedProvinces(S, t).length >= b.provs + 3, reward: { pp: 50 } },
  { id: 'tech10', name: 'Modern State', desc: 'Research 15 technology levels in total.', check: (S, C, t, b) => techs(C) >= b.techs + 15, reward: { rp: 400 } },
  { id: 'formable', name: 'Destiny Fulfilled', desc: 'Form a new nation (Politics → Formables).', check: (S, C) => (C.formed || []).length >= 1, reward: { pp: 100, stability: 10 } },
];

export function rewardText(r) {
  const o = [];
  if (r.money) o.push(`$${Math.round(r.money / 1e6)}M`); if (r.pp) o.push(`${r.pp} PP`); if (r.rp) o.push(`${r.rp} RP`);
  if (r.mp) o.push(`${r.mp} MP`); if (r.stability) o.push(`+${r.stability}% stability`);
  return o.join(', ');
}

export function initMissions(S, tag) {
  const C = S.countries[tag];
  S.missions = { done: [], base: { factories: factories(S, tag), techs: techs(C), units: units(S, tag), treasury: Math.max(0, C.treasury), provs: ownedProvinces(S, tag).length, allies: allyCount(S, tag) } };
}

// called once per day for the player; returns newly completed missions
export function checkMissions(S, tag) {
  if (!S.missions) initMissions(S, tag);
  const C = S.countries[tag]; const M = S.missions; const out = [];
  for (const m of MISSIONS) {
    if (M.done.includes(m.id)) continue;
    let ok = false; try { ok = m.check(S, C, tag, M.base); } catch (e) { ok = false; }
    if (!ok) continue;
    M.done.push(m.id); out.push(m);
    const r = m.reward;
    if (r.money) C.treasury += r.money; if (r.pp) C.pp += r.pp; if (r.rp) C.rp += r.rp; if (r.mp) C.mp += r.mp;
    if (r.stability) C.stability = Math.min(100, C.stability + r.stability);
  }
  return out;
}

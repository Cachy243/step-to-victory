// Step to Victory - formable nations (Rise of Nations formables that fit Europe & the Mediterranean)
// Requirement: own at least 85% of the provinces of every listed country (and their capitals).
const F = (name, req, mods, color) => ({ name, req, mods, color });
export const FORMABLES = {
  iberian: F('Iberian Union', ['ESP', 'PRT', 'AND'], { taxIncome: 0.10, stability: 5, manpowerIncrease: 0.10 }, [214, 170, 70]),
  spanish: F('Spanish Empire', ['ESP', 'PRT', 'AND', 'MAR'], { taxIncome: 0.12, navalAtk: 0.10, stability: 5 }, [200, 150, 40]),
  kalmar: F('Kalmar Union', ['DNK', 'SWE', 'NOR', 'ISL'], { taxIncome: 0.08, navalAtk: 0.10, stability: 6 }, [150, 60, 70]),
  nordic: F('Nordic Union', ['DNK', 'SWE', 'NOR', 'ISL', 'FIN'], { taxIncome: 0.12, stability: 8, researchOutput: 0.08 }, [90, 120, 170]),
  swedish: F('Swedish Empire', ['SWE', 'FIN', 'EST', 'LVA', 'NOR'], { groundAtk: 0.08, manpowerIncrease: 0.15, stability: 5 }, [60, 110, 180]),
  northsea: F('North Sea Empire', ['GBR', 'DNK', 'NOR'], { navalAtk: 0.12, taxIncome: 0.10 }, [140, 50, 60]),
  roman: F('Roman Empire', ['ITA', 'GRC', 'TUR', 'ALB', 'MKD', 'BGR', 'TUN', 'SMR', 'VAT', 'MLT'], { taxIncome: 0.15, groundAtk: 0.10, stability: 10, manpowerIncrease: 0.20 }, [130, 30, 60]),
  italy: F('Kingdom of Italy', ['ITA', 'SMR', 'VAT', 'MLT'], { taxIncome: 0.06, stability: 5 }, [70, 150, 80]),
  byzantine: F('Byzantine Empire', ['GRC', 'TUR', 'BGR', 'MKD', 'ALB', 'CYP', 'NCY'], { taxIncome: 0.10, groundDef: 0.10, stability: 6 }, [120, 50, 140]),
  ottoman: F('Ottoman Empire', ['TUR', 'SYR', 'IRQ', 'LBN', 'JOR', 'ISR', 'PSE'], { manpowerIncrease: 0.20, groundAtk: 0.08, taxIncome: 0.08 }, [150, 40, 40]),
  german: F('German Empire', ['DEU', 'AUT', 'LUX', 'LIE'], { factoryOutput: 0.12, groundAtk: 0.08, stability: 5 }, [90, 90, 95]),
  hre: F('Holy Roman Empire', ['DEU', 'AUT', 'CZE', 'CHE', 'LIE', 'NLD', 'BEL', 'LUX', 'SVN'], { taxIncome: 0.12, stability: 8, ppGain: 0.15 }, [200, 170, 60]),
  napoleonic: F('Napoleonic Empire', ['FRA', 'DEU', 'ITA', 'CHE', 'BEL', 'NLD', 'LUX', 'MCO'], { groundAtk: 0.15, manpowerIncrease: 0.25, taxIncome: 0.10 }, [40, 60, 150]),
  austrohungary: F('Austro-Hungarian Empire', ['AUT', 'HUN', 'CZE', 'SVK', 'SVN', 'HRV', 'BIH'], { stability: 6, taxIncome: 0.10, manpowerIncrease: 0.10 }, [230, 220, 160]),
  czechoslovakia: F('Czechoslovakia', ['CZE', 'SVK'], { factoryOutput: 0.08, stability: 4 }, [90, 130, 190]),
  yugoslavia: F('Yugoslavia', ['SRB', 'HRV', 'SVN', 'BIH', 'MNE', 'MKD', 'XKX'], { manpowerIncrease: 0.20, stability: 5, factoryOutput: 0.08 }, [70, 90, 160]),
  balkan: F('Balkan Federation', ['SRB', 'BGR', 'MKD', 'ALB', 'MNE', 'XKX', 'GRC'], { manpowerIncrease: 0.15, taxIncome: 0.08, stability: 5 }, [160, 120, 90]),
  greaterRomania: F('Greater Romania', ['ROU', 'MDA'], { stability: 5, taxIncome: 0.05 }, [200, 170, 70]),
  greaterHungary: F('Greater Hungary', ['HUN', 'SVK'], { stability: 5, groundDef: 0.05 }, [120, 160, 100]),
  greaterAlbania: F('Greater Albania', ['ALB', 'XKX'], { stability: 6, manpowerIncrease: 0.10 }, [160, 50, 50]),
  plc: F('Polish-Lithuanian Commonwealth', ['POL', 'LTU'], { manpowerIncrease: 0.12, stability: 5, taxIncome: 0.05 }, [190, 90, 110]),
  baltic: F('United Baltic Federation', ['EST', 'LVA', 'LTU'], { taxIncome: 0.10, stability: 6 }, [120, 160, 200]),
  benelux: F('Benelux', ['NLD', 'BEL', 'LUX'], { taxIncome: 0.12, factoryOutput: 0.06 }, [220, 130, 60]),
  greatBritain: F('Great Britain', ['GBR', 'IRL'], { navalAtk: 0.10, taxIncome: 0.08, stability: 4 }, [170, 60, 60]),
  maghreb: F('Maghreb Federation', ['MAR', 'DZA', 'TUN', 'LBY'], { resourceOutput: 0.15, manpowerIncrease: 0.15, stability: 5 }, [110, 160, 120]),
  carthage: F('Carthage', ['TUN', 'LBY', 'MLT'], { navalAtk: 0.10, taxIncome: 0.08 }, [140, 80, 150]),
  uar: F('United Arab Republic', ['EGY', 'SYR'], { manpowerIncrease: 0.15, stability: 5 }, [180, 150, 90]),
  nile: F('Nile Empire', ['EGY', 'LBY'], { resourceOutput: 0.10, taxIncome: 0.06 }, [210, 180, 100]),
  levant: F('Levant', ['SYR', 'LBN', 'JOR', 'ISR', 'PSE'], { taxIncome: 0.08, stability: 5 }, [120, 150, 110]),
  caucasus: F('Caucasian Federation', ['GEO', 'ARM', 'AZE'], { stability: 6, manpowerIncrease: 0.10, resourceOutput: 0.08 }, [200, 120, 100]),
  russianEmpire: F('Russian Empire', ['RUS', 'UKR', 'BLR', 'FIN', 'EST', 'LVA', 'LTU', 'MDA'], { manpowerIncrease: 0.25, groundDef: 0.10, stability: 6 }, [60, 110, 70]),
  soviet: F('Soviet Union', ['RUS', 'UKR', 'BLR', 'EST', 'LVA', 'LTU', 'MDA', 'GEO', 'ARM', 'AZE'], { factoryOutput: 0.25, manpowerIncrease: 0.30, stability: 5 }, [170, 40, 40]),
  eu: F('European Union', ['FRA', 'DEU', 'ITA', 'ESP', 'NLD', 'BEL', 'AUT', 'POL', 'PRT', 'LUX'], { taxIncome: 0.20, researchOutput: 0.15, stability: 10 }, [40, 60, 160]),
};
export function formableProgress(S, tag, key) {
  const f = FORMABLES[key]; let need = 0, have = 0; const caps = [];
  for (const t of f.req) {
    let total = 0, own = 0;
    for (const id in S.provinces) { const P = S.provinces[id]; if (P.origin !== t) continue; total++; if (P.owner === tag) own++; }
    need += total; have += own;
    const cap = S.capitals[t]; if (cap && S.provinces[cap].owner !== tag) caps.push(t);
    if (total && own / total < 0.85) caps.push(t + '%');
  }
  return { ratio: need ? have / need : 0, missing: [...new Set(caps.map(c => c.replace('%', '')))] };
}
export function canForm(S, tag, key) {
  const C = S.countries[tag]; if (C.formed?.includes(key)) return 'Already formed';
  const f = FORMABLES[key];
  if (!f.req.includes(tag) && !f.req.some(t => S.provinces[S.capitals[t]]?.owner === tag)) return 'Not a candidate';
  const p = formableProgress(S, tag, key);
  if (p.missing.length) return `Control ${p.missing.join(', ')}`;
  if (C.pp < 100) return 'Needs 100 Political Power';
  return null;
}
export function form(S, tag, key, countries) {
  const why = canForm(S, tag, key); if (why) return why;
  const C = S.countries[tag]; C.pp -= 100; C.formed = [...(C.formed || []), key];
  C.displayName = FORMABLES[key].name; C.displayColor = FORMABLES[key].color;
  if (countries && countries[tag]) { countries[tag].name = C.displayName; countries[tag].color = C.displayColor; }
  return null;
}
export function formableMods(C) { const m = {}; for (const k of (C.formed || [])) for (const x in FORMABLES[k].mods) m[x] = (m[x] || 0) + FORMABLES[k].mods[x]; return m; }
export function aiForm(S, tag, countries, log) {
  for (const key in FORMABLES) if (!canForm(S, tag, key)) { const old = countries[tag].name; form(S, tag, key, countries); log && log(`${old} has formed the ${FORMABLES[key].name}!`, tag); return true; }
  return false;
}

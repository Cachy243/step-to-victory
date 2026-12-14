// Step to Victory - game data (values follow the Rise of Nations (Roblox) wiki where available)
export const RAW = ['Oil', 'Iron', 'Copper', 'Gold', 'Aluminum', 'Chromium', 'Titanium', 'Tungsten', 'Phosphate', 'Diamond', 'Uranium'];
export const MADE = ['Steel', 'Motor Parts', 'Electronics', 'Fertilizer', 'Consumer Goods', 'Aircraft Parts'];
export const ALL_RES = [...RAW, ...MADE];

// trade value per unit (Internal Market "Trade (100%)" / lowest demand)
export const PRICE = { // Rise of Nations base selling prices per unit (buying = x1.25)
  Oil: 32000, Iron: 30400, Copper: 33600, Gold: 43200, Aluminum: 30400, Chromium: 38000, Titanium: 81600, Tungsten: 76800,
  Phosphate: 41500, Diamond: 69600, Uranium: 420000, Steel: 60000, 'Motor Parts': 73600, Electronics: 81600, Fertilizer: 67200,
  'Consumer Goods': 65920, 'Aircraft Parts': 83200,
};
export const BUY_MULT = 1.25;          // buying price vs selling price (Consumer Goods 82,400 vs 65,920)
// Internal Market: lowest demand to unlock the modifier, and the modifier it gives
export const IM = {
  'Aircraft Parts': { need: 10, mod: { airUpkeep: -0.25 }, text: 'Air Upkeep -25%' },
  Aluminum: { need: 5, mod: { devCost: -0.05, infraCost: -0.05 }, text: 'Development & Infrastructure Cost -5%' },
  Chromium: { need: 3.5, mod: { factoryOutput: 0.10 }, text: 'Factory Output +10%' },
  'Consumer Goods': { need: 10, mod: { taxIncome: 0.05, unrestReduction: 0.05 }, text: 'Tax Income +5%, Unrest Reduction +5%' },
  Copper: { need: 3.65, mod: { factoryOutput: 0.05 }, text: 'Factory Output +5%' },
  Diamond: { need: 4, mod: { taxIncome: 0.10, devCost: -0.05 }, text: 'Tax Income +10%, Development Cost -5%' },
  Electronics: { need: 10, mod: { researchOutput: 0.15, devCost: -0.15 }, text: 'Research Output +15%, Development Cost -15%' },
  Fertilizer: { need: 8.6, mod: { manpowerIncrease: 0.15, popGrowth: 0.02 }, text: 'Manpower Increase +15%, Population Growth +2' },
  Gold: { need: 5, mod: { devCost: -0.10 }, text: 'Development Cost -10%' },
  Iron: { need: 5, mod: { factoryOutput: 0.10 }, text: 'Factory Output +10%' },
  'Motor Parts': { need: 10, mod: { tankUpkeep: -0.10 }, text: 'Tank Upkeep -10%' },
  Oil: { need: 15, mod: { fuelEfficiency: 0.10 }, text: 'Fuel Efficiency +10%' },
  Phosphate: { need: 4, mod: { artilleryAttack: 0.10 }, text: 'Artillery Attack +10%' },
  Steel: { need: 10, mod: { navalUpkeep: -0.10 }, text: 'Naval Upkeep -10%' },
  Titanium: { need: 2.85, mod: { airUpkeep: -0.10 }, text: 'Air Upkeep -10%' },
  Tungsten: { need: 3, mod: { tankAttack: 0.10 }, text: 'Tank Attack +10%' },
  Uranium: { need: 2, mod: { researchOutput: 0.05 }, text: 'Research Output +5%' },
};
export const IM_RATE = [0.15, 0.30, 0.525, 0.75];   // Resource Subsidization: Default, Limited, Moderate, Generous

// Factories (per 5 days). Cost $25,000,000
export const FACTORIES = {
  steel: { name: 'Steel Manufactory', input: { Iron: 4, Titanium: 0.2 }, output: { Steel: 3 } },
  electronics: { name: 'Electronic Factory', input: { Gold: 2, Copper: 2 }, output: { Electronics: 16 } },
  fertilizer: { name: 'Fertilizer Factory', input: { Phosphate: 3.5 }, output: { Fertilizer: 12 } },
  motor: { name: 'Motor Factory', input: { Steel: 1, Tungsten: 2 }, output: { 'Motor Parts': 6 } },
  aircraft: { name: 'Aircraft Manufactory', input: { Aluminum: 2, Chromium: 2, Titanium: 2 }, output: { 'Aircraft Parts': 8 } },
  petro: { name: 'Petrochemical Facility', input: { Oil: 2.5 }, output: { 'Consumer Goods': 3.5 } },
  civilian: { name: 'Civilian Factory', input: { Electronics: 3, 'Motor Parts': 2.5, Fertilizer: 2.5 }, output: { 'Consumer Goods': 40 } },
};
export const FACTORY_ORDER = ['steel', 'electronics', 'fertilizer', 'motor', 'aircraft', 'petro', 'civilian'];
export const BUILD = {
  factory: { name: 'Factory', cost: 25e6, days: 60 },
  mine: { name: 'Mine', cost: 17.5e6, days: 75 },
  infrastructure: { name: 'Infrastructure', days: 65 },
  develop: { name: 'Develop City', days: 90 },
  institute: { name: 'Research Institute', cost: 30e6, days: 80 },
  airport: { name: 'Airport', cost: 20e6, days: 60 },
  shipyard: { name: 'Shipyard', cost: 30e6, days: 90, steel: 5 },
  fort: { name: 'Fortifications', cost: 15e6, days: 45, steel: 2 },
};

// Economic laws (levels from the wiki). Spending laws: index 0 = none, 1..8
export const ECON_LAWS = {
  taxation: { name: 'Taxation Laws', levels: ['Minimum', 'Low', 'Normal', 'High', 'Maximum'], def: 2,
    mods: [{ taxMult: 0.5, stability: 10 }, { taxMult: 0.75, stability: 5 }, { taxMult: 1, stability: 0 }, { taxMult: 1.25, stability: -10 }, { taxMult: 1.5, stability: -25 }] },
  factory: { name: 'Factory Output', levels: ['Minimum', 'Low', 'Reduced', 'Normal', 'Supercharged'], def: 3,
    mods: [{ fOut: 0.25, fIn: 0.25 }, { fOut: 0.5, fIn: 0.5 }, { fOut: 0.75, fIn: 0.75 }, { fOut: 1, fIn: 1 }, { fOut: 1.25, fIn: 1.5 }] },
  military: { name: 'Military Spending', levels: ['Level 1', 'Level 2', 'Level 3', 'Level 4', 'Level 5', 'Level 6', 'Level 7', 'Level 8', 'Level 9'], def: 4,
    mods: [0.5, 0.625, 0.75, 0.875, 1, 1.25, 1.5, 1.75, 2].map((u, i) => ({ milUpkeep: u, readiness: [0.2, 0.4, 0.6, 0.8, 1, 1.125, 1.25, 1.375, 1.5][i], mpGain: [-0.2, -0.15, -0.1, -0.05, 0, 0.1, 0.2, 0.3, 0.4][i] })) },
  security: { name: 'Security Spending', spending: 1, k: 0.00045, per: { stability: 0.9, weGain: -0.002, unrest: 0.0005 } },
  government: { name: 'Government Spending', spending: 1, k: 0.00045, per: { stability: 0.4, ppBase: 0.15 } },
  healthcare: { name: 'Healthcare Spending', spending: 1, k: 0.0005, per: { stability: 0.5, weGain: -0.001, popGrowth: 0.002 } },
  education: { name: 'Education Spending', spending: 1, k: 0.0005, per: { research: 0.75, leaderXpBase: 2, ppBase: 0.05, unrest: 0.0025 } },
  research: { name: 'Research Spending', spending: 1, k: 0.0008, per: { research: 2.5 } },
  anticorruption: { name: 'Anti Corruption Spending', spending: 1, k: 0.0015, per: { corruption: -0.06 } },
};

// natural resources per country (units / 5 days at start), real-world inspired
export const DEPOSITS = {
  RUS: { Oil: 60, Iron: 25, Aluminum: 8, Titanium: 6, Copper: 8, Gold: 6, Diamond: 4, Uranium: 2, Phosphate: 6, Tungsten: 3, Chromium: 2 },
  NOR: { Oil: 25, Aluminum: 4, Titanium: 3, Iron: 2 }, GBR: { Oil: 10, Iron: 3, Tungsten: 1 }, DNK: { Oil: 3 }, NLD: { Oil: 4 },
  ROU: { Oil: 4, Gold: 1, Aluminum: 1 }, DZA: { Oil: 30, Iron: 4, Phosphate: 3, Gold: 1 }, LBY: { Oil: 32 }, EGY: { Oil: 10, Phosphate: 4, Gold: 1 },
  IRQ: { Oil: 45, Phosphate: 2 }, KWT: { Oil: 30 }, SYR: { Oil: 3, Phosphate: 4 }, MAR: { Phosphate: 20, Copper: 2, Gold: 1, Iron: 1 },
  TUN: { Phosphate: 6, Oil: 2 }, JOR: { Phosphate: 8, Copper: 1 }, ISR: { Phosphate: 3, Diamond: 2 },
  TUR: { Chromium: 8, Iron: 4, Copper: 3, Gold: 3, Aluminum: 2, Tungsten: 1, Oil: 1 }, UKR: { Iron: 18, Titanium: 4, Uranium: 1, Oil: 2 },
  SWE: { Iron: 14, Copper: 3, Gold: 2, Tungsten: 1 }, FIN: { Chromium: 3, Copper: 1, Gold: 1 }, POL: { Copper: 8, Iron: 1 },
  DEU: { Iron: 1, Copper: 1 }, FRA: { Iron: 2, Uranium: 1, Aluminum: 2 }, ESP: { Copper: 4, Tungsten: 2, Iron: 2, Gold: 1 },
  PRT: { Tungsten: 4, Copper: 2 }, ITA: { Iron: 1, Oil: 1 }, GRC: { Aluminum: 3, Chromium: 1, Gold: 1 }, ALB: { Chromium: 4 },
  BIH: { Iron: 2, Aluminum: 1 }, SRB: { Copper: 4, Gold: 1 }, BGR: { Copper: 3, Gold: 1 }, AUT: { Tungsten: 2, Iron: 2 },
  AZE: { Oil: 15 }, GEO: { Copper: 2 }, ARM: { Copper: 3, Gold: 2 }, HUN: { Aluminum: 3 }, SVK: { Iron: 1 }, CZE: { Uranium: 1, Iron: 1 },
  EST: { Phosphate: 2, Oil: 1 }, ISL: { Aluminum: 3 }, IRL: { Copper: 1 }, BEL: { Diamond: 3 }, CYP: { Copper: 1 }, MKD: { Copper: 1 },
  MNE: { Aluminum: 1 }, XKX: { Iron: 1 }, LTU: { Oil: 0.5 }, LVA: {}, BLR: { Phosphate: 3, Oil: 1 }, MDA: {}, SVN: {}, HRV: { Oil: 1 },
  CHE: {}, LUX: { Iron: 0.5 }, LBN: {}, PSE: {}, NCY: { Copper: 0.5 },
};
// starting city tier by economy (2019 GDP per capita), capitals +1
export const START_TIER = {
  CHE: 4, LUX: 4, NOR: 4, IRL: 4, ISL: 4, DNK: 4, NLD: 4, SWE: 3, AUT: 3, FIN: 3, DEU: 3, BEL: 3, GBR: 3, FRA: 3, ISR: 3, ITA: 3, MCO: 4, LIE: 4, SMR: 3, AND: 3, VAT: 3,
  ESP: 3, MLT: 3, CYP: 3, SVN: 3, CZE: 3, PRT: 2, EST: 2, LTU: 2, LVA: 2, SVK: 2, KWT: 3, GRC: 2, POL: 2, HUN: 2, HRV: 2,
  ROU: 2, RUS: 2, TUR: 2, BGR: 2, MNE: 2, SRB: 2, BLR: 2, NCY: 2, MKD: 1, BIH: 1, ALB: 1, XKX: 1, GEO: 1, ARM: 1, AZE: 1, MDA: 1, UKR: 1,
  LBN: 2, JOR: 1, IRQ: 1, SYR: 1, PSE: 1, EGY: 1, LBY: 1, TUN: 1, DZA: 1, MAR: 1,
};
// ideology at game start (2019)
// Rise of Nations style: most nations start Non-Aligned, a few majors start Democratic
export const IDEOLOGY = { GBR: 'Democracy', FRA: 'Democracy', DEU: 'Democracy', ITA: 'Democracy',
  ESP: 'Liberalism', NLD: 'Liberalism', BEL: 'Liberalism', SWE: 'Liberalism', NOR: 'Liberalism', DNK: 'Liberalism', FIN: 'Liberalism', IRL: 'Liberalism',
  AUT: 'Liberalism', CHE: 'Liberalism', PRT: 'Liberalism', ISL: 'Liberalism', LUX: 'Liberalism', CZE: 'Liberalism', EST: 'Liberalism', ISR: 'Liberalism', DZA: 'Socialism' };
export const DEFAULT_IDEOLOGY = 'Non-Aligned';

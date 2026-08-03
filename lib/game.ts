export type TabId =
  | "farm"
  | "research"
  | "habitats"
  | "transport"
  | "missions"
  | "prestige";

export type ResearchKey =
  | "layingRate"
  | "eggValue"
  | "habitatCapacity"
  | "shippingCapacity"
  | "manualHatchery"
  | "internalHatchery"
  | "runningBonus"
  | "siloDuration"
  | "offlineEfficiency"
  | "researchDiscount";

export type EpicKey =
  | "soulPower"
  | "holdPower"
  | "awayEarnings"
  | "droneTraining"
  | "labAccounting";

export interface GameState {
  version: number;
  cash: number;
  goldenCores: number;
  soulCores: number;
  currentEgg: number;
  chickens: number;
  lifetimeChickens: number;
  eggsShipped: number;
  lifetimeEarnings: number;
  runEarnings: number;
  manualHatches: number;
  runningMeter: number;
  habitats: number[];
  vehicles: number[];
  research: Record<ResearchKey, number>;
  epic: Record<EpicKey, number>;
  claimedMissions: string[];
  completedContracts: string[];
  activeContract: {
    id: string;
    startedAt: number;
    startEggs: number;
  } | null;
  boosts: {
    revenueUntil: number;
    hatcheryUntil: number;
  };
  lastTickAt: number;
  lastSavedAt: number;
}

export interface ResearchDefinition {
  id: ResearchKey;
  name: string;
  description: string;
  icon: string;
  baseCost: number;
  growth: number;
  maxLevel: number;
  tier: number;
}

export interface EpicDefinition {
  id: EpicKey;
  name: string;
  description: string;
  icon: string;
  baseCost: number;
  growth: number;
  maxLevel: number;
}

export interface MissionDefinition {
  id: string;
  name: string;
  description: string;
  metric: "lifetimeEarnings" | "lifetimeChickens" | "manualHatches" | "eggsShipped" | "soulCores";
  target: number;
  reward: number;
}

export interface ContractDefinition {
  id: string;
  name: string;
  description: string;
  targetEggs: number;
  durationSeconds: number;
  reward: number;
}

export const EGG_TIERS = [
  {
    name: "Noyau standard",
    shortName: "Standard",
    value: 1,
    unlockValue: 75_000,
    accent: "#d9f0ff",
    glow: "rgba(217,240,255,.45)",
    description: "Une cellule énergétique fiable pour lancer l'exploitation.",
  },
  {
    name: "Noyau cuivré",
    shortName: "Cuivré",
    value: 12,
    unlockValue: 7_500_000,
    accent: "#ffae76",
    glow: "rgba(255,174,118,.45)",
    description: "Un noyau conducteur recherché par les ateliers orbitaux.",
  },
  {
    name: "Noyau solaire",
    shortName: "Solaire",
    value: 180,
    unlockValue: 850_000_000,
    accent: "#ffd166",
    glow: "rgba(255,209,102,.48)",
    description: "Une source compacte alimentée par le rayonnement stellaire.",
  },
  {
    name: "Noyau quantique",
    shortName: "Quantique",
    value: 4_500,
    unlockValue: 180_000_000_000,
    accent: "#71e6ff",
    glow: "rgba(113,230,255,.5)",
    description: "Sa stabilité improbable multiplie sa valeur commerciale.",
  },
  {
    name: "Noyau nébulaire",
    shortName: "Nébulaire",
    value: 150_000,
    unlockValue: 75_000_000_000_000,
    accent: "#c69cff",
    glow: "rgba(198,156,255,.5)",
    description: "De la matière stellaire condensée dans une coque vivante.",
  },
  {
    name: "Noyau antimatière",
    shortName: "Antimatière",
    value: 9_000_000,
    unlockValue: 45_000_000_000_000_000,
    accent: "#ff7bd5",
    glow: "rgba(255,123,213,.52)",
    description: "Une production risquée, mais presque sans limite économique.",
  },
  {
    name: "Noyau singularité",
    shortName: "Singularité",
    value: 750_000_000,
    unlockValue: Number.POSITIVE_INFINITY,
    accent: "#8dffcf",
    glow: "rgba(141,255,207,.52)",
    description: "Le sommet de l'élevage cosmique.",
  },
] as const;

export const HABITATS = [
  { name: "Module léger", capacity: 100, cost: 0, icon: "⌂" },
  { name: "Dôme pressurisé", capacity: 650, cost: 320, icon: "◒" },
  { name: "Hangar hydroponique", capacity: 4_200, cost: 7_500, icon: "▱" },
  { name: "Biosphère", capacity: 28_000, cost: 180_000, icon: "◉" },
  { name: "Arcologie aviaire", capacity: 210_000, cost: 8_500_000, icon: "⬡" },
  { name: "Colonie orbitale", capacity: 1_800_000, cost: 1_200_000_000, icon: "✦" },
] as const;

export const VEHICLES = [
  { name: "Cargo léger", rate: 5, cost: 0, icon: "▰" },
  { name: "Navette", rate: 28, cost: 260, icon: "▸" },
  { name: "Transporteur", rate: 170, cost: 6_000, icon: "▰" },
  { name: "Convoi lourd", rate: 1_200, cost: 190_000, icon: "▣" },
  { name: "Fret magnétique", rate: 13_000, cost: 12_000_000, icon: "➤" },
  { name: "Porte-cargo stellaire", rate: 150_000, cost: 1_800_000_000, icon: "◆" },
] as const;

export const RESEARCH: ResearchDefinition[] = [
  {
    id: "layingRate",
    name: "Cycle accéléré",
    description: "+25 % de production par niveau.",
    icon: "◌",
    baseCost: 60,
    growth: 1.78,
    maxLevel: 25,
    tier: 1,
  },
  {
    id: "eggValue",
    name: "Valorisation",
    description: "+22 % de valeur unitaire par niveau.",
    icon: "◇",
    baseCost: 90,
    growth: 1.86,
    maxLevel: 25,
    tier: 1,
  },
  {
    id: "manualHatchery",
    name: "Éclosion tactile",
    description: "+35 % d'éclosions lorsque le bouton est maintenu.",
    icon: "◎",
    baseCost: 140,
    growth: 1.82,
    maxLevel: 20,
    tier: 1,
  },
  {
    id: "internalHatchery",
    name: "Incubateurs autonomes",
    description: "+32 % d'éclosions automatiques par niveau.",
    icon: "∞",
    baseCost: 450,
    growth: 1.92,
    maxLevel: 20,
    tier: 2,
  },
  {
    id: "habitatCapacity",
    name: "Densité maîtrisée",
    description: "+30 % de capacité d'habitat par niveau.",
    icon: "⬡",
    baseCost: 900,
    growth: 1.95,
    maxLevel: 20,
    tier: 2,
  },
  {
    id: "shippingCapacity",
    name: "Logistique orbitale",
    description: "+28 % de capacité d'expédition par niveau.",
    icon: "➤",
    baseCost: 1_300,
    growth: 1.96,
    maxLevel: 20,
    tier: 2,
  },
  {
    id: "runningBonus",
    name: "Effet de meute",
    description: "Augmente le multiplicateur obtenu en faisant courir les créatures.",
    icon: "»",
    baseCost: 4_500,
    growth: 2.02,
    maxLevel: 15,
    tier: 3,
  },
  {
    id: "siloDuration",
    name: "Silos cryogéniques",
    description: "+90 minutes de progression hors ligne par niveau.",
    icon: "▥",
    baseCost: 8_500,
    growth: 2.08,
    maxLevel: 12,
    tier: 3,
  },
  {
    id: "offlineEfficiency",
    name: "Gestion nocturne",
    description: "+4 % d'efficacité hors ligne par niveau.",
    icon: "◐",
    baseCost: 18_000,
    growth: 2.1,
    maxLevel: 10,
    tier: 4,
  },
  {
    id: "researchDiscount",
    name: "Optimisation du laboratoire",
    description: "Réduit le coût des recherches communes de 3 % par niveau.",
    icon: "⌬",
    baseCost: 35_000,
    growth: 2.2,
    maxLevel: 10,
    tier: 4,
  },
];

export const EPIC_RESEARCH: EpicDefinition[] = [
  {
    id: "soulPower",
    name: "Résonance d'âme",
    description: "+20 % d'effet pour chaque Noyau d'âme.",
    icon: "✦",
    baseCost: 20,
    growth: 1.75,
    maxLevel: 10,
  },
  {
    id: "holdPower",
    name: "Éclosion épique",
    description: "+20 % de puissance du bouton d'éclosion.",
    icon: "◎",
    baseCost: 12,
    growth: 1.65,
    maxLevel: 15,
  },
  {
    id: "awayEarnings",
    name: "Supervision distante",
    description: "+5 % de revenus hors ligne.",
    icon: "◐",
    baseCost: 18,
    growth: 1.7,
    maxLevel: 10,
  },
  {
    id: "droneTraining",
    name: "Piratage de drones",
    description: "+25 % de récompenses obtenues sur les drones.",
    icon: "⌁",
    baseCost: 15,
    growth: 1.72,
    maxLevel: 12,
  },
  {
    id: "labAccounting",
    name: "Comptabilité créative",
    description: "Réduit de 2 % tous les achats en monnaie commune.",
    icon: "▦",
    baseCost: 25,
    growth: 1.8,
    maxLevel: 10,
  },
];

export const MISSIONS: MissionDefinition[] = [
  {
    id: "earn-1",
    name: "Premier contrat",
    description: "Gagner 10 000 crédits au total.",
    metric: "lifetimeEarnings",
    target: 10_000,
    reward: 5,
  },
  {
    id: "hatch-1",
    name: "Début de colonie",
    description: "Faire éclore 1 000 créatures.",
    metric: "lifetimeChickens",
    target: 1_000,
    reward: 6,
  },
  {
    id: "ship-1",
    name: "Flux régulier",
    description: "Expédier 50 000 noyaux.",
    metric: "eggsShipped",
    target: 50_000,
    reward: 8,
  },
  {
    id: "tap-1",
    name: "Chef de couvoir",
    description: "Déclencher 5 000 éclosions manuelles.",
    metric: "manualHatches",
    target: 5_000,
    reward: 10,
  },
  {
    id: "earn-2",
    name: "Exploitation rentable",
    description: "Gagner 100 millions de crédits au total.",
    metric: "lifetimeEarnings",
    target: 100_000_000,
    reward: 20,
  },
  {
    id: "soul-1",
    name: "Au-delà du cycle",
    description: "Posséder 25 Noyaux d'âme.",
    metric: "soulCores",
    target: 25,
    reward: 30,
  },
  {
    id: "ship-2",
    name: "Route interstellaire",
    description: "Expédier 1 milliard de noyaux.",
    metric: "eggsShipped",
    target: 1_000_000_000,
    reward: 35,
  },
  {
    id: "earn-3",
    name: "Empire orbital",
    description: "Gagner 1 billiard de crédits au total.",
    metric: "lifetimeEarnings",
    target: 1_000_000_000_000_000,
    reward: 75,
  },
];

export const CONTRACTS: ContractDefinition[] = [
  {
    id: "clinic",
    name: "Cliniques lunaires",
    description: "Livrer des noyaux biologiques aux stations médicales.",
    targetEggs: 25_000,
    durationSeconds: 15 * 60,
    reward: 12,
  },
  {
    id: "terraform",
    name: "Projet terraformation",
    description: "Alimenter une flotte de drones atmosphériques.",
    targetEggs: 2_500_000,
    durationSeconds: 30 * 60,
    reward: 30,
  },
  {
    id: "deep-space",
    name: "Balise du vide",
    description: "Constituer une réserve pour une mission lointaine.",
    targetEggs: 250_000_000,
    durationSeconds: 60 * 60,
    reward: 80,
  },
];

const emptyResearch = (): Record<ResearchKey, number> => ({
  layingRate: 0,
  eggValue: 0,
  habitatCapacity: 0,
  shippingCapacity: 0,
  manualHatchery: 0,
  internalHatchery: 0,
  runningBonus: 0,
  siloDuration: 0,
  offlineEfficiency: 0,
  researchDiscount: 0,
});

const emptyEpic = (): Record<EpicKey, number> => ({
  soulPower: 0,
  holdPower: 0,
  awayEarnings: 0,
  droneTraining: 0,
  labAccounting: 0,
});

export function createInitialState(now = Date.now()): GameState {
  return {
    version: 1,
    cash: 75,
    goldenCores: 10,
    soulCores: 0,
    currentEgg: 0,
    chickens: 8,
    lifetimeChickens: 8,
    eggsShipped: 0,
    lifetimeEarnings: 0,
    runEarnings: 0,
    manualHatches: 0,
    runningMeter: 0,
    habitats: [0, 0, 0, 0],
    vehicles: [0, 0, 0],
    research: emptyResearch(),
    epic: emptyEpic(),
    claimedMissions: [],
    completedContracts: [],
    activeContract: null,
    boosts: { revenueUntil: 0, hatcheryUntil: 0 },
    lastTickAt: now,
    lastSavedAt: now,
  };
}

export function normalizeState(raw: Partial<GameState> | null | undefined, now = Date.now()): GameState {
  const base = createInitialState(now);
  if (!raw || typeof raw !== "object") return base;

  return {
    ...base,
    ...raw,
    cash: safeNumber(raw.cash, base.cash),
    goldenCores: safeNumber(raw.goldenCores, base.goldenCores),
    soulCores: safeNumber(raw.soulCores, base.soulCores),
    currentEgg: Math.min(Math.max(0, Math.floor(safeNumber(raw.currentEgg, 0))), EGG_TIERS.length - 1),
    chickens: Math.max(0, safeNumber(raw.chickens, base.chickens)),
    lifetimeChickens: Math.max(0, safeNumber(raw.lifetimeChickens, base.lifetimeChickens)),
    eggsShipped: Math.max(0, safeNumber(raw.eggsShipped, 0)),
    lifetimeEarnings: Math.max(0, safeNumber(raw.lifetimeEarnings, 0)),
    runEarnings: Math.max(0, safeNumber(raw.runEarnings, 0)),
    manualHatches: Math.max(0, safeNumber(raw.manualHatches, 0)),
    runningMeter: clamp(safeNumber(raw.runningMeter, 0), 0, 1),
    habitats: Array.from({ length: 4 }, (_, i) =>
      clamp(Math.floor(safeNumber(raw.habitats?.[i], 0)), 0, HABITATS.length - 1),
    ),
    vehicles: Array.from({ length: 3 }, (_, i) =>
      clamp(Math.floor(safeNumber(raw.vehicles?.[i], 0)), 0, VEHICLES.length - 1),
    ),
    research: { ...emptyResearch(), ...(raw.research ?? {}) },
    epic: { ...emptyEpic(), ...(raw.epic ?? {}) },
    claimedMissions: Array.isArray(raw.claimedMissions) ? raw.claimedMissions : [],
    completedContracts: Array.isArray(raw.completedContracts) ? raw.completedContracts : [],
    activeContract: raw.activeContract ?? null,
    boosts: { ...base.boosts, ...(raw.boosts ?? {}) },
    lastTickAt: now,
    lastSavedAt: safeNumber(raw.lastSavedAt, now),
  };
}

export function applyOfflineProgress(game: GameState, now = Date.now()): { game: GameState; seconds: number; earned: number } {
  const elapsed = Math.max(0, (now - game.lastSavedAt) / 1000);
  const stats = computeStats(game, now);
  const seconds = Math.min(elapsed, stats.siloHours * 3600);
  const efficiency = stats.offlineEfficiency;
  const earned = stats.incomePerSecond * seconds * efficiency;
  const shipped = stats.shippedPerSecond * seconds * efficiency;
  const hatched = Math.min(
    Math.max(0, stats.habitatCapacity - game.chickens),
    stats.internalHatcheryPerSecond * seconds * efficiency,
  );

  return {
    seconds,
    earned,
    game: {
      ...game,
      cash: game.cash + earned,
      chickens: game.chickens + hatched,
      lifetimeChickens: game.lifetimeChickens + hatched,
      eggsShipped: game.eggsShipped + shipped,
      lifetimeEarnings: game.lifetimeEarnings + earned,
      runEarnings: game.runEarnings + earned,
      lastTickAt: now,
      lastSavedAt: now,
    },
  };
}

export function computeStats(game: GameState, now = Date.now()) {
  const currentEgg = EGG_TIERS[game.currentEgg];
  const habitatCapacity = game.habitats.reduce(
    (sum, level) => sum + HABITATS[level].capacity,
    0,
  ) * (1 + game.research.habitatCapacity * 0.3);

  const shippingCapacity = game.vehicles.reduce(
    (sum, level) => sum + VEHICLES[level].rate,
    0,
  ) * (1 + game.research.shippingCapacity * 0.28);

  const soulEffect = 0.05 * (1 + game.epic.soulPower * 0.2);
  const soulMultiplier = 1 + game.soulCores * soulEffect;
  const eggValue = currentEgg.value * (1 + game.research.eggValue * 0.22) * soulMultiplier;
  const layingRate = game.chickens * 0.12 * (1 + game.research.layingRate * 0.25);
  const shippedPerSecond = Math.min(layingRate, shippingCapacity);
  const maxRunningMultiplier = 2 + game.research.runningBonus * 0.42;
  const runningMultiplier = 1 + game.runningMeter * (maxRunningMultiplier - 1);
  const revenueBoost = game.boosts.revenueUntil > now ? 10 : 1;
  const hatcheryBoost = game.boosts.hatcheryUntil > now ? 20 : 1;
  const incomePerSecond = shippedPerSecond * eggValue * runningMultiplier * revenueBoost;
  const internalHatcheryPerSecond =
    0.55 * (1 + game.research.internalHatchery * 0.32) * hatcheryBoost;
  const manualHatcheryPerSecond =
    14 *
    (1 + game.research.manualHatchery * 0.35) *
    (1 + game.epic.holdPower * 0.2) *
    hatcheryBoost;
  const siloHours = 2 + game.research.siloDuration * 1.5;
  const offlineEfficiency = clamp(
    0.5 + game.research.offlineEfficiency * 0.04 + game.epic.awayEarnings * 0.05,
    0,
    1,
  );

  const habitatAssets = game.habitats.reduce((sum, level) => sum + HABITATS[level].cost, 0);
  const vehicleAssets = game.vehicles.reduce((sum, level) => sum + VEHICLES[level].cost, 0);
  const farmValue =
    game.cash +
    habitatAssets * 0.55 +
    vehicleAssets * 0.55 +
    game.chickens * eggValue * 12 +
    game.runEarnings * 0.02;

  const nextEgg = EGG_TIERS[game.currentEgg + 1] ?? null;
  const canUpgradeEgg = Boolean(nextEgg && farmValue >= currentEgg.unlockValue);
  const prestigeReward = Math.max(
    0,
    Math.floor(Math.pow(Math.max(0, game.runEarnings) / 750_000, 0.36) * 8),
  );

  return {
    currentEgg,
    nextEgg,
    habitatCapacity,
    shippingCapacity,
    eggValue,
    layingRate,
    shippedPerSecond,
    runningMultiplier,
    maxRunningMultiplier,
    revenueBoost,
    hatcheryBoost,
    incomePerSecond,
    internalHatcheryPerSecond,
    manualHatcheryPerSecond,
    siloHours,
    offlineEfficiency,
    farmValue,
    canUpgradeEgg,
    prestigeReward,
    habitatFullness: habitatCapacity <= 0 ? 1 : clamp(game.chickens / habitatCapacity, 0, 1),
    shippingUsage: shippingCapacity <= 0 ? 1 : clamp(layingRate / shippingCapacity, 0, 1),
  };
}

export function getResearchCost(game: GameState, research: ResearchDefinition) {
  const level = game.research[research.id];
  const commonDiscount = Math.pow(0.97, game.research.researchDiscount);
  const epicDiscount = Math.pow(0.98, game.epic.labAccounting);
  return Math.floor(research.baseCost * Math.pow(research.growth, level) * commonDiscount * epicDiscount);
}

export function getEpicCost(game: GameState, research: EpicDefinition) {
  const level = game.epic[research.id];
  return Math.max(1, Math.floor(research.baseCost * Math.pow(research.growth, level)));
}

export function getPurchaseCost(baseCost: number, game: GameState) {
  return Math.floor(baseCost * Math.pow(0.98, game.epic.labAccounting));
}

export function getMissionProgress(game: GameState, mission: MissionDefinition) {
  return safeNumber(game[mission.metric], 0);
}

export function getActiveContract(game: GameState) {
  if (!game.activeContract) return null;
  return CONTRACTS.find((contract) => contract.id === game.activeContract?.id) ?? null;
}

export function getContractProgress(game: GameState, contract: ContractDefinition) {
  if (game.activeContract?.id !== contract.id) return 0;
  return Math.max(0, game.eggsShipped - game.activeContract.startEggs);
}

export function formatNumber(value: number, digits = 2): string {
  if (!Number.isFinite(value)) return "∞";
  const abs = Math.abs(value);
  if (abs < 1_000) {
    return new Intl.NumberFormat("fr-FR", {
      maximumFractionDigits: abs < 10 ? digits : abs < 100 ? 1 : 0,
    }).format(value);
  }

  const units = [
    [1e30, "N"],
    [1e27, "O"],
    [1e24, "Sp"],
    [1e21, "Sx"],
    [1e18, "Qi"],
    [1e15, "Qa"],
    [1e12, "T"],
    [1e9, "Md"],
    [1e6, "M"],
    [1e3, "k"],
  ] as const;

  for (const [threshold, suffix] of units) {
    if (abs >= threshold) {
      return `${(value / threshold).toFixed(digits).replace(/\.00$/, "").replace(/(\.\d)0$/, "$1")} ${suffix}`;
    }
  }
  return String(value);
}

export function formatDuration(seconds: number) {
  const safe = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hours > 0) return `${hours} h ${String(minutes).padStart(2, "0")} min`;
  return `${minutes}:${String(secs).padStart(2, "0")}`;
}

export function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function safeNumber(value: unknown, fallback: number) {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

import {
  warriorPool,
  eliteWarriorPool,
  normalTemplatesSource,
  eliteTemplatesSource,
  resetWarriorPools
} from "../data/warriors.js";
import { weightedRandom } from "../core/utils.js";
import { getGeneralQuality } from "./quality.js";
import { GENERAL_DEFAULT_TRAITS } from "../data/traits.js";

function findOriginal(name, pool) {
  return pool.find((g) => g.name === name);
}

export function findTemplateByName(name) {
  return findOriginal(name, eliteTemplatesSource) || findOriginal(name, normalTemplatesSource) || null;
}

/** Build a clean general state object from a warrior template, optionally scaled to a target level. */
export function createGeneralInstance(template, options = {}) {
  const instance = structuredClone(template);
  delete instance.weight;
  instance.faction = instance.faction || "qun";
  instance.def = instance.def ?? 0;
  instance.level = 1;
  instance.exp = 0;
  instance.expToNext = instance.expToNext ?? 100;
  instance.upgrades = instance.upgrades || { times: 0 };
  instance.skills = Array.isArray(instance.skills) ? instance.skills : [];
  instance.lore = instance.lore || "";
  instance.flawDesc = instance.flawDesc || "";
  instance.traits = Array.isArray(instance.traits) && instance.traits.length > 0
    ? instance.traits
    : [...(GENERAL_DEFAULT_TRAITS[instance.name] || [])];

  const targetLevel = Math.max(1, options.level ?? 1);
  for (let lvl = 1; lvl < targetLevel; lvl += 1) {
    instance.level += 1;
    instance.expToNext = Math.floor(instance.expToNext * 1.25);
    instance.atk += 3;
    instance.def += 2;
    instance.maxHp += 10;
    instance.hp = instance.maxHp;
  }

  if (typeof options.loyalty === "number") {
    instance.loyalty = Math.max(0, Math.min(100, options.loyalty));
  }
  if (typeof options.hpRatio === "number") {
    instance.hp = Math.max(1, Math.round(instance.maxHp * options.hpRatio));
  }

  instance.quality = getGeneralQuality(instance);
  return instance;
}

/** Draw one weighted-random general from the given pool and remove it. */
export function drawGeneralFromPool(pool) {
  if (!pool || pool.length === 0) return null;
  const picked = weightedRandom(pool);
  pool.splice(pool.indexOf(picked), 1);
  return createGeneralInstance(picked);
}

/** Grant 1 random normal general at the start of a new game and auto-deploy them. */
export function grantStarterGeneral(stateRef) {
  if (!stateRef || stateRef.generals.length > 0 || warriorPool.length === 0) return null;
  const starter = drawGeneralFromPool(warriorPool);
  if (!starter) return null;
  stateRef.generals.push(starter);
  stateRef.activeGeneral = starter;
  return starter;
}

/** Pick an unowned general template for an enemy encounter without removing it yet. */
export function pickEncounterGeneralTemplate(territory = 5, preferElite = false, excludeNames = null) {
  const blocked = excludeNames instanceof Set ? excludeNames : new Set(excludeNames || []);
  const allowElite = preferElite || territory >= 10;
  const rawCandidates = allowElite
    ? [...warriorPool, ...eliteWarriorPool]
    : [...warriorPool];
  const candidates = rawCandidates.filter((g) => !blocked.has(g.name));

  if (candidates.length === 0) {
    const eliteFallback = eliteWarriorPool.filter((g) => !blocked.has(g.name));
    if (eliteFallback.length > 0) return weightedRandom(eliteFallback);
    return null;
  }

  if (preferElite) {
    const eliteOnly = eliteWarriorPool.filter((g) => !blocked.has(g.name));
    if (eliteOnly.length > 0) return weightedRandom(eliteOnly);
  }

  return weightedRandom(candidates);
}

/** Remove a general from draw pools once captured or recruited. */
export function removeGeneralFromPools(name) {
  for (const pool of [warriorPool, eliteWarriorPool]) {
    const idx = pool.findIndex((g) => g.name === name);
    if (idx >= 0) pool.splice(idx, 1);
  }
}

/** Backfill missing fields on generals loaded from older saves. */
export function normalizeGeneral(general) {
  const template = findTemplateByName(general.name);

  const merged = {
    id: general.id ?? template?.id,
    name: general.name,
    faction: general.faction ?? template?.faction ?? "qun",
    atk: general.atk ?? template?.atk ?? 10,
    hp: general.hp ?? template?.hp ?? 50,
    maxHp: general.maxHp ?? template?.maxHp ?? 50,
    def: general.def ?? template?.def ?? 0,
    loyalty: Math.max(0, general.loyalty ?? template?.loyalty ?? 100),
    level: general.level ?? template?.level ?? 1,
    exp: general.exp ?? template?.exp ?? 0,
    expToNext: general.expToNext ?? template?.expToNext ?? 100,
    upgrades: general.upgrades || { times: 0 },
    lore: general.lore ?? template?.lore ?? "",
    flawDesc: general.flawDesc ?? template?.flawDesc ?? "",
    skills: Array.isArray(general.skills) && general.skills.length > 0
      ? general.skills
      : structuredClone(template?.skills || []),
    traits: Array.isArray(general.traits) && general.traits.length > 0
      ? general.traits
      : [...(GENERAL_DEFAULT_TRAITS[general.name || template?.name] || [])]
  };
  merged.quality = getGeneralQuality(merged);
  return merged;
}

/** Rebuild pools and exclude generals already owned by the player. */
export function syncPoolsWithGenerals(generals) {
  resetWarriorPools();
  const ownedNames = new Set((generals || []).map((g) => g.name));
  for (const pool of [warriorPool, eliteWarriorPool]) {
    for (let i = pool.length - 1; i >= 0; i -= 1) {
      if (ownedNames.has(pool[i].name)) {
        pool.splice(i, 1);
      }
    }
  }
}

export function returnGeneralToPool(general) {
  if (!general) return;

  if (findOriginal(general.name, eliteTemplatesSource)) {
    const original = findOriginal(general.name, eliteTemplatesSource);
    if (original && !eliteWarriorPool.some((g) => g.name === general.name)) {
      eliteWarriorPool.push(structuredClone(original));
    }
    return;
  }

  const original = findOriginal(general.name, normalTemplatesSource);
  if (original && !warriorPool.some((g) => g.name === general.name)) {
    warriorPool.push(structuredClone(original));
  }
}

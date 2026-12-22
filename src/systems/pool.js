import {
  warriorPool,
  eliteWarriorPool,
  normalTemplatesSource,
  eliteTemplatesSource,
  resetWarriorPools
} from "../data/warriors.js";
import { weightedRandom } from "../core/utils.js";
import { getGeneralQuality } from "./quality.js";

function findOriginal(name, pool) {
  return pool.find((g) => g.name === name);
}

/** Build a clean general state object from a warrior template. */
export function createGeneralInstance(template) {
  const instance = structuredClone(template);
  delete instance.weight;
  instance.def = instance.def ?? 0;
  instance.level = instance.level ?? 1;
  instance.exp = instance.exp ?? 0;
  instance.expToNext = instance.expToNext ?? 100;
  instance.upgrades = instance.upgrades || { times: 0 };
  instance.skills = Array.isArray(instance.skills) ? instance.skills : [];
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

/** Backfill missing fields on generals loaded from older saves. */
export function normalizeGeneral(general) {
  const template =
    findOriginal(general.name, eliteTemplatesSource) ||
    findOriginal(general.name, normalTemplatesSource);

  const merged = {
    id: general.id ?? template?.id,
    name: general.name,
    atk: general.atk ?? template?.atk ?? 10,
    hp: general.hp ?? template?.hp ?? 50,
    maxHp: general.maxHp ?? template?.maxHp ?? 50,
    def: general.def ?? template?.def ?? 0,
    loyalty: Math.max(0, general.loyalty ?? template?.loyalty ?? 100),
    level: general.level ?? template?.level ?? 1,
    exp: general.exp ?? template?.exp ?? 0,
    expToNext: general.expToNext ?? template?.expToNext ?? 100,
    upgrades: general.upgrades || { times: 0 },
    skills: Array.isArray(general.skills) && general.skills.length > 0
      ? general.skills
      : structuredClone(template?.skills || [])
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

  if (general.skills && general.skills.length > 0) {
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

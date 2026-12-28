import { state } from "../core/state.js";
import { weightedRandom } from "../core/utils.js";
import { playCoinSound } from "./audio.js";
import {
  strategistPool,
  strategistTemplatesSource,
  resetStrategistPool
} from "../data/strategists.js";

function findStrategistTemplate(name) {
  return strategistTemplatesSource.find((entry) => entry.name === name) || null;
}

export function createStrategistInstance(template) {
  const copy = structuredClone(template);
  delete copy.weight;
  return copy;
}

export function drawStrategistFromPool() {
  if (strategistPool.length === 0) return null;
  const picked = weightedRandom(strategistPool);
  strategistPool.splice(strategistPool.indexOf(picked), 1);
  return createStrategistInstance(picked);
}

export function normalizeStrategist(entry) {
  if (!entry?.name) return null;
  const template = findStrategistTemplate(entry.name);
  if (!template) return null;
  return createStrategistInstance(template);
}

export function returnStrategistToPool(name) {
  const template = findStrategistTemplate(name);
  if (template && !strategistPool.some((entry) => entry.name === name)) {
    strategistPool.push(structuredClone(template));
  }
}

export function sellStrategist(index) {
  const s = state.strategists[index];
  if (!s) return "軍師不存在！";

  state.gold += 200;
  state.strategists.splice(index, 1);
  returnStrategistToPool(s.name);
  playCoinSound();
  return `辭退軍師【${s.name}】（+200 金）`;
}

export function syncStrategistPool(owned) {
  resetStrategistPool();
  const names = new Set((owned || []).map((s) => s.name));
  for (let i = strategistPool.length - 1; i >= 0; i -= 1) {
    if (names.has(strategistPool[i].name)) {
      strategistPool.splice(i, 1);
    }
  }
}

/** Combine passive buffs from ALL owned strategists (no deploy slot required). */
export function getStrategistBuffs() {
  const total = {
    defMult: 0,
    attackBonus: 0,
    sneakBonus: 0,
    tacticBonus: 0,
    tacticFoodSave: 0,
    goldBonus: 0,
    winFoodBonus: 0,
    winAtkBonus: 0,
    winDefBonus: 0,
    dropBonus: 0,
    captureBonus: 0,
    loyaltySave: 0,
    ambushReduce: 0,
    raidReduce: 0,
    escapeReduce: 0,
    spyIntel: 0
  };

  for (const s of state.strategists || []) {
    const b = s.buffs || {};
    for (const key of Object.keys(total)) {
      total[key] += b[key] || 0;
    }
  }

  // Cap percentage reductions so events remain possible but heavily mitigated
  total.ambushReduce = Math.min(0.85, total.ambushReduce);
  total.raidReduce = Math.min(0.85, total.raidReduce);
  total.escapeReduce = Math.min(0.85, total.escapeReduce);
  return total;
}

/** Check each owned strategist's unique Romance of the Three Kingdoms leaving story. */
export function checkStrategistDefections(enemy, wasAmbush = false) {
  const logs = [];
  const toRemove = new Set();

  for (const s of state.strategists || []) {
    if (s.name === "諸葛亮" && enemy?.faction === "shu" && Math.random() < 0.35) {
      toRemove.add(s.name);
      logs.push(`📜 【心懷漢室】敵陣出現蜀將「${enemy.generalName || "蜀軍"}」，諸葛亮不忍相殘，辭官歸隱而去。`);
    } else if (s.name === "徐庶" && Math.random() < 0.08) {
      toRemove.add(s.name);
      state.gold += 120;
      logs.push("📜 【母書召歸】曹軍扣押徐母逼書，徐庶含淚辭別，臨行留下錦囊（金幣 +120）。");
    } else if (s.name === "龐統" && (wasAmbush || state.territory >= 15) && Math.random() < 0.07) {
      toRemove.add(s.name);
      logs.push("📜 【落鳳坡之厄】龐統督軍急行誤入伏兵，不幸折損於落鳳坡。");
    } else if (
      s.name === "荀彧" &&
      state.territory >= 25 &&
      state.generals.some((g) => g.name === "曹操") &&
      Math.random() < 0.1
    ) {
      toRemove.add(s.name);
      logs.push("📜 【空盒賜死】荀彧與曹操志向相悖，接得空食盒後鬱鬱離世。");
    } else if (s.name === "賈詡" && (state.territory <= 3 || state.attack < 15) && Math.random() < 0.3) {
      toRemove.add(s.name);
      logs.push("📜 【明哲保身】賈詡見主公局勢危殆，默默掛印遠遁他鄉。");
    } else if (
      s.name === "郭嘉" &&
      Math.random() < (state.battlesFought >= 8 ? 0.12 : 0.06)
    ) {
      toRemove.add(s.name);
      state.eliteScrolls += 1;
      logs.push("📜 【天妒英才】郭嘉操勞成疾病逝軍中，臨終遺計奉上「高級武將卷 +1」！ ");
    } else if (s.name === "法正" && state.generals.length > 0) {
      const avgLoyalty = state.generals.reduce((sum, g) => sum + (g.loyalty ?? 0), 0) / state.generals.length;
      if (avgLoyalty < 60 && Math.random() < 0.12) {
        toRemove.add(s.name);
        logs.push("📜 【恩怨難消】法正見帳下眾將心生離意、軍紀鬆弛，憤而掛冠離去。");
      }
    } else if (s.name === "陳宮") {
      const hasCaoCao = state.generals.some((g) => g.name === "曹操");
      const hasLuBu = state.generals.some((g) => g.name === "呂布");
      const hasDiaoChan = state.generals.some((g) => g.name === "貂蟬");
      if (hasCaoCao && Math.random() < 0.35) {
        toRemove.add(s.name);
        logs.push("📜 【志不相謀】陳宮痛恨曹操多疑背信，拒不同殿為謀而辭去。");
      } else if (hasLuBu && !hasDiaoChan && Math.random() < 0.1) {
        toRemove.add(s.name);
        logs.push("📜 【志不相謀】陳宮勸諫呂布不聽，失望之下拂袖而去。");
      }
    }
  }

  if (toRemove.size > 0) {
    toRemove.forEach((name) => returnStrategistToPool(name));
    state.strategists = state.strategists.filter((s) => !toRemove.has(s.name));
  }

  return logs;
}

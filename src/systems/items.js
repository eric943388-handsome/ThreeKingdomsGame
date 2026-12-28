import { state } from "../core/state.js";
import { weightedRandom } from "../core/utils.js";
import { getGeneralQuality, isEliteGeneral } from "./quality.js";
import { SCROLL_TACTIC_IDS, getTacticById } from "../data/tactics.js";
import { playRecruitSound } from "./audio.js";

/** Return how many 經驗禮包 are required for the general's next upgrade. */
export function getUpgradeCost(general) {
  const times = general?.upgrades?.times || 0;
  if (isEliteGeneral(general)) {
    if (times >= 10) return 4;
    if (times >= 5) return 3;
    return 2;
  }
  if (times >= 10) return 3;
  if (times >= 5) return 2;
  return 1;
}

export const itemPool = [
  {
    name: "補包",
    weight: 5,
    apply: (generalIndex = null, count = 1) => {
      if (generalIndex !== null) {
        const g = state.generals[generalIndex];
        if (!g) return "武將不存在！";
        if (g.hp >= g.maxHp) {
          return `${g.name} 血量已滿，不需要補包`;
        }

        const useCount = Math.min(count, state.hpPacks, 1);
        if (useCount <= 0) return "沒有補包！";

        state.hpPacks -= useCount;
        g.hp = g.maxHp;
        return `使用 ${useCount} 個補包｜${g.name} 血量回滿 (${g.hp}/${g.maxHp})`;
      }

      state.hpPacks++;
      return "補包 +1";
    }
  },
  {
    name: "封侯令",
    weight: 4,
    apply: (generalIndex = null, count = 1) => {
      if (generalIndex !== null) {
        const g = state.generals[generalIndex];
        if (!g) return "武將不存在！";
        if (g.loyalty >= 100) {
          return `${g.name} 忠誠已滿，不需要封侯令`;
        }

        const need = 100 - g.loyalty;
        const maxNeed = Math.ceil(need / 20);
        const useCount = Math.min(count, maxNeed, state.loyaltyPacks);
        if (useCount <= 0) return "沒有封侯令！";

        const before = g.loyalty;
        state.loyaltyPacks -= useCount;
        g.loyalty = Math.min(100, g.loyalty + useCount * 20);
        const actualUsed = Math.ceil((g.loyalty - before) / 20);
        return `使用 ${actualUsed} 個封侯令｜${g.name} 忠誠 ${before} → ${g.loyalty}`;
      }

      state.loyaltyPacks++;
      return "封侯令 +1";
    }
  },
  {
    name: "經驗禮包",
    weight: 3,
    apply: (generalIndex = null, count = 1) => {
      if (generalIndex === null) {
        state.expPacks += 1;
        return "經驗禮包 +1";
      }

      const g = state.generals[generalIndex];
      if (!g) return "武將不存在！";

      g.upgrades = g.upgrades || { times: 0 };

      let totalUpgrades = 0;
      let totalUsedPacks = 0;
      let available = Math.min(count, state.expPacks);

      let needed = getUpgradeCost(g);

      while (available >= needed) {
        available -= needed;
        state.expPacks -= needed;
        totalUsedPacks += needed;
        g.atk += 10;
        g.maxHp += 10;
        g.hp = Math.min(g.hp + 10, g.maxHp);
        g.upgrades.times += 1;
        totalUpgrades++;
        needed = getUpgradeCost(g);
      }

      if (totalUpgrades === 0) {
        return `經驗禮包不足！升級需要 ${needed} 個`;
      }

      g.quality = getGeneralQuality(g);

      let msg =
        `${g.name} 升級 ${totalUpgrades} 次｜` +
        `消耗 ${totalUsedPacks} 個經驗禮包｜` +
        `攻擊+${10 * totalUpgrades} / 血量+${10 * totalUpgrades}｜` +
        `升級次數 ${g.upgrades.times}`;

      if (available > 0 && available < needed) {
        msg += `\n剩餘 ${available} 個，還需要 ${needed} 個才能再升級`;
      }

      return msg;
    }
  },
  {
    name: "金幣",
    weight: 0.8,
    apply: () => {
      state.gold += 200;
      return "金幣 +200";
    }
  },
  {
    name: "石頭",
    weight: 5,
    apply: () => {
      state.stone += 50;
      return "石頭 +50";
    }
  },
  {
    name: "糧食",
    weight: 5,
    apply: () => {
      state.food += 50;
      return "糧食 +50";
    }
  },
  {
    name: "高級武將卷",
    weight: 0.8,
    apply: () => {
      state.eliteScrolls++;
      return "💎 高級武將卷 +1";
    }
  },
  {
    name: "古老兵書",
    weight: 1.4,
    apply: () => {
      state.ancientScrolls++;
      return "📖 古老兵書 +1";
    }
  }
];

export function readAncientScroll() {
  if (state.ancientScrolls <= 0) return "沒有古老兵書！";
  state.ancientScrolls -= 1;

  const learned = new Set(state.learnedTactics || []);
  const remaining = SCROLL_TACTIC_IDS.filter((id) => !learned.has(id));

  if (remaining.length === 0) {
    state.gold += 150;
    return "📖 已通讀所有古老兵書！將心得整理售出獲得 150 金";
  }

  const pickedId = remaining[Math.floor(Math.random() * remaining.length)];
  state.learnedTactics.push(pickedId);
  const tactic = getTacticById(pickedId);
  playRecruitSound("strategist");
  return `📖 研讀古老兵書，永久習得計策【${tactic.name}】！`;
}

export function getRandomItem(generalIndex = null) {
  const item = weightedRandom(itemPool);
  return item.apply(generalIndex);
}

export function sellItem(type) {
  switch (type) {
    case "hp":
      if (state.hpPacks <= 0) return "沒有補包";
      state.hpPacks--;
      state.gold += 25;
      return "出售補包 +25金";
    case "loyalty":
      if (state.loyaltyPacks <= 0) return "沒有封侯令";
      state.loyaltyPacks--;
      state.gold += 40;
      return "出售封侯令 +40金";
    case "exp":
      if (state.expPacks <= 0) return "沒有經驗禮包";
      state.expPacks--;
      state.gold += 50;
      return "出售經驗禮包 +50金";
    default:
      return "";
  }
}

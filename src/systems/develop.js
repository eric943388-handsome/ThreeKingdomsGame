import { state } from "../core/state.js";
import { confirmLowGoldSpend } from "../core/utils.js";
import { playButtonClickSound, playCoinSound } from "./audio.js";

export const MAX_SCOUT_LEVEL = 9; // Lv.0 = 5%, Lv.9 = 50%

export function getScoutChancePct(level = state.scoutLevel || 0) {
  return Math.min(50, 5 + Math.max(0, level) * 5);
}

export function getScoutUpgradeCost(level = state.scoutLevel || 0) {
  const table = [60, 90, 130, 180, 240, 310, 400, 500, 620];
  return table[level] ?? 620;
}

export function developScout() {
  const lv = state.scoutLevel || 0;
  if (lv >= MAX_SCOUT_LEVEL) {
    return `斥候營已達最高等級（基礎情報率 50%）！`;
  }
  const cost = getScoutUpgradeCost(lv);
  if (state.gold < cost) {
    playButtonClickSound();
    return `金幣不足！升級斥候營需要 ${cost} 金幣`;
  }
  if (!confirmLowGoldSpend(state.gold, cost, "升級斥候營")) {
    return "已取消升級斥候營";
  }
  state.gold -= cost;
  state.scoutLevel = lv + 1;
  playCoinSound();
  return `🕵️ 斥候營升級至 Lv.${state.scoutLevel}！基礎情報率提升至 ${getScoutChancePct(state.scoutLevel)}%`;
}

export const MAX_BARRACKS_LEVEL = 12;

export function getBarracksProduction(level = state.barracksLevel || 1) {
  return 6 + Math.max(1, level) * 4;
}

export function getBarracksCap(level = state.barracksLevel || 1) {
  return 35 + Math.max(1, level) * 20;
}

export function getDevelopAtkCost(level = state.barracksLevel || 1) {
  return 40 + (Math.max(1, level) - 1) * 35;
}

export function getBarracksGoldCost(level = state.barracksLevel || 1) {
  return 20 + (Math.max(1, level) - 1) * 30;
}

export function getDevelopDefCost() {
  if (state.defense >= 150) return 150;
  if (state.defense >= 100) return 100;
  if (state.defense >= 50) return 75;
  return 50;
}

export function developAtk() {
  const lv = state.barracksLevel || 1;
  if (lv >= MAX_BARRACKS_LEVEL) {
    return `兵營已達最高等級 Lv.${MAX_BARRACKS_LEVEL}（每回合產 +${getBarracksProduction(lv)}、上限 ${getBarracksCap(lv)}）！`;
  }
  const foodCost = getDevelopAtkCost(lv);
  const goldCost = getBarracksGoldCost(lv);
  if (state.food < foodCost) return `糧食不足！升級兵營需要 ${foodCost} 糧食與 ${goldCost} 金幣`;
  if (state.gold < goldCost) {
    playButtonClickSound();
    return `金幣不足！升級兵營需要 ${foodCost} 糧食與 ${goldCost} 金幣`;
  }
  if (!confirmLowGoldSpend(state.gold, goldCost, "升級兵營")) {
    return "已取消升級兵營";
  }

  state.food -= foodCost;
  state.gold -= goldCost;
  state.barracksLevel = lv + 1;
  playCoinSound();
  return `🏯 兵營升級至 Lv.${state.barracksLevel}！每回合產兵 +${getBarracksProduction(state.barracksLevel)}、兵力上限 ${getBarracksCap(state.barracksLevel)}（消耗 ${foodCost} 糧、${goldCost} 金）${state.gold < 20 ? "｜⚠️ 剩餘金幣不足 20！" : ""}`;
}

export function developDef() {
  const cost = getDevelopDefCost();
  if (state.stone < cost) return `石頭不足，需要 ${cost} 石頭`;

  state.stone -= cost;
  state.defense += 5;
  return `國防提升 ⚔️ 防禦 +5 (消耗 ${cost} 石頭)`;
}

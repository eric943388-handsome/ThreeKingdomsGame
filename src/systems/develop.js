import { state } from "../core/state.js";

export function getDevelopAtkCost() {
  if (state.attack >= 150) return 100;
  if (state.attack >= 100) return 75;
  if (state.attack >= 50) return 50;
  if (state.attack >= 20) return 30;
  return 20;
}

export function getDevelopDefCost() {
  if (state.defense >= 150) return 150;
  if (state.defense >= 100) return 100;
  if (state.defense >= 50) return 75;
  return 50;
}

export function developAtk() {
  const cost = getDevelopAtkCost();
  if (state.food < cost) return `糧食不足，需要 ${cost} 糧食`;

  state.food -= cost;
  state.attack += 5;
  return `兵力提升 💪 攻擊 +5 (消耗 ${cost} 糧食)`;
}

export function developDef() {
  const cost = getDevelopDefCost();
  if (state.stone < cost) return `石頭不足，需要 ${cost} 石頭`;

  state.stone -= cost;
  state.defense += 5;
  return `國防提升 ⚔️ 防禦 +5 (消耗 ${cost} 石頭)`;
}

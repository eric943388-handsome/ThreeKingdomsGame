import { warriorPool, eliteWarriorPool } from "../data/warriors.js";
import { state } from "../core/state.js";
import { getRandomItem } from "./items.js";
import { drawGeneralFromPool } from "./pool.js";

function takeFrom(pool) {
  const g = drawGeneralFromPool(pool);
  state.generals.push(g);
  return g;
}

export function eliteRecruit() {
  const rand = Math.random();
  const hasNormal = warriorPool.length > 0;
  const hasElite = eliteWarriorPool.length > 0;

  if (!hasNormal && !hasElite) {
    const itemMsg = getRandomItem();
    return `🎁 抽到 道具 ${itemMsg}`;
  }

  if (rand < 0.4 && hasElite) {
    const g = takeFrom(eliteWarriorPool);
    return `🎉 抽到 高級武將 ${g.name}！`;
  }

  if (rand < 0.9 && hasNormal) {
    const g = takeFrom(warriorPool);
    return `✨ 抽到 一般武將 ${g.name}`;
  }

  if (hasElite) {
    const g = takeFrom(eliteWarriorPool);
    return `🎉 抽到 高級武將 ${g.name}！`;
  }

  const g = takeFrom(warriorPool);
  return `✨ 抽到 一般武將 ${g.name}`;
}

export function useEliteScroll() {
  if (state.eliteScrolls <= 0) return "沒有高級武將卷";
  state.eliteScrolls--;
  return eliteRecruit();
}

import { warriorPool, eliteWarriorPool } from "../data/warriors.js";
import { strategistPool } from "../data/strategists.js";
import { state } from "../core/state.js";
import { getRandomItem } from "./items.js";
import { drawGeneralFromPool } from "./pool.js";
import { drawStrategistFromPool } from "./strategist.js";
import { playRecruitSound } from "./audio.js";

function takeFrom(pool) {
  const g = drawGeneralFromPool(pool);
  state.generals.push(g);
  return g;
}

export function eliteRecruit() {
  const rand = Math.random();
  const hasNormal = warriorPool.length > 0;
  const hasElite = eliteWarriorPool.length > 0;
  const hasStrategist = strategistPool.length > 0;

  if (!hasNormal && !hasElite && !hasStrategist) {
    const itemMsg = getRandomItem();
    playRecruitSound("item");
    return `🎁 抽到 道具 ${itemMsg}`;
  }

  if (rand < 0.25 && hasStrategist) {
    const s = drawStrategistFromPool();
    state.strategists.push(s);
    playRecruitSound("strategist");
    return `📜 聘得 軍師【${s.name}】！（被動：${s.role}，自動生效）`;
  }

  if (rand < 0.55 && hasElite) {
    const g = takeFrom(eliteWarriorPool);
    playRecruitSound("elite");
    return `🎉 抽到 高級武將 ${g.name}！`;
  }

  if (hasNormal) {
    const g = takeFrom(warriorPool);
    playRecruitSound("normal");
    return `✨ 抽到 一般武將 ${g.name}`;
  }

  if (hasElite) {
    const g = takeFrom(eliteWarriorPool);
    playRecruitSound("elite");
    return `🎉 抽到 高級武將 ${g.name}！`;
  }

  const s = drawStrategistFromPool();
  state.strategists.push(s);
  playRecruitSound("strategist");
  return `📜 聘得 軍師【${s.name}】！（被動：${s.role}，自動生效）`;
}

export function useEliteScroll() {
  if (state.eliteScrolls <= 0) return "沒有高級武將卷";
  state.eliteScrolls--;
  return eliteRecruit();
}

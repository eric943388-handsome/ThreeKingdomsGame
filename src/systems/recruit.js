import { state } from "../core/state.js";
import { warriorPool } from "../data/warriors.js";
import { getRandomItem } from "./items.js";
import { drawGeneralFromPool } from "./pool.js";
import { playRecruitSound } from "./audio.js";

export function recruit() {
  if (state.gold < 100) return "金幣不足！";
  state.gold -= 100;

  if (Math.random() < 0.3 && warriorPool.length > 0) {
    const general = drawGeneralFromPool(warriorPool);
    state.generals.push(general);
    playRecruitSound("normal");
    return `🎉 抽到武將：${general.name} (血量 ${general.hp}/${general.maxHp})`;
  }

  const itemMsg = getRandomItem();
  playRecruitSound("item");
  return `🎁 抽到道具：${itemMsg}`;
}

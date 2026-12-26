import { state } from "../core/state.js";
import { itemPool } from "./items.js";
import { playButtonClickSound, playCoinSound } from "./audio.js";
import { confirmLowGoldSpend } from "../core/utils.js";

function buyItem(name, cost) {
  if (state.gold < cost) {
    playButtonClickSound();
    return "金幣不足！";
  }
  if (!confirmLowGoldSpend(state.gold, cost, `購買「${name}」`)) {
    return `已取消購買 ${name}`;
  }
  state.gold -= cost;

  const item = itemPool.find((i) => i.name === name);
  if (!item) return "道具不存在！";
  const msg = item.apply();
  playCoinSound();
  return `購買 ${name} 成功！(${msg})${state.gold < 20 ? "｜⚠️ 剩餘金幣不足 20！" : ""}`;
}

export const buyFood = () => buyItem("糧食", 30);
export const buyStone = () => buyItem("石頭", 50);
export const buyHpPack = () => buyItem("補包", 100);
export const buyLoyaltyPack = () => buyItem("封侯令", 80);
export const buyExpPack = () => buyItem("經驗禮包", 150);

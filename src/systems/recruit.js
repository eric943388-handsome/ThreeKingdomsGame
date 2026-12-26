import { state } from "../core/state.js";
import { warriorPool } from "../data/warriors.js";
import { getRandomItem } from "./items.js";
import { drawGeneralFromPool } from "./pool.js";
import { playRecruitSound } from "./audio.js";
import { showRecruitResultModal } from "../ui/modals.js";
import { confirmLowGoldSpend } from "../core/utils.js";

export function recruit() {
  if (state.gold < 100) return "金幣不足！";
  if (!confirmLowGoldSpend(state.gold, 100, "普通招募")) {
    return "已取消普通招募";
  }
  state.gold -= 100;

  if (Math.random() < 0.3 && warriorPool.length > 0) {
    const general = drawGeneralFromPool(warriorPool);
    state.generals.push(general);
    playRecruitSound("normal");
    showRecruitResultModal({
      tier: "normal",
      kicker: "✨ 普通招募 · 喜獲戰將",
      title: general.name,
      stats: `HP ${general.hp}/${general.maxHp} ｜ 攻 ${general.atk} ｜ 防 ${general.def}`,
      desc: general.lore || "已加入帳下，記得於「帳下・庫存」設為出戰！"
    });
    return `🎉 抽到武將：${general.name} (血量 ${general.hp}/${general.maxHp})`;
  }

  const itemMsg = getRandomItem();
  playRecruitSound("item");
  showRecruitResultModal({
    tier: "item",
    kicker: "🎁 普通招募 · 獲得物資",
    title: itemMsg,
    stats: "",
    desc: "物資已自動存入庫存，可於戰鬥或帳下隨時使用。"
  });
  return `🎁 抽到道具：${itemMsg}`;
}

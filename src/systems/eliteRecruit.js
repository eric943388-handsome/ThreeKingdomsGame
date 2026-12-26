import { warriorPool, eliteWarriorPool } from "../data/warriors.js";
import { strategistPool } from "../data/strategists.js";
import { state } from "../core/state.js";
import { getRandomItem } from "./items.js";
import { drawGeneralFromPool } from "./pool.js";
import { drawStrategistFromPool } from "./strategist.js";
import { playRecruitSound } from "./audio.js";
import { showRecruitResultModal } from "../ui/modals.js";

function takeFrom(pool) {
  const g = drawGeneralFromPool(pool);
  state.generals.push(g);
  return g;
}

function showGeneralDraw(general, tier) {
  const isElite = tier === "elite";
  const skillText = general.skills?.length
    ? `\n絕技：${general.skills.map((s) => s.name).join("、")}`
    : "";
  const flawText = general.flawDesc ? `\n宿命缺點：${general.flawDesc}` : "";
  showRecruitResultModal({
    tier,
    kicker: isElite ? "🌟 高級招募 · 神級名將降臨" : "✨ 高級招募 · 招募武將",
    title: general.name,
    stats: `HP ${general.hp}/${general.maxHp} ｜ 攻 ${general.atk} ｜ 防 ${general.def}`,
    desc: `${general.lore || ""}${skillText}${flawText}`.trim()
  });
}

function showStrategistDraw(s) {
  showRecruitResultModal({
    tier: "strategist",
    kicker: "📜 高級招募 · 聘得絕世軍師",
    title: s.name,
    stats: `${s.role}（全軍自動生效）`,
    desc: `${s.effectDesc}\n\n${s.story || ""}`.trim()
  });
}

export function eliteRecruit() {
  const rand = Math.random();
  const hasNormal = warriorPool.length > 0;
  const hasElite = eliteWarriorPool.length > 0;
  const hasStrategist = strategistPool.length > 0;

  if (!hasNormal && !hasElite && !hasStrategist) {
    const itemMsg = getRandomItem();
    playRecruitSound("item");
    showRecruitResultModal({
      tier: "item",
      kicker: "🎁 高級招募 · 獲得物資",
      title: itemMsg,
      stats: "",
      desc: "武將與軍師池皆已收齊，改為獲得軍需物資！"
    });
    return `🎁 抽到 道具 ${itemMsg}`;
  }

  if (rand < 0.25 && hasStrategist) {
    const s = drawStrategistFromPool();
    state.strategists.push(s);
    playRecruitSound("strategist");
    showStrategistDraw(s);
    return `📜 聘得 軍師【${s.name}】！（被動：${s.role}，自動生效）`;
  }

  if (rand < 0.55 && hasElite) {
    const g = takeFrom(eliteWarriorPool);
    playRecruitSound("elite");
    showGeneralDraw(g, "elite");
    return `🎉 抽到 高級武將 ${g.name}！`;
  }

  if (hasNormal) {
    const g = takeFrom(warriorPool);
    playRecruitSound("normal");
    showGeneralDraw(g, "normal");
    return `✨ 抽到 一般武將 ${g.name}`;
  }

  if (hasElite) {
    const g = takeFrom(eliteWarriorPool);
    playRecruitSound("elite");
    showGeneralDraw(g, "elite");
    return `🎉 抽到 高級武將 ${g.name}！`;
  }

  const s = drawStrategistFromPool();
  state.strategists.push(s);
  playRecruitSound("strategist");
  showStrategistDraw(s);
  return `📜 聘得 軍師【${s.name}】！（被動：${s.role}，自動生效）`;
}

export function useEliteScroll() {
  if (state.eliteScrolls <= 0) return "沒有高級武將卷";
  state.eliteScrolls--;
  return eliteRecruit();
}

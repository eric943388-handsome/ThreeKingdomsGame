/** Evaluate Romance of the Three Kingdoms matchup lore and tactical modifiers. */
export function evaluateEncounterLore(activeGeneral, enemy) {
  const result = {
    tags: [],
    enemyAtkMult: 1,
    enemyDefMult: 1,
    playerAtkMult: 1,
    captureBonus: 0,
    charmDirectCapture: false,
    guanYuBrotherClash: false,
    zhouYuZhugeClash: false,
    zhangLiaoVsWu: false,
    maChaoCaoCaoClash: false
  };

  if (!activeGeneral || !enemy) return result;

  const myName = activeGeneral.name;
  const enemyName = enemy.generalName || "";
  const enemyFaction = enemy.faction || "";

  if (myName === "關羽" && (enemyName === "劉備" || enemyName === "張飛")) {
    result.guanYuBrotherClash = true;
    result.playerAtkMult *= 0.8;
    result.tags.push(`【身在曹營心在漢】關羽對陣義兄「${enemyName}」，忠誠劇烈動搖、極易倒戈！`);
  }

  if (myName === "貂蟬" && (enemyName === "呂布" || enemyName === "董卓")) {
    result.enemyAtkMult *= 0.7;
    result.enemyDefMult *= 0.75;
    result.captureBonus += 0.45;
    result.charmDirectCapture = enemyName === "呂布";
    result.tags.push(`【連環美人計】貂蟬迷惑「${enemyName}」，敵軍攻防大減且極易直接歸順！`);
  }

  if (myName === "周瑜" && enemyName === "諸葛亮") {
    result.zhouYuZhugeClash = true;
    result.tags.push("【既生瑜，何生亮】周瑜遇見諸葛亮，每回合氣急攻心損耗氣血！");
  }

  if (myName === "張遼" && enemyFaction === "wu") {
    result.zhangLiaoVsWu = true;
    result.playerAtkMult *= 1.3;
    result.tags.push("【威震逍遙津】張遼對江東敵將傷害提升 30%！");
  }

  if (
    (myName === "馬超" && enemyName === "曹操") ||
    (myName === "曹操" && enemyName === "馬超")
  ) {
    result.maChaoCaoCaoClash = true;
    result.playerAtkMult *= 1.15;
    result.tags.push("【潼關宿怨】仇人相見分外眼紅，雙方攻勢更為猛烈！");
  }

  if (myName === "劉備") {
    result.captureBonus += 0.25;
    result.tags.push("【仁德感召】劉備親征穩住忠誠，並大幅提高敵將投降率。");
  }

  return result;
}

/** Return the food cost of 火計奇襲 for the active general. */
export function getTacticFoodCost(activeGeneral) {
  if (!activeGeneral) return 15;
  if (activeGeneral.name === "許褚" || activeGeneral.name === "曹操") return 20;
  return 15;
}

/** Compute post-battle loyalty change and escape risk factor for a general. */
export function getLoyaltyDeltaAndRisk(general, win, retreated, lore) {
  let delta = -5;
  let escapeFloor = 0;
  let riskMult = 1;

  switch (general.name) {
    case "劉備":
      delta = retreated ? 0 : 2;
      break;
    case "趙雲":
      delta = -2;
      break;
    case "呂布":
      delta = -12;
      break;
    case "董卓":
      delta = -10;
      break;
    case "張飛":
      delta = -8;
      break;
    case "馬超":
      delta = win ? -5 : -10;
      break;
    case "于禁":
      delta = win ? -5 : -15;
      break;
    default:
      delta = -5;
  }

  if (lore?.guanYuBrotherClash) {
    delta -= 18;
    escapeFloor = Math.max(escapeFloor, 0.35);
    riskMult = 2.2;
  }

  if (general.name === "司馬懿" && general.loyalty < 65) {
    riskMult *= 2;
  }

  return { delta, escapeFloor, riskMult };
}

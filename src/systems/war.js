import { state } from "../core/state.js";
import { confirmLowGoldSpend, randInt } from "../core/utils.js";
import { getRandomItem } from "./items.js";
import {
  createGeneralInstance,
  findTemplateByName,
  pickEncounterGeneralTemplate,
  removeGeneralFromPools,
  returnGeneralToPool
} from "./pool.js";
import { handleTribute } from "./tribute.js";
import {
  evaluateEncounterLore,
  getLoyaltyDeltaAndRisk,
  getTacticFoodCost
} from "./lore.js";
import {
  checkStrategistDefections,
  getStrategistBuffs,
  returnStrategistToPool
} from "./strategist.js";
import { TACTICS, getTacticById } from "../data/tactics.js";
import { playAttackSound, playBattleStartSound, playVictorySound, playDefeatSound, playDefectionTheme } from "./audio.js";
import { showGameOverModal } from "../ui/modals.js";
import { ACTION_LABEL, buildSpyReport, getEnemyAiProfile, getGeneralTraits } from "../data/traits.js";
import { getScoutChancePct } from "./develop.js";

export const INTENT_LABELS = {
  attack: "全軍猛攻",
  strike: "全軍猛攻",
  defend: "舉盾堅守",
  guard: "舉盾堅守",
  sneak: "暗度偷襲",
  charge: "蓄力整陣",
  heavy: "毀滅重擊",
  staggered: "陣腳大亂"
};

function normalizeIntent(raw) {
  if (raw === "strike") return "attack";
  if (raw === "guard") return "defend";
  return raw;
}

function getTraitSet(general) {
  return new Set(getGeneralTraits(general).map((t) => t.id));
}

function resolveRpsMatchup(playerMove, enemyMove) {
  if (playerMove === "tactic") return "tactic";
  const eMove = enemyMove === "heavy" ? "attack" : enemyMove === "charge" ? "charge" : normalizeIntent(enemyMove);
  if (eMove === "charge" || eMove === "staggered") return "neutral";
  if (playerMove === eMove) return "tie";
  if (
    (playerMove === "attack" && eMove === "sneak") ||
    (playerMove === "sneak" && eMove === "defend") ||
    (playerMove === "defend" && eMove === "attack")
  ) {
    return "win";
  }
  return "lose";
}

function calculateEscapeChance(loyalty, riskMult = 1, floor = 0, escapeReduce = 0) {
  const normalized = Math.max(0, 1 - loyalty / 100);
  const base = Math.pow(normalized, 4) * riskMult;
  return Math.min(1, Math.max(floor, base) * (1 - escapeReduce));
}

function isMilestoneCity(territory) {
  return territory > 0 && (territory % 10 === 0 || territory === 49);
}

function calcTroopLoss(atk, def, mult = 1, defFactor = 1, armorPierce = 0) {
  const effDef = Math.max(0, def * (1 - armorPierce));
  const baseLoss = atk * 0.06;
  const excessLoss = Math.max(0, atk - effDef) * 0.10;
  return Math.max(1, Math.round((baseLoss + excessLoss) * mult * defFactor));
}

function getEnemyGeneral(enemy) {
  if (!enemy?.general) return null;
  return enemy.general;
}

export function getEnemyCombatSnapshot(enemy, turn = 1) {
  if (!enemy) return { troops: 0, maxTroops: 0, totalAtk: 0, totalDef: 0, profile: getGeneralCombatProfile(null, turn) };
  const troops = Math.max(0, enemy.troops ?? enemy.atk ?? 0);
  const maxTroops = Math.max(1, enemy.maxTroops ?? enemy.maxHp ?? troops);
  const eg = getEnemyGeneral(enemy);
  const eProfile = getGeneralCombatProfile(eg, turn);
  const baseDef = enemy.baseDef ?? enemy.def ?? 0;
  const totalAtk = Math.round((troops + (eg ? eg.atk : 0)) * eProfile.atkMult);
  const totalDef = Math.round((baseDef + (eg ? (eg.def ?? 0) : 0)) * eProfile.defMult);
  return { troops, maxTroops, totalAtk, totalDef, profile: eProfile, general: eg };
}

function generateEnemyStats(territory = 5) {
  let atkMin, atkMax, defMin, defMax;

  if (territory < 10) {
    atkMin = 42; atkMax = 58; defMin = 38; defMax = 52;
  } else if (territory < 20) {
    atkMin = 62; atkMax = 88; defMin = 56; defMax = 80;
  } else if (territory < 30) {
    atkMin = 85; atkMax = 118; defMin = 76; defMax = 108;
  } else if (territory < 40) {
    if (Math.random() < 0.5) {
      atkMin = 105; atkMax = 165; defMin = 55; defMax = 85;
    } else {
      atkMin = 60; atkMax = 95; defMin = 100; defMax = 160;
    }
  } else if (territory < 49) {
    atkMin = 155; atkMax = 235; defMin = 140; defMax = 215;
  } else {
    atkMin = 230; atkMax = 310; defMin = 210; defMax = 290;
  }

  const isBoss = isMilestoneCity(territory);
  const generalChance = isBoss ? 1.0 : 0.28;
  let generalTemplate = null;

  if (Math.random() < generalChance) {
    generalTemplate = pickEncounterGeneralTemplate(territory, isBoss);
  }

  const baseTroops = randInt(atkMin, atkMax);
  const baseDef = randInt(defMin, defMax);

  if (generalTemplate) {
    const enemyLevel = 1 + Math.floor(territory / 4);
    const scale = isBoss ? 1.32 : 1.2;
    const troops = Math.round(baseTroops * scale);
    const scaledDef = Math.round(baseDef * scale);
    // Full symmetrical general instance (same stats & passive skills as player!)
    const enemyGeneral = createGeneralInstance(generalTemplate, { level: enemyLevel });

    return {
      title: isBoss ? `守關主將・${generalTemplate.name}` : `敵將・${generalTemplate.name}`,
      generalName: generalTemplate.name,
      faction: generalTemplate.faction,
      generalLevel: enemyLevel,
      general: enemyGeneral,
      isBoss,
      troops,
      maxTroops: troops,
      baseDef: scaledDef,
      atk: troops + enemyGeneral.atk,
      def: scaledDef + (enemyGeneral.def ?? 0),
      atkDebuffMult: 1
    };
  }

  return {
    title: "來犯之師",
    generalName: null,
    faction: null,
    generalLevel: null,
    general: null,
    isBoss: false,
    troops: baseTroops,
    maxTroops: baseTroops,
    baseDef,
    atk: baseTroops,
    def: baseDef,
    atkDebuffMult: 1
  };
}

function grantGeneralExp(general, win, enemy) {
  general.level = general.level ?? 1;
  general.exp = general.exp ?? 0;
  general.expToNext = general.expToNext ?? 100;
  general.def = general.def ?? 0;

  const gainedExp = win
    ? Math.max(25, Math.floor((enemy.atk + enemy.def) * 0.45) + (enemy.generalName ? 20 : 0))
    : 12;
  general.exp += gainedExp;

  const logs = [`${general.name} 獲得 ${gainedExp} 經驗`];
  let levelUps = 0;

  while (general.exp >= general.expToNext) {
    general.exp -= general.expToNext;
    general.level += 1;
    general.expToNext = Math.floor(general.expToNext * 1.25);
    general.atk += 3;
    general.def += 2;
    general.maxHp += 10;
    general.hp = Math.min(general.maxHp, general.hp + 10);
    levelUps += 1;
  }

  if (levelUps > 0) {
    logs.push(
      `${general.name} 升至 Lv.${general.level}（攻+${3 * levelUps} 防+${2 * levelUps} 血+${10 * levelUps}）`
    );
  }

  return logs;
}

function getGeneralCombatProfile(general, turn) {
  const profile = {
    atkMult: 1,
    defMult: 1,
    attackBonus: 0,
    tacticBonus: 0,
    counterBonus: 0,
    armorPierce: 0,
    damageTakenMult: 1,
    goldBonus: 0
  };

  if (!general?.skills) return profile;

  for (const skill of general.skills) {
    if (skill.type !== "passive" || !skill.effect) continue;
    const eff = skill.effect;
    if (eff.target === "atk" && eff.multiply) profile.atkMult *= eff.multiply;
    if (eff.target === "def" && eff.multiply) profile.defMult *= eff.multiply;
    if (eff.defMultiply) profile.defMult *= eff.defMultiply;
    if (eff.firstTurnBonus && turn === 1) profile.attackBonus += eff.firstTurnBonus;
    if (eff.target === "attackBonus") profile.attackBonus += eff.value || 0;
    if (eff.target === "tacticBonus" || eff.tacticBonus) {
      profile.tacticBonus += eff.tacticBonus || eff.value || 0;
    }
    if (eff.target === "counterBonus" || eff.counterBonus) {
      profile.counterBonus += eff.counterBonus || eff.value || 0;
    }
    if (eff.target === "damageTaken" && eff.multiply) {
      profile.damageTakenMult *= eff.multiply;
    }
    if (eff.target === "lowHpAtk" && general.hp < general.maxHp * 0.55) {
      profile.attackBonus += eff.value || 0;
    }
    if (eff.armorPierce) profile.armorPierce = Math.max(profile.armorPierce, eff.armorPierce);
    if (eff.goldBonus) profile.goldBonus += eff.goldBonus;
  }

  return profile;
}

function rollNextIntent(prevIntent, enemy = null, provoked = false) {
  if (prevIntent === "charge") return "heavy";
  if (provoked) {
    return Math.random() < 0.8 ? "attack" : Math.random() < 0.5 ? "sneak" : "defend";
  }
  const hasGeneral = Boolean(enemy?.generalName);
  if (hasGeneral && Math.random() < (enemy.isBoss ? 0.24 : 0.16)) {
    return "charge";
  }
  if (!hasGeneral && Math.random() < 0.12) {
    return "charge";
  }
  const ai = getEnemyAiProfile(enemy?.generalName);
  const total = ai.attack + ai.defend + ai.sneak;
  const r = Math.random() * total;
  if (r < ai.attack) return "attack";
  if (r < ai.attack + ai.defend) return "defend";
  return "sneak";
}

export function getTotalIntelChancePct(buffs = getStrategistBuffs()) {
  const base = getScoutChancePct(state.scoutLevel || 0);
  const spyBonus = buffs?.spyIntel ? 30 : 0;
  return Math.min(80, base + spyBonus);
}

function makeSpyReport(trueIntent, buffs) {
  const pct = getTotalIntelChancePct(buffs);
  if (Math.random() * 100 >= pct) return null;
  return buildSpyReport(trueIntent, true);
}

function hasSellableAssets() {
  return (
    state.hpPacks > 0 ||
    state.loyaltyPacks > 0 ||
    state.expPacks > 0 ||
    state.generals.length > 0
  );
}

export function getEffectiveTacticFoodCost(activeGeneral) {
  const base = getTacticFoodCost(activeGeneral);
  const buffs = getStrategistBuffs();
  return Math.max(5, base - buffs.tacticFoodSave);
}

/** Return all currently usable tactics from owned strategists + permanently learned scrolls. */
export function getAvailableTactics() {
  const buffs = getStrategistBuffs();
  const ownedStrategists = new Set((state.strategists || []).map((s) => s.name));
  const extraFood = state.activeGeneral && (state.activeGeneral.name === "許褚" || state.activeGeneral.name === "曹操") ? 5 : 0;

  const list = [];
  for (const t of Object.values(TACTICS)) {
    if (t.source === "strategist" && ownedStrategists.has(t.strategistName)) {
      list.push({
        ...t,
        effFoodCost: t.foodCost > 0 ? Math.max(5, t.foodCost + extraFood - buffs.tacticFoodSave) : 0,
        effGoldCost: t.goldCost || 0
      });
    }
  }

  for (const id of state.learnedTactics || []) {
    const t = getTacticById(id);
    if (!t) continue;
    list.push({
      ...t,
      effFoodCost: t.foodCost > 0 ? Math.max(5, t.foodCost + extraFood - buffs.tacticFoodSave) : 0,
      effGoldCost: t.goldCost || 0
    });
  }

  return list;
}

export function findEnemy() {
  if (state.battle) {
    return "戰鬥進行中，無法重新偵察！";
  }
  if (state.gold < 20) {
    if (state.currentEnemy) {
      return "金幣不足 20，無法重新偵察！請先攻打目前敵軍或出售物資。";
    }
    if (hasSellableAssets()) {
      return "金幣不足 20，無法偵察！可先去四海商行或帳下出售道具、武將換取金幣。";
    }
    showGameOverModal("💀 金幣不足且無物資可變賣，無法出征，坐以待斃！");
    return "";
  }

  if (!confirmLowGoldSpend(state.gold, 20, "偵察敵軍")) {
    return "已取消偵察敵軍";
  }
  state.gold -= 20;
  state.lastBattleResult = null;
  state.currentEnemy = generateEnemyStats(state.territory);
  const lowGoldNote = state.gold < 20 ? "｜⚠️ 剩餘金幣不足 20！" : "";
  if (state.currentEnemy.generalName) {
    return `偵察回報：前方出現【${state.currentEnemy.title} (Lv.${state.currentEnemy.generalLevel})】！擊敗有機會收歸帳下！${lowGoldNote}`;
  }
  return `偵察完成！發現敵軍，花費金幣 20${lowGoldNote}`;
}

export function startBattle(options = {}) {
  if (state.battle) return "戰鬥已經開始！";
  if (state.pendingRaid) return "主城正遭偷襲，請先決定回防或繼續攻打！";
  if (!state.currentEnemy) return "請先偵察敵軍！";
  if (state.attack <= 0) {
    return "我方兵力為 0，無法出戰！請先回將軍府募兵！";
  }

  const buffs = getStrategistBuffs();

  // Random Event: 被偷家 (Main city raid — strictly unrecruited wild generals only!)
  if (!options.skipRaidCheck) {
    const raidChance = 0.22 * (1 - buffs.raidReduce);
    if (Math.random() < raidChance) {
      const ownedNames = new Set(state.generals.map((g) => g.name));
      const raider = pickEncounterGeneralTemplate(state.territory, false, ownedNames);
      state.pendingRaid = {
        raiderName: raider ? raider.name : "西涼奇兵",
        troopLossPct: 0.15,
        defLossPct: 0.15,
        successChance: 0.55
      };
      return `⚠️ 急報！【${state.pendingRaid.raiderName}】率軍偷襲主城！請抉擇回防或繼續攻打！`;
    }
  }

  const enemy = structuredClone(state.currentEnemy);
  if (enemy.troops === undefined) {
    enemy.troops = enemy.atk ?? 30;
    enemy.maxTroops = enemy.troops;
    enemy.baseDef = enemy.def ?? 20;
  }
  const lore = evaluateEncounterLore(state.activeGeneral, enemy);

  // Random Event: 被埋伏 (Ambush — cannot retreat or return to street)
  const ambushChance = 0.2 * (1 - buffs.ambushReduce);
  const isAmbush = Math.random() < ambushChance;

  const initialLogs = [
    { type: "event", text: `第 1 回合開戰！我軍 ${state.attack} 兵 vs 「${enemy.title}」${enemy.troops} 兵` },
    ...lore.tags.map((t) => ({ type: "event", text: t }))
  ];
  if (options.raidNote) initialLogs.unshift({ type: "enemy", text: options.raidNote });
  if (isAmbush) {
    initialLogs.push({ type: "enemy", text: "⚠️ 【遭逢埋伏】伏兵四起、退路已斷！本戰無法撤退或返回大街！" });
  }

  const initialIntent = rollNextIntent(null, enemy, false);
  state.lastBattleResult = null;
  state.battle = {
    enemy,
    turn: 1,
    morale: 20,
    startPlayerTroops: Math.max(1, state.attack),
    isAmbush,
    provokedNext: false,
    intent: initialIntent,
    spyReport: makeSpyReport(initialIntent, buffs),
    logs: initialLogs
  };

  playBattleStartSound();
  return initialLogs[0].text;
}

export function resolveRaidChoice(choice) {
  const raid = state.pendingRaid;
  if (!raid) return "";
  state.pendingRaid = null;

  if (choice === "defend") {
    const troopLoss = Math.max(1, Math.floor(state.attack * raid.troopLossPct));
    state.attack = Math.max(0, state.attack - troopLoss);
    return `回防主城擊退【${raid.raiderName}】，但承受戰損（兵力 -${troopLoss}），本次出征取消。`;
  }

  const raidSucceeded = Math.random() < raid.successChance;
  let raidNote = "";
  if (raidSucceeded) {
    const defLoss = Math.max(1, Math.floor(state.defense * raid.defLossPct));
    state.defense = Math.max(0, state.defense - defLoss);
    raidNote = `🔥 主城被【${raid.raiderName}】偷襲得手，城防 -${defLoss}！`;
  } else {
    raidNote = `守軍成功頂住【${raid.raiderName}】偷襲，城防無損！`;
  }

  return startBattle({ skipRaidCheck: true, raidNote });
}

function tryCaptureEnemyGeneral(enemy, lore, buffs) {
  if (!enemy.generalName) return { captured: null, failedMsg: null };
  const template = findTemplateByName(enemy.generalName);
  if (!template) return { captured: null, failedMsg: null };
  if (state.generals.some((g) => g.name === template.name)) {
    return { captured: null, failedMsg: null };
  }

  let chance = enemy.isBoss ? 0.6 : 0.45;
  chance += (lore?.captureBonus || 0) + (buffs?.captureBonus || 0);
  if (lore?.charmDirectCapture) chance = 1.0;
  chance = Math.min(1.0, chance);

  if (Math.random() < chance) {
    const captured = createGeneralInstance(template, {
      level: enemy.generalLevel || 1 + Math.floor(state.territory / 4),
      loyalty: Math.min(template.loyalty, 65),
      hpRatio: 0.75
    });
    removeGeneralFromPools(template.name);
    state.generals.push(captured);
    return { captured, failedMsg: null };
  }

  return {
    captured: null,
    failedMsg: `敵將【${enemy.generalName}】負傷突圍而去（本次收服率 ${Math.round(chance * 100)}%，未成功捕獲）。`
  };
}

function finalizeBattleOutcome(win, retreated, turnLogs) {
  const enemy = state.battle.enemy;
  const wasAmbush = Boolean(state.battle.isAmbush);
  const lore = evaluateEncounterLore(state.activeGeneral, enemy);
  const buffs = getStrategistBuffs();
  const summaryBadges = [];

  state.battlesFought = (state.battlesFought || 0) + 1;

  if (state.activeGeneral && !retreated) {
    const g = state.activeGeneral;
    const { delta, escapeFloor, riskMult } = getLoyaltyDeltaAndRisk(g, win, retreated, lore);
    const finalDelta = delta < 0 ? Math.min(0, delta + buffs.loyaltySave) : delta;
    g.loyalty = Math.max(0, Math.min(100, g.loyalty + finalDelta));
    if (finalDelta > 0) turnLogs.push({ type: "player", text: `${g.name} 忠誠提升 ${finalDelta}` });
    else if (finalDelta < 0) turnLogs.push({ type: "enemy", text: `${g.name} 忠誠下降 ${Math.abs(finalDelta)}` });

    if (Math.random() < calculateEscapeChance(g.loyalty, riskMult, escapeFloor, buffs.escapeReduce)) {
      playDefectionTheme();
      turnLogs.push({ type: "enemy", text: `⚠️ ${g.name} 心懷異志（忠誠 ${g.loyalty}），叛逃而去並帶走 25% 兵力！` });
      summaryBadges.push(`${g.name} 叛逃`);
      returnGeneralToPool(g);
      state.generals = state.generals.filter((x) => x !== g);
      state.activeGeneral = null;
      state.attack = Math.floor(state.attack * 0.75);
      state.defense = Math.floor(state.defense * 0.75);
    } else {
      grantGeneralExp(g, win, enemy).forEach((entry) => turnLogs.push({ type: "player", text: entry }));
    }
  } else if (state.activeGeneral && retreated) {
    const g = state.activeGeneral;
    if (g.name === "周瑜") {
      g.hp = Math.max(1, g.hp - 18);
      turnLogs.push({ type: "enemy", text: "周瑜羞憤撤退，額外自損 18 HP" });
    }
    const { delta } = getLoyaltyDeltaAndRisk(g, false, true, lore);
    if (delta < 0) {
      g.loyalty = Math.max(0, g.loyalty + delta);
      turnLogs.push({ type: "enemy", text: `${g.name} 因撤軍士氣受挫，忠誠下降 ${Math.abs(delta)}` });
    }
  }

  let topSummary = "";

  if (win) {
    playVictorySound();
    state.territory += 1;
    // Fixed 100 gold reward per victory as requested
    const goldEarned = 100;
    state.gold += goldEarned;
    summaryBadges.push("領土 +1", `+${goldEarned} 金`);
    turnLogs.push({ type: "capture", text: `🏆 大獲全勝！領土 +1（${state.territory}/50），獲得戰利 ${goldEarned} 金` });

    if (buffs.winFoodBonus > 0) {
      state.food += buffs.winFoodBonus;
      summaryBadges.push(`糧 +${buffs.winFoodBonus}`);
      turnLogs.push({ type: "player", text: `軍師後勤補給：糧食 +${buffs.winFoodBonus}` });
    }
    if (buffs.winAtkBonus > 0 || buffs.winDefBonus > 0) {
      state.attack += buffs.winAtkBonus;
      state.defense += buffs.winDefBonus;
      turnLogs.push({ type: "player", text: `軍師整軍：兵力 +${buffs.winAtkBonus}、防禦 +${buffs.winDefBonus}` });
    }

    const { captured, failedMsg } = tryCaptureEnemyGeneral(enemy, lore, buffs);
    if (captured) {
      summaryBadges.push(`收服 ${captured.name} Lv.${captured.level}`);
      turnLogs.push({
        type: "capture",
        text: `🎊 成功收服敵將【${captured.name} Lv.${captured.level}】加入帳下（忠誠 ${captured.loyalty}）！`
      });
    } else if (failedMsg) {
      turnLogs.push({ type: "event", text: failedMsg });
    }

    const dropRate = Math.min(0.95, (enemy.generalName ? 0.85 : 0.55) + buffs.dropBonus);
    if (Math.random() < dropRate) {
      const dropMsg = getRandomItem();
      if (dropMsg) {
        summaryBadges.push(dropMsg);
        turnLogs.push({ type: "capture", text: `🎁 戰場搜獲：${dropMsg}` });
      }
    }

    const tributeMsg = handleTribute();
    if (tributeMsg) {
      turnLogs.push({ type: "capture", text: tributeMsg });
      showGameOverModal(tributeMsg, false);
    }

    topSummary = `【大獲全勝】擊敗「${enemy.title}」，領土 ${state.territory}/50、獲得 ${goldEarned} 金！`;
  } else if (!retreated) {
    playDefeatSound();
    state.territory = Math.max(0, state.territory - 1);
    summaryBadges.push("領土 -1");
    turnLogs.push({ type: "enemy", text: `💀 戰敗退回……領土 -1（${state.territory}/50）` });
    topSummary = `【戰敗退回】不敵「${enemy.title}」，領土降至 ${state.territory}/50。`;
  } else {
    playDefeatSound();
    summaryBadges.push("安全撤離");
    topSummary = `【鳴金撤退】已從「${enemy.title}」戰場撤回，保存實力。`;
  }

  const defections = checkStrategistDefections(enemy, wasAmbush);
  if (defections.length > 0) {
    playDefectionTheme();
    defections.forEach((entry) => {
      turnLogs.push({ type: "event", text: entry });
    });
  }

  // Post-battle army upkeep: 5 food per general AND strategist
  const upkeepCount = state.generals.length + state.strategists.length;
  const foodUpkeep = upkeepCount * 5;
  if (foodUpkeep > 0) {
    if (state.food >= foodUpkeep) {
      state.food -= foodUpkeep;
      turnLogs.push({
        type: "event",
        text: `🍚 戰後軍糧消耗：-${foodUpkeep} 糧（武將 ${state.generals.length} 人、軍師 ${state.strategists.length} 人，各 5 糧）`
      });
    } else {
      state.food = 0;
      turnLogs.push({
        type: "enemy",
        text: `⚠️ 軍糧不足（需 ${foodUpkeep} 糧）！糧倉見底，全軍武將忠誠 -5，軍師恐生離心！`
      });
      state.generals.forEach((g) => {
        g.loyalty = Math.max(0, (g.loyalty ?? 0) - 5);
      });
      const starvingStrategists = [];
      for (const s of state.strategists) {
        if (Math.random() < 0.12) {
          starvingStrategists.push(s.name);
        }
      }
      if (starvingStrategists.length > 0) {
        playDefectionTheme();
        starvingStrategists.forEach((name) => {
          returnStrategistToPool(name);
          turnLogs.push({ type: "enemy", text: `📜 【糧盡辭別】軍師「${name}」見軍糧斷絕，黯然辭別離去！` });
        });
        state.strategists = state.strategists.filter((s) => !starvingStrategists.includes(s.name));
      }
    }
  }

  // Benched generals in the main city can also defect if loyalty drops too low!
  const benchedToDefect = [];
  for (const bg of state.generals) {
    if (bg === state.activeGeneral) continue;
    const chance = calculateEscapeChance(bg.loyalty ?? 100, 1, 0, buffs.escapeReduce);
    if (Math.random() < chance) {
      benchedToDefect.push(bg);
    }
  }
  if (benchedToDefect.length > 0) {
    playDefectionTheme();
    benchedToDefect.forEach((bg) => {
      turnLogs.push({
        type: "enemy",
        text: `⚠️ 駐城武將【${bg.name}】心生怨望（忠誠 ${bg.loyalty}），趁亂叛逃並帶走 15% 兵力！`
      });
      summaryBadges.push(`${bg.name} 叛逃`);
      returnGeneralToPool(bg);
      state.attack = Math.floor(state.attack * 0.85);
    });
    const defectSet = new Set(benchedToDefect);
    state.generals = state.generals.filter((x) => !defectSet.has(x));
  }

  state.lastBattleResult = {
    id: Date.now(),
    outcome: win ? "win" : retreated ? "retreat" : "defeat",
    enemyTitle: enemy.title,
    summaryBadges,
    logs: turnLogs
  };

  state.battle = null;
  state.currentEnemy = null;

  if (state.territory <= 0) showGameOverModal("💀 領土歸零，遊戲結束！");
  else if (state.territory >= 50) showGameOverModal("👑 你統一天下了！");

  return topSummary;
}

/** Execute one turn in the active multi-turn battle. */
export function battleAction(actionType, tacticId = null) {
  if (!state.battle) {
    return startBattle();
  }

  const battle = state.battle;
  const enemy = battle.enemy;
  const g = state.activeGeneral;
  const lore = evaluateEncounterLore(g, enemy);
  const buffs = getStrategistBuffs();
  const profile = getGeneralCombatProfile(g, battle.turn);
  const turnLogs = [];

  if (actionType === "retreat") {
    if (battle.isAmbush) {
      return "退路已斷（被埋伏），無法鳴金撤退！";
    }
    turnLogs.push({ type: "event", text: "鳴金收兵！保存實力撤離戰場（領土不扣減）。" });
    return finalizeBattleOutcome(false, true, turnLogs);
  }

  let selectedTactic = null;
  if (actionType === "tactic") {
    const available = getAvailableTactics();
    if (available.length === 0) {
      return "目前沒有可用計策（請先於群英茶樓聘得對應軍師或研讀古老兵書）！";
    }
    selectedTactic = available.find((t) => t.id === tacticId) || available[0];
    if (state.food < selectedTactic.effFoodCost) {
      return `糧食不足！【${selectedTactic.name}】需要 ${selectedTactic.effFoodCost} 糧食`;
    }
    if (state.gold < selectedTactic.effGoldCost) {
      return `金幣不足！【${selectedTactic.name}】需要 ${selectedTactic.effGoldCost} 金幣`;
    }
    if (
      selectedTactic.effGoldCost > 0 &&
      !confirmLowGoldSpend(state.gold, selectedTactic.effGoldCost, `計策「${selectedTactic.name}」`)
    ) {
      return `已取消施放【${selectedTactic.name}】`;
    }
  }

  if (enemy.troops === undefined) {
    enemy.troops = enemy.hp ?? enemy.atk ?? 30;
    enemy.maxTroops = enemy.maxHp ?? enemy.troops;
    enemy.baseDef = enemy.def ?? 20;
  }

  let playerAtk = state.attack + (g ? g.atk : 0);
  let playerDef = state.defense + (g ? (g.def ?? 0) : 0);
  playerAtk = Math.round(playerAtk * profile.atkMult * lore.playerAtkMult * (1 + buffs.attackBonus));
  playerDef = Math.round(playerDef * profile.defMult * (1 + buffs.defMult));

  // Fully symmetrical enemy general stats & passive skills!
  const eg = getEnemyGeneral(enemy);
  const eProfile = getGeneralCombatProfile(eg, battle.turn);
  const enemyDebuff = enemy.atkDebuffMult ?? 1;
  const enemyBaseDef = enemy.baseDef ?? enemy.def ?? 0;
  const enemyLowHpBonus = eg && enemy.troops < enemy.maxTroops * 0.55
    ? (eg.skills || []).reduce((sum, s) => sum + (s.type === "passive" && s.effect?.target === "lowHpAtk" ? (s.effect.value || 0) : 0), 0)
    : 0;
  const effEnemyAtk = Math.round(
    (enemy.troops + (eg ? eg.atk : 0)) * eProfile.atkMult * lore.enemyAtkMult * enemyDebuff
  );
  const effEnemyDef = Math.round(
    (enemyBaseDef + (eg ? (eg.def ?? 0) : 0)) * eProfile.defMult * lore.enemyDefMult
  );
  const gTraits = getTraitSet(g);
  const eTraits = getTraitSet(eg);
  const enemyMove = normalizeIntent(battle.intent);
  const matchup = resolveRpsMatchup(actionType, enemyMove);

  const activeEnemyDef = enemyMove === "defend" && actionType !== "sneak"
    ? Math.round(effEnemyDef * 1.45)
    : effEnemyDef;

  let enemyLoss = 0;
  let intentBroken = false;
  let turnShield = 0;
  let enemyTurnWeakFactor = 1.0;
  let triggeredProvoke = false;

  // Player morale passive from 激昂 trait
  if (gTraits.has("fervor")) {
    battle.morale = Math.min(100, battle.morale + 6);
  }

  let rpsBanner = "";
  let pRpsMult = 1.0;
  let eRpsMult = 1.0;
  if (matchup === "win") {
    rpsBanner = `【相剋制勝】我軍${ACTION_LABEL[actionType]}剋制敵軍${ACTION_LABEL[enemyMove]}！`;
    pRpsMult = 1.42 * (gTraits.has("counter") ? 1.15 : 1.0);
    eRpsMult = 0.45;
  } else if (matchup === "lose") {
    rpsBanner = `【遭敵剋制】我軍${ACTION_LABEL[actionType]}被敵軍${ACTION_LABEL[enemyMove]}反制！`;
    pRpsMult = 0.62;
    eRpsMult = 1.32 * (eTraits.has("counter") ? 1.15 : 1.0);
  } else if (matchup === "tie") {
    rpsBanner = `【同招對峙】雙方皆採${ACTION_LABEL[actionType]}！`;
  }

  if (rpsBanner) {
    turnLogs.push({ type: matchup === "win" ? "capture" : matchup === "lose" ? "enemy" : "event", text: rpsBanner });
  }

  if (actionType === "attack") {
    const traitBonus = gTraits.has("breaker") ? 1.2 : 1.0;
    const atkMult = 1.35 * (1 + profile.attackBonus) * traitBonus * pRpsMult;
    enemyLoss = calcTroopLoss(playerAtk, activeEnemyDef, atkMult, eProfile.damageTakenMult, profile.armorPierce);
    enemy.troops = Math.max(0, enemy.troops - enemyLoss);
    battle.morale = Math.min(100, battle.morale + 18);
    turnLogs.push({
      type: "player",
      text: `第 ${battle.turn} 回合【猛攻】${gTraits.has("breaker") ? "(陷陣)" : ""}：擊潰敵軍 ${enemyLoss} 兵力（剩 ${enemy.troops}/${enemy.maxTroops}）`
    });
  } else if (actionType === "sneak") {
    const traitBonus = gTraits.has("raider") ? 1.22 : 1.0;
    const pierceBonus = matchup === "win" ? 0.4 : 0.15;
    const sneakMult = 1.05 * (1 + (buffs.sneakBonus || 0)) * traitBonus * pRpsMult;
    const totalPierce = Math.min(0.85, profile.armorPierce + pierceBonus);
    enemyLoss = calcTroopLoss(playerAtk, activeEnemyDef, sneakMult, eProfile.damageTakenMult, totalPierce);
    enemy.troops = Math.max(0, enemy.troops - enemyLoss);
    battle.morale = Math.min(100, battle.morale + (matchup === "win" ? 24 : 12));
    turnLogs.push({
      type: "player",
      text: `第 ${battle.turn} 回合【偷襲】${gTraits.has("raider") ? "(奇襲)" : ""}：繞側擊潰敵軍 ${enemyLoss} 兵力（剩 ${enemy.troops}/${enemy.maxTroops}）`
    });
  } else if (actionType === "defend") {
    const moraleGain = matchup === "win" ? 35 : 22;
    battle.morale = Math.min(100, battle.morale + moraleGain);
    if (matchup === "win") {
      const counterMult = 0.28 + profile.counterBonus * 0.45;
      enemyLoss = Math.max(1, calcTroopLoss(playerAtk, activeEnemyDef, counterMult, eProfile.damageTakenMult, profile.armorPierce));
      enemy.troops = Math.max(0, enemy.troops - enemyLoss);
      turnLogs.push({
        type: "player",
        text: `第 ${battle.turn} 回合【堅守】：成功架擋猛攻（戰意 +${moraleGain}），反震敵軍 ${enemyLoss} 兵力（剩 ${enemy.troops}/${enemy.maxTroops}）`
      });
    } else if (profile.counterBonus > 0) {
      enemyLoss = Math.max(1, calcTroopLoss(playerAtk, activeEnemyDef, profile.counterBonus * 0.35, eProfile.damageTakenMult, profile.armorPierce));
      enemy.troops = Math.max(0, enemy.troops - enemyLoss);
      turnLogs.push({
        type: "player",
        text: `第 ${battle.turn} 回合【堅守】：舉盾固守（戰意 +${moraleGain}），武將反擊 ${enemyLoss} 兵力`
      });
    } else {
      turnLogs.push({
        type: "player",
        text: `第 ${battle.turn} 回合【堅守】：全軍舉盾固守（戰意 +${moraleGain}）`
      });
    }
  } else if (actionType === "tactic" && selectedTactic) {
    state.food -= selectedTactic.effFoodCost;
    state.gold -= selectedTactic.effGoldCost;

    const costParts = [];
    if (selectedTactic.effFoodCost > 0) costParts.push(`-${selectedTactic.effFoodCost} 糧`);
    if (selectedTactic.effGoldCost > 0) costParts.push(`-${selectedTactic.effGoldCost} 金`);
    const costLabel = costParts.length ? `(${costParts.join(" ")})` : "";

    const moraleBoost = battle.morale >= 50 ? 1.3 : 1.0;
    if (battle.morale >= 50) battle.morale -= 35;

    const reflectBonus = selectedTactic.reflectEnemyAtk ? Math.round(effEnemyAtk * selectedTactic.reflectEnemyAtk * 0.14) : 0;
    const tacticScale = (selectedTactic.powerMult + profile.tacticBonus + buffs.tacticBonus) * 1.45 * moraleBoost;
    const armorIgnore = selectedTactic.armorIgnore ?? 0.65;
    enemyLoss = calcTroopLoss(playerAtk + 10, activeEnemyDef, tacticScale, eProfile.damageTakenMult, armorIgnore) + reflectBonus;
    enemy.troops = Math.max(0, enemy.troops - enemyLoss);

    turnLogs.push({
      type: "player",
      text: `第 ${battle.turn} 回合【${selectedTactic.name}】${costLabel}：擊潰敵軍 ${enemyLoss} 兵力（剩 ${enemy.troops}/${enemy.maxTroops}）！`
    });

    if (selectedTactic.moraleGain) {
      battle.morale = Math.min(100, battle.morale + selectedTactic.moraleGain);
      turnLogs.push({ type: "event", text: `士氣大振！戰意 +${selectedTactic.moraleGain}` });
    }
    if (selectedTactic.healGeneral && g) {
      const beforeHp = g.hp;
      g.hp = Math.min(g.maxHp, g.hp + selectedTactic.healGeneral);
      turnLogs.push({ type: "player", text: `${g.name} 整軍回氣，回復 ${g.hp - beforeHp} HP` });
    }
    if (selectedTactic.permWeakenAtk) {
      enemy.atkDebuffMult = Math.max(0.4, (enemy.atkDebuffMult ?? 1) * (1 - selectedTactic.permWeakenAtk));
      turnLogs.push({ type: "event", text: `敵軍軍心動搖，攻擊力永久下降 ${Math.round(selectedTactic.permWeakenAtk * 100)}%！` });
    }
    if (selectedTactic.provokeChance) {
      triggeredProvoke = true;
      turnLogs.push({ type: "event", text: "🗣️ 挑釁成功！敵軍主將大怒，下回合極高機率發動【猛攻】！" });
    }
    if (selectedTactic.weakenEnemyTurn) {
      enemyTurnWeakFactor = selectedTactic.weakenEnemyTurn;
    }
    if (selectedTactic.turnShield) {
      turnShield = selectedTactic.turnShield;
    }
    if (selectedTactic.interrupts && (enemyMove === "charge" || enemyMove === "heavy")) {
      intentBroken = true;
      turnLogs.push({ type: "event", text: "🔥 計策奏效！成功中斷敵軍蓄力重擊！" });
    }

    if (lore.charmDirectCapture && enemy.troops > 0 && (enemy.troops <= enemy.maxTroops * 0.6 || Math.random() < 0.35)) {
      enemy.troops = 0;
      turnLogs.push({ type: "capture", text: "💃 貂蟬施展【連環美人計】，呂布當場棄械倒戈歸降！" });
    }
  }

  enemy.atk = effEnemyAtk;
  enemy.def = effEnemyDef;

  if (enemy.troops <= 0) {
    return finalizeBattleOutcome(true, false, turnLogs);
  }

  playAttackSound();

  const activeIntent = intentBroken ? "staggered" : enemyMove;
  const isHeavy = activeIntent === "heavy";
  const intentMult =
    activeIntent === "charge" ? 0.3 :
      activeIntent === "staggered" ? 0.5 :
        activeIntent === "defend" ? 0.55 :
          activeIntent === "sneak" ? 0.95 : 1.0;

  let playerLoss = 0;
  let absorbedByDianWei = 0;

  if (actionType === "defend" && activeIntent === "defend") {
    turnLogs.push({ type: "event", text: "雙方舉盾對峙，各自整軍回氣，無人損兵！" });
  } else {
    let defenseFactor = 1.0;
    if (actionType === "defend") {
      defenseFactor = g?.name === "夏侯惇" ? 0.55 : g?.name === "于禁" ? 0.32 : 0.4;
      if (gTraits.has("endure")) defenseFactor *= 0.8;
      if (matchup === "win") defenseFactor *= 0.72;
    } else if (turnShield > 0) {
      defenseFactor = 1 - turnShield;
    }

    const fixedMult = actionType === "attack" && g?.name === "張遼" ? 1.2 : 1.0;
    const extraMult = actionType === "attack" && g?.name === "張飛" ? 1.2 : 1.0;
    const strikeAtk = isHeavy ? Math.round(effEnemyAtk * 2.0) : effEnemyAtk;
    const enemySneakPierce = activeIntent === "sneak" ? (actionType === "defend" ? 0.45 : 0.15) : 0;
    const enemyPierce = isHeavy
      ? Math.max(eProfile.armorPierce, 0.5)
      : Math.min(0.8, Math.max(eProfile.armorPierce, enemySneakPierce));
    const eTraitBonus =
      activeIntent === "attack" && eTraits.has("breaker") ? 1.2 :
        activeIntent === "sneak" && eTraits.has("raider") ? 1.22 : 1.0;
    const enemyMult = intentMult * enemyTurnWeakFactor * eRpsMult * eTraitBonus * (1 + eProfile.attackBonus + enemyLowHpBonus) * Math.max(fixedMult, extraMult);

    playerLoss = calcTroopLoss(strikeAtk, playerDef, enemyMult, defenseFactor, enemyPierce);
    if (gTraits.has("ironwall") && playerLoss > 1) {
      playerLoss -= 1;
    }

    if (g?.name === "典韋" && playerLoss > 1) {
      absorbedByDianWei = Math.ceil(playerLoss * 0.4);
      playerLoss -= absorbedByDianWei;
    }

    state.attack = Math.max(0, state.attack - playerLoss);
    turnLogs.push({
      type: "enemy",
      text:
        `敵軍「${INTENT_LABELS[activeIntent].split("（")[0]}」${eg && eProfile.attackBonus > 0 ? "（敵將技能加成！）" : ""}：我軍損兵 ${playerLoss}（剩 ${state.attack}）` +
        (absorbedByDianWei > 0 ? `（典韋護主替扛 ${absorbedByDianWei}）` : "")
    });
  }

  if (g) {
    let gDmg = Math.max(2, Math.round(playerLoss * 2 * profile.damageTakenMult) + absorbedByDianWei * 2);

    if (lore.zhouYuZhugeClash) {
      gDmg += 8;
      turnLogs.push({ type: "enemy", text: "周瑜受諸葛亮刺激，心神受創額外 -8 HP" });
    }
    if (g.name === "黃忠" && battle.turn >= 4) {
      gDmg += 6;
      turnLogs.push({ type: "enemy", text: "黃忠年邁久戰力竭，額外 -6 HP" });
    }

    g.hp -= gDmg;
    turnLogs.push({ type: "enemy", text: `${g.name} 受到 ${gDmg} 傷害（剩 ${Math.max(0, g.hp)}/${g.maxHp}）` });

    if (g.hp <= 0) {
      turnLogs.push({ type: "enemy", text: `💀 ${g.name} 浴血戰死於沙場！` });
      returnGeneralToPool(g);
      state.generals = state.generals.filter((x) => x !== g);
      state.activeGeneral = null;
    } else if (lore.guanYuBrotherClash) {
      g.loyalty = Math.max(0, g.loyalty - 8);
      turnLogs.push({ type: "enemy", text: `關羽心念義兄，忠誠驟降為 ${g.loyalty}` });
      if (g.loyalty < 40 && Math.random() < 0.45) {
        playDefectionTheme();
        turnLogs.push({ type: "enemy", text: `⚠️ 關羽「身在曹營心在漢」，當場掛印封金離去投奔劉備！` });
        returnGeneralToPool(g);
        state.generals = state.generals.filter((x) => x !== g);
        state.activeGeneral = null;
      }
    }
  }

  // Player loses immediately if troops hit 0!
  if (state.attack <= 0) {
    turnLogs.push({ type: "enemy", text: "我軍兵力耗盡，全線潰敗！" });
    return finalizeBattleOutcome(false, false, turnLogs);
  }

  battle.turn += 1;
  battle.provokedNext = triggeredProvoke;
  battle.intent = rollNextIntent(activeIntent, enemy, triggeredProvoke);
  battle.spyReport = makeSpyReport(battle.intent, buffs);
  battle.logs = turnLogs;
  return turnLogs[0].text;
}

import { state } from "../core/state.js";
import { getBarracksCap, getBarracksProduction } from "./develop.js";
import { getStrategistBuffs, returnStrategistToPool } from "./strategist.js";
import { pickEncounterGeneralTemplate, returnGeneralToPool } from "./pool.js";
import { playButtonClickSound, playDefectionTheme, playDefeatSound, playVictorySound } from "./audio.js";
import { showGameOverModal, showRecruitResultModal } from "../ui/modals.js";

function calculateEscapeChance(loyalty, escapeReduce = 0) {
  const normalized = Math.max(0, 1 - loyalty / 100);
  const base = Math.pow(normalized, 4);
  return Math.min(1, base * (1 - escapeReduce));
}

export function getGarrisonPower() {
  const benched = state.generals.filter((g) => g !== state.activeGeneral);
  const heroDef = benched.reduce((sum, g) => sum + (g.def ?? 0) + Math.round((g.atk ?? 0) * 0.45), 0);
  return {
    benched,
    totalDefense: (state.defense || 0) + heroDef
  };
}

/** Check if an enemy assault or pursuit captures a city against castle def + garrisoned generals. */
export function resolveDefenseAssault(attackerName, threatPower) {
  const { benched, totalDefense } = getGarrisonPower();
  const defendScore = totalDefense + Math.round((Math.random() * 20) - 5);
  const garrisonNote = benched.length > 0
    ? `留守武將【${benched.map((g) => g.name).join("、")}】`
    : "無人留守";

  if (defendScore >= threatPower) {
    return {
      held: true,
      text: `🛡️ 【守城成功】${garrisonNote}憑城固守（守力 ${totalDefense} vs 敵勢 ${threatPower}），成功擊退【${attackerName}】！`
    };
  }

  state.territory = Math.max(0, state.territory - 1);
  const defLoss = Math.max(1, Math.floor(state.defense * 0.1));
  state.defense = Math.max(0, state.defense - defLoss);
  return {
    held: false,
    text: `🔥 【城池失守】${garrisonNote}抵擋不住【${attackerName}】（守力 ${totalDefense} vs 敵勢 ${threatPower}），領土 -1（${state.territory}/50）、城防 -${defLoss}！`
  };
}

export function endTurn(options = {}) {
  if (state.battle) return "戰鬥進行中，請先結束本場戰鬥再結束回合！";
  if (state.pendingRaid) return "主城正遭偷襲，請先抉擇！";

  const buffs = getStrategistBuffs();
  const logs = [];

  state.turn = (state.turn || 1) + 1;
  state.attackedThisTurn = false;

  // 1. Barracks troop production (capped!)
  const lv = state.barracksLevel || 1;
  const prod = getBarracksProduction(lv);
  const cap = getBarracksCap(lv);
  const beforeTroops = state.attack || 0;
  if (beforeTroops < cap) {
    state.attack = Math.min(cap, beforeTroops + prod);
    const gained = state.attack - beforeTroops;
    logs.push(`⚔️ 兵營（Lv.${lv}）增兵 +${gained}（當前兵力 ${state.attack}/${cap}）`);
  } else {
    logs.push(`⚔️ 兵營（Lv.${lv}）已滿編（${state.attack}/${cap}），升級兵營可提升上限`);
  }

  // 2. Army food upkeep: 5 food per general AND strategist
  const upkeepCount = state.generals.length + state.strategists.length;
  const foodUpkeep = upkeepCount * 5;
  if (foodUpkeep > 0) {
    if (state.food >= foodUpkeep) {
      state.food -= foodUpkeep;
      logs.push(`🍚 軍糧消耗：-${foodUpkeep} 糧（武將 ${state.generals.length}、軍師 ${state.strategists.length}，各 5 糧）`);
    } else {
      state.food = 0;
      logs.push(`⚠️ 軍糧不足（需 ${foodUpkeep} 糧）！糧倉見底，全軍武將忠誠 -5，軍師恐生離心！`);
      state.generals.forEach((g) => {
        g.loyalty = Math.max(0, (g.loyalty ?? 0) - 5);
      });
      const leaving = [];
      for (const s of state.strategists) {
        if (Math.random() < 0.12) leaving.push(s.name);
      }
      if (leaving.length > 0) {
        playDefectionTheme();
        leaving.forEach((name) => {
          returnStrategistToPool(name);
          logs.push(`📜 【糧盡辭別】軍師「${name}」因軍糧斷絕辭官離去！`);
        });
        state.strategists = state.strategists.filter((s) => !leaving.includes(s.name));
      }
    }
  }

  // 3. Benched generals in the main city can defect if loyalty drops too low
  const defectors = [];
  for (const bg of state.generals) {
    if (bg === state.activeGeneral) continue;
    if (Math.random() < calculateEscapeChance(bg.loyalty ?? 100, buffs.escapeReduce)) {
      defectors.push(bg);
    }
  }
  if (defectors.length > 0) {
    playDefectionTheme();
    defectors.forEach((bg) => {
      state.attack = Math.floor(state.attack * 0.85);
      let extraMsg = "";
      if (typeof options.onDefectorWeapon === "function" && bg.weapon) {
        extraMsg = options.onDefectorWeapon(bg);
      }
      returnGeneralToPool(bg);
      logs.push(`⚠️ 駐城武將【${bg.name}】心生怨望（忠誠 ${bg.loyalty}），叛逃並帶走 15% 兵力！${extraMsg}`);
    });
    const defectSet = new Set(defectors);
    state.generals = state.generals.filter((x) => !defectSet.has(x));
  }

  // 4. Enemy assault on main city (wild generals only! Garrisoned generals defend!)
  const assaultChance = 0.22 * (1 - buffs.raidReduce);
  let cityLost = false;
  if (Math.random() < assaultChance) {
    const ownedNames = new Set(state.generals.map((g) => g.name));
    const raider = pickEncounterGeneralTemplate(state.territory, false, ownedNames);
    const attackerName = raider ? raider.name : "西涼奇兵";
    const threatPower = Math.round(state.territory * 3.5 + 22 + Math.random() * 18);
    const res = resolveDefenseAssault(attackerName, threatPower);
    logs.push(res.text);
    if (!res.held) {
      cityLost = true;
      playDefeatSound();
    } else {
      playVictorySound();
    }
  } else {
    playButtonClickSound();
    logs.push("🏯 本回合邊境安寧，無敵軍來犯。");
  }

  // 5. Optional callback for test-branch shop material refresh every 5 turns
  if (typeof options.onEndTurn === "function") {
    const extra = options.onEndTurn();
    if (extra) logs.push(extra);
  }

  const summary = `第 ${state.turn} 回合開始！兵力 ${state.attack}/${cap}，本回合可出征 1 次。`;
  showRecruitResultModal({
    tier: cityLost ? "item" : "normal",
    kicker: `🗓️ 第 ${state.turn - 1} 回合結算 → 第 ${state.turn} 回合`,
    title: cityLost ? "城池失守急報" : "整軍就緒",
    stats: `兵力 ${state.attack}/${cap} ｜ 糧食 ${state.food} ｜ 金幣 ${state.gold}`,
    desc: logs.join("\n")
  });

  if (state.territory <= 0) {
    showGameOverModal("💀 領土歸零，遊戲結束！");
  }

  return summary;
}

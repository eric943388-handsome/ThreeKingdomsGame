import { state } from "../core/state.js";
import { randInt } from "../core/utils.js";
import { getRandomItem } from "./items.js";
import { returnGeneralToPool } from "./pool.js";
import { handleTribute } from "./tribute.js";
import { showGameOverModal } from "../ui/modals.js";

function calculateEscapeChance(loyalty) {
  const normalized = 1 - loyalty / 100;
  return Math.pow(normalized, 4);
}

function generateEnemyStats(territory = 0) {
  let atkMin, atkMax, defMin, defMax;

  if (territory < 10) { atkMin = 25; atkMax = 45; defMin = 25; defMax = 45; }
  else if (territory < 20) { atkMin = 55; atkMax = 80; defMin = 55; defMax = 80; }
  else if (territory < 30) { atkMin = 70; atkMax = 100; defMin = 70; defMax = 100; }
  else if (territory < 40) {
    if (Math.random() < 0.5) { atkMin = 80; atkMax = 160; defMin = 20; defMax = 50; }
    else { atkMin = 20; atkMax = 50; defMin = 80; defMax = 160; }
  }
  else if (territory < 49) { atkMin = 150; atkMax = 250; defMin = 150; defMax = 250; }
  else { atkMin = 250; atkMax = 350; defMin = 250; defMax = 350; }

  return { atk: randInt(atkMin, atkMax), def: randInt(defMin, defMax) };
}

function grantGeneralExp(general, win, enemy) {
  general.level = general.level ?? 1;
  general.exp = general.exp ?? 0;
  general.expToNext = general.expToNext ?? 100;
  general.def = general.def ?? 0;

  const gainedExp = win ? Math.max(25, Math.floor((enemy.atk + enemy.def) * 0.4)) : 10;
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

function applyGeneralSkills(general, baseAtk, baseDef) {
  let atk = baseAtk;
  let def = baseDef;
  const logs = [];

  if (general.skills && general.skills.length > 0) {
    general.skills.forEach((skill) => {
      if (skill.type !== "passive") return;
      const target = skill.effect.target;
      const multiplier = skill.effect.multiply;

      if (target === "atk") {
        const before = atk;
        atk = Math.floor(atk * multiplier);
        logs.push(`${general.name}施放【${skill.name}】攻擊從 ${before} 提升為 ${atk}`);
      }

      if (target === "def") {
        const before = def;
        def = Math.floor(def * multiplier);
        logs.push(`${general.name}施放【${skill.name}】防禦從 ${before} 提升為 ${def}`);
      }
    });
  }

  return { atk, def, logs };
}

function hasSellableAssets() {
  return (
    state.hpPacks > 0 ||
    state.loyaltyPacks > 0 ||
    state.expPacks > 0 ||
    state.generals.length > 0
  );
}

export function findEnemy() {
  if (state.gold < 20) {
    if (state.currentEnemy) {
      return "金幣不足 20，無法重新偵察！請先攻打目前敵軍或出售物資。";
    }
    if (hasSellableAssets()) {
      return "金幣不足 20，無法偵察！可先出售道具或武將換取金幣。";
    }
    showGameOverModal("💀 金幣不足且無物資可變賣，無法出征，坐以待斃！");
    return "";
  }

  state.gold -= 20;
  state.currentEnemy = generateEnemyStats(state.territory);
  return "找到敵人！花費金幣 20";
}

export function attackEnemy() {
  if (!state.currentEnemy) return "請先找敵人！";
  if (state.attack <= 0 && !state.activeGeneral) {
    return "兵力為 0 且無武將出戰，請先募兵或指派武將！";
  }

  const enemy = state.currentEnemy;
  let msg = "";
  let playerAtk = state.attack;
  let playerDef = state.defense;

  if (state.activeGeneral) {
    const g = state.activeGeneral;
    playerAtk += g.atk;
    playerDef += g.def ?? 0;
    const skillApplied = applyGeneralSkills(g, playerAtk, playerDef);
    playerAtk = skillApplied.atk;
    playerDef = skillApplied.def;
    skillApplied.logs.forEach((log) => {
      msg += `\n${log}`;
    });
  }

  const win = playerAtk >= enemy.def;
  msg += win ? "\n勝利！" : "\n戰敗...";

  const fixedLoss = Math.floor(enemy.atk * 0.125);
  state.attack = Math.max(0, state.attack - fixedLoss);
  msg += `\n兵力固定消耗 ${fixedLoss}`;

  const extraLoss = Math.max(0, enemy.atk - playerDef);
  state.attack = Math.max(0, state.attack - extraLoss);
  if (extraLoss > 0) msg += `\n兵力額外損耗 ${extraLoss}（敵人攻擊高於防禦）`;

  if (state.activeGeneral) {
    const g = state.activeGeneral;
    const damage = Math.max(0, Math.floor(enemy.atk / 2) - Math.floor(playerDef / 4));
    g.hp -= damage;
    msg += `\n${g.name} 受到 ${damage} 傷害`;

    if (g.hp <= 0) {
      msg += `\n${g.name} 戰死`;
      returnGeneralToPool(g);
      state.generals = state.generals.filter((x) => x !== g);
      state.activeGeneral = null;
    } else {
      g.loyalty = Math.max(0, g.loyalty - 5);
      msg += `\n${g.name} 忠誠下降 5`;

      if (Math.random() < calculateEscapeChance(g.loyalty)) {
        msg += `\n${g.name} 忠誠低，你這昏君，叛逃!!`;
        returnGeneralToPool(g);
        state.generals = state.generals.filter((x) => x !== g);
        state.activeGeneral = null;
        state.attack = Math.floor(state.attack * 0.75);
        state.defense = Math.floor(state.defense * 0.75);
      } else {
        grantGeneralExp(g, win, enemy).forEach((log) => {
          msg += `\n${log}`;
        });
      }
    }
  }

  const rate = win ? 0.5 : 0.3;
  if (Math.random() < rate) {
    const dropMsg = getRandomItem();
    if (dropMsg) msg += `\n獲得 ${dropMsg}`;
  }

  state.gold += win ? 150 : 0;
  state.territory += win ? 1 : -1;

  const tributeMsg = handleTribute();
  if (tributeMsg) {
    msg += "\n" + tributeMsg;
    showGameOverModal(tributeMsg, false);
  }

  if (state.territory <= 0) showGameOverModal("💀 領土歸零，遊戲結束！");
  else if (state.territory >= 50) showGameOverModal("👑 你統一天下了！");

  state.currentEnemy = null;
  return msg;
}

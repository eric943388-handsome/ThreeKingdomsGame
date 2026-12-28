import { state } from "../core/state.js";
import { saveGame } from "../core/save.js";
import {
  MAX_BARRACKS_LEVEL,
  MAX_SCOUT_LEVEL,
  getBarracksCap,
  getBarracksGoldCost,
  getBarracksProduction,
  getDevelopAtkCost,
  getDevelopDefCost,
  getScoutChancePct,
  getScoutUpgradeCost
} from "../systems/develop.js";
import { getUpgradeCost } from "../systems/items.js";
import { INTENT_LABELS, getAvailableTactics, getEnemyCombatSnapshot, getTotalIntelChancePct } from "../systems/war.js";
import { evaluateEncounterLore } from "../systems/lore.js";
import { getStrategistBuffs } from "../systems/strategist.js";
import { getTacticById } from "../data/tactics.js";
import { setBgmMode } from "../systems/audio.js";
import { getEnemyAiProfile, getGeneralTraits } from "../data/traits.js";

const ACTION_HINTS = {
  hp: "點武將使用：1 個補包回滿血量（軍師不可使用）",
  loyalty: "點武將使用：每個封侯令 +20 忠誠（軍師不可使用）",
  exp: "點武將升級：每次攻+10 血+10（需求見卡片標示）"
};

const QUALITY_LABEL = {
  black: "普通",
  purple: "紫",
  gold: "金"
};

const FACTION_LABEL = {
  wei: "魏",
  shu: "蜀",
  wu: "吳",
  qun: "群"
};

export function showPage(id) {
  document.querySelectorAll(".page").forEach((page) => {
    page.style.display = "none";
  });
  const target = document.getElementById(id);
  if (target) target.style.display = "block";
}

export function showProfileTab(tabName = "generals") {
  const generalsSec = document.getElementById("generalsSection");
  const strategistsSec = document.getElementById("strategistsSection");
  const inventorySec = document.getElementById("inventorySection");
  if (generalsSec) generalsSec.hidden = tabName !== "generals";
  if (strategistsSec) strategistsSec.hidden = tabName !== "strategists";
  if (inventorySec) inventorySec.hidden = tabName !== "inventory";

  document.querySelectorAll(".subtab-btn").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.subtab === tabName);
  });
}

export function updateUI(msg) {
  const cap = getBarracksCap(state.barracksLevel || 1);
  const resources = [
    ["金", state.gold],
    ["糧", state.food],
    ["石", state.stone],
    ["兵", `${state.attack}/${cap}`],
    ["防", state.defense],
    ["將", state.generals.length]
  ];

  document.getElementById("stats").innerHTML = resources
    .map(([label, value]) => `<div class="res"><span>${label}</span><b>${value}</b></div>`)
    .join("");

  const fill = document.getElementById("territoryFill");
  const territoryText = document.getElementById("territoryText");
  const turnLabel = document.getElementById("turnLabel");
  const endTurnBtn = document.getElementById("btnEndTurn");
  const ratio = Math.max(0, Math.min(1, state.territory / 50));
  if (fill) fill.style.width = `${ratio * 100}%`;
  if (territoryText) territoryText.textContent = `${state.territory} / 50`;
  if (turnLabel) {
    turnLabel.textContent = `第 ${state.turn || 1} 回合 · ${state.attackedThisTurn ? "已出征" : "可出征"}`;
  }
  if (endTurnBtn) {
    endTurnBtn.disabled = Boolean(state.battle || state.pendingRaid);
  }

  const avatarHint = document.getElementById("avatarActiveHint");
  if (avatarHint) {
    avatarHint.textContent = state.activeGeneral
      ? `${state.activeGeneral.name} 出戰 · 軍師${state.strategists.length}`
      : `將 ${state.generals.length} · 軍師 ${state.strategists.length}`;
  }

  const warBadge = document.getElementById("warEnemyBadge");
  if (warBadge) {
    warBadge.hidden = !state.currentEnemy && !state.battle;
    warBadge.textContent = state.battle ? "戰" : "敵";
  }

  const eliteCountEl = document.getElementById("eliteScrollCount");
  if (eliteCountEl) eliteCountEl.textContent = `高級武將卷 ${state.eliteScrolls}`;

  const profileEliteEl = document.getElementById("profileEliteScrollCount");
  if (profileEliteEl) profileEliteEl.textContent = state.eliteScrolls;

  const ancientScrollEl = document.getElementById("ancientScrollCount");
  const readAncientBtn = document.getElementById("btnReadAncientScroll");
  if (ancientScrollEl) ancientScrollEl.textContent = state.ancientScrolls;
  if (readAncientBtn) readAncientBtn.disabled = state.ancientScrolls <= 0;

  document.getElementById("hpCount").textContent = state.hpPacks;
  document.getElementById("loyaltyCount").textContent = state.loyaltyPacks;
  document.getElementById("expCount").textContent = state.expPacks;

  const itemSelect = document.getElementById("itemSelect");
  const itemCount = document.getElementById("itemCount");
  if (itemSelect && document.activeElement !== itemSelect) itemSelect.value = state.selectedItem;
  if (itemCount && document.activeElement !== itemCount) itemCount.value = state.selectedCount;

  const atkBtn = document.getElementById("btnDevelopAtk");
  const atkCostEl = document.querySelector("#btnDevelopAtk small");
  const defCostEl = document.querySelector("#btnDevelopDef small");
  const scoutBtn = document.getElementById("btnDevelopScout");
  const scoutCostEl = document.querySelector("#btnDevelopScout small");
  if (atkBtn && atkCostEl) {
    const bLv = state.barracksLevel || 1;
    if (bLv >= MAX_BARRACKS_LEVEL) {
      atkBtn.disabled = true;
      atkCostEl.textContent = `已滿級｜產 +${getBarracksProduction(bLv)}/回合・上限 ${getBarracksCap(bLv)}`;
    } else {
      atkBtn.disabled = false;
      atkCostEl.textContent = `Lv.${bLv}（產+${getBarracksProduction(bLv)}→+${getBarracksProduction(bLv + 1)}｜上限${getBarracksCap(bLv + 1)}）· ${getDevelopAtkCost(bLv)} 糧 + ${getBarracksGoldCost(bLv)} 金`;
    }
  }
  if (defCostEl) defCostEl.textContent = `消耗 ${getDevelopDefCost()} 石頭，國防 +5`;
  if (scoutBtn && scoutCostEl) {
    const lv = state.scoutLevel || 0;
    const curPct = getScoutChancePct(lv);
    if (lv >= MAX_SCOUT_LEVEL) {
      scoutBtn.disabled = true;
      scoutCostEl.textContent = `已滿級｜基礎情報率 ${curPct}%`;
    } else {
      scoutBtn.disabled = false;
      scoutCostEl.textContent = `Lv.${lv}（${curPct}% → ${getScoutChancePct(lv + 1)}%）· ${getScoutUpgradeCost(lv)} 金`;
    }
  }

  const availableTactics = getAvailableTactics();
  const tacticBtn = document.getElementById("btnTactic");
  const tacticCostEl = document.querySelector("#btnTactic small");
  if (tacticBtn) tacticBtn.disabled = availableTactics.length === 0;
  if (tacticCostEl) {
    tacticCostEl.textContent = availableTactics.length > 0
      ? `可用 ${availableTactics.length} 項計策（點擊選擇）`
      : "尚無計策（需對應軍師或古老兵書）";
  }

  if (state.pendingRaid) setBgmMode("raid");
  else if (state.battle?.isAmbush) setBgmMode("ambush");
  else if (state.battle) setBgmMode("battle");
  else setBgmMode("peace");

  const actionHintEl = document.getElementById("actionHint");
  if (actionHintEl) {
    actionHintEl.textContent = ACTION_HINTS[state.selectedItem] || "點武將使用";
  }

  const isAmbush = Boolean(state.battle?.isAmbush);
  const warBackBtn = document.querySelector("#warPage .btn-back-scene");
  const retreatBtn = document.getElementById("btnRetreat");
  const profileBtn = document.getElementById("btnProfile");
  if (warBackBtn) warBackBtn.disabled = isAmbush;
  if (retreatBtn) retreatBtn.disabled = isAmbush;
  if (profileBtn) profileBtn.disabled = isAmbush;

  document.getElementById("actionBar").style.display = state.actionMode ? "block" : "none";
  document.body.classList.toggle("action-mode-active", state.actionMode);

  if (typeof msg === "string" && msg.length > 0) {
    document.getElementById("log").textContent = msg;
  }

  renderGenerals();
  renderStrategists();
  renderLearnedTactics();
  renderEnemy();
  renderBattle();
  renderActiveHeroWarPanel();
  renderRaidModal();
  saveGame();
}

function renderLearnedTactics() {
  const box = document.getElementById("learnedTacticsBox");
  if (!box) return;
  const learned = (state.learnedTactics || []).map(getTacticById).filter(Boolean);
  if (learned.length === 0) {
    box.textContent = "已習得兵書計策：尚無（透過抽卡或戰場掉落「古老兵書」研讀習得）";
    return;
  }
  box.innerHTML = `<b>已永久習得兵書計策：</b>${learned.map((t) => `【${t.name}】`).join("、")}`;
}

export function openTacticModal() {
  const modal = document.getElementById("tacticModal");
  const list = document.getElementById("tacticModalList");
  if (!modal || !list) return;

  const available = getAvailableTactics();
  if (available.length === 0) return;

  list.innerHTML = available
    .map((t) => {
      const canAfford = state.food >= t.effFoodCost && state.gold >= t.effGoldCost;
      const costText = [
        t.effFoodCost > 0 ? `${t.effFoodCost} 糧食` : null,
        t.effGoldCost > 0 ? `${t.effGoldCost} 金幣` : null
      ].filter(Boolean).join(" + ") || "無消耗";
      const sourceText = t.source === "strategist" ? `軍師：${t.strategistName}` : "兵書永久";

      return `
        <button class="tactic-choice-btn" data-tactic-id="${t.id}" type="button" ${canAfford ? "" : "disabled"}>
          <div class="tactic-choice-head">
            <strong>${t.name}</strong>
            <span class="tactic-source">${sourceText}</span>
          </div>
          <small>${t.desc}</small>
          <span class="tactic-cost">消耗：${costText}${canAfford ? "" : "（資源不足）"}</span>
        </button>
      `;
    })
    .join("");

  modal.style.display = "flex";
  modal.onclick = (event) => {
    if (event.target === modal) modal.style.display = "none";
  };
  document.getElementById("closeTacticModal").onclick = () => {
    modal.style.display = "none";
  };
}

function renderRaidModal() {
  const modal = document.getElementById("raidModal");
  const msgEl = document.getElementById("raidMessage");
  if (!modal || !msgEl) return;

  if (!state.pendingRaid) {
    modal.style.display = "none";
    return;
  }

  const r = state.pendingRaid;
  msgEl.textContent =
    `敵將【${r.raiderName}】趁我軍出征偷襲主城！\n` +
    `• 回防主城：取消進攻，承受兵力 -${Math.round(r.troopLossPct * 100)}%\n` +
    `• 繼續攻打：若偷家成功，主城防禦 -${Math.round(r.defLossPct * 100)}%`;
  modal.style.display = "flex";
}

function renderStrategists() {
  const summaryEl = document.getElementById("strategistBuffSummary");
  const listEl = document.getElementById("strategistsList");
  if (!summaryEl || !listEl) return;

  if (state.strategists.length === 0) {
    summaryEl.textContent = "目前尚無軍師。只有前往右街「群英茶樓」進行高級招募才會聘得軍師！";
    listEl.innerHTML = "";
    return;
  }

  const b = getStrategistBuffs();
  const chips = [
    b.defMult > 0 ? `防禦 +${Math.round(b.defMult * 100)}%` : null,
    b.attackBonus > 0 ? `猛攻 +${Math.round(b.attackBonus * 100)}%` : null,
    b.sneakBonus > 0 ? `偷襲 +${Math.round(b.sneakBonus * 100)}%` : null,
    b.spyIntel > 0 ? `反間（情報率 +30%）` : null,
    b.tacticBonus > 0 ? `火計 +${Math.round(b.tacticBonus * 100)}%` : null,
    b.tacticFoodSave > 0 ? `火計省糧 -${b.tacticFoodSave}` : null,
    b.goldBonus > 0 ? `金幣 +${Math.round(b.goldBonus * 100)}%` : null,
    b.dropBonus > 0 ? `掉寶 +${Math.round(b.dropBonus * 100)}%` : null,
    b.captureBonus > 0 ? `收服率 +${Math.round(b.captureBonus * 100)}%` : null,
    b.ambushReduce > 0 ? `埋伏率 -${Math.round(b.ambushReduce * 100)}%` : null,
    b.raidReduce > 0 ? `偷家率 -${Math.round(b.raidReduce * 100)}%` : null,
    b.escapeReduce > 0 ? `叛逃率 -${Math.round(b.escapeReduce * 100)}%` : null
  ].filter(Boolean);

  summaryEl.textContent = `目前自動生效被動總加成（${state.strategists.length} 位軍師）：${chips.join(" · ") || "無"}`;

  listEl.innerHTML = state.strategists
    .map((s, idx) => `
      <article class="strategist-card" data-strategist-index="${idx}" role="button" tabindex="0">
        <div class="card-top">
          <span class="faction-mark">${FACTION_LABEL[s.faction] || "群"}</span>
          <span class="strategist-role">${s.role}</span>
        </div>
        <strong>${s.name}</strong>
        <p class="strategist-effect">${s.effectDesc}</p>
        <div class="strategist-card-footer">
          <p class="strategist-hint">點擊查看軍師列傳</p>
          <button class="btn-sell-strategist" data-strategist-sell="${idx}" type="button">出售 +200金</button>
        </div>
      </article>
    `)
    .join("");
}

let lastAnimatedResultId = null;
let lastAnimatedTurn = null;

function formatLogEntries(entries) {
  if (!entries || entries.length === 0) return "";
  return `<div class="battle-log-list">${entries
    .map((item) => {
      const entry = typeof item === "string" ? { type: "event", text: item } : item;
      return `<div class="log-entry log-${entry.type || "event"}">${entry.text}</div>`;
    })
    .join("")}</div>`;
}

function triggerWarEffect(className) {
  const scene = document.querySelector(".interior-scene-war");
  if (!scene) return;
  scene.classList.remove("fx-victory", "fx-defeat", "fx-hit");
  void scene.offsetWidth;
  scene.classList.add(className);
}

function renderEnemy() {
  const preEl = document.getElementById("warPreBattle");
  const battleEl = document.getElementById("warBattleControls");
  if (preEl) preEl.hidden = Boolean(state.battle);
  if (battleEl) battleEl.hidden = !state.battle;

  const enemyEl = document.getElementById("enemy");
  if (!enemyEl) return;

  if (!state.currentEnemy) {
    if (!state.battle && state.lastBattleResult) {
      const r = state.lastBattleResult;
      const titleMap = {
        win: "🏆 大獲全勝",
        defeat: "💀 戰敗退回",
        retreat: "🏳️ 鳴金撤退"
      };

      if (lastAnimatedResultId !== r.id) {
        lastAnimatedResultId = r.id;
        lastAnimatedTurn = null;
        triggerWarEffect(r.outcome === "win" ? "fx-victory" : "fx-defeat");
      }

      const badgesHtml = r.summaryBadges?.length
        ? `<div class="result-badges">${r.summaryBadges.map((b) => `<span class="result-badge">${b}</span>`).join("")}</div>`
        : "";

      enemyEl.innerHTML = `
        <div class="result-card result-${r.outcome}">
          <div class="battle-head-row">
            <p class="enemy-kicker">戰後結算 ・ ${r.enemyTitle}</p>
            <span class="level-mark">點擊「偵察敵軍」進行下一戰</span>
          </div>
          <strong>${titleMap[r.outcome] || "戰鬥結束"}</strong>
          ${badgesHtml}
          ${formatLogEntries(r.logs)}
        </div>
      `;
      return;
    }

    enemyEl.innerHTML = `
      <p class="enemy-kicker">軍情</p>
      <strong>目前沒有敵人</strong>
      <span>先偵察，看清對方是否有敵將鎮守再決定是否開戰。</span>
    `;
    return;
  }

  const e = state.currentEnemy;
  const snap = getEnemyCombatSnapshot(e, 1);
  const aiProfile = e.generalName ? getEnemyAiProfile(e.generalName) : null;
  const lore = evaluateEncounterLore(state.activeGeneral, e);
  const factionBadge = e.faction ? `<span class="faction-mark">${FACTION_LABEL[e.faction] || "群"}</span>` : "";
  const levelBadge = e.generalLevel ? `<span class="level-mark">Lv.${e.generalLevel} 有機會收服</span>` : "";
  const styleBadge = aiProfile ? `<span class="ai-style-pill">${aiProfile.label}</span>` : "";
  const skillHtml = snap.general?.skills?.length
    ? `<div class="lore-tag-list">${snap.general.skills.map((s) => `<div class="lore-tag enemy-skill-tag">敵將技能【${s.name}】：${s.desc}</div>`).join("")}</div>`
    : "";
  const loreHtml = lore.tags.length > 0
    ? `<div class="lore-tag-list">${lore.tags.map((t) => `<div class="lore-tag">${t}</div>`).join("")}</div>`
    : "";

  enemyEl.innerHTML = `
    <div class="battle-head-row">
      <p class="enemy-kicker">${e.isBoss ? "守關強敵" : e.generalName ? "名將鎮守" : "敵軍偵察"}</p>
      <div>${factionBadge} ${levelBadge} ${styleBadge}</div>
    </div>
    <strong>${e.title}</strong>
    <div class="enemy-stats">
      <span>兵力 <b>${snap.troops}</b></span>
      <span>總戰力 <b>${snap.totalAtk}</b></span>
      <span>防禦 <b>${snap.totalDef}</b></span>
    </div>
    ${skillHtml}
    ${loreHtml}
  `;
}

function renderBattle() {
  const box = document.getElementById("battleStatusBox");
  if (!box || !state.battle) return;

  const b = state.battle;
  if (lastAnimatedTurn !== b.turn) {
    if (lastAnimatedTurn !== null && b.turn > lastAnimatedTurn) {
      triggerWarEffect("fx-hit");
    }
    lastAnimatedTurn = b.turn;
  }

  const e = b.enemy;
  const snap = getEnemyCombatSnapshot(e, b.turn);
  const playerMaxTroops = Math.max(1, b.startPlayerTroops ?? state.attack, state.attack);
  const playerPct = Math.max(0, Math.min(100, Math.round((state.attack / playerMaxTroops) * 100)));
  const enemyPct = Math.max(0, Math.min(100, Math.round((snap.troops / Math.max(1, snap.maxTroops)) * 100)));
  const g = state.activeGeneral;
  const playerPower = state.attack + (g ? g.atk : 0);
  const playerDefDisplay = state.defense + (g ? (g.def ?? 0) : 0);

  const factionBadge = e.faction ? `<span class="faction-mark">${FACTION_LABEL[e.faction] || "群"}</span>` : "";
  const levelBadge = e.generalLevel ? `<span class="level-mark">Lv.${e.generalLevel}</span>` : "";
  const skillTag = snap.general?.skills?.[0]
    ? `<span class="enemy-skill-pill" title="${snap.general.skills[0].desc}">技：${snap.general.skills[0].name}</span>`
    : "";
  const lore = evaluateEncounterLore(g, e);
  const loreHtml = lore.tags.length > 0
    ? `<div class="lore-tag-list">${lore.tags.map((t) => `<div class="lore-tag">${t}</div>`).join("")}</div>`
    : "";

  box.innerHTML = `
    <div class="battle-head-row">
      <p class="enemy-kicker">第 ${b.turn} 回合 ・ 戰意 ${b.morale}/100</p>
      <div>${factionBadge} ${levelBadge} ${skillTag}</div>
    </div>
    <strong>${e.title}</strong>
    ${b.isAmbush ? `<div class="ambush-banner">⚠️ 遭逢埋伏：退路已斷，無法撤退或返回大街！</div>` : ""}
    <div class="dual-troop-bars">
      <div class="stat-meter troop-meter-player">
        <div class="stat-meter-top">
          <span>我方兵力（戰力 ${playerPower} / 防 ${playerDefDisplay}）</span>
          <b>${state.attack} / ${playerMaxTroops}</b>
        </div>
        <div class="stat-meter-track">
          <div class="stat-meter-fill-player" style="width:${playerPct}%"></div>
        </div>
      </div>
      <div class="stat-meter troop-meter-enemy">
        <div class="stat-meter-top">
          <span>敵方兵力（戰力 ${snap.totalAtk} / 防 ${snap.totalDef}）</span>
          <b>${snap.troops} / ${snap.maxTroops}</b>
        </div>
        <div class="stat-meter-track">
          <div class="stat-meter-fill-hp" style="width:${enemyPct}%"></div>
        </div>
      </div>
    </div>
    <div class="battle-intent-box ${b.spyReport ? "spy-report-box" : "intent-hidden-box"}">${
      b.spyReport
        ? `🕵️ <b>${b.spyReport}</b>`
        : `敵軍動向：<b>不明</b>（當前情報率 ${getTotalIntelChancePct()}%，可於將軍府升級斥候營）`
    }${b.provokedNext ? ` <span class="provoke-pill">已受挑釁</span>` : ""}</div>
    ${loreHtml}
    ${formatLogEntries(b.logs)}
  `;
}

function renderActiveHeroWarPanel() {
  const panel = document.getElementById("activeHeroWarPanel");
  if (!panel) return;

  const g = state.activeGeneral;
  const inBattle = Boolean(state.battle);

  if (!g) {
    panel.className = "hero-war-panel";
    panel.innerHTML = `
      <div class="hero-war-empty">
        <span>${inBattle ? "目前無武將壓陣，僅靠主公兵力苦戰中。" : "目前尚未指派武將出戰，僅以主公兵力出征。"}</span>
        ${inBattle ? "" : `<button class="btn-assign-hero" data-open-generals type="button">前往帳下指派武將</button>`}
      </div>
    `;
    return;
  }

  const quality = g.quality || "black";
  const hpPct = Math.max(0, Math.min(100, Math.round(((g.hp ?? 0) / Math.max(1, g.maxHp ?? 1)) * 100)));
  const loyaltyPct = Math.max(0, Math.min(100, g.loyalty ?? 0));
  const canHeal = state.hpPacks > 0 && g.hp < g.maxHp;
  const canBoostLoyalty = state.loyaltyPacks > 0 && g.loyalty < 100;

  panel.className = `hero-war-panel ${quality}`;
  panel.innerHTML = `
    <div class="hero-war-layout">
      <div>
        <div class="hero-war-head">
          <span class="faction-mark">${FACTION_LABEL[g.faction] || "群"}</span>
          <span class="quality-mark">${QUALITY_LABEL[quality] || "普通"}</span>
          <span class="level-mark">Lv.${g.level ?? 1}</span>
          <strong>${g.name}</strong>
          <span class="level-mark">攻 ${g.atk} / 防 ${g.def ?? 0}</span>
        </div>
        <div class="hero-war-bars">
          <div class="stat-meter">
            <div class="stat-meter-top">
              <span>血量</span>
              <b>${g.hp}/${g.maxHp}</b>
            </div>
            <div class="stat-meter-track">
              <div class="stat-meter-fill-hp" style="width:${hpPct}%"></div>
            </div>
          </div>
          <div class="stat-meter">
            <div class="stat-meter-top">
              <span>忠誠</span>
              <b>${g.loyalty}/100</b>
            </div>
            <div class="stat-meter-track">
              <div class="stat-meter-fill-loyalty" style="width:${loyaltyPct}%"></div>
            </div>
          </div>
        </div>
      </div>
      <div class="hero-war-actions">
        <button class="btn-quick-item" data-war-item="hp" type="button" ${canHeal ? "" : "disabled"}>
          補包回滿 (${state.hpPacks})
        </button>
        <button class="btn-quick-item btn-quick-loyalty" data-war-item="loyalty" type="button" ${canBoostLoyalty ? "" : "disabled"}>
          封侯令 +20忠 (${state.loyaltyPacks})
        </button>
        ${inBattle ? "" : `<button class="btn-assign-hero" data-open-generals type="button">更換武將</button>`}
      </div>
    </div>
  `;
}

function renderGenerals() {
  const generalsList = document.getElementById("generalsList");
  generalsList.innerHTML = "";

  if (state.generals.length === 0) {
    generalsList.innerHTML = `<p class="empty-roster">帳下尚無武將。去右街群英茶樓招募，或從戰場擊敗敵將收服！</p>`;
    return;
  }

  state.generals.forEach((g, index) => {
    const quality = g.quality || "black";
    const isActive = state.activeGeneral === g;
    const card = document.createElement("article");
    card.className = `general-card ${quality}${isActive ? " is-active" : ""}`;
    card.innerHTML = `
      <div class="card-top">
        <span class="faction-mark">${FACTION_LABEL[g.faction] || "群"}</span>
        <span class="quality-mark">${QUALITY_LABEL[quality] || "普通"}</span>
        <span class="level-mark">Lv.${g.level ?? 1}</span>
        ${isActive ? `<span class="active-mark">出戰</span>` : ""}
      </div>
      <strong class="name">${g.name}</strong>
      <div class="card-stats">
        <span>攻 ${g.atk}</span>
        <span>防 ${g.def ?? 0}</span>
        <span>血 ${g.hp}/${g.maxHp}</span>
        <span>忠 ${g.loyalty}</span>
      </div>
      ${getGeneralTraits(g).length ? `<div class="trait-chips">${getGeneralTraits(g).map((t) => `<span class="trait-chip" title="${t.desc}">${t.name}</span>`).join("")}</div>` : ""}
      ${g.flawDesc ? `<p class="card-flaw">弱點：${g.flawDesc}</p>` : ""}
      <p class="card-upgrade">升階 ${g.upgrades?.times || 0} 次 · 下次需 ${getUpgradeCost(g)} 經驗禮包</p>
      <div class="card-actions">
        <button class="btn-active" data-index="${index}">${isActive ? "取消出戰" : "出戰"}</button>
        <button class="btn-sell" data-index="${index}">出售</button>
      </div>
    `;
    generalsList.appendChild(card);
  });
}

import { state } from "../core/state.js";
import { saveGame } from "../core/save.js";
import { getDevelopAtkCost, getDevelopDefCost } from "../systems/develop.js";
import { getUpgradeCost } from "../systems/items.js";

const ACTION_HINTS = {
  hp: "點武將使用：1 個補包回滿血量",
  loyalty: "點武將使用：每個封侯令 +10 忠誠",
  exp: "點武將升級：每次攻+10 血+10（需求見卡片標示）"
};

const QUALITY_LABEL = {
  black: "普通",
  purple: "紫",
  gold: "金"
};

export function showPage(id) {
  document.querySelectorAll(".page").forEach((page) => {
    page.style.display = "none";
  });
  const target = document.getElementById(id);
  if (target) target.style.display = "block";
}

export function showProfileTab(tabName = "generals") {
  const showInventory = tabName === "inventory";
  const generalsSec = document.getElementById("generalsSection");
  const inventorySec = document.getElementById("inventorySection");
  if (generalsSec) generalsSec.hidden = showInventory;
  if (inventorySec) inventorySec.hidden = !showInventory;

  document.querySelectorAll(".subtab-btn").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.subtab === tabName);
  });
}

export function updateUI(msg) {
  const resources = [
    ["金", state.gold],
    ["糧", state.food],
    ["石", state.stone],
    ["兵", state.attack],
    ["防", state.defense],
    ["將", state.generals.length]
  ];

  document.getElementById("stats").innerHTML = resources
    .map(([label, value]) => `<div class="res"><span>${label}</span><b>${value}</b></div>`)
    .join("");

  const fill = document.getElementById("territoryFill");
  const territoryText = document.getElementById("territoryText");
  const ratio = Math.max(0, Math.min(1, state.territory / 50));
  if (fill) fill.style.width = `${ratio * 100}%`;
  if (territoryText) territoryText.textContent = `${state.territory} / 50`;

  const avatarHint = document.getElementById("avatarActiveHint");
  if (avatarHint) {
    avatarHint.textContent = state.activeGeneral
      ? `${state.activeGeneral.name} 出戰中`
      : `武將 ${state.generals.length} 位`;
  }

  const warBadge = document.getElementById("warEnemyBadge");
  if (warBadge) warBadge.hidden = !state.currentEnemy;

  const eliteCountEl = document.getElementById("eliteScrollCount");
  if (eliteCountEl) eliteCountEl.textContent = `高級武將卷 ${state.eliteScrolls}`;

  const profileEliteEl = document.getElementById("profileEliteScrollCount");
  if (profileEliteEl) profileEliteEl.textContent = state.eliteScrolls;

  document.getElementById("hpCount").textContent = state.hpPacks;
  document.getElementById("loyaltyCount").textContent = state.loyaltyPacks;
  document.getElementById("expCount").textContent = state.expPacks;

  const itemSelect = document.getElementById("itemSelect");
  const itemCount = document.getElementById("itemCount");
  if (itemSelect && document.activeElement !== itemSelect) itemSelect.value = state.selectedItem;
  if (itemCount && document.activeElement !== itemCount) itemCount.value = state.selectedCount;

  const atkCostEl = document.querySelector("#btnDevelopAtk small");
  const defCostEl = document.querySelector("#btnDevelopDef small");
  if (atkCostEl) atkCostEl.textContent = `消耗 ${getDevelopAtkCost()} 糧食，兵力 +5`;
  if (defCostEl) defCostEl.textContent = `消耗 ${getDevelopDefCost()} 石頭，國防 +5`;

  const actionHintEl = document.getElementById("actionHint");
  if (actionHintEl) {
    actionHintEl.textContent = ACTION_HINTS[state.selectedItem] || "點武將使用";
  }

  document.getElementById("actionBar").style.display = state.actionMode ? "block" : "none";
  document.body.classList.toggle("action-mode-active", state.actionMode);

  if (typeof msg === "string" && msg.length > 0) {
    document.getElementById("log").textContent = msg;
  }

  renderGenerals();
  renderEnemy();
  renderActiveHeroWarPanel();
  saveGame();
}

function renderEnemy() {
  const enemyEl = document.getElementById("enemy");
  if (!enemyEl) return;

  if (!state.currentEnemy) {
    enemyEl.innerHTML = `
      <p class="enemy-kicker">軍情</p>
      <strong>目前沒有敵人</strong>
      <span>先偵察，再決定是否出兵。</span>
    `;
    return;
  }

  enemyEl.innerHTML = `
    <p class="enemy-kicker">敵軍</p>
    <strong>來犯之師</strong>
    <div class="enemy-stats">
      <span>攻擊 <b>${state.currentEnemy.atk}</b></span>
      <span>防禦 <b>${state.currentEnemy.def}</b></span>
    </div>
  `;
}

function renderActiveHeroWarPanel() {
  const panel = document.getElementById("activeHeroWarPanel");
  if (!panel) return;

  const g = state.activeGeneral;
  if (!g) {
    panel.className = "hero-war-panel";
    panel.innerHTML = `
      <div class="hero-war-empty">
        <span>目前尚未指派武將出戰，僅以主公兵力出征。</span>
        <button class="btn-assign-hero" data-open-generals type="button">前往帳下指派武將</button>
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
          封侯令 +10忠 (${state.loyaltyPacks})
        </button>
        <button class="btn-assign-hero" data-open-generals type="button">更換武將</button>
      </div>
    </div>
  `;
}

function renderGenerals() {
  const generalsList = document.getElementById("generalsList");
  generalsList.innerHTML = "";

  if (state.generals.length === 0) {
    generalsList.innerHTML = `<p class="empty-roster">帳下尚無武將。去右街群英茶樓招募，或先把城池打下來。</p>`;
    return;
  }

  state.generals.forEach((g, index) => {
    const quality = g.quality || "black";
    const isActive = state.activeGeneral === g;
    const card = document.createElement("article");
    card.className = `general-card ${quality}${isActive ? " is-active" : ""}`;
    card.innerHTML = `
      <div class="card-top">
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
      <p class="card-upgrade">升階 ${g.upgrades?.times || 0} 次 · 下次需 ${getUpgradeCost(g)} 經驗禮包</p>
      <div class="card-actions">
        <button class="btn-active" data-index="${index}">${isActive ? "取消出戰" : "出戰"}</button>
        <button class="btn-sell" data-index="${index}">出售</button>
      </div>
    `;
    generalsList.appendChild(card);
  });
}

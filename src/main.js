import { recruit } from "./systems/recruit.js";
import { findEnemy, attackEnemy } from "./systems/war.js";
import { updateUI, showPage, showProfileTab } from "./ui/render.js";
import { showIntro, showGeneralModal, exitActionMode } from "./ui/modals.js";
import { state, resetGame } from "./core/state.js";
import { itemPool, sellItem } from "./systems/items.js";
import { sellGeneral, setActiveGeneral } from "./systems/general.js";
import { buyFood, buyStone, buyHpPack, buyLoyaltyPack, buyExpPack } from "./systems/store.js";
import { developAtk, developDef } from "./systems/develop.js";
import { useEliteScroll } from "./systems/eliteRecruit.js";
import { loadGame, clearSave } from "./core/save.js";

const ITEM_NAMES = {
  hp: "補包",
  loyalty: "封侯令",
  exp: "經驗禮包"
};

document.addEventListener("DOMContentLoaded", initApp);

function initApp() {
  initNavigation();
  initActions();
  initGenerals();
  initActionBar();
  initWarHeroPanel();
  showProfileTab("generals");
  showPage("streetPage");

  document.getElementById("btnResetGame")?.addEventListener("click", () => {
    if (!confirm("確定要重啟遊戲？所有進度會消失！")) return;
    clearSave();
    resetGame();
    showProfileTab("generals");
    showPage("streetPage");
    updateUI("遊戲已重啟！");
  });

  const loaded = loadGame();
  updateUI(loaded ? "已載入存檔！" : "開始你的三國之旅！");
  if (!loaded) showIntro();
}

function initNavigation() {
  document.getElementById("app")?.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-open-page]");
    if (!trigger) return;
    if (state.actionMode) return;
    showPage(trigger.dataset.openPage);
  });

  document.getElementById("btnProfile")?.addEventListener("click", () => {
    if (state.actionMode) return;
    showPage("profilePage");
  });

  document.querySelectorAll(".subtab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (state.actionMode) return;
      showProfileTab(btn.dataset.subtab);
    });
  });
}

function bindMessage(id, action) {
  document.getElementById(id)?.addEventListener("click", () => {
    updateUI(action());
  });
}

function initActions() {
  bindMessage("btnRecruit", recruit);
  bindMessage("btnEliteRecruit", useEliteScroll);
  bindMessage("btnFind", findEnemy);
  bindMessage("btnAttack", attackEnemy);
  bindMessage("btnDevelopAtk", developAtk);
  bindMessage("btnDevelopDef", developDef);
  bindMessage("btnBuyFood", buyFood);
  bindMessage("btnBuyStone", buyStone);
  bindMessage("btnBuyHpPack", buyHpPack);
  bindMessage("btnBuyLoyaltyPack", buyLoyaltyPack);
  bindMessage("btnBuyExpPack", buyExpPack);

  document.getElementById("topItems")?.addEventListener("click", (event) => {
    const type = event.target.dataset.sell;
    if (!type) return;
    updateUI(sellItem(type));
  });
}

function initWarHeroPanel() {
  document.getElementById("activeHeroWarPanel")?.addEventListener("click", (event) => {
    const openBtn = event.target.closest("[data-open-generals]");
    if (openBtn) {
      showProfileTab("generals");
      showPage("profilePage");
      return;
    }

    const itemBtn = event.target.closest("[data-war-item]");
    if (!itemBtn || !state.activeGeneral) return;

    const type = itemBtn.dataset.warItem;
    const item = itemPool.find((entry) => entry.name === ITEM_NAMES[type]);
    const activeIndex = state.generals.indexOf(state.activeGeneral);
    if (!item || activeIndex < 0) return;

    updateUI(item.apply(activeIndex, 1));
  });
}

function initGenerals() {
  document.getElementById("generalsList").addEventListener("click", (event) => {
    const card = event.target.closest(".general-card");
    if (!card) return;

    const index = Array.from(card.parentNode.children).indexOf(card);
    if (index < 0) return;

    if (state.actionMode) {
      const item = itemPool.find((entry) => entry.name === ITEM_NAMES[state.selectedItem]);
      if (!item) return;
      exitActionMode(item.apply(index, state.selectedCount));
      return;
    }

    const btn = event.target.closest("button");
    if (btn?.classList.contains("btn-active")) {
      updateUI(setActiveGeneral(index));
      return;
    }
    if (btn?.classList.contains("btn-sell")) {
      updateUI(sellGeneral(index));
      return;
    }
    if (btn) return;

    const general = state.generals[index];
    if (!general) return;
    showGeneralModal(general);
    updateUI(`開啟武將卡: ${general.name}`);
  });
}

function initActionBar() {
  document.getElementById("itemSelect")?.addEventListener("change", (event) => {
    state.selectedItem = event.target.value;
    updateUI();
  });

  document.getElementById("itemCount")?.addEventListener("input", (event) => {
    state.selectedCount = Math.max(1, Math.floor(Number(event.target.value) || 1));
  });

  document.getElementById("btnUseItemMode")?.addEventListener("click", () => {
    if (state.generals.length === 0) {
      updateUI("帳下尚無武將，無法使用道具！");
      return;
    }
    const totalPacks = state.hpPacks + state.loyaltyPacks + state.expPacks;
    if (totalPacks <= 0) {
      updateUI("背包沒有可使用於武將的道具！");
      return;
    }
    state.actionMode = true;
    updateUI("道具模式：請點選武將使用道具");
  });

  document.getElementById("closeActionBar")?.addEventListener("click", () => {
    exitActionMode();
  });
}

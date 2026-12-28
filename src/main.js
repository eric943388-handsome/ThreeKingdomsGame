import { recruit } from "./systems/recruit.js";
import { findEnemy, startBattle, battleAction, resolveRaidChoice } from "./systems/war.js";
import { updateUI, showPage, showProfileTab, openTacticModal } from "./ui/render.js";
import { showGeneralModal, showStrategistModal, exitActionMode } from "./ui/modals.js";
import { startTutorial } from "./ui/tutorial.js";
import { state, resetGame } from "./core/state.js";
import { itemPool, sellItem, readAncientScroll } from "./systems/items.js";
import { sellGeneral, setActiveGeneral } from "./systems/general.js";
import { grantStarterGeneral } from "./systems/pool.js";
import { sellStrategist } from "./systems/strategist.js";
import { buyFood, buyStone, buyHpPack, buyLoyaltyPack, buyExpPack } from "./systems/store.js";
import { developAtk, developDef, developScout } from "./systems/develop.js";
import { endTurn } from "./systems/turn.js";
import { useEliteScroll } from "./systems/eliteRecruit.js";
import { loadGame, clearSave } from "./core/save.js";
import {
  isAudioMuted,
  isAudioUnlocked,
  playButtonClickSound,
  toggleAudioMute,
  unlockAudio
} from "./systems/audio.js";

const ITEM_NAMES = {
  hp: "補包",
  loyalty: "封侯令",
  exp: "經驗禮包"
};

document.addEventListener("DOMContentLoaded", initApp);

function initApp() {
  initAudio();
  initNavigation();
  initActions();
  initGenerals();
  initActionBar();
  initWarHeroPanel();
  showProfileTab("generals");

  const loaded = loadGame();
  if (loaded && (state.battle || state.pendingRaid)) {
    showPage("warPage");
    updateUI(state.pendingRaid ? "主城正遭偷襲，請先抉擇！" : "已接續上次未完成的戰局！");
  } else {
    let startMsg = loaded ? "已載入存檔！" : "開始你的三國之旅！";
    if (!loaded) {
      const starter = grantStarterGeneral(state);
      if (starter) {
        startMsg = `開局贈送武將【${starter.name}】（已自動設為出戰）！`;
      }
    }
    showPage("streetPage");
    updateUI(startMsg);
  }
  if (!loaded) startTutorial();
}

function updateAudioButton() {
  const btn = document.getElementById("btnAudioToggle");
  if (!btn) return;
  const muted = isAudioMuted();
  btn.textContent = muted ? "🔇 靜音" : "🔊 音樂";
  btn.classList.toggle("is-muted", muted);
}

function initAudio() {
  updateAudioButton();

  const tryUnlock = () => {
    unlockAudio();
    setTimeout(() => {
      if (isAudioUnlocked()) {
        window.removeEventListener("click", tryUnlock, true);
        window.removeEventListener("touchend", tryUnlock, true);
        window.removeEventListener("keydown", tryUnlock, true);
      }
    }, 120);
  };
  window.addEventListener("click", tryUnlock, true);
  window.addEventListener("touchend", tryUnlock, true);
  window.addEventListener("keydown", tryUnlock, true);

  document.getElementById("btnTutorial")?.addEventListener("click", () => {
    if (state.actionMode) return;
    if (state.battle?.isAmbush) {
      updateUI("遭逢埋伏中，請先完成本場戰鬥！");
      return;
    }
    startTutorial();
  });

  document.getElementById("btnAudioToggle")?.addEventListener("click", (event) => {
    event.stopPropagation();
    toggleAudioMute();
    updateAudioButton();
    playButtonClickSound();
  });

  const buyButtonIds = new Set([
    "btnBuyFood",
    "btnBuyStone",
    "btnBuyHpPack",
    "btnBuyLoyaltyPack",
    "btnBuyExpPack"
  ]);

  document.addEventListener("click", (event) => {
    const clickable = event.target.closest("button, [data-open-page]");
    if (!clickable || clickable.disabled) return;
    if (clickable.id === "btnAudioToggle" || buyButtonIds.has(clickable.id)) return;
    playButtonClickSound();
  });
}

function initNavigation() {
  document.getElementById("app")?.addEventListener("click", (event) => {
    const trigger = event.target.closest("[data-open-page]");
    if (!trigger) return;
    if (state.actionMode) return;
    if (state.battle?.isAmbush) {
      updateUI("遭逢埋伏，退路已斷！無法返回大街！");
      return;
    }
    showPage(trigger.dataset.openPage);
  });

  document.getElementById("btnProfile")?.addEventListener("click", () => {
    if (state.actionMode) return;
    if (state.battle?.isAmbush) {
      updateUI("遭逢埋伏，退路已斷！無法開啟帳下！");
      return;
    }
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
  bindMessage("btnAttack", startBattle);
  bindMessage("btnDevelopAtk", developAtk);
  bindMessage("btnDevelopDef", developDef);
  bindMessage("btnDevelopScout", developScout);
  bindMessage("btnEndTurn", endTurn);
  bindMessage("btnBuyFood", buyFood);
  bindMessage("btnBuyStone", buyStone);
  bindMessage("btnBuyHpPack", buyHpPack);
  bindMessage("btnBuyLoyaltyPack", buyLoyaltyPack);
  bindMessage("btnBuyExpPack", buyExpPack);

  document.getElementById("warBattleControls")?.addEventListener("click", (event) => {
    if (event.target.closest("[data-open-tactics]")) {
      openTacticModal();
      return;
    }
    const btn = event.target.closest("[data-battle-action]");
    if (!btn) return;
    updateUI(battleAction(btn.dataset.battleAction));
  });

  document.getElementById("tacticModalList")?.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-tactic-id]");
    if (!btn) return;
    document.getElementById("tacticModal").style.display = "none";
    updateUI(battleAction("tactic", btn.dataset.tacticId));
  });

  document.getElementById("btnReadAncientScroll")?.addEventListener("click", () => {
    updateUI(readAncientScroll());
  });

  document.getElementById("btnRaidDefend")?.addEventListener("click", () => {
    updateUI(resolveRaidChoice("defend"));
  });

  document.getElementById("btnRaidPush")?.addEventListener("click", () => {
    updateUI(resolveRaidChoice("push"));
  });

  document.getElementById("topItems")?.addEventListener("click", (event) => {
    const type = event.target.dataset.sell;
    if (!type) return;
    updateUI(sellItem(type));
  });

  document.getElementById("btnResetGame")?.addEventListener("click", () => {
    if (!confirm("確定要重啟遊戲？所有進度會消失！")) return;
    clearSave();
    resetGame();
    const starter = grantStarterGeneral(state);
    showProfileTab("generals");
    showPage("streetPage");
    updateUI(starter ? `遊戲已重啟！開局贈送武將【${starter.name}】（已自動出戰）` : "遊戲已重啟！");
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
      if (state.battle) {
        updateUI("戰鬥進行中無法更換出戰武將（請先撤退或完成本場戰鬥）");
        return;
      }
      updateUI(setActiveGeneral(index));
      return;
    }
    if (btn?.classList.contains("btn-sell")) {
      if (state.battle && state.activeGeneral === state.generals[index]) {
        updateUI("出戰中的武將無法在戰鬥中途出售！");
        return;
      }
      updateUI(sellGeneral(index));
      return;
    }
    if (btn) return;

    const general = state.generals[index];
    if (!general) return;
    showGeneralModal(general);
    updateUI(`開啟武將卡: ${general.name}`);
  });

  document.getElementById("strategistsList")?.addEventListener("click", (event) => {
    const sellBtn = event.target.closest(".btn-sell-strategist");
    if (sellBtn) {
      const sellIdx = Number(sellBtn.dataset.strategistSell);
      updateUI(sellStrategist(sellIdx));
      return;
    }
    const card = event.target.closest(".strategist-card");
    if (!card) return;
    const idx = Number(card.dataset.strategistIndex);
    const strategist = state.strategists[idx];
    if (!strategist) return;
    showStrategistModal(strategist);
    updateUI(`開啟軍師卡: ${strategist.name}`);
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

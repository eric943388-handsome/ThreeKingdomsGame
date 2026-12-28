import { state, resetGame } from "../core/state.js";
import { showPage, updateUI } from "./render.js";
import { getUpgradeCost } from "../systems/items.js";
import { getGeneralTraits } from "../data/traits.js";
import { grantStarterGeneral } from "../systems/pool.js";

let typeWriterTimer = null;
let gameOverTimer = null;

function stopTypeWriter() {
  if (typeWriterTimer !== null) {
    clearInterval(typeWriterTimer);
    typeWriterTimer = null;
  }
}

function stopGameOverTimer() {
  if (gameOverTimer !== null) {
    clearInterval(gameOverTimer);
    gameOverTimer = null;
  }
}

function typeWriter(element, text, speed = 20) {
  stopTypeWriter();
  element.textContent = "";
  let i = 0;
  typeWriterTimer = setInterval(() => {
    element.textContent += text[i];
    i += 1;
    if (i >= text.length) stopTypeWriter();
  }, speed);
}

export function showIntro() {
  stopGameOverTimer();
  const modal = document.getElementById("gameOverModal");
  const msg = document.getElementById("modalMessage");
  const btn = document.getElementById("modalBtn");
  const countdown = document.getElementById("modalCountdown");

  modal.onclick = null;
  modal.style.display = "flex";
  countdown.textContent = "";
  typeWriter(msg, `征戰軍令

1. 戰鬥採多回合戰術對決（無即時操作，隨時存檔接續）
2. 觀察敵軍意圖，靈活運用「猛攻 / 堅守 / 火計 / 撤退」
3. 沙場擊敗敵方名將可直接收服，等級符合當前城數
4. 名將各有演義宿命與缺點，善用金錢配給補包與封侯令
5. 目標：統一 50 城`, 15);

  btn.style.display = "inline-block";
  btn.textContent = "開始遊戲";
  btn.onclick = () => {
    stopTypeWriter();
    modal.style.display = "none";
  };
}

export function showGameOverModal(message, isGameOver = true) {
  stopTypeWriter();
  stopGameOverTimer();

  const modal = document.getElementById("gameOverModal");
  const modalMsg = document.getElementById("modalMessage");
  const modalCountdown = document.getElementById("modalCountdown");
  const btn = document.getElementById("modalBtn");

  modal.style.display = "flex";
  modalMsg.textContent = message;
  btn.style.display = "none";

  if (!isGameOver) {
    modalCountdown.textContent = "點擊任意處關閉";
    modal.onclick = () => {
      modal.style.display = "none";
      modal.onclick = null;
    };
    return;
  }

  modal.onclick = null;
  let countdown = 3;
  modalCountdown.textContent = `遊戲將在 ${countdown} 秒後重置`;

  gameOverTimer = setInterval(() => {
    countdown -= 1;
    modalCountdown.textContent = `遊戲將在 ${countdown} 秒後重置`;

    if (countdown < 0) {
      stopGameOverTimer();
      modal.style.display = "none";
      resetGame();
      const starter = grantStarterGeneral(state);
      showPage("streetPage");
      updateUI(starter ? `遊戲已重置！隨機獲贈起始武將【${starter.name}】（已出戰）` : "遊戲已重置，開始新的征程！");
    }
  }, 1000);
}

const FACTION_LABEL = {
  wei: "魏",
  shu: "蜀",
  wu: "吳",
  qun: "群雄"
};

export function showGeneralModal(general) {
  if (!general) return;

  const modal = document.getElementById("generalModal");
  if (!modal) return;

  const factionEl = document.getElementById("gmFaction");
  if (factionEl) {
    factionEl.textContent = `${FACTION_LABEL[general.faction] || "群雄"} · 武將列傳`;
  }
  document.getElementById("gmName").textContent = general.name;
  const levelEl = document.getElementById("gmLevel");
  if (levelEl) {
    levelEl.hidden = false;
    levelEl.textContent = `Lv.${general.level ?? 1}  EXP ${general.exp ?? 0}/${general.expToNext ?? 100}`;
  }
  const statsEl = document.getElementById("gmStats");
  if (statsEl) {
    statsEl.hidden = false;
    statsEl.textContent = `HP ${general.hp ?? 0}/${general.maxHp ?? 0}    攻 ${general.atk ?? 0}    防 ${general.def ?? 0}    忠 ${general.loyalty ?? 0}`;
  }

  const loreEl = document.getElementById("gmLore");
  if (loreEl) loreEl.textContent = general.lore || "";

  const flawEl = document.getElementById("gmFlaw");
  if (flawEl) {
    flawEl.textContent = general.flawDesc ? `弱點與宿命：${general.flawDesc}` : "";
    flawEl.hidden = !general.flawDesc;
  }

  const upgradeEl = document.getElementById("gmUpgrade");
  if (upgradeEl) {
    upgradeEl.hidden = false;
    upgradeEl.textContent = `升階次數 ${general.upgrades?.times || 0}（下次升階需 ${getUpgradeCost(general)} 個經驗禮包）`;
  }

  const skillBox = document.getElementById("gmSkills");
  const traits = getGeneralTraits(general);
  const traitHtml = traits.length
    ? `<p><b>戰鬥詞條</b><small>${traits.map((t) => `【${t.name}】${t.desc}`).join("｜")}</small></p>`
    : "";
  if (!general.skills || general.skills.length === 0) {
    skillBox.innerHTML = traitHtml || "無技能";
  } else {
    skillBox.innerHTML =
      traitHtml +
      general.skills
        .map((s) => `<p><b>${s.name}</b><small>${s.desc}</small></p>`)
        .join("");
  }

  modal.style.display = "flex";
  modal.onclick = (event) => {
    if (event.target === modal) modal.style.display = "none";
  };
  document.getElementById("closeGeneralModal").onclick = () => {
    modal.style.display = "none";
  };
}

export function showStrategistModal(strategist) {
  if (!strategist || typeof document === "undefined") return;

  const modal = document.getElementById("generalModal");
  if (!modal) return;

  const factionEl = document.getElementById("gmFaction");
  if (factionEl) {
    factionEl.textContent = `${FACTION_LABEL[strategist.faction] || "群雄"} · 軍師幕僚`;
  }
  document.getElementById("gmName").textContent = strategist.name;

  const levelEl = document.getElementById("gmLevel");
  if (levelEl) {
    levelEl.hidden = false;
    levelEl.textContent = `職司：${strategist.role || "幕僚"}（坐鎮帳下・自動生效）`;
  }
  const statsEl = document.getElementById("gmStats");
  if (statsEl) {
    statsEl.hidden = true;
    statsEl.textContent = "";
  }

  const loreEl = document.getElementById("gmLore");
  if (loreEl) loreEl.textContent = strategist.lore || "";

  const skillBox = document.getElementById("gmSkills");
  if (skillBox) {
    skillBox.innerHTML = `<p><b>全軍被動增益</b><small>${strategist.effectDesc || "無"}</small></p>`;
  }

  // Intentionally hide defection trigger conditions so players discover them organically!
  const flawEl = document.getElementById("gmFlaw");
  if (flawEl) {
    flawEl.textContent = "";
    flawEl.hidden = true;
  }
  const upgradeEl = document.getElementById("gmUpgrade");
  if (upgradeEl) {
    upgradeEl.textContent = "軍師不可使用補包、封侯令或經驗禮包";
    upgradeEl.hidden = false;
  }

  modal.style.display = "flex";
  modal.onclick = (event) => {
    if (event.target === modal) modal.style.display = "none";
  };
  document.getElementById("closeGeneralModal").onclick = () => {
    modal.style.display = "none";
  };
}

export function showRecruitResultModal({ tier = "item", kicker = "招賢捷報", title = "", stats = "", desc = "" }) {
  if (typeof document === "undefined") return;
  const modal = document.getElementById("recruitModal");
  const box = document.getElementById("recruitModalBox");
  const kickerEl = document.getElementById("rmKicker");
  const titleEl = document.getElementById("rmTitle");
  const statsEl = document.getElementById("rmStats");
  const descEl = document.getElementById("rmDesc");
  const closeBtn = document.getElementById("closeRecruitModal");
  if (!modal || !box || !titleEl) return;

  box.classList.remove("is-item", "is-normal", "is-elite", "is-strategist");
  box.classList.add(`is-${tier}`);

  if (kickerEl) kickerEl.textContent = kicker;
  titleEl.textContent = title;
  if (statsEl) {
    statsEl.textContent = stats;
    statsEl.hidden = !stats;
  }
  if (descEl) {
    descEl.textContent = desc;
    descEl.hidden = !desc;
  }
  if (closeBtn) {
    closeBtn.textContent = tier === "item" ? "收下物資" : tier === "strategist" ? "請入幕府" : "收入帳下";
  }

  modal.style.display = "flex";
  const close = () => {
    modal.style.display = "none";
    modal.onclick = null;
  };
  modal.onclick = (event) => {
    if (event.target === modal) close();
  };
  if (closeBtn) closeBtn.onclick = close;
}

export function exitActionMode(msg = "已退出道具模式") {
  state.actionMode = false;
  updateUI(msg);
}

import { state, resetGame } from "../core/state.js";
import { showPage, updateUI } from "./render.js";
import { getUpgradeCost } from "../systems/items.js";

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
  typeWriter(msg, `戰鬥規則

1. 攻擊 >= 敵方防禦 → 勝利
2. 每場戰鬥會消耗兵力
3. 敵人攻擊會造成損失
4. 武將會一起參戰
5. 忠誠太低會叛逃
6. 目標：統一50城`, 15);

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
      showPage("streetPage");
      updateUI("遊戲已重置，開始新的征程！");
    }
  }, 1000);
}

export function showGeneralModal(general) {
  if (!general) return;

  const modal = document.getElementById("generalModal");
  if (!modal) return;

  document.getElementById("gmName").textContent = general.name;
  document.getElementById("gmLevel").textContent =
    `Lv.${general.level ?? 1}  EXP ${general.exp ?? 0}/${general.expToNext ?? 100}`;
  document.getElementById("gmStats").textContent =
    `HP ${general.hp ?? 0}/${general.maxHp ?? 0}    攻 ${general.atk ?? 0}    防 ${general.def ?? 0}`;
  document.getElementById("gmUpgrade").textContent =
    `升級次數 ${general.upgrades?.times || 0}（下次升級需 ${getUpgradeCost(general)} 個經驗禮包）`;

  const skillBox = document.getElementById("gmSkills");
  if (!general.skills || general.skills.length === 0) {
    skillBox.textContent = "無技能";
  } else {
    skillBox.innerHTML = general.skills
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

export function exitActionMode(msg = "已退出道具模式") {
  state.actionMode = false;
  updateUI(msg);
}

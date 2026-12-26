import { state } from "../core/state.js";
import { showPage, showProfileTab } from "./render.js";

const TUTORIAL_STEPS = [
  {
    page: "streetPage",
    target: ".realm",
    title: "一、霸業目標與資源",
    body: "歡迎來到《我的三國》！\n你將從 5 座城池起步，最終目標是統一 50 城。\n畫面上方可隨時查看「霸業進度」與金幣、糧食、石頭、兵力等資源。"
  },
  {
    page: "streetPage",
    target: ".street-stage",
    title: "二、三國大街總覽",
    body: "主畫面就是你的三國大街：\n• 左側「四海商行」：採購糧草、石頭與補給道具\n• 中央「將軍府」：募兵擴軍、築城提升防禦\n• 右側「群英茶樓」：招募武將與軍師\n• 右下角「攻打」圓鈕：出征攻城掠地"
  },
  {
    page: "recruitPage",
    target: ".interior-recruit-bottom",
    title: "三、群英茶樓・招募名將與軍師",
    body: "「普通招募（100 金）」可抽一般武將或物資。\n使用「高級武將卷」有機會聘得神級名將與軍師！\n軍師不佔出戰位，只要在帳下就能自動提供全軍被動增益，並解鎖專屬戰場計策。"
  },
  {
    page: "profilePage",
    subtab: "generals",
    target: "#btnProfile",
    title: "四、帳下・庫存・派遣出戰",
    body: "右上角「帳下・庫存」可管理武將、軍師與道具：\n記得點選武將的「設為出戰」才能帶兵打仗！\n平時要用「補包」回血、「封侯令」維持忠誠以防叛逃，並用「經驗禮包」替武將升階。"
  },
  {
    page: "developPage",
    target: ".interior-castle-grid",
    title: "五、將軍府與金錢分配",
    body: "在將軍府可耗糧「募兵」提升攻擊、耗石「築城」增加防禦。\n金錢要在「募兵、買補包、保忠誠、抽卡」之間妥善分配，盲目花光金幣容易在連戰時崩盤！"
  },
  {
    page: "warPage",
    target: "#warPreBattle",
    title: "六、戰鬥機制・回合與指令",
    body: "出征前先「探查敵情」，開戰後採多回合對決：\n• 猛攻：主力輸出攻擊敵軍\n• 堅守：大幅減傷，適合扛住敵方重擊\n• 發動計策：耗糧施放軍師或兵書計策\n• 撤退：保存實力退回主城（遭埋伏時無法撤退）\n戰鬥中還可直接按下方武將欄的補包與封侯令救急！"
  },
  {
    page: "warPage",
    target: "#warPreBattle",
    title: "七、勝敗判斷與演義事件",
    body: "• 單場勝利：將敵方兵力降至 0 即奪城（領土 +1）並獲 100 金，敵將有機會被收服！\n• 單場戰敗：我方兵力歸零即全軍潰敗（領土 -1）；武將 HP 歸零則會戰死！\n• 全局勝負：領土達 50 城統一天下，跌至 0 城則敗北。\n• 留意金幣：偵察需 20 金，花費會低於 20 金時系統會跳出警告！"
  },
  {
    page: "streetPage",
    target: "#btnOpenWar",
    title: "八、整裝完畢・啟程征戰！",
    body: "教學完成！\n建議先到「群英茶樓」招募第一位武將，再到「帳下・庫存」設為出戰，最後點擊右下角「攻打」開啟你的三國霸業！"
  }
];

let currentStep = 0;
let active = false;
let finishCallback = null;

export function isTutorialActive() {
  return active;
}

function positionTutorial(step) {
  const overlay = document.getElementById("tutorialOverlay");
  const backdrop = document.getElementById("tutorialBackdrop");
  const spotlight = document.getElementById("tutorialSpotlight");
  const card = document.getElementById("tutorialCard");
  if (!overlay || !spotlight || !card) return;

  const targetEl = step.target ? document.querySelector(step.target) : null;
  const rect = targetEl ? targetEl.getBoundingClientRect() : null;
  const hasVisibleRect = rect && rect.width > 0 && rect.height > 0;

  if (hasVisibleRect) {
    const pad = 6;
    const top = Math.max(4, rect.top - pad);
    const left = Math.max(4, rect.left - pad);
    const width = Math.min(window.innerWidth - 8, rect.width + pad * 2);
    const height = Math.min(window.innerHeight - 8, rect.height + pad * 2);

    spotlight.hidden = false;
    spotlight.style.top = `${top}px`;
    spotlight.style.left = `${left}px`;
    spotlight.style.width = `${width}px`;
    spotlight.style.height = `${height}px`;
    if (backdrop) backdrop.hidden = true;
  } else {
    spotlight.hidden = true;
    if (backdrop) backdrop.hidden = false;
  }
}

function renderStep() {
  const step = TUTORIAL_STEPS[currentStep];
  if (!step) return;

  if (step.page && !state.battle && !state.pendingRaid) {
    showPage(step.page);
    if (step.subtab) showProfileTab(step.subtab);
  }

  const badge = document.getElementById("tutorialStepBadge");
  const title = document.getElementById("tutorialTitle");
  const body = document.getElementById("tutorialBody");
  const prevBtn = document.getElementById("btnTutorialPrev");
  const nextBtn = document.getElementById("btnTutorialNext");

  if (badge) badge.textContent = `第 ${currentStep + 1} / ${TUTORIAL_STEPS.length} 步`;
  if (title) title.textContent = step.title;
  if (body) body.textContent = step.body;
  if (prevBtn) prevBtn.disabled = currentStep === 0;
  if (nextBtn) nextBtn.textContent = currentStep === TUTORIAL_STEPS.length - 1 ? "開始征戰！" : "下一步";

  requestAnimationFrame(() => positionTutorial(step));
}

function closeTutorial() {
  active = false;
  const overlay = document.getElementById("tutorialOverlay");
  const spotlight = document.getElementById("tutorialSpotlight");
  if (overlay) overlay.hidden = true;
  if (spotlight) spotlight.hidden = true;
  window.removeEventListener("resize", handleResize);

  if (!state.battle && !state.pendingRaid) {
    showPage("streetPage");
  }
  if (typeof finishCallback === "function") {
    const cb = finishCallback;
    finishCallback = null;
    cb();
  }
}

function handleResize() {
  if (!active) return;
  positionTutorial(TUTORIAL_STEPS[currentStep]);
}

export function startTutorial(onFinish = null) {
  if (typeof document === "undefined") return;
  const overlay = document.getElementById("tutorialOverlay");
  if (!overlay) return;

  currentStep = 0;
  active = true;
  finishCallback = onFinish;
  overlay.hidden = false;

  document.getElementById("btnTutorialSkip").onclick = closeTutorial;
  document.getElementById("btnTutorialPrev").onclick = () => {
    if (currentStep > 0) {
      currentStep -= 1;
      renderStep();
    }
  };
  document.getElementById("btnTutorialNext").onclick = () => {
    if (currentStep < TUTORIAL_STEPS.length - 1) {
      currentStep += 1;
      renderStep();
    } else {
      closeTutorial();
    }
  };

  window.addEventListener("resize", handleResize);
  renderStep();
}

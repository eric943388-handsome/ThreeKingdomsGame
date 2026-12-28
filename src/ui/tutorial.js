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
    title: "四、帳下・庫存・養軍成本",
    body: "開局已為你送上 1 位隨機普通武將並自動「出戰」！\n每場戰後，帳下每位武將與軍師都會各消耗 5 糧食（缺糧會扣武將忠誠 -5，軍師也可能糧盡離隊！）。\n冷板凳武將忠誠太低也會叛逃，記得善用「封侯令（+20 忠）」或出售多餘武將／軍師（+200 金）。"
  },
  {
    page: "developPage",
    target: ".resources",
    moneyAlert: true,
    title: "五、金錢命脈・無錢必敗！",
    body: "⚠️ 【最重要機制】金錢決定你能不能活下去！\n偵察一次要 20 金，一旦沒錢又沒東西可賣就會直接敗北！\n請在「募兵、築城、升級斥候營、買糧補忠誠、招募」之間謹慎分配——每場戰勝固定只賞 100 金，亂花錢會直接斷糧崩盤！"
  },
  {
    page: "warPage",
    target: "#warPreBattle",
    title: "六、戰鬥機制・三國剪刀石頭布",
    body: "採多回合心理戰對決：\n• 猛攻 剋 偷襲｜偷襲 剋 堅守｜堅守 剋 猛攻＆重擊\n• 發動計策：消耗糧食／金幣施放王牌計策（可打斷蓄力或挑釁敵軍）\n• 敵方動向預設隱藏，升級「斥候營（最高 50%）」搭配反間軍師（+30%）可提高情報率！"
  },
  {
    page: "warPage",
    target: "#warPreBattle",
    title: "七、勝敗判斷與在野襲城",
    body: "• 單場勝利：敵方兵力歸零即奪城（領土 +1）並固定賞 100 金，敵將有機會被收服！\n• 單場戰敗：我方兵力歸零即潰敗（領土 -1）；武將 HP 歸零則戰死。\n• 全局勝負：達 50 城統一天下，跌至 0 城或破產無錢偵察即敗北！\n• 出征時「在野未收服的敵將」有可能趁機偷襲主城。"
  },
  {
    page: "streetPage",
    target: "#btnOpenWar",
    moneyAlert: true,
    title: "八、整裝完畢・啟程征戰！",
    body: "教學完成！\n再次提醒：隨時守住 20 金底線與足夠軍糧，先去右上角看看你的初始武將，接著點「攻打」開啟霸業吧！"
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
  const card = document.getElementById("tutorialCard");
  const prevBtn = document.getElementById("btnTutorialPrev");
  const nextBtn = document.getElementById("btnTutorialNext");

  if (card) card.classList.toggle("is-money-alert", Boolean(step.moneyAlert));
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

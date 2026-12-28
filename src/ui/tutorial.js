import { state } from "../core/state.js";
import { showPage, showProfileTab, updateUI } from "./render.js";

const TUTORIAL_STEPS = [
  {
    page: "streetPage",
    target: ".realm-row",
    title: "一、霸業目標與回合制",
    body: "歡迎來到《我的三國》！\n你將從 5 座城池起步，最終目標是統一 50 城。\n這裡會顯示目前回合、是否可出征、霸業進度與「結束回合」按鈕。"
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
    title: "四、帳下・庫存・養軍與留守",
    body: "開局已送你 1 位隨機普通武將並自動「出戰」！\n每按「結束回合」，帳下每位武將與軍師都會各吃 5 糧食（缺糧扣武將忠誠 -5、軍師可能離隊）。\n沒出戰的「留守武將」會自動幫忙抵擋敵軍襲城，但忠誠太低也會叛逃！"
  },
  {
    page: "developPage",
    target: "#stats .res:first-child",
    moneyAlert: true,
    title: "五、金錢命脈・升級兵營不死檔！",
    body: "⚠️ 【最重要機制】金錢決定你能不能活下去！\n將軍府可「升級兵營」（每回合自動產兵並提高上限，打光兵也不必重開！）。\n偵察要 20 金，沒錢又沒東西可賣就會敗北——每場戰勝固定只賞 100 金，請謹慎花費！"
  },
  {
    page: "warPage",
    previewBattle: true,
    cardTop: true,
    target: ".battle-actions-grid",
    title: "六、戰鬥機制・兵法相剋",
    body: "每回合限出征 1 次！採多回合心理戰對決：\n• 猛攻 剋 偷襲｜偷襲 剋 堅守｜堅守 剋 猛攻＆重擊\n• 發動計策：消耗糧食／金幣施放王牌計策（可打斷蓄力或挑釁敵軍）\n• 升級「斥候營（最高 50%）」搭配反間軍師（+30%）可提高情報率！"
  },
  {
    page: "warPage",
    previewBattle: true,
    target: "#battleStatusBox",
    title: "七、勝敗判斷與追擊守城",
    body: "• 勝利：敵方兵力歸零即奪城（+1）並固定賞 100 金，有機會收服敵將！\n• 進攻失利：不直接掉城！但敵軍有 35% 機率追擊，留守武將與城防扛不住才掉城。\n• 結束回合：統一結算兵營增兵、吃軍糧、叛逃與敵軍襲城。\n• 全局勝負：達 50 城統一天下，跌至 0 城或破產無法偵察即敗北！"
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
let showingPreview = false;
let finishCallback = null;

function setBattlePreview(enable) {
  if (state.battle) return;
  const preEl = document.getElementById("warPreBattle");
  const battleEl = document.getElementById("warBattleControls");
  const box = document.getElementById("battleStatusBox");
  if (!preEl || !battleEl || !box) return;

  if (enable) {
    showingPreview = true;
    preEl.hidden = true;
    battleEl.hidden = false;
    box.innerHTML = `
      <div class="battle-head-row">
        <p class="enemy-kicker">教學示範 ・ 第 1 回合 ・ 戰意 20/100</p>
        <div><span class="faction-mark">蜀</span> <span class="level-mark">Lv.2</span> <span class="ai-style-pill">猛攻型</span></div>
      </div>
      <strong>敵將・張飛（示範戰局）</strong>
      <div class="dual-troop-bars">
        <div class="stat-meter troop-meter-player">
          <div class="stat-meter-top">
            <span>我方兵力（戰力 58 / 防 26）</span>
            <b>30 / 30</b>
          </div>
          <div class="stat-meter-track">
            <div class="stat-meter-fill-player" style="width:100%"></div>
          </div>
        </div>
        <div class="stat-meter troop-meter-enemy">
          <div class="stat-meter-top">
            <span>敵方兵力（戰力 77 / 防 42）</span>
            <b>48 / 48</b>
          </div>
          <div class="stat-meter-track">
            <div class="stat-meter-fill-hp" style="width:100%"></div>
          </div>
        </div>
      </div>
      <div class="battle-intent-box spy-report-box">🕵️ <b>探子回報：敵軍擂鼓集結、收拾營寨，似欲放手一搏（傾向：猛攻）</b></div>
    `;
  } else if (showingPreview) {
    showingPreview = false;
    updateUI();
  }
}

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
    spotlight.classList.toggle("is-money-spotlight", Boolean(step.moneyAlert));
    spotlight.style.top = `${top}px`;
    spotlight.style.left = `${left}px`;
    spotlight.style.width = `${width}px`;
    spotlight.style.height = `${height}px`;
    if (backdrop) backdrop.hidden = true;
  } else {
    spotlight.hidden = true;
    spotlight.classList.remove("is-money-spotlight");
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
  setBattlePreview(Boolean(step.previewBattle));

  const badge = document.getElementById("tutorialStepBadge");
  const title = document.getElementById("tutorialTitle");
  const body = document.getElementById("tutorialBody");
  const card = document.getElementById("tutorialCard");
  const prevBtn = document.getElementById("btnTutorialPrev");
  const nextBtn = document.getElementById("btnTutorialNext");

  if (card) {
    card.classList.toggle("is-money-alert", Boolean(step.moneyAlert));
    card.classList.toggle("is-top", Boolean(step.cardTop));
  }
  if (badge) badge.textContent = `第 ${currentStep + 1} / ${TUTORIAL_STEPS.length} 步`;
  if (title) title.textContent = step.title;
  if (body) body.textContent = step.body;
  if (prevBtn) prevBtn.disabled = currentStep === 0;
  if (nextBtn) nextBtn.textContent = currentStep === TUTORIAL_STEPS.length - 1 ? "開始征戰！" : "下一步";

  window.scrollTo({ top: 0, behavior: "instant" });
  requestAnimationFrame(() => {
    requestAnimationFrame(() => positionTutorial(step));
  });
}

function closeTutorial() {
  active = false;
  setBattlePreview(false);
  const overlay = document.getElementById("tutorialOverlay");
  const spotlight = document.getElementById("tutorialSpotlight");
  const card = document.getElementById("tutorialCard");
  if (overlay) overlay.hidden = true;
  if (spotlight) spotlight.hidden = true;
  if (card) card.classList.remove("is-top", "is-money-alert");
  window.removeEventListener("resize", handleResize);
  window.removeEventListener("scroll", handleResize);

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
  window.addEventListener("scroll", handleResize, { passive: true });
  renderStep();
}

import { state } from "../core/state.js";

export function handleTribute() {
  const t = state.territory;
  if (t <= 0 || t % 10 !== 0) return null;
  if (state.claimedTributes.has(t)) return null;

  state.claimedTributes.add(t);

  if (t === 10) {
    state.eliteScrolls += 1;
    return "🏰 初入亂世，諸侯初次納貢！🎁 獲得 1 高級武將卷";
  }

  if (t === 20) {
    state.gold += 300;
    state.food += 200;
    return "🏰 威名漸起，諸侯敬畏！ 🎁獲得300金，200糧食!";
  }

  if (t === 30) {
    state.eliteScrolls += 2;
    return "🏰 群雄震動，四方俯首！🎁獲得 2 高級武將卷!";
  }

  if (t === 40) {
    state.gold += 400;
    state.stone += 300;
    state.eliteScrolls += 1;
    return "🏰 霸業已成，逐鹿中原！🎁獲得400金，300石頭，1 高級武將卷!!!";
  }

  return "";
}

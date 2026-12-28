import { state } from "./state.js";
import { normalizeGeneral, syncPoolsWithGenerals } from "../systems/pool.js";
import { normalizeStrategist, syncStrategistPool } from "../systems/strategist.js";

const SAVE_KEY = "threeKingdomSave";

export function saveGame() {
  const activeGeneralIndex = state.activeGeneral
    ? state.generals.indexOf(state.activeGeneral)
    : -1;

  const saveData = {
    ...state,
    claimedTributes: [...state.claimedTributes],
    activeGeneralIndex
  };
  delete saveData.activeGeneral;
  delete saveData.actionMode;

  localStorage.setItem(SAVE_KEY, JSON.stringify(saveData));
}

export function loadGame() {
  const data = localStorage.getItem(SAVE_KEY);
  if (!data) return false;

  try {
    const parsed = JSON.parse(data);
    if (!parsed || typeof parsed !== "object") return false;

    Object.assign(state, parsed);
    state.actionMode = false;
    state.battle = parsed.battle && typeof parsed.battle === "object" ? parsed.battle : null;
    state.lastBattleResult = parsed.lastBattleResult && typeof parsed.lastBattleResult === "object" ? parsed.lastBattleResult : null;
    state.pendingRaid = parsed.pendingRaid && typeof parsed.pendingRaid === "object" ? parsed.pendingRaid : null;
    state.battlesFought = Number.isFinite(parsed.battlesFought) ? parsed.battlesFought : 0;
    state.scoutLevel = Number.isFinite(parsed.scoutLevel) ? Math.max(0, Math.min(9, parsed.scoutLevel)) : 0;
    state.barracksLevel = Number.isFinite(parsed.barracksLevel) ? Math.max(1, Math.min(12, parsed.barracksLevel)) : 1;
    state.turn = Number.isFinite(parsed.turn) ? Math.max(1, parsed.turn) : 1;
    state.attackedThisTurn = Boolean(parsed.attackedThisTurn);
    state.ancientScrolls = Number.isFinite(parsed.ancientScrolls) ? parsed.ancientScrolls : 0;
    state.learnedTactics = Array.isArray(parsed.learnedTactics) ? parsed.learnedTactics : [];
    state.claimedTributes = new Set(Array.isArray(parsed.claimedTributes) ? parsed.claimedTributes : []);
    state.generals = (Array.isArray(parsed.generals) ? parsed.generals : []).map(normalizeGeneral);
    state.strategists = (Array.isArray(parsed.strategists) ? parsed.strategists : [])
      .map(normalizeStrategist)
      .filter(Boolean);
    syncPoolsWithGenerals(state.generals);
    syncStrategistPool(state.strategists);

    if (typeof parsed.activeGeneralIndex === "number" && parsed.activeGeneralIndex >= 0) {
      state.activeGeneral = state.generals[parsed.activeGeneralIndex] ?? null;
    } else if (parsed.activeGeneral?.name) {
      state.activeGeneral = state.generals.find((g) => g.name === parsed.activeGeneral.name) ?? null;
    } else {
      state.activeGeneral = null;
    }

    return true;
  } catch {
    return false;
  }
}

export function clearSave() {
  localStorage.removeItem(SAVE_KEY);
}

import { state } from "./state.js";
import { normalizeGeneral, syncPoolsWithGenerals } from "../systems/pool.js";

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
    state.claimedTributes = new Set(Array.isArray(parsed.claimedTributes) ? parsed.claimedTributes : []);
    state.generals = (Array.isArray(parsed.generals) ? parsed.generals : []).map(normalizeGeneral);
    syncPoolsWithGenerals(state.generals);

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

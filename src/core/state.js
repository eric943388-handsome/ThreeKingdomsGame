import { resetWarriorPools } from "../data/warriors.js";
import { resetStrategistPool } from "../data/strategists.js";

export const state = {
  gold: 700,
  scoutLevel: 0,
  barracksLevel: 1,
  turn: 1,
  attackedThisTurn: false,
  food: 100,
  stone: 100,
  attack: 30,
  defense: 10,
  territory: 5,
  generals: [],
  strategists: [],
  hpPacks: 0,
  loyaltyPacks: 0,
  expPacks: 0,
  ancientScrolls: 0,
  learnedTactics: [],
  currentEnemy: null,
  battle: null,
  lastBattleResult: null,
  pendingRaid: null,
  battlesFought: 0,
  activeGeneral: null,
  eliteScrolls: 0,
  claimedTributes: new Set(),
  selectedItem: "hp",
  selectedCount: 1,
  actionMode: false
};

export function resetGame() {
  state.gold = 700;
  state.scoutLevel = 0;
  state.barracksLevel = 1;
  state.turn = 1;
  state.attackedThisTurn = false;
  state.food = 100;
  state.stone = 100;
  state.attack = 30;
  state.defense = 10;
  state.territory = 5;
  state.generals = [];
  state.strategists = [];
  state.hpPacks = 0;
  state.loyaltyPacks = 0;
  state.expPacks = 0;
  state.ancientScrolls = 0;
  state.learnedTactics = [];
  state.currentEnemy = null;
  state.battle = null;
  state.lastBattleResult = null;
  state.pendingRaid = null;
  state.battlesFought = 0;
  state.activeGeneral = null;
  state.eliteScrolls = 0;
  state.claimedTributes = new Set();
  state.selectedItem = "hp";
  state.selectedCount = 1;
  state.actionMode = false;
  resetWarriorPools();
  resetStrategistPool();
}

export const TACTICS = {
  // 軍師專屬計策（需該軍師在陣才可使用）
  eightArraysFire: {
    id: "eightArraysFire",
    name: "八陣火攻",
    source: "strategist",
    strategistName: "諸葛亮",
    foodCost: 15,
    goldCost: 0,
    desc: "無視 75% 防禦造成高額火攻傷害，並必定中斷敵軍蓄力",
    powerMult: 1.45,
    interrupts: true,
    armorIgnore: 0.75
  },
  chainFire: {
    id: "chainFire",
    name: "鐵索連環",
    source: "strategist",
    strategistName: "龐統",
    foodCost: 10,
    goldCost: 0,
    desc: "省糧火計破甲並使敵軍本回合攻擊減半，同時中斷蓄力",
    powerMult: 1.25,
    interrupts: true,
    armorIgnore: 0.65,
    weakenEnemyTurn: 0.5
  },
  breakAmbush: {
    id: "breakAmbush",
    name: "破陣奇襲",
    source: "strategist",
    strategistName: "徐庶",
    foodCost: 12,
    goldCost: 0,
    desc: "精準奇襲敵軍弱點，中斷蓄力並若身處埋伏可使我軍本回合減傷 50%",
    powerMult: 1.2,
    interrupts: true,
    armorIgnore: 0.6,
    turnShield: 0.5
  },
  enticeChaos: {
    id: "enticeChaos",
    name: "離間攻心",
    source: "strategist",
    strategistName: "賈詡",
    foodCost: 0,
    goldCost: 25,
    desc: "消耗 25 金幣擾亂敵軍軍心，中斷蓄力並永久降低敵軍 20% 攻擊力",
    powerMult: 0.95,
    interrupts: true,
    armorIgnore: 0.5,
    permWeakenAtk: 0.2
  },
  heartStrike: {
    id: "heartStrike",
    name: "奇謀奪心",
    source: "strategist",
    strategistName: "法正",
    foodCost: 15,
    goldCost: 0,
    desc: "猛烈奇襲造成重創，並大幅回復我軍 35 點戰意",
    powerMult: 1.35,
    interrupts: true,
    armorIgnore: 0.6,
    moraleGain: 35
  },
  provokeTaunt: {
    id: "provokeTaunt",
    name: "激將挑釁",
    source: "strategist",
    strategistName: "程昱",
    foodCost: 12,
    goldCost: 0,
    desc: "輕擊擾敵並激怒主將，大幅提高敵軍下回合選擇「猛攻」的機率（80%），戰意 +20",
    powerMult: 0.6,
    interrupts: false,
    armorIgnore: 0.4,
    moraleGain: 20,
    provokeChance: 0.8
  },
  coalitionBond: {
    id: "coalitionBond",
    name: "合縱連橫",
    source: "strategist",
    strategistName: "魯肅",
    foodCost: 10,
    goldCost: 0,
    desc: "穩住軍陣並回復武將 20 HP，本回合減傷 50% 且戰意 +25",
    powerMult: 0.7,
    healGeneral: 20,
    turnShield: 0.5,
    moraleGain: 25,
    interrupts: false,
    armorIgnore: 0.5
  },
  toxicPlot: {
    id: "toxicPlot",
    name: "鴆酒斷糧",
    source: "strategist",
    strategistName: "李儒",
    foodCost: 0,
    goldCost: 20,
    desc: "花費 20 金幣派細作下毒斷糧，中斷蓄力並永久削弱敵軍 22% 攻擊力",
    powerMult: 1.05,
    interrupts: true,
    armorIgnore: 0.7,
    permWeakenAtk: 0.22
  },

  // 古老兵書永久習得計策（學過永久保留）
  sunTzuFire: {
    id: "sunTzuFire",
    name: "孫子兵法・火攻",
    source: "scroll",
    foodCost: 15,
    goldCost: 0,
    desc: "古兵法經典火攻，無視 70% 防禦重創敵軍並打斷蓄力",
    powerMult: 1.35,
    interrupts: true,
    armorIgnore: 0.7
  },
  borrowKnife: {
    id: "borrowKnife",
    name: "三十六計・借刀殺人",
    source: "scroll",
    foodCost: 0,
    goldCost: 30,
    desc: "花費 30 金幣策反敵方前鋒，依敵軍攻擊力造成反噬傷害並中斷蓄力",
    powerMult: 1.0,
    reflectEnemyAtk: 1.1,
    interrupts: true,
    armorIgnore: 0.6
  },
  sixTacticsHeal: {
    id: "sixTacticsHeal",
    name: "六韜・整軍回春",
    source: "scroll",
    foodCost: 15,
    goldCost: 0,
    desc: "消耗 15 糧食穩住陣腳，出戰武將回復 25 HP 並本回合減傷 55%",
    powerMult: 0.75,
    healGeneral: 25,
    turnShield: 0.55,
    interrupts: false,
    armorIgnore: 0.4
  },
  secretMarch: {
    id: "secretMarch",
    name: "陰符・暗度陳倉",
    source: "scroll",
    foodCost: 18,
    goldCost: 0,
    desc: "繞後奇襲無視 85% 防禦造成爆發傷害，並打斷敵軍蓄力",
    powerMult: 1.5,
    interrupts: true,
    armorIgnore: 0.85
  }
};

export const SCROLL_TACTIC_IDS = Object.values(TACTICS)
  .filter((t) => t.source === "scroll")
  .map((t) => t.id);

export function getTacticById(id) {
  return TACTICS[id] || null;
}

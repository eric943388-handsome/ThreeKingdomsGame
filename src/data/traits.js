/** General combat traits displayed on cards and applied during RPS battles. */
export const TRAITS = {
  breaker: {
    id: "breaker",
    name: "陷陣",
    desc: "猛攻傷害 +20%"
  },
  endure: {
    id: "endure",
    name: "隱忍",
    desc: "堅守防禦力與減傷 +20%"
  },
  raider: {
    id: "raider",
    name: "奇襲",
    desc: "偷襲傷害 +22%"
  },
  counter: {
    id: "counter",
    name: "連破",
    desc: "相剋制勝時傷害額外 +15%"
  },
  ironwall: {
    id: "ironwall",
    name: "鐵壁",
    desc: "每回合兵損額外 -1（最低 1）"
  },
  fervor: {
    id: "fervor",
    name: "激昂",
    desc: "每回合額外獲得 +6 戰意"
  }
};

/** Default trait assignments for all named generals. */
export const GENERAL_DEFAULT_TRAITS = {
  關羽: ["breaker", "counter"],
  張飛: ["breaker", "fervor"],
  趙雲: ["raider", "endure"],
  劉備: ["endure", "ironwall"],
  夏侯惇: ["breaker", "ironwall"],
  許褚: ["breaker", "ironwall"],
  甘寧: ["raider", "fervor"],
  太史慈: ["breaker", "fervor"],
  馬超: ["breaker", "raider"],
  董卓: ["breaker"],
  呂布: ["breaker", "counter"],
  貂蟬: ["raider", "counter"],
  曹操: ["endure", "counter"],
  周瑜: ["fervor", "counter"],
  司馬懿: ["endure", "counter"],
  典韋: ["ironwall", "breaker"],
  張遼: ["raider", "counter"],
  于禁: ["endure", "ironwall"],
  黃忠: ["breaker", "raider"],
  // Newly expanded roster
  曹仁: ["endure", "ironwall"],
  郝昭: ["endure", "ironwall"],
  高順: ["breaker", "ironwall"],
  徐晃: ["ironwall", "endure"],
  魏延: ["breaker", "raider"],
  張郃: ["counter", "raider"],
  周泰: ["endure", "ironwall"],
  顏良: ["breaker", "fervor"],
  陸遜: ["endure", "counter"],
  鄧艾: ["raider", "counter"],
  姜維: ["raider", "fervor"]
};

export function getGeneralTraits(general) {
  if (!general) return [];
  const ids = Array.isArray(general.traits) && general.traits.length > 0
    ? general.traits
    : GENERAL_DEFAULT_TRAITS[general.name] || [];
  return ids.map((id) => TRAITS[id]).filter(Boolean);
}

/**
 * Enemy general RPS AI tendencies: weights for [attack, defend, sneak].
 * Makes scouting enemy generals genuinely strategic!
 */
export const ENEMY_AI_STYLE = {
  // Fierce rushers — love attacking!
  張飛: { label: "猛攻型", attack: 75, defend: 12, sneak: 13 },
  呂布: { label: "猛攻型", attack: 70, defend: 10, sneak: 20 },
  許褚: { label: "猛攻型", attack: 72, defend: 18, sneak: 10 },
  馬超: { label: "猛攻型", attack: 68, defend: 12, sneak: 20 },
  董卓: { label: "猛攻型", attack: 65, defend: 20, sneak: 15 },
  顏良: { label: "猛攻型", attack: 76, defend: 10, sneak: 14 },
  高順: { label: "猛攻型", attack: 68, defend: 22, sneak: 10 },
  魏延: { label: "猛攻型", attack: 64, defend: 10, sneak: 26 },

  // Steady fortress defenders — love holding!
  曹仁: { label: "固守型", attack: 16, defend: 74, sneak: 10 },
  郝昭: { label: "固守型", attack: 15, defend: 75, sneak: 10 },
  于禁: { label: "固守型", attack: 18, defend: 70, sneak: 12 },
  司馬懿: { label: "固守型", attack: 20, defend: 66, sneak: 14 },
  徐晃: { label: "固守型", attack: 24, defend: 64, sneak: 12 },
  周泰: { label: "固守型", attack: 20, defend: 68, sneak: 12 },
  陸遜: { label: "固守型", attack: 22, defend: 62, sneak: 16 },
  劉備: { label: "固守型", attack: 25, defend: 60, sneak: 15 },

  // Sneaky flankers — love ambushing!
  張遼: { label: "奇襲型", attack: 24, defend: 12, sneak: 64 },
  甘寧: { label: "奇襲型", attack: 26, defend: 10, sneak: 64 },
  鄧艾: { label: "奇襲型", attack: 18, defend: 14, sneak: 68 },
  姜維: { label: "奇襲型", attack: 26, defend: 14, sneak: 60 },
  趙雲: { label: "奇襲型", attack: 28, defend: 20, sneak: 52 },
  張郃: { label: "奇襲型", attack: 26, defend: 22, sneak: 52 },
  貂蟬: { label: "奇襲型", attack: 16, defend: 24, sneak: 60 }
};

export function getEnemyAiProfile(generalName) {
  return ENEMY_AI_STYLE[generalName] || { label: "均衡型", attack: 40, defend: 30, sneak: 30 };
}

/** Atmospheric spy report text (80% accurate when player owns a 反間 strategist). */
export function buildSpyReport(trueIntent, accurate = true) {
  const choices = ["attack", "defend", "sneak"];
  let reported = trueIntent;
  if (trueIntent === "charge") {
    reported = accurate ? "charge" : choices[Math.floor(Math.random() * choices.length)];
  } else if (trueIntent === "heavy") {
    reported = accurate ? "heavy" : "defend";
  } else if (!accurate) {
    const wrong = choices.filter((c) => c !== trueIntent);
    reported = wrong[Math.floor(Math.random() * wrong.length)];
  }

  const lines = {
    attack: "探子回報：敵軍擂鼓集結、收拾營寨，似欲放手一搏（傾向：猛攻）",
    defend: "探子回報：敵軍深溝高壘、架起拒馬，似欲固守待敵（傾向：堅守）",
    sneak: "探子回報：敵軍夜熄篝火、輕裝繞側，似欲暗度偷襲（傾向：偷襲）",
    charge: "探子回報：敵軍按兵整陣、調動重械，似在蓄力醞釀大招",
    heavy: "探子急報：敵軍全軍蓄勢已滿，恐將傾力發動毀滅重擊！"
  };
  return lines[reported] || "探子回報：敵營霧氣籠罩，動向一時難明。";
}

export const ACTION_LABEL = {
  attack: "猛攻",
  defend: "堅守",
  sneak: "偷襲",
  charge: "蓄力整陣",
  heavy: "毀滅重擊",
  staggered: "陣腳大亂"
};

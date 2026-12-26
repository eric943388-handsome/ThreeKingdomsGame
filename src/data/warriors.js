const normalTemplates = [
  {
    id: "guanYu", name: "關羽", faction: "shu",
    atk: 28, hp: 100, maxHp: 100, def: 16, loyalty: 95,
    weight: 3, level: 1, exp: 0, expToNext: 90,
    upgrades: { times: 0 },
    lore: "溫酒斬華雄，過五關斬六將，然心繫桃園義兄，傲上而難容人。",
    flawDesc: "對陣劉備、張飛時忠誠暴跌且極易倒戈叛逃",
    skills: [
      {
        id: "wuSheng",
        name: "武聖斬將",
        desc: "首回合傷害 +35%；對陣敵將時攻擊力提升 20%",
        type: "passive",
        effect: { target: "atk", multiply: 1.2, firstTurnBonus: 0.35 }
      }
    ]
  },
  {
    id: "zhangFei", name: "張飛", faction: "shu",
    atk: 26, hp: 95, maxHp: 95, def: 12, loyalty: 90,
    weight: 4, level: 1, exp: 0, expToNext: 85,
    upgrades: { times: 0 },
    lore: "據水斷橋喝退曹軍，勇冠三軍卻性如烈火、嗜酒鞭打士卒。",
    flawDesc: "酒後暴躁：猛攻兵損 +20%，每戰忠誠額外下降 3 點",
    skills: [
      {
        id: "roar",
        name: "當陽咆哮",
        desc: "猛攻傷害 +25%，但我軍額外損兵 20%",
        type: "passive",
        effect: { target: "attackBonus", value: 0.25 }
      }
    ]
  },
  {
    id: "zhaoYun", name: "趙雲", faction: "shu",
    atk: 28, hp: 85, maxHp: 85, def: 14, loyalty: 100,
    weight: 3, level: 1, exp: 0, expToNext: 85,
    upgrades: { times: 0 },
    lore: "長坂坡七進七出救幼主，忠肝義膽、進退有度。",
    flawDesc: "行事謹慎均衡，無明顯短板亦無極端爆發",
    skills: [
      {
        id: "gallant",
        name: "一身是膽",
        desc: "戰鬥受傷減少 25%，忠誠消耗減半",
        type: "passive",
        effect: { target: "damageTaken", multiply: 0.75 }
      }
    ]
  },
  {
    id: "liuBei", name: "劉備", faction: "shu",
    atk: 12, hp: 90, maxHp: 90, def: 10, loyalty: 100,
    weight: 7, level: 1, exp: 0, expToNext: 70,
    upgrades: { times: 0 },
    lore: "弘毅寬厚、知人待士，雖武藝平庸卻能感召天下豪傑歸心。",
    flawDesc: "自身武力較低，仰賴兵力與收降名將成事",
    skills: [
      {
        id: "benevolence",
        name: "仁德感召",
        desc: "戰後自身忠誠 +2（不下降），提高敵將投降與捕獲率",
        type: "passive",
        effect: { target: "captureBonus", value: 0.25 }
      }
    ]
  },
  {
    id: "xiahouDun", name: "夏侯惇", faction: "wei",
    atk: 24, hp: 100, maxHp: 100, def: 14, loyalty: 95,
    weight: 4, level: 1, exp: 0, expToNext: 90,
    upgrades: { times: 0 },
    lore: "拔矢啖睛的曹魏宿將，負傷愈深、戰意愈狂。",
    flawDesc: "性格剛烈冒進，堅守減傷效果略降",
    skills: [
      {
        id: "bloodRage",
        name: "拔矢啖睛",
        desc: "血量低於 55% 時，攻擊傷害提升 35%",
        type: "passive",
        effect: { target: "lowHpAtk", value: 0.35 }
      }
    ]
  },
  {
    id: "xuChu", name: "許褚", faction: "wei",
    atk: 25, hp: 110, maxHp: 110, def: 18, loyalty: 95,
    weight: 4, level: 1, exp: 0, expToNext: 95,
    upgrades: { times: 0 },
    lore: "裸衣戰馬超的虎癡猛將，力大無窮而食量驚人。",
    flawDesc: "軍糧消耗大：施展火計奇襲額外消耗 5 糧食",
    skills: [
      {
        id: "tigerFool",
        name: "裸衣虎癡",
        desc: "基礎攻擊力 +10%、防禦力 +15%",
        type: "passive",
        effect: { target: "atk", multiply: 1.1 }
      }
    ]
  },
  {
    id: "ganNing", name: "甘寧", faction: "wu",
    atk: 27, hp: 75, maxHp: 75, def: 9, loyalty: 85,
    weight: 4, level: 1, exp: 0, expToNext: 85,
    upgrades: { times: 0 },
    lore: "百騎劫曹營、不折一兵一卒的江東錦帆賊。",
    flawDesc: "身板較脆，耐戰力低，需補包照料",
    skills: [
      {
        id: "nightRaid",
        name: "百騎劫營",
        desc: "火計奇襲傷害提升 35%",
        type: "passive",
        effect: { target: "tacticBonus", value: 0.35 }
      }
    ]
  },
  {
    id: "taishiCi", name: "太史慈", faction: "wu",
    atk: 24, hp: 95, maxHp: 95, def: 16, loyalty: 95,
    weight: 4, level: 1, exp: 0, expToNext: 90,
    upgrades: { times: 0 },
    lore: "信義篤烈、與孫策酣戰神亭的東吳名將。",
    flawDesc: "缺乏爆發奇謀，擅長穩紮穩打",
    skills: [
      {
        id: "duelist",
        name: "神亭酣戰",
        desc: "堅守反擊傷害提升 40%",
        type: "passive",
        effect: { target: "counterBonus", value: 0.4 }
      }
    ]
  },
  {
    id: "maChao", name: "馬超", faction: "shu",
    atk: 30, hp: 85, maxHp: 85, def: 11, loyalty: 85,
    weight: 3, level: 1, exp: 0, expToNext: 95,
    upgrades: { times: 0 },
    lore: "錦馬超威震西涼，殺得曹操割鬚棄袍。",
    flawDesc: "心高氣傲，敗戰時忠誠額外下降 5 點",
    skills: [
      {
        id: "westCavalry",
        name: "西涼鐵騎",
        desc: "首回合傷害 +30%，攻擊力提升 10%",
        type: "passive",
        effect: { target: "atk", multiply: 1.1, firstTurnBonus: 0.3 }
      }
    ]
  },
  {
    id: "dongZhuo", name: "董卓", faction: "qun",
    atk: 38, hp: 115, maxHp: 115, def: 22, loyalty: 25,
    weight: 2, level: 1, exp: 0, expToNext: 120,
    upgrades: { times: 0 },
    lore: "廢立天子、暴虐無道，雖擁西涼精兵卻眾叛親離。",
    flawDesc: "天怒人怨：初始忠誠極低 (25)，每戰忠誠 -10，沒封侯令必反",
    skills: [
      {
        id: "tyranny",
        name: "西涼暴威",
        desc: "高攻高防威壓敵軍，但極度難以駕馭",
        type: "passive",
        effect: { target: "atk", multiply: 1.1 }
      }
    ]
  }
];

const eliteTemplates = [
  {
    id: "luBu", name: "呂布", faction: "qun",
    atk: 48, hp: 120, maxHp: 120, def: 18, loyalty: 60,
    weight: 1, level: 1, exp: 0, expToNext: 120,
    upgrades: { times: 0 },
    lore: "人中呂布，馬中赤兔，天下無雙卻反覆無常、屢弒義父。",
    flawDesc: "三姓家奴：每戰忠誠狂掉 12 點且更易叛逃；遇敵將貂蟬將被牽制",
    skills: [
      {
        id: "berserk",
        name: "戰神之怒",
        desc: "戰鬥中攻擊力提升 50%",
        type: "passive",
        effect: { target: "atk", multiply: 1.5 }
      }
    ]
  },
  {
    id: "diaoChan", name: "貂蟬", faction: "qun",
    atk: 14, hp: 50, maxHp: 50, def: 10, loyalty: 100,
    weight: 4, level: 1, exp: 0, expToNext: 80,
    upgrades: { times: 0 },
    lore: "巧施連環計離間董卓與呂布，亂世紅顏亦能定乾坤。",
    flawDesc: "體質纖弱 (HP 50)，正面硬拚極易陣亡",
    skills: [
      {
        id: "charm",
        name: "閉月連環",
        desc: "全軍防禦 +50%；對陣呂布或董卓時大幅削弱敵軍並高機率直接策反",
        type: "passive",
        effect: { target: "def", multiply: 1.5 }
      }
    ]
  },
  {
    id: "caoCao", name: "曹操", faction: "wei",
    atk: 34, hp: 105, maxHp: 105, def: 22, loyalty: 95,
    weight: 2, level: 1, exp: 0, expToNext: 115,
    upgrades: { times: 0 },
    lore: "治世之能臣，亂世之奸雄，唯才是舉、善於聚斂軍資。",
    flawDesc: "生性多疑：軍需審核嚴格，施展火計奇襲額外消耗 5 糧食",
    skills: [
      {
        id: "heroAmbition",
        name: "魏武雄略",
        desc: "攻擊 +20%、防禦 +20%，勝場金幣獎勵 +40%",
        type: "passive",
        effect: { target: "atk", multiply: 1.2, defMultiply: 1.2, goldBonus: 0.4 }
      }
    ]
  },
  {
    id: "zhouYu", name: "周瑜", faction: "wu",
    atk: 32, hp: 80, maxHp: 80, def: 16, loyalty: 95,
    weight: 2, level: 1, exp: 0, expToNext: 105,
    upgrades: { times: 0 },
    lore: "談笑間檣櫓灰飛煙滅的江東美周郎，惟獨難容臥龍壓境。",
    flawDesc: "氣量狹小：敗戰或撤退額外損 18 HP；遇敵將諸葛亮時氣急攻心",
    skills: [
      {
        id: "redCliffs",
        name: "火燒連營",
        desc: "火計奇襲傷害翻倍 (+100%)",
        type: "passive",
        effect: { target: "tacticBonus", value: 1.0 }
      }
    ]
  },
  {
    id: "simaYi", name: "司馬懿", faction: "wei",
    atk: 28, hp: 95, maxHp: 95, def: 26, loyalty: 75,
    weight: 2, level: 1, exp: 0, expToNext: 115,
    upgrades: { times: 0 },
    lore: "鷹視狼顧、善於隱忍，待時而動終奪天下。",
    flawDesc: "狼顧之相：忠誠低於 65 時叛逃機率為常人兩倍",
    skills: [
      {
        id: "endure",
        name: "冢虎隱忍",
        desc: "全軍防禦 +35%，堅守反擊傷害翻倍",
        type: "passive",
        effect: { target: "def", multiply: 1.35, counterBonus: 1.0 }
      }
    ]
  },
  {
    id: "dianWei", name: "典韋", faction: "wei",
    atk: 42, hp: 115, maxHp: 115, def: 26, loyalty: 90,
    weight: 2, level: 1, exp: 0, expToNext: 130,
    upgrades: { times: 0 },
    lore: "宛城死戰護主、帳前雙戟禦敵的古之惡來。",
    flawDesc: "死戰護主：替主公吸收 40% 額外兵損轉成自身 HP 傷害",
    skills: [
      {
        id: "axe",
        name: "左手的鋼鐵戟",
        desc: "攻擊力提升 15%",
        type: "passive",
        effect: { target: "atk", multiply: 1.15 }
      },
      {
        id: "shield",
        name: "右手的鐵盾",
        desc: "防禦力提升 15%",
        type: "passive",
        effect: { target: "def", multiply: 1.15 }
      }
    ]
  },
  {
    id: "zhangLiao", name: "張遼", faction: "wei",
    atk: 38, hp: 100, maxHp: 100, def: 22, loyalty: 95,
    weight: 2, level: 1, exp: 0, expToNext: 110,
    upgrades: { times: 0 },
    lore: "逍遙津八百破十萬，威震江東止小兒夜啼。",
    flawDesc: "孤軍突入：猛攻時我軍固定兵損額外多 20%",
    skills: [
      {
        id: "hefei",
        name: "威震逍遙",
        desc: "全軍防禦 +25%，對吳陣營敵將傷害 +30%",
        type: "passive",
        effect: { target: "def", multiply: 1.25 }
      }
    ]
  },
  {
    id: "yuJin", name: "于禁", faction: "wei",
    atk: 34, hp: 100, maxHp: 100, def: 25, loyalty: 90,
    weight: 3, level: 1, exp: 0, expToNext: 105,
    upgrades: { times: 0 },
    lore: "治軍嚴整、素著威重，然樊城水淹後降關羽而晚節難保。",
    flawDesc: "晚節難保：戰敗或撤退時，忠誠額外下降 10 點",
    skills: [
      {
        id: "inspire",
        name: "堅守陣地",
        desc: "全軍防禦力提升 30%",
        type: "passive",
        effect: { target: "def", multiply: 1.3 }
      }
    ]
  },
  {
    id: "huangZhong", name: "黃忠", faction: "shu",
    atk: 38, hp: 90, maxHp: 90, def: 15, loyalty: 100,
    weight: 4, level: 1, exp: 0, expToNext: 100,
    upgrades: { times: 0 },
    lore: "定軍山刀斬夏侯淵，老當益壯然歲月不饒人。",
    flawDesc: "年邁體衰：戰鬥拖過第 3 回合後，每回合多損 6 HP",
    skills: [
      {
        id: "archer",
        name: "百步穿楊",
        desc: "攻擊力提升 15%，攻擊無視敵軍 20% 防禦",
        type: "passive",
        effect: { target: "atk", multiply: 1.15, armorPierce: 0.2 }
      }
    ]
  }
];

function cloneList(list) {
  return list.map((entry) => structuredClone(entry));
}

export const normalTemplatesSource = normalTemplates;
export const eliteTemplatesSource = eliteTemplates;

export const warriorPool = cloneList(normalTemplates);
export const eliteWarriorPool = cloneList(eliteTemplates);

export function resetWarriorPools() {
  warriorPool.length = 0;
  warriorPool.push(...cloneList(normalTemplates));
  eliteWarriorPool.length = 0;
  eliteWarriorPool.push(...cloneList(eliteTemplates));
}

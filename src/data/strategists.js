const strategistTemplates = [
  {
    id: "zhugeLiang", name: "諸葛亮", faction: "shu", weight: 1,
    role: "全軍防禦・控場",
    effectDesc: "全軍防禦 +20%、火計傷害 +40%、大幅降低被埋伏 (-60%) 與被偷家 (-50%)；解鎖計策【八陣火攻】",
    lore: "功蓋三分國，名成八陣圖，運籌帷幄之中，決勝千里之外。",
    leaveStoryTitle: "心懷漢室",
    leaveStoryDesc: "當敵陣出現蜀國武將時，可能不忍相殘而辭官歸去",
    buffs: {
      defMult: 0.2,
      tacticBonus: 0.4,
      ambushReduce: 0.6,
      raidReduce: 0.5
    }
  },
  {
    id: "xuShu", name: "徐庶", faction: "shu", weight: 3,
    role: "反埋伏・尋寶",
    effectDesc: "大幅降低被埋伏 (-65%)、戰場掉寶率 +15%；解鎖計策【破陣奇襲】",
    lore: "識破八門金鎖陣之奇才，極孝順，心繫老母安危。",
    leaveStoryTitle: "母書召歸",
    leaveStoryDesc: "可能觸發曹軍扣押徐母逼書事件，辭別前留下 120 金幣錦囊",
    buffs: {
      ambushReduce: 0.65,
      dropBonus: 0.15
    }
  },
  {
    id: "pangTong", name: "龐統", faction: "shu", weight: 2,
    role: "防偷家・火攻省糧",
    effectDesc: "大幅降低被偷家 (-65%)、火計少耗 5 糧、火計 +35%；解鎖計策【鐵索連環】",
    lore: "與臥龍齊名之鳳雛，善連環火計，唯獨偶有冒進之失。",
    leaveStoryTitle: "落鳳坡之厄",
    leaveStoryDesc: "遭遇埋伏或征戰漸深時，小機率誤入落鳳坡伏兵折損離隊",
    buffs: {
      raidReduce: 0.65,
      tacticFoodSave: 5,
      tacticBonus: 0.35
    }
  },
  {
    id: "xunYu", name: "荀彧", faction: "wei", weight: 2,
    role: "理財・後勤補給",
    effectDesc: "勝場金幣 +30%、每場勝場額外獲得 10 糧食、降低被偷家 (-55%)",
    lore: "王佐之才，坐鎮後方籌措糧餉，使大軍無後顧之憂。",
    leaveStoryTitle: "空盒賜死",
    leaveStoryDesc: "帳下擁有曹操且領土達 25 城以上時，可能因政見不合黯然離去",
    buffs: {
      goldBonus: 0.3,
      winFoodBonus: 10,
      raidReduce: 0.55
    }
  },
  {
    id: "jiaXu", name: "賈詡", faction: "wei", weight: 2,
    role: "穩軍心・防叛逃",
    effectDesc: "大幅降低武將叛逃 (-60%)、戰後武將忠誠消耗減少 2 點；具備詞條【反間】（情報率 +30%，最高 80%）；解鎖計策【離間攻心】",
    lore: "深諳亂世生存之道的毒士，能穩住將心卻絕不與主公同沉。",
    leaveStoryTitle: "明哲保身",
    leaveStoryDesc: "當領土 ≤ 3 或兵力過低時，可能看衰局勢默默離去",
    buffs: {
      escapeReduce: 0.6,
      loyaltySave: 2,
      spyIntel: 1
    }
  },
  {
    id: "guoJia", name: "郭嘉", faction: "wei", weight: 2,
    role: "招降名將・遺計",
    effectDesc: "敵將收服率 +30%、掉寶率 +20%、埋伏與偷家機率各降 25%",
    lore: "才策謀略世之奇士，十勝十敗論算盡天下，然天妒英才。",
    leaveStoryTitle: "天妒英才",
    leaveStoryDesc: "長期征戰後可能因積勞成疾病逝，離去時遺計贈予高級武將卷 +1",
    buffs: {
      captureBonus: 0.3,
      dropBonus: 0.2,
      ambushReduce: 0.25,
      raidReduce: 0.25
    }
  },
  {
    id: "faZheng", name: "法正", faction: "shu", weight: 3,
    role: "強攻・攻心招降",
    effectDesc: "敵將收服率 +25%、我軍猛攻傷害 +15%；解鎖計策【奇謀奪心】",
    lore: "善出奇謀、恩怨分明，最擅於亂軍之中攻心奪將。",
    leaveStoryTitle: "恩怨難消",
    leaveStoryDesc: "帳下武將忠誠過低時，可能因內部不和憤然離去",
    buffs: {
      captureBonus: 0.25,
      attackBonus: 0.15
    }
  },
  {
    id: "chenGong", name: "陳宮", faction: "qun", weight: 3,
    role: "養兵・固防",
    effectDesc: "每場勝場後自動補充兵力 +3 與防禦 +2、降低叛逃 (-25%)",
    lore: "剛直不阿之謀士，雖盡心輔佐整軍，卻最忌主公背信。",
    leaveStoryTitle: "志不相謀",
    leaveStoryDesc: "若帳下有曹操會憤然離去；有呂布卻無貂蟬時也可能勸諫無效離隊",
    buffs: {
      winAtkBonus: 3,
      winDefBonus: 2,
      escapeReduce: 0.25
    }
  },
  {
    id: "chengYu", name: "程昱", faction: "wei", weight: 2,
    role: "反間・挑釁謀臣",
    effectDesc: "具備詞條【反間】（情報率 +30%，最高 80%）、每場勝場防禦 +2；解鎖計策【激將挑釁】",
    lore: "剛戾膽壯之奇謀老臣，擅窺敵軍虛實與激將誘敵。",
    leaveStoryTitle: "剛猛難容",
    leaveStoryDesc: "連戰失利時可能與主公政見不合辭官歸隱",
    buffs: {
      spyIntel: 1,
      winDefBonus: 2
    }
  },
  {
    id: "luSu", name: "魯肅", faction: "wu", weight: 2,
    role: "聯盟・理財安撫",
    effectDesc: "勝場金幣 +20%、武將忠誠消耗 -2、降低叛逃 (-30%)；解鎖計策【合縱連橫】",
    lore: "忠厚長者之風，長於合縱聯盟與安定軍心。",
    leaveStoryTitle: "折節歸隱",
    leaveStoryDesc: "與周瑜意見相左時偶有掛冠求去之意",
    buffs: {
      goldBonus: 0.2,
      loyaltySave: 2,
      escapeReduce: 0.3
    }
  },
  {
    id: "liRu", name: "李儒", faction: "qun", weight: 2,
    role: "反間・毒計奇襲",
    effectDesc: "具備詞條【反間】（情報率 +30%，最高 80%）、敵將收服率 +15%、我軍偷襲傷害 +18%；解鎖計策【鴆酒斷糧】",
    lore: "陰冷狡黠之謀士，善以反間與毒謀瓦解敵軍防線。",
    leaveStoryTitle: "眾叛親離",
    leaveStoryDesc: "若帳下多名武將忠誠偏低，可能畏禍棄主潛逃",
    buffs: {
      spyIntel: 1,
      captureBonus: 0.15,
      sneakBonus: 0.18
    }
  },
  {
    id: "simaHui", name: "司馬徽", faction: "qun", weight: 3,
    role: "水鏡・薦賢尋寶",
    effectDesc: "敵將收服率 +20%、掉寶率 +18%、埋伏機率 -30%",
    lore: "隱居荊州之水鏡先生，識盡天下英才，好薦賢能。",
    leaveStoryTitle: "歸隱山林",
    leaveStoryDesc: "天下漸定後可能飄然歸隱，不再問世事",
    buffs: {
      captureBonus: 0.2,
      dropBonus: 0.18,
      ambushReduce: 0.3
    }
  }
];

function cloneList(list) {
  return list.map((entry) => structuredClone(entry));
}

export const strategistTemplatesSource = strategistTemplates;
export const strategistPool = cloneList(strategistTemplates);

export function resetStrategistPool() {
  strategistPool.length = 0;
  strategistPool.push(...cloneList(strategistTemplates));
}

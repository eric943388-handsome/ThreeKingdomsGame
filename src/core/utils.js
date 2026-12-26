export function weightedRandom(pool) {
  const totalWeight = pool.reduce((sum, item) => sum + item.weight, 0);
  let rand = Math.random() * totalWeight;
  for (const item of pool) {
    rand -= item.weight;
    if (rand < 0) return item;
  }
  return pool[pool.length - 1];
}

export function randInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/** Warn the player if a purchase/action would drop gold below 20 (scouting minimum). */
export function confirmLowGoldSpend(currentGold, cost, label = "此消費") {
  if (cost <= 0 || currentGold < cost) return true;
  const remaining = currentGold - cost;
  if (remaining >= 20) return true;
  if (typeof confirm !== "function") return true;
  return confirm(
    `⚠️ 金幣警告\n${label}需花費 ${cost} 金，消費後僅剩 ${remaining} 金（低於 20 金將無法偵察敵軍，若無物資可賣可能敗北）！\n確定要花費嗎？`
  );
}

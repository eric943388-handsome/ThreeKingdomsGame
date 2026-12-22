export function getGeneralQuality(g) {
  const upgrades = g.upgrades?.times || 0;
  const isElite = g.skills && g.skills.length > 0;

  if (isElite) {
    if (upgrades >= 5) return "gold";
    return "purple";
  }

  if (upgrades >= 10) return "gold";
  if (upgrades >= 5) return "purple";
  return "black";
}

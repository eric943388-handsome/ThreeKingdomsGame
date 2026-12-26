import { eliteTemplatesSource } from "../data/warriors.js";

const eliteNames = new Set(eliteTemplatesSource.map((entry) => entry.name));

export function isEliteGeneral(g) {
  return Boolean(g?.name && eliteNames.has(g.name));
}

export function getGeneralQuality(g) {
  const upgrades = g.upgrades?.times || 0;

  if (isEliteGeneral(g)) {
    if (upgrades >= 5) return "gold";
    return "purple";
  }

  if (upgrades >= 10) return "gold";
  if (upgrades >= 5) return "purple";
  return "black";
}

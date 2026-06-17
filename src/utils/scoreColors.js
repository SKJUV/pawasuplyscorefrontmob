// src/utils/scoreColors.js
export const CATEGORY_COLORS = {
  Observation: '#ef4444',  // rouge   — score < 25
  Standard:    '#f97316',  // orange  — score 25-49
  Or:          '#eab308',  // jaune   — score 50-74
  Platine:     '#22c55e',  // vert    — score ≥ 75
};

export function getScoreColor(score) {
  if (score >= 75) return CATEGORY_COLORS.Platine;
  if (score >= 50) return CATEGORY_COLORS.Or;
  if (score >= 25) return CATEGORY_COLORS.Standard;
  return CATEGORY_COLORS.Observation;
}

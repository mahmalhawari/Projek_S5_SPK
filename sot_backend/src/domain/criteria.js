export const CRITERIA = Object.freeze([
  { key: 'price', column: 'price', direction: 'cost' },
  { key: 'processorScore', column: 'processor_score', direction: 'benefit' },
  { key: 'ram', column: 'ram_gb', direction: 'benefit' },
  { key: 'ssd', column: 'ssd_gb', direction: 'benefit' },
  { key: 'batteryMah', column: 'battery_mah', direction: 'benefit' },
  { key: 'weight', column: 'weight_kg', direction: 'cost' },
  { key: 'displayScore', column: 'display_score', direction: 'benefit' },
]);

export function validateWeights(weights) {
  if (!weights || typeof weights !== 'object' || Array.isArray(weights)) return false;
  const keys = Object.keys(weights);
  if (keys.length !== CRITERIA.length || CRITERIA.some(({ key }) => !Object.hasOwn(weights, key))) return false;
  const values = CRITERIA.map(({ key }) => weights[key]);
  return values.every((value) => typeof value === 'number' && Number.isFinite(value) && value >= 0 && Number.isInteger(value * 100))
    && values.reduce((sum, value) => sum + Math.round(value * 100), 0) === 10000;
}

export function calculateRankings(candidates, weights) {
  if (!validateWeights(weights)) throw new TypeError('Invalid active weights');
  if (!Array.isArray(candidates)) throw new TypeError('Candidates must be an array');
  const eligible = candidates.filter((item) => !item.isDemo && item.researchEligible
    && CRITERIA.every(({ key }) => Number.isFinite(Number(item[key])) && Number(item[key]) > 0));
  if (eligible.length === 0) return [];
  const extrema = Object.fromEntries(CRITERIA.map(({ key, direction }) => [key, direction === 'cost'
    ? Math.min(...eligible.map((item) => Number(item[key])))
    : Math.max(...eligible.map((item) => Number(item[key])))]));
  const rows = eligible.map((item) => {
    const rawValues = Object.fromEntries(CRITERIA.map(({ key }) => [key, Number(item[key])]));
    const normalizedValues = Object.fromEntries(CRITERIA.map(({ key, direction }) => [key,
      direction === 'cost' ? extrema[key] / rawValues[key] : rawValues[key] / extrema[key]]));
    const contributions = Object.fromEntries(CRITERIA.map(({ key }) => [key, weights[key] / 100 * normalizedValues[key]]));
    const score = Object.values(contributions).reduce((sum, value) => sum + value, 0);
    if (!Number.isFinite(score)) throw new TypeError('Non-finite ranking score');
    return { id: item.id, name: item.name ?? `${item.brand} ${item.model}`, sourceOrder: Number(item.sourceOrder), score, displayScore: Number(score.toFixed(4)), rawValues, normalizedValues, contributions };
  }).sort((a, b) => b.score - a.score || a.sourceOrder - b.sourceOrder || String(a.id).localeCompare(String(b.id)));
  let lastScore;
  let lastRank = 0;
  return rows.map((row, index) => {
    if (index === 0 || row.score !== lastScore) lastRank = index + 1;
    lastScore = row.score;
    return { ...row, rank: lastRank };
  });
}

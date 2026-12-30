import { withTransaction } from '../config/database.js';
import { calculateRankings, validateWeights } from '../domain/criteria.js';
import { validationError, AppError } from '../domain/errors.js';
import { allRankingCandidates } from '../repositories/laptop-repository.js';
import { getWeights, replaceWeights } from '../repositories/criteria-repository.js';

export async function currentCalculation() {
  const [weights, candidates] = await Promise.all([getWeights(), allRankingCandidates()]);
  if (!validateWeights(weights)) throw new AppError(503, 'SERVICE_UNAVAILABLE', 'Konfigurasi bobot aktif belum valid.');
  try {
    const rankings = calculateRankings(candidates, weights);
    return { weightsUsed: weights, alternativeCount: rankings.length, rankings };
  } catch {
    throw new AppError(503, 'SERVICE_UNAVAILABLE', 'Data kandidat ranking belum valid.');
  }
}

export async function updateWeightsAtomically(weights, { transaction, readActiveWeights, persistWeights }) {
  if (!validateWeights(weights)) throw validationError([{ field: 'weights', message: 'Tujuh bobot wajib finite, non-negatif, dan berjumlah tepat 100.' }]);
  await transaction(async (connection) => {
    const active = await readActiveWeights(connection);
    if (Object.keys(active).length !== 7) throw new AppError(503, 'SERVICE_UNAVAILABLE', 'Definisi bobot tidak lengkap.');
    await persistWeights(weights, connection);
  });
  return { weights, totalWeight: 100 };
}

export async function updateWeights(weights) {
  return updateWeightsAtomically(weights, {
    transaction: withTransaction,
    readActiveWeights: (connection) => getWeights(connection, true),
    persistWeights: (nextWeights, connection) => replaceWeights(nextWeights, connection),
  });
}

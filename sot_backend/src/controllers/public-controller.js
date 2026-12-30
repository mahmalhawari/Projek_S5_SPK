import * as laptops from '../services/laptop-service.js';
import * as ranking from '../services/ranking-service.js';
import { getWeights, listCriteria } from '../repositories/criteria-repository.js';

export const listLaptops = async (req, res) => { const result = await laptops.list(req.query); res.json(result); };
export const getLaptop = async (req, res) => { res.json({ data: await laptops.get(req.params.id) }); };
export const criteria = async (_req, res) => { res.json({ data: await listCriteria() }); };
export const weights = async (_req, res) => { const weights = await getWeights(); res.json({ data: { weights, totalWeight: Object.values(weights).reduce((a, b) => a + b, 0) } }); };
export const rankings = async (_req, res) => { res.json({ data: await ranking.currentCalculation() }); };

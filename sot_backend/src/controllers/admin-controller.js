import { login } from '../services/auth-service.js';
import * as laptops from '../services/laptop-service.js';
import * as ranking from '../services/ranking-service.js';
import * as laptopImages from '../services/laptop-image-storage.js';

export const signIn = async (req, res) => { res.json({ data: await login(req.body?.email, req.body?.password) }); };
export const createLaptop = async (req, res) => { res.status(201).json({ data: await laptops.create(req.body) }); };
export const updateLaptop = async (req, res) => { res.json({ data: await laptops.update(req.params.id, req.body) }); };
export const deleteLaptop = async (req, res) => { await laptops.remove(req.params.id); res.status(204).end(); };
export const uploadLaptopImage = async (req, res) => { res.json({ data: await laptopImages.replaceLaptopImage(req.params.id, req.file) }); };
export const deleteLaptopImage = async (req, res) => { await laptopImages.deleteLaptopImage(req.params.id); res.status(204).end(); };
export const updateWeights = async (req, res) => { res.json({ data: await ranking.updateWeights(req.body?.weights) }); };
export const calculations = async (_req, res) => { res.json({ data: await ranking.currentCalculation() }); };

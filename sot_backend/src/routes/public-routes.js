import { Router } from 'express';
import { asyncHandler } from '../middleware/async-handler.js';
import * as controller from '../controllers/public-controller.js';

const router = Router();
router.get('/health', asyncHandler(async (_req, res) => {
  const { pool } = await import('../config/database.js');
  try { await pool.execute('SELECT 1'); res.json({ data: { status: 'ok', database: 'ok' } }); }
  catch { res.status(503).json({ data: { status: 'unavailable', database: 'unavailable' } }); }
}));
router.get('/laptops', asyncHandler(controller.listLaptops));
router.get('/laptops/:id', asyncHandler(controller.getLaptop));
router.get('/criteria', asyncHandler(controller.criteria));
router.get('/weights', asyncHandler(controller.weights));
router.get('/rankings', asyncHandler(controller.rankings));
export default router;

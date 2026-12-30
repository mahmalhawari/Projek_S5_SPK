import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { asyncHandler } from '../middleware/async-handler.js';
import { requireAdmin } from '../middleware/auth.js';
import { requireHttpsOutsideLocalhost } from '../middleware/require-https.js';
import * as controller from '../controllers/admin-controller.js';
import { uploadLaptopImage } from '../middleware/upload-laptop-image.js';

const router = Router();
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-7', legacyHeaders: false,
  handler: (_req, res) => res.status(429).json({ error: { code: 'RATE_LIMITED', message: 'Terlalu banyak percobaan login.', requestId: res.getHeader('X-Request-Id') } }),
});
router.post('/auth/login', requireHttpsOutsideLocalhost, loginLimiter, asyncHandler(controller.signIn));
router.use('/admin', requireHttpsOutsideLocalhost, requireAdmin);
router.post('/admin/laptops', asyncHandler(controller.createLaptop));
router.put('/admin/laptops/:id', asyncHandler(controller.updateLaptop));
router.post('/admin/laptops/:id/image', uploadLaptopImage, asyncHandler(controller.uploadLaptopImage));
router.delete('/admin/laptops/:id/image', asyncHandler(controller.deleteLaptopImage));
router.delete('/admin/laptops/:id', asyncHandler(controller.deleteLaptop));
router.put('/admin/weights', asyncHandler(controller.updateWeights));
router.get('/admin/calculations/current', asyncHandler(controller.calculations));
export default router;

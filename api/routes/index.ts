import { Router } from 'express';
import { authRouter } from './auth.js';
import { shipmentRouter } from './shipments.js';
import { dashboardRouter } from './dashboard.js';
import { guideRouter } from './guides.js';
import { settingsRouter } from './settings.js';

export const router = Router();

// Health check endpoint to verify API status
router.get('/health/ping', (_req, res) => {
  res.status(200).json({ ok: true });
});


router.use('/auth', authRouter);
router.use('/shipments', shipmentRouter);
router.use('/dashboard', dashboardRouter);
router.use('/guides', guideRouter);
router.use('/settings', settingsRouter);

import { Router } from 'express';
import profileRoutes from './profile.routes.js';
import adminRoutes from './admin.routes.js';
import dashboardRoutes from './dashboard.routes.js';
import predictionRoutes from './prediction.routes.js';
import companyRoutes from './company.routes.js';
import authRoutes from './auth.routes.js';
import healthRoutes from './health.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use(profileRoutes);
router.use('/admin',adminRoutes);
router.use(dashboardRoutes);
router.use(predictionRoutes);
router.use('/companies', companyRoutes);

export default router;

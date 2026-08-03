import { Router } from 'express';
import { getRuleReport, getMonthlyEvolution, getCategoryDistribution, exportCSV } from '../controllers/reportController';
import { authenticate } from '../middleware/authMiddleware';

const router = Router();

router.get('/rule', authenticate, getRuleReport);
router.get('/evolution', authenticate, getMonthlyEvolution);
router.get('/distribution', authenticate, getCategoryDistribution);
router.get('/export', authenticate, exportCSV);

export default router;
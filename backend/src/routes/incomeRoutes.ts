import { Router } from 'express';
import { body } from 'express-validator';
import { getIncomes, createIncome, updateIncome, deleteIncome } from '../controllers/incomeController';
import { authenticate } from '../middleware/authMiddleware';

const router = Router();

router.get('/', authenticate, getIncomes);
router.post(
  '/',
  authenticate,
  [
    body('amount').isFloat({ min: 0.01 }).withMessage('Monto inválido'),
    body('description').trim().notEmpty().withMessage('La descripción es obligatoria'),
  ],
  createIncome
);
router.put(
  '/:id',
  authenticate,
  [
    body('amount').optional().isFloat({ min: 0.01 }).withMessage('Monto inválido'),
    body('description').optional().trim().notEmpty(),
  ],
  updateIncome
);
router.delete('/:id', authenticate, deleteIncome);

export default router;
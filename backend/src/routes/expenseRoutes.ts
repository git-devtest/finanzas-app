import { Router } from 'express';
import { body } from 'express-validator';
import { getExpenses, createExpense, updateExpense, deleteExpense } from '../controllers/expenseController';
import { authenticate } from '../middleware/authMiddleware';

const router = Router();

router.get('/', authenticate, getExpenses);
router.post(
  '/',
  authenticate,
  [
    body('amount').isFloat({ min: 0.01 }).withMessage('Monto inválido'),
    body('description').trim().notEmpty().withMessage('La descripción es obligatoria'),
    body('category').isIn(['necesidades', 'deseos', 'ahorro']).withMessage('Categoría inválida'),
  ],
  createExpense
);
router.put(
  '/:id',
  authenticate,
  [
    body('amount').optional().isFloat({ min: 0.01 }),
    body('category').optional().isIn(['necesidades', 'deseos', 'ahorro']),
  ],
  updateExpense
);
router.delete('/:id', authenticate, deleteExpense);

export default router;
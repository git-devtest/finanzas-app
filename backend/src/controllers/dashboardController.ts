import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { Income, Expense, BudgetRule } from '../models';
import { logger } from '../utils/logger';
import { Op } from 'sequelize';

export const getDashboard = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;

    // Ingresos del mes actual
    const totalIncome = await Income.sum('amount', {
      where: {
        userId,
        date: {
          [Op.between]: [
            new Date(currentYear, currentMonth - 1, 1),
            new Date(currentYear, currentMonth, 0),
          ],
        },
      },
    }) || 0;

    // Gastos del mes actual
    const expenses = await Expense.findAll({
      where: {
        userId,
        date: {
          [Op.between]: [
            new Date(currentYear, currentMonth - 1, 1),
            new Date(currentYear, currentMonth, 0),
          ],
        },
      },
    });

    const totalExpenses = expenses.reduce((sum, e) => sum + parseFloat(e.amount as any), 0);
    const expensesByCategory = {
      necesidades: expenses.filter((e) => e.category === 'necesidades').reduce((sum, e) => sum + parseFloat(e.amount as any), 0),
      deseos: expenses.filter((e) => e.category === 'deseos').reduce((sum, e) => sum + parseFloat(e.amount as any), 0),
      ahorro: expenses.filter((e) => e.category === 'ahorro').reduce((sum, e) => sum + parseFloat(e.amount as any), 0),
    };

    // Presupuesto del mes
    const budgetRules = await BudgetRule.findAll({
      where: { userId, year: currentYear, month: currentMonth },
    });

    const budget = {
      necesidades: { limit: 0, used: 0, remaining: 0 },
      deseos: { limit: 0, used: 0, remaining: 0 },
      ahorro: { limit: 0, used: 0, remaining: 0 },
    };

    for (const rule of budgetRules) {
      budget.necesidades.limit += parseFloat(rule.necesidades as any);
      budget.necesidades.used += parseFloat(rule.necesidadesUsed as any);
      budget.deseos.limit += parseFloat(rule.deseos as any);
      budget.deseos.used += parseFloat(rule.deseosUsed as any);
      budget.ahorro.limit += parseFloat(rule.ahorro as any);
      budget.ahorro.used += parseFloat(rule.ahorroUsed as any);
    }

    budget.necesidades.remaining = budget.necesidades.limit - budget.necesidades.used;
    budget.deseos.remaining = budget.deseos.limit - budget.deseos.used;
    budget.ahorro.remaining = budget.ahorro.limit - budget.ahorro.used;

    // Últimos movimientos
    const recentIncomes = await Income.findAll({
      where: { userId },
      order: [['date', 'DESC']],
      limit: 5,
    });

    const recentExpenses = await Expense.findAll({
      where: { userId },
      order: [['date', 'DESC']],
      limit: 5,
    });

    // Alertas
    const alerts: string[] = [];
    for (const [key, val] of Object.entries(budget)) {
      const percentage = val.limit > 0 ? (val.used / val.limit) * 100 : 0;
      if (percentage >= 100) {
        alerts.push(`Has superado el 100% del presupuesto de ${key} este mes.`);
      } else if (percentage >= 90) {
        alerts.push(`Has usado el ${percentage.toFixed(0)}% del presupuesto de ${key}.`);
      }
    }

    res.json({
      currentMonth,
      currentYear,
      summary: {
        totalIncome: parseFloat(totalIncome.toString()),
        totalExpenses,
        balance: parseFloat(totalIncome.toString()) - totalExpenses,
      },
      expensesByCategory,
      budget,
      recentIncomes,
      recentExpenses,
      alerts,
    });
  } catch (error) {
    logger.error('Error en dashboard', error);
    res.status(500).json({ message: 'Error al cargar dashboard' });
  }
};
import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { Income, Expense, BudgetRule } from '../models';
import { logger } from '../utils/logger';
import { Op } from 'sequelize';

export const getRuleReport = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { year, month } = req.query;

    const targetYear = parseInt(year as string) || new Date().getFullYear();
    const targetMonth = parseInt(month as string) || new Date().getMonth() + 1;

    const budgetRules = await BudgetRule.findAll({
      where: { userId, year: targetYear, month: targetMonth },
      include: [{ model: Income, as: 'income' }],
    });

    const totalIncome = budgetRules.reduce((sum, r) => sum + parseFloat(r.totalIncome as any), 0);
    const totalNecesidades = budgetRules.reduce((sum, r) => sum + parseFloat(r.necesidades as any), 0);
    const totalDeseos = budgetRules.reduce((sum, r) => sum + parseFloat(r.deseos as any), 0);
    const totalAhorro = budgetRules.reduce((sum, r) => sum + parseFloat(r.ahorro as any), 0);
    const usedNecesidades = budgetRules.reduce((sum, r) => sum + parseFloat(r.necesidadesUsed as any), 0);
    const usedDeseos = budgetRules.reduce((sum, r) => sum + parseFloat(r.deseosUsed as any), 0);
    const usedAhorro = budgetRules.reduce((sum, r) => sum + parseFloat(r.ahorroUsed as any), 0);

    res.json({
      year: targetYear,
      month: targetMonth,
      totalIncome,
      budget: {
        necesidades: { limit: totalNecesidades, used: usedNecesidades, remaining: totalNecesidades - usedNecesidades },
        deseos: { limit: totalDeseos, used: usedDeseos, remaining: totalDeseos - usedDeseos },
        ahorro: { limit: totalAhorro, used: usedAhorro, remaining: totalAhorro - usedAhorro },
      },
      rules: budgetRules,
    });
  } catch (error) {
    logger.error('Error en reporte de regla', error);
    res.status(500).json({ message: 'Error al generar reporte' });
  }
};

export const getMonthlyEvolution = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { year } = req.query;
    const targetYear = parseInt(year as string) || new Date().getFullYear();

    const months = Array.from({ length: 12 }, (_, i) => i + 1);
    const data = await Promise.all(
      months.map(async (month) => {
        const incomes = await Income.sum('amount', {
          where: {
            userId,
            date: {
              [Op.between]: [
                new Date(targetYear, month - 1, 1),
                new Date(targetYear, month, 0),
              ],
            },
          },
        });

        const expenses = await Expense.findAll({
          where: {
            userId,
            date: {
              [Op.between]: [
                new Date(targetYear, month - 1, 1),
                new Date(targetYear, month, 0),
              ],
            },
          },
        });

        const totalExpenses = expenses.reduce((sum, e) => sum + parseFloat(e.amount as any), 0);
        const byCategory = {
          necesidades: expenses.filter((e) => e.category === 'necesidades').reduce((sum, e) => sum + parseFloat(e.amount as any), 0),
          deseos: expenses.filter((e) => e.category === 'deseos').reduce((sum, e) => sum + parseFloat(e.amount as any), 0),
          ahorro: expenses.filter((e) => e.category === 'ahorro').reduce((sum, e) => sum + parseFloat(e.amount as any), 0),
        };

        return {
          month,
          monthName: new Date(targetYear, month - 1, 1).toLocaleString('es-CO', { month: 'short' }),
          income: parseFloat((incomes || 0).toString()),
          expenses: totalExpenses,
          balance: parseFloat((incomes || 0).toString()) - totalExpenses,
          byCategory,
        };
      })
    );

    res.json({ year: targetYear, data });
  } catch (error) {
    logger.error('Error en evolución mensual', error);
    res.status(500).json({ message: 'Error al obtener evolución' });
  }
};

export const getCategoryDistribution = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { year, month } = req.query;

    const targetYear = parseInt(year as string) || new Date().getFullYear();
    const targetMonth = parseInt(month as string) || new Date().getMonth() + 1;

    const expenses = await Expense.findAll({
      where: {
        userId,
        date: {
          [Op.between]: [
            new Date(targetYear, targetMonth - 1, 1),
            new Date(targetYear, targetMonth, 0),
          ],
        },
      },
    });

    const distribution = {
      necesidades: expenses.filter((e) => e.category === 'necesidades').reduce((sum, e) => sum + parseFloat(e.amount as any), 0),
      deseos: expenses.filter((e) => e.category === 'deseos').reduce((sum, e) => sum + parseFloat(e.amount as any), 0),
      ahorro: expenses.filter((e) => e.category === 'ahorro').reduce((sum, e) => sum + parseFloat(e.amount as any), 0),
    };

    res.json({ year: targetYear, month: targetMonth, distribution });
  } catch (error) {
    logger.error('Error en distribución', error);
    res.status(500).json({ message: 'Error al obtener distribución' });
  }
};

export const exportCSV = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { year, month, type } = req.query;

    const targetYear = parseInt(year as string) || new Date().getFullYear();
    const targetMonth = parseInt(month as string) || new Date().getMonth() + 1;

    let csv = '';
    const filename = `${type}_${targetYear}_${targetMonth}.csv`;

    if (type === 'incomes') {
      const incomes = await Income.findAll({
        where: {
          userId,
          date: {
            [Op.between]: [
              new Date(targetYear, targetMonth - 1, 1),
              new Date(targetYear, targetMonth, 0),
            ],
          },
        },
        order: [['date', 'DESC']],
      });

      csv = 'Fecha,Descripcion,Monto\n';
      for (const inc of incomes) {
        csv += `${inc.date},${inc.description},${inc.amount}\n`;
      }
    } else if (type === 'expenses') {
      const expenses = await Expense.findAll({
        where: {
          userId,
          date: {
            [Op.between]: [
              new Date(targetYear, targetMonth - 1, 1),
              new Date(targetYear, targetMonth, 0),
            ],
          },
        },
        order: [['date', 'DESC']],
      });

      csv = 'Fecha,Descripcion,Categoria,Monto\n';
      for (const exp of expenses) {
        csv += `${exp.date},${exp.description},${exp.category},${exp.amount}\n`;
      }
    } else if (type === 'full') {
      const incomes = await Income.findAll({
        where: {
          userId,
          date: {
            [Op.between]: [
              new Date(targetYear, targetMonth - 1, 1),
              new Date(targetYear, targetMonth, 0),
            ],
          },
        },
        order: [['date', 'DESC']],
      });

      const expenses = await Expense.findAll({
        where: {
          userId,
          date: {
            [Op.between]: [
              new Date(targetYear, targetMonth - 1, 1),
              new Date(targetYear, targetMonth, 0),
            ],
          },
        },
        order: [['date', 'DESC']],
      });

      csv = 'TIPO,Fecha,Descripcion,Categoria,Monto\n';
      for (const inc of incomes) {
        csv += `INGRESO,${inc.date},${inc.description},,${inc.amount}\n`;
      }
      for (const exp of expenses) {
        csv += `GASTO,${exp.date},${exp.description},${exp.category},${exp.amount}\n`;
      }
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
    res.send('\uFEFF' + csv);
  } catch (error) {
    logger.error('Error exportando CSV', error);
    res.status(500).json({ message: 'Error al exportar CSV' });
  }
};
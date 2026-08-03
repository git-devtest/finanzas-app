import { Response } from 'express';
import { validationResult } from 'express-validator';
import { Income, BudgetRule } from '../models';
import { AuthRequest } from '../middleware/authMiddleware';
import { logger } from '../utils/logger';
import { Op } from 'sequelize';

export const getIncomes = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { year, month } = req.query;

    const where: any = { userId };
    if (year && month) {
      const startDate = new Date(parseInt(year as string), parseInt(month as string) - 1, 1);
      const endDate = new Date(parseInt(year as string), parseInt(month as string), 0);
      where.date = { [Op.between]: [startDate, endDate] };
    }

    const incomes = await Income.findAll({
      where,
      order: [['date', 'DESC']],
    });

    res.json(incomes);
  } catch (error) {
    logger.error('Error obteniendo ingresos', error);
    res.status(500).json({ message: 'Error al obtener ingresos' });
  }
};

export const createIncome = async (req: AuthRequest, res: Response) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const userId = req.user!.id;
    const { amount, description, date } = req.body;

    const incomeDate = new Date(date || new Date());
    const month = incomeDate.getMonth() + 1;
    const year = incomeDate.getFullYear();

    const income = await Income.create({
      userId,
      amount: parseFloat(amount),
      description,
      date: incomeDate,
    });

    // Crear regla 50-30-20 automáticamente
    const total = parseFloat(amount);
    await BudgetRule.create({
      userId,
      incomeId: income.id,
      totalIncome: total,
      necesidades: total * 0.5,
      deseos: total * 0.3,
      ahorro: total * 0.2,
      necesidadesUsed: 0,
      deseosUsed: 0,
      ahorroUsed: 0,
      month,
      year,
    });

    logger.info('Ingreso creado', { userId, incomeId: income.id });
    res.status(201).json({ message: 'Ingreso registrado exitosamente', income });
  } catch (error) {
    logger.error('Error creando ingreso', error);
    res.status(500).json({ message: 'Error al registrar ingreso' });
  }
};

export const updateIncome = async (req: AuthRequest, res: Response) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const userId = req.user!.id;
    const { id } = req.params;
    const { amount, description, date } = req.body;

    const income = await Income.findOne({ where: { id, userId } });
    if (!income) {
      res.status(404).json({ message: 'Ingreso no encontrado' });
      return;
    }

    const oldAmount = parseFloat(income.amount as any);
    const newAmount = parseFloat(amount);

    income.amount = newAmount;
    income.description = description || income.description;
    if (date) income.date = new Date(date);
    await income.save();

    // Actualizar regla 50-30-20 si cambió el monto
    if (oldAmount !== newAmount) {
      const budgetRule = await BudgetRule.findOne({ where: { incomeId: id, userId } });
      if (budgetRule) {
        budgetRule.totalIncome = newAmount;
        budgetRule.necesidades = newAmount * 0.5;
        budgetRule.deseos = newAmount * 0.3;
        budgetRule.ahorro = newAmount * 0.2;
        await budgetRule.save();
      }
    }

    res.json({ message: 'Ingreso actualizado exitosamente', income });
  } catch (error) {
    logger.error('Error actualizando ingreso', error);
    res.status(500).json({ message: 'Error al actualizar ingreso' });
  }
};

export const deleteIncome = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { id } = req.params;

    const income = await Income.findOne({ where: { id, userId } });
    if (!income) {
      res.status(404).json({ message: 'Ingreso no encontrado' });
      return;
    }

    await BudgetRule.destroy({ where: { incomeId: id, userId } });
    await income.destroy();

    res.json({ message: 'Ingreso eliminado exitosamente' });
  } catch (error) {
    logger.error('Error eliminando ingreso', error);
    res.status(500).json({ message: 'Error al eliminar ingreso' });
  }
};
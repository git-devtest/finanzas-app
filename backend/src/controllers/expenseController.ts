import { Response } from 'express';
import { validationResult } from 'express-validator';
import { Expense, BudgetRule } from '../models';
import { AuthRequest } from '../middleware/authMiddleware';
import { logger } from '../utils/logger';
import { RuleCategory } from '../models/Expense';
import { Op } from 'sequelize';

export const getExpenses = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { year, month, category } = req.query;

    const where: any = { userId };
    if (year && month) {
      const startDate = new Date(parseInt(year as string), parseInt(month as string) - 1, 1);
      const endDate = new Date(parseInt(year as string), parseInt(month as string), 0);
      where.date = { [Op.between]: [startDate, endDate] };
    }
    if (category) {
      where.category = category;
    }

    const expenses = await Expense.findAll({
      where,
      order: [['date', 'DESC']],
    });

    res.json(expenses);
  } catch (error) {
    logger.error('Error obteniendo gastos', error);
    res.status(500).json({ message: 'Error al obtener gastos' });
  }
};

export const createExpense = async (req: AuthRequest, res: Response) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const userId = req.user!.id;
    const { amount, description, category, date } = req.body;

    const expenseDate = new Date(date || new Date());
    const month = expenseDate.getMonth() + 1;
    const year = expenseDate.getFullYear();

    const expense = await Expense.create({
      userId,
      amount: parseFloat(amount),
      description,
      category: category as RuleCategory,
      date: expenseDate,
    });

    // Actualizar BudgetRule del mes
    const budgetRules = await BudgetRule.findAll({
      where: { userId, month, year },
      order: [['createdAt', 'DESC']],
    });

    const alerts: string[] = [];

    for (const rule of budgetRules) {
      const field = `${category}Used` as 'necesidadesUsed' | 'deseosUsed' | 'ahorroUsed';
      const limitField = category as 'necesidades' | 'deseos' | 'ahorro';
      const currentUsed = parseFloat(rule[field] as any) + parseFloat(amount);
      rule[field] = currentUsed;
      await rule.save();

      const limit = parseFloat(rule[limitField] as any);
      const percentage = (currentUsed / limit) * 100;

      if (percentage >= 100) {
        alerts.push(`Has superado el 100% del presupuesto de ${category} para este mes.`);
      } else if (percentage >= 90) {
        alerts.push(`Has usado el ${percentage.toFixed(0)}% del presupuesto de ${category}.`);
      }
    }

    logger.info('Gasto creado', { userId, expenseId: expense.id });
    res.status(201).json({
      message: 'Gasto registrado exitosamente',
      expense,
      alerts,
    });
  } catch (error) {
    logger.error('Error creando gasto', error);
    res.status(500).json({ message: 'Error al registrar gasto' });
  }
};

export const updateExpense = async (req: AuthRequest, res: Response) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      res.status(400).json({ errors: errors.array() });
      return;
    }

    const userId = req.user!.id;
    const { id } = req.params;
    const { amount, description, category, date } = req.body;

    const expense = await Expense.findOne({ where: { id, userId } });
    if (!expense) {
      res.status(404).json({ message: 'Gasto no encontrado' });
      return;
    }

    const oldAmount = parseFloat(expense.amount as any);
    const oldCategory = expense.category;
    const oldDate = new Date(expense.date);
    const oldMonth = oldDate.getMonth() + 1;
    const oldYear = oldDate.getFullYear();

    // Revertir monto anterior en BudgetRule
    const oldBudgetRules = await BudgetRule.findAll({
      where: { userId, month: oldMonth, year: oldYear },
      order: [['createdAt', 'DESC']],
    });
    for (const rule of oldBudgetRules) {
      const field = `${oldCategory}Used` as 'necesidadesUsed' | 'deseosUsed' | 'ahorroUsed';
      rule[field] = parseFloat(rule[field] as any) - oldAmount;
      await rule.save();
    }

    expense.amount = parseFloat(amount);
    expense.description = description || expense.description;
    expense.category = category || expense.category;
    if (date) expense.date = new Date(date);
    await expense.save();

    // Aplicar nuevo monto
    const newDate = new Date(date || expense.date);
    const newMonth = newDate.getMonth() + 1;
    const newYear = newDate.getFullYear();
    const newCategory = expense.category;
    const newAmountVal = parseFloat(amount);

    const newBudgetRules = await BudgetRule.findAll({
      where: { userId, month: newMonth, year: newYear },
      order: [['createdAt', 'DESC']],
    });
    for (const rule of newBudgetRules) {
      const field = `${newCategory}Used` as 'necesidadesUsed' | 'deseosUsed' | 'ahorroUsed';
      rule[field] = parseFloat(rule[field] as any) + newAmountVal;
      await rule.save();
    }

    res.json({ message: 'Gasto actualizado exitosamente', expense });
  } catch (error) {
    logger.error('Error actualizando gasto', error);
    res.status(500).json({ message: 'Error al actualizar gasto' });
  }
};

export const deleteExpense = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { id } = req.params;

    const expense = await Expense.findOne({ where: { id, userId } });
    if (!expense) {
      res.status(404).json({ message: 'Gasto no encontrado' });
      return;
    }

    const amount = parseFloat(expense.amount as any);
    const category = expense.category;
    const date = new Date(expense.date);
    const month = date.getMonth() + 1;
    const year = date.getFullYear();

    const budgetRules = await BudgetRule.findAll({
      where: { userId, month, year },
      order: [['createdAt', 'DESC']],
    });
    for (const rule of budgetRules) {
      const field = `${category}Used` as 'necesidadesUsed' | 'deseosUsed' | 'ahorroUsed';
      rule[field] = parseFloat(rule[field] as any) - amount;
      await rule.save();
    }

    await expense.destroy();
    res.json({ message: 'Gasto eliminado exitosamente' });
  } catch (error) {
    logger.error('Error eliminando gasto', error);
    res.status(500).json({ message: 'Error al eliminar gasto' });
  }
};
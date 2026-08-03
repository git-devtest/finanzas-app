import User from './User';
import Income from './Income';
import Expense from './Expense';
import BudgetRule from './BudgetRule';

// Un usuario tiene muchos ingresos
User.hasMany(Income, { foreignKey: 'userId', as: 'incomes' });
Income.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// Un usuario tiene muchos gastos
User.hasMany(Expense, { foreignKey: 'userId', as: 'expenses' });
Expense.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// Un usuario tiene muchas reglas de presupuesto
User.hasMany(BudgetRule, { foreignKey: 'userId', as: 'budgetRules' });
BudgetRule.belongsTo(User, { foreignKey: 'userId', as: 'user' });

// Un ingreso genera una regla de presupuesto
Income.hasOne(BudgetRule, { foreignKey: 'incomeId', as: 'budgetRule' });
BudgetRule.belongsTo(Income, { foreignKey: 'incomeId', as: 'income' });

export { User, Income, Expense, BudgetRule };
import sequelize from '../config/database';
import { User, Income, Expense, BudgetRule } from '../models';

const syncDatabase = async () => {
  try {
    await sequelize.sync({ alter: true });
    console.log('✅ Base de datos sincronizada correctamente.');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error sincronizando la base de datos:', error);
    process.exit(1);
  }
};

syncDatabase();
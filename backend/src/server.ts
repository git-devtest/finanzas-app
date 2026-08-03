import app from './app';
import sequelize from './config/database';
import { logger } from './utils/logger';
import { User, Income, Expense, BudgetRule } from './models';

const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    await sequelize.authenticate();
    logger.info('Conexión a PostgreSQL establecida.');

    await sequelize.sync({ alter: true });
    logger.info('Modelos sincronizados con la base de datos.');

    app.listen(PORT, () => {
      logger.info(`Servidor corriendo en http://localhost:${PORT}`);
    });
  } catch (error) {
    logger.error('Error iniciando servidor:', error);
    process.exit(1);
  }
};

startServer();
import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';

interface BudgetRuleAttributes {
  id: string;
  userId: string;
  incomeId: string;
  totalIncome: number;
  necesidades: number;
  deseos: number;
  ahorro: number;
  necesidadesUsed: number;
  deseosUsed: number;
  ahorroUsed: number;
  month: number;
  year: number;
  createdAt?: Date;
  updatedAt?: Date;
}

interface BudgetRuleCreationAttributes extends Optional<BudgetRuleAttributes, 'id'> {}

class BudgetRule extends Model<BudgetRuleAttributes, BudgetRuleCreationAttributes> implements BudgetRuleAttributes {
  public id!: string;
  public userId!: string;
  public incomeId!: string;
  public totalIncome!: number;
  public necesidades!: number;
  public deseos!: number;
  public ahorro!: number;
  public necesidadesUsed!: number;
  public deseosUsed!: number;
  public ahorroUsed!: number;
  public month!: number;
  public year!: number;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

BudgetRule.init(
  {
    id: {
      type: DataTypes.UUID,
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    userId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'user_id',
    },
    incomeId: {
      type: DataTypes.UUID,
      allowNull: false,
      field: 'income_id',
    },
    totalIncome: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      field: 'total_income',
    },
    necesidades: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
    },
    deseos: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
    },
    ahorro: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
    },
    necesidadesUsed: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0,
      field: 'necesidades_used',
    },
    deseosUsed: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0,
      field: 'deseos_used',
    },
    ahorroUsed: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      defaultValue: 0,
      field: 'ahorro_used',
    },
    month: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    year: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
  {
    sequelize,
    tableName: 'budget_rules',
    timestamps: true,
    underscored: true,
  }
);

export default BudgetRule;
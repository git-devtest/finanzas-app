import { DataTypes, Model, Optional } from 'sequelize';
import sequelize from '../config/database';

interface IncomeAttributes {
  id: string;
  userId: string;
  amount: number;
  description: string;
  date: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

interface IncomeCreationAttributes extends Optional<IncomeAttributes, 'id'> {}

class Income extends Model<IncomeAttributes, IncomeCreationAttributes> implements IncomeAttributes {
  public id!: string;
  public userId!: string;
  public amount!: number;
  public description!: string;
  public date!: Date;
  public readonly createdAt!: Date;
  public readonly updatedAt!: Date;
}

Income.init(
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
    amount: {
      type: DataTypes.DECIMAL(12, 2),
      allowNull: false,
      validate: { min: 0.01 },
    },
    description: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    date: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: 'incomes',
    timestamps: true,
    underscored: true,
  }
);

export default Income;
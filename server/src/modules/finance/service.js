import { query, queryOne, transaction } from '../../config/database.js';
import { badRequest, conflict, notFound } from '../../utils/ApiError.js';
import { buildPagination, getPagination } from '../../utils/response.js';

const EXPENSE_SELECT = `SELECT e.id, e.user_id AS userId, e.budget_id AS budgetId, e.category, e.amount,
  e.description, e.spent_at AS spentAt, e.created_at AS createdAt, e.updated_at AS updatedAt,
  b.month AS budgetMonth
  FROM expenses e LEFT JOIN budgets b ON b.id = e.budget_id`;

const BUDGET_SELECT = `SELECT b.id, b.user_id AS userId, b.month, b.total_limit AS totalLimit,
  b.created_at AS createdAt, b.updated_at AS updatedAt FROM budgets b`;

const CATEGORY_SELECT = `SELECT bc.id, bc.budget_id AS budgetId, bc.category, bc.limit_amount AS limitAmount,
  b.month FROM budget_categories bc JOIN budgets b ON b.id = bc.budget_id`;

const SAVINGS_SELECT = `SELECT id, user_id AS userId, title, target_amount AS targetAmount,
  current_amount AS currentAmount, target_date AS targetDate, status,
  created_at AS createdAt, updated_at AS updatedAt FROM savings_goals`;

const formatMonth = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

const currentMonth = () => formatMonth(new Date());

const monthRange = (month) => {
  const [year, number] = String(month).split('-').map(Number);
  const start = new Date(year, number - 1, 1);
  const end = new Date(year, number, 1);
  return { start, end };
};

const getExpenseRow = async (userId, expenseId) => {
  const expense = await queryOne(`${EXPENSE_SELECT} WHERE e.id = ? AND e.user_id = ?`, [expenseId, userId]);
  if (!expense) throw notFound('Expense not found');
  return expense;
};

const getBudgetRow = async (userId, budgetId) => {
  const budget = await queryOne(`${BUDGET_SELECT} WHERE b.id = ? AND b.user_id = ?`, [budgetId, userId]);
  if (!budget) throw notFound('Budget not found');
  return budget;
};

const getSavingsRow = async (userId, savingsId) => {
  const goal = await queryOne(`${SAVINGS_SELECT} WHERE id = ? AND user_id = ?`, [savingsId, userId]);
  if (!goal) throw notFound('Savings goal not found');
  return goal;
};

const requireBudgetOwnership = async (userId, budgetId) => {
  if (!budgetId) return null;
  const budget = await queryOne('SELECT id FROM budgets WHERE id = ? AND user_id = ?', [budgetId, userId]);
  if (!budget) throw badRequest('Budget does not belong to you');
  return budgetId;
};

const replaceCategories = async (connection, budgetId, categories) => {
  await connection.execute('DELETE FROM budget_categories WHERE budget_id = ?', [budgetId]);
  for (const category of categories || []) {
    await connection.execute(
      `INSERT INTO budget_categories (budget_id, category, limit_amount) VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE limit_amount = VALUES(limit_amount)`,
      [budgetId, category.category, category.limitAmount],
    );
  }
};

export async function overview(userId) {
  const month = currentMonth();
  const { start, end } = monthRange(month);
  const trendStart = new Date(start.getFullYear(), start.getMonth() - 5, 1);
  const [
    budgetRow,
    categoryBudgets,
    expenses,
    savingsGoals,
    breakdownRows,
    trendRows,
    spentRow,
    savingsTotals,
  ] = await Promise.all([
    queryOne(`${BUDGET_SELECT} WHERE b.user_id = ? AND b.month = ?`, [userId, month]),
    query(`${CATEGORY_SELECT} WHERE b.user_id = ? AND b.month = ? ORDER BY bc.category`, [userId, month]),
    query(`${EXPENSE_SELECT} WHERE e.user_id = ? AND e.spent_at >= ? AND e.spent_at < ? ORDER BY e.spent_at DESC, e.id DESC LIMIT 100`, [userId, start, end]),
    query(`${SAVINGS_SELECT} WHERE user_id = ? ORDER BY status = 'active' DESC, target_date IS NULL, target_date, id`, [userId]),
    query(
      `SELECT category, COUNT(*) AS count, SUM(amount) AS total FROM expenses
       WHERE user_id = ? AND spent_at >= ? AND spent_at < ? GROUP BY category ORDER BY total DESC`,
      [userId, start, end],
    ),
    query(
      `SELECT DATE_FORMAT(spent_at, '%Y-%m') AS month, SUM(amount) AS total FROM expenses
       WHERE user_id = ? AND spent_at >= ? GROUP BY DATE_FORMAT(spent_at, '%Y-%m') ORDER BY month`,
      [userId, trendStart],
    ),
    queryOne('SELECT COALESCE(SUM(amount), 0) AS total FROM expenses WHERE user_id = ? AND spent_at >= ? AND spent_at < ?', [userId, start, end]),
    queryOne('SELECT COALESCE(SUM(target_amount), 0) AS target, COALESCE(SUM(current_amount), 0) AS saved FROM savings_goals WHERE user_id = ?', [userId]),
  ]);

  const trendMap = new Map(trendRows.map((row) => [row.month, Number(row.total)]));
  const monthlyTrend = [];
  for (let index = 5; index >= 0; index -= 1) {
    const date = new Date(trendStart.getFullYear(), trendStart.getMonth() + index, 1);
    const key = formatMonth(date);
    monthlyTrend.push({
      month: key,
      label: date.toLocaleDateString('en-US', { month: 'short' }),
      total: Number(trendMap.get(key) || 0),
    });
  }

  const totalLimit = Number(budgetRow?.totalLimit || 0);
  const totalSpent = Number(spentRow.total);
  const savingsTarget = Number(savingsTotals.target);
  const savingsSaved = Number(savingsTotals.saved);

  return {
    month,
    budget: budgetRow ? { ...budgetRow, totalLimit, spent: totalSpent, remaining: totalLimit - totalSpent } : null,
    categoryBudgets: categoryBudgets.map((row) => ({ ...row, limitAmount: Number(row.limitAmount) })),
    expenses,
    savingsGoals: savingsGoals.map((row) => ({
      ...row,
      progress: Number(row.targetAmount) > 0 ? Math.round((Number(row.currentAmount) / Number(row.targetAmount)) * 100) : 0,
    })),
    totals: {
      budgetLimit: totalLimit,
      totalSpent,
      remaining: totalLimit - totalSpent,
      savingsTarget,
      savingsSaved,
      savingsProgress: savingsTarget > 0 ? Math.round((savingsSaved / savingsTarget) * 100) : 0,
    },
    categoryBreakdown: breakdownRows.map((row) => ({ ...row, total: Number(row.total) })),
    monthlyTrend,
  };
}

export async function listExpenses(userId, filters) {
  const { page, limit, offset } = getPagination(filters);
  const where = ['e.user_id = ?'];
  const params = [userId];
  if (filters.search) {
    where.push('e.description LIKE ?');
    params.push(`%${String(filters.search).trim()}%`);
  }
  if (filters.category) {
    where.push('e.category = ?');
    params.push(String(filters.category));
  }
  if (filters.from) {
    where.push('e.spent_at >= ?');
    params.push(filters.from);
  }
  if (filters.to) {
    where.push('e.spent_at <= ?');
    params.push(filters.to);
  }
  const whereSql = where.join(' AND ');
  const countRow = await queryOne(`SELECT COUNT(*) AS total FROM expenses e WHERE ${whereSql}`, params);
  const rows = await query(
    `${EXPENSE_SELECT} WHERE ${whereSql} ORDER BY e.spent_at DESC, e.id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset],
  );
  return { items: rows, pagination: buildPagination(Number(countRow.total), page, limit) };
}

export function getExpense(userId, expenseId) {
  return getExpenseRow(userId, expenseId);
}

export async function createExpense(userId, payload) {
  await requireBudgetOwnership(userId, payload.budgetId);
  const result = await query(
    `INSERT INTO expenses (user_id, budget_id, category, amount, description, spent_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [userId, payload.budgetId || null, payload.category, payload.amount, payload.description || null, payload.spentAt],
  );
  return getExpenseRow(userId, result.insertId);
}

export async function updateExpense(userId, expenseId, payload) {
  await getExpenseRow(userId, expenseId);
  await requireBudgetOwnership(userId, payload.budgetId);
  const fields = [];
  const params = [];
  const values = {
    budget_id: payload.budgetId === undefined ? undefined : (payload.budgetId || null),
    category: payload.category,
    amount: payload.amount,
    description: payload.description,
    spent_at: payload.spentAt,
  };
  Object.entries(values).forEach(([column, value]) => {
    if (value !== undefined) {
      fields.push(`${column} = ?`);
      params.push(value);
    }
  });
  if (fields.length) {
    await query(`UPDATE expenses SET ${fields.join(', ')} WHERE id = ? AND user_id = ?`, [...params, expenseId, userId]);
  }
  return getExpenseRow(userId, expenseId);
}

export async function deleteExpense(userId, expenseId) {
  await getExpenseRow(userId, expenseId);
  await query('DELETE FROM expenses WHERE id = ? AND user_id = ?', [expenseId, userId]);
  return { id: Number(expenseId) };
}

export async function getBudget(userId, month = currentMonth()) {
  const budget = await queryOne(`${BUDGET_SELECT} WHERE b.user_id = ? AND b.month = ?`, [userId, month]);
  const categories = await query(
    `${CATEGORY_SELECT} WHERE b.user_id = ? AND b.month = ? ORDER BY bc.id`,
    [userId, month],
  );
  const range = monthRange(month);
  const spentRow = await queryOne(
    'SELECT COALESCE(SUM(amount), 0) AS total FROM expenses WHERE user_id = ? AND spent_at >= ? AND spent_at < ?',
    [userId, range.start, range.end],
  );
  const totalSpent = Number(spentRow.total);
  const totalLimit = Number(budget?.totalLimit || 0);
  return {
    month,
    budget: budget ? { ...budget, totalLimit, spent: totalSpent, remaining: totalLimit - totalSpent } : null,
    categories,
    categoryBudgets: categories,
    spent: totalSpent,
    remaining: totalLimit - totalSpent,
  };
}

export async function saveBudget(userId, payload, budgetId = null) {
  const requestedMonth = payload.month || currentMonth();
  let targetId = budgetId;
  if (!targetId) {
    const existing = await queryOne('SELECT id FROM budgets WHERE user_id = ? AND month = ?', [userId, requestedMonth]);
    if (existing) targetId = existing.id;
  }
  const existingBudget = targetId ? await getBudgetRow(userId, targetId) : null;
  const month = payload.month || (existingBudget ? existingBudget.month : requestedMonth);
  const totalLimit = payload.totalLimit !== undefined ? payload.totalLimit : Number(existingBudget?.totalLimit || 0);
  const duplicate = await queryOne('SELECT id FROM budgets WHERE user_id = ? AND month = ?', [userId, month]);
  if (duplicate && Number(duplicate.id) !== Number(targetId)) {
    throw conflict('A budget already exists for this month');
  }
  const categories = payload.categories === undefined ? undefined : (payload.categories || []);
  const savedId = await transaction(async (connection) => {
    if (targetId) {
      await connection.execute(
        'UPDATE budgets SET month = ?, total_limit = ? WHERE id = ? AND user_id = ?',
        [month, totalLimit, targetId, userId],
      );
    } else {
      const [result] = await connection.execute(
        'INSERT INTO budgets (user_id, month, total_limit) VALUES (?, ?, ?)',
        [userId, month, totalLimit],
      );
      targetId = result.insertId;
    }
    if (categories !== undefined) await replaceCategories(connection, targetId, categories);
    return targetId;
  });
  const result = await getBudget(userId, month);
  return { ...result, id: Number(savedId), budgetId: Number(savedId) };
}

export function updateBudget(userId, budgetId, payload) {
  return saveBudget(userId, payload, budgetId);
}

export async function listSavings(userId, filters) {
  const { page, limit, offset } = getPagination(filters);
  const countRow = await queryOne('SELECT COUNT(*) AS total FROM savings_goals WHERE user_id = ?', [userId]);
  const rows = await query(
    `${SAVINGS_SELECT} WHERE user_id = ? ORDER BY status = 'active' DESC, target_date IS NULL, target_date, id DESC LIMIT ? OFFSET ?`,
    [userId, limit, offset],
  );
  return { items: rows, pagination: buildPagination(Number(countRow.total), page, limit) };
}

export function getSavings(userId, savingsId) {
  return getSavingsRow(userId, savingsId);
}

export async function createSavings(userId, payload) {
  const result = await query(
    `INSERT INTO savings_goals (user_id, title, target_amount, current_amount, target_date, status)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [userId, payload.title.trim(), payload.targetAmount, payload.currentAmount || 0, payload.targetDate || null, payload.status || 'active'],
  );
  return getSavingsRow(userId, result.insertId);
}

export async function updateSavings(userId, savingsId, payload) {
  await getSavingsRow(userId, savingsId);
  await query(
    `UPDATE savings_goals SET title = ?, target_amount = ?, current_amount = ?, target_date = ?, status = ?
     WHERE id = ? AND user_id = ?`,
    [payload.title, payload.targetAmount, payload.currentAmount, payload.targetDate, payload.status, savingsId, userId],
  );
  return getSavingsRow(userId, savingsId);
}

export async function deleteSavings(userId, savingsId) {
  await getSavingsRow(userId, savingsId);
  await query('DELETE FROM savings_goals WHERE id = ? AND user_id = ?', [savingsId, userId]);
  return { id: Number(savingsId) };
}

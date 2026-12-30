import { useState } from 'react';
import toast from 'react-hot-toast';
import { PageHeader, LoadingState, ErrorState, EmptyState, StatCard, asList, formatDate } from '../components/common/UI.jsx';
import useApiResource from '../hooks/useApiResource.js';
import api, { getErrorMessage } from '../services/api.js';

const categories = ['transport', 'food', 'accommodation', 'tuition', 'internet', 'academic materials', 'personal', 'other'];

export default function FinancePage() {
  const overview = useApiResource(() => api.get('/finance/overview'), []);
  const expenses = useApiResource(() => api.get('/finance/expenses', { params: { limit: 30 } }), []);
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('food');
  const [spentAt, setSpentAt] = useState(new Date().toISOString().slice(0, 10));

  const addExpense = async (event) => {
    event.preventDefault();
    try {
      await api.post('/finance/expenses', { amount: Number(amount), category, spentAt });
      setAmount('');
      toast.success('Expense recorded');
      expenses.reload();
      overview.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const removeExpense = async (id) => {
    try {
      await api.delete(`/finance/expenses/${id}`);
      expenses.reload();
      overview.reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const expenseItems = asList(expenses.data, 'expenses');

  return (
    <div>
      <PageHeader title="Finance" subtitle="Track spending, manage budgets and reach your savings goals." />
      {overview.data && (
        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <StatCard label="Spent this month" value={overview.data.monthSpent ?? overview.data.totalExpenses ?? '—'} />
          <StatCard label="Budget limit" value={overview.data.budget?.totalLimit ?? overview.data.budgetLimit ?? '—'} />
          <StatCard label="Savings goals" value={overview.data.savingsGoalsCount ?? '—'} />
        </div>
      )}

      <form onSubmit={addExpense} className="card mb-6 grid gap-3 p-4 sm:grid-cols-4">
        <input type="number" step="0.01" min="0.01" className="input" placeholder="Amount" required value={amount} onChange={(e) => setAmount(e.target.value)} />
        <select className="input" value={category} onChange={(e) => setCategory(e.target.value)}>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <input type="date" className="input" required value={spentAt} onChange={(e) => setSpentAt(e.target.value)} />
        <button type="submit" className="btn-primary">Add expense</button>
      </form>

      {expenses.loading && <LoadingState />}
      {expenses.error && <ErrorState message={expenses.error} onRetry={expenses.reload} />}
      {!expenses.loading && !expenses.error && expenseItems.length === 0 && <EmptyState title="No expenses recorded" />}
      <ul className="space-y-2">
        {expenseItems.map((exp) => (
          <li key={exp.id} className="card flex items-center justify-between p-4 text-sm">
            <div>
              <p className="font-medium text-ink-900">{exp.category} — {exp.amount}</p>
              <p className="text-xs text-ink-500">{formatDate(exp.spentAt || exp.spent_at)} {exp.description ? `· ${exp.description}` : ''}</p>
            </div>
            <button type="button" className="text-xs text-red-600 hover:underline" onClick={() => removeExpense(exp.id)}>Remove</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

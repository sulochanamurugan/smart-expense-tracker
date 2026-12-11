import { useState } from 'react';
import {
  formatDateISO,
  formatMoney,
  getCurrentMonthTransactions,
  parseQuickInput,
} from '../data/defaults';
import TransactionRow from './TransactionRow';

export default function HomeView({
  transactions,
  categories,
  settings,
  getCategory,
  onQuickAdd,
  onOpenModal,
  onEditTx,
  onNavigate,
}) {
  const [quickText, setQuickText] = useState('');
  const [sentiment, setSentiment] = useState(null);

  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const daysRemaining = Math.max(1, daysInMonth - now.getDate() + 1);

  const monthTxs = getCurrentMonthTransactions(transactions);
  const recurringTotal = monthTxs
    .filter((t) => t.isRecurring)
    .reduce((s, t) => s + t.amount, 0);
  const variableSpent = monthTxs
    .filter((t) => !t.isRecurring)
    .reduce((s, t) => s + t.amount, 0);

  const totalSpent = recurringTotal + variableSpent;
  const budget = settings.monthlyBudget;
  const remainingBudget = budget - totalSpent;
  const safeToday = remainingBudget / daysRemaining;

  let statusClass = '';
  let statusText = 'On Track';
  if (safeToday < 0) {
    statusClass = 'status-red';
    statusText = 'Over Budget';
  } else if (safeToday < (budget / daysInMonth) * 0.5) {
    statusClass = 'status-amber';
    statusText = 'Tight';
  }

  const pct = Math.min(100, Math.round((totalSpent / budget) * 100));
  const parsedPreview = parseQuickInput(quickText, categories);

  const recent = [...transactions]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 5);

  const handleQuickSubmit = (e) => {
    e.preventDefault();
    if (!parsedPreview || parsedPreview.amount <= 0) return;
    onQuickAdd({
      id: crypto.randomUUID(),
      amount: parsedPreview.amount,
      categoryId: parsedPreview.category.id,
      date: formatDateISO(new Date()),
      note: parsedPreview.note,
      sentiment,
      isRecurring: false,
    });
    setQuickText('');
    setSentiment(null);
  };

  return (
    <section className="view active">
      <div className={`hero-card ${statusClass}`}>
        <div className="hero-top">
          <span className="hero-label">Safe-to-Spend Today</span>
          <span className="status-badge">{statusText}</span>
        </div>
        <div className="hero-amount">
          {formatMoney(Math.max(0, safeToday), settings.currency)}
        </div>
        <p className="hero-sub">
          {safeToday >= 0
            ? `${formatMoney(remainingBudget, settings.currency)} left across ${daysRemaining} day${daysRemaining > 1 ? 's' : ''}`
            : `Over monthly budget by ${formatMoney(Math.abs(remainingBudget), settings.currency)}`}
        </p>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${pct}%` }} />
        </div>
        <div className="hero-stats">
          <div>
            <span className="stat-label">Spent</span>
            <span className="stat-val">{formatMoney(variableSpent, settings.currency)}</span>
          </div>
          <div>
            <span className="stat-label">Recurring</span>
            <span className="stat-val">{formatMoney(recurringTotal, settings.currency)}</span>
          </div>
          <div>
            <span className="stat-label">Budget</span>
            <span className="stat-val">{formatMoney(budget, settings.currency)}</span>
          </div>
        </div>
      </div>

      <div className="quick-add-card">
        <div className="quick-add-header">
          <span className="section-title">Quick Add</span>
          <button type="button" className="link-btn" onClick={onOpenModal}>
            + Detailed
          </button>
        </div>
        <form onSubmit={handleQuickSubmit} className="quick-add-form">
          <input
            type="text"
            className="quick-input"
            placeholder='Try "12.50 coffee" or "45 uber"'
            value={quickText}
            onChange={(e) => setQuickText(e.target.value)}
            autoComplete="off"
          />
          <button type="submit" className="btn-primary">
            Add
          </button>
        </form>
        <div className="quick-preview-row">
          <div className="parse-preview">
            {parsedPreview
              ? `Detected: ${formatMoney(parsedPreview.amount, settings.currency)} · ${parsedPreview.category.icon} ${parsedPreview.category.name}`
              : 'Type amount + item to auto-detect category'}
          </div>
          <div className="sentiment-toggle" role="group" aria-label="Spending sentiment">
            <button
              type="button"
              className={`sentiment-btn ${sentiment === 'worth_it' ? 'active' : ''}`}
              data-sentiment="worth_it"
              onClick={() => setSentiment(sentiment === 'worth_it' ? null : 'worth_it')}
            >
              👍 Worth it
            </button>
            <button
              type="button"
              className={`sentiment-btn ${sentiment === 'impulse' ? 'active' : ''}`}
              data-sentiment="impulse"
              onClick={() => setSentiment(sentiment === 'impulse' ? null : 'impulse')}
            >
              😅 Impulse
            </button>
          </div>
        </div>
      </div>

      <div className="section-block">
        <div className="section-header">
          <h2 className="section-title">Recent Activity</h2>
          <button type="button" className="link-btn" onClick={() => onNavigate('history')}>
            See all →
          </button>
        </div>
        <div className="tx-list">
          {recent.length ? (
            recent.map((tx) => (
              <TransactionRow
                key={tx.id}
                tx={tx}
                category={getCategory(tx.categoryId)}
                currency={settings.currency}
                onSelect={onEditTx}
              />
            ))
          ) : (
            <div className="empty-state">
              No expenses yet. Try typing &quot;12 coffee&quot; above!
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

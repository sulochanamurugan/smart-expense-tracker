import {
  calculateNoSpendStats,
  formatMoney,
  getCurrentMonthTransactions,
} from '../data/defaults';
import TransactionRow from './TransactionRow';

export default function InsightsView({
  transactions,
  currency,
  getCategory,
  onEditTx,
}) {
  const monthTxs = getCurrentMonthTransactions(transactions);
  const total = monthTxs.reduce((s, t) => s + t.amount, 0);

  const totalsByCat = {};
  for (const tx of monthTxs) {
    totalsByCat[tx.categoryId] = (totalsByCat[tx.categoryId] || 0) + tx.amount;
  }

  const ranked = Object.entries(totalsByCat)
    .map(([id, amt]) => ({ cat: getCategory(id), amt }))
    .sort((a, b) => b.amt - a.amt);

  const radius = 60;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  const segments = ranked.map((item) => {
    const seg = total > 0 ? (item.amt / total) * circumference : 0;
    const currentOffset = offset;
    offset += seg;
    return { ...item, seg, offset: currentOffset };
  });

  const worthTotal = monthTxs
    .filter((t) => t.sentiment === 'worth_it')
    .reduce((s, t) => s + t.amount, 0);
  const impulseTotal = monthTxs
    .filter((t) => t.sentiment === 'impulse')
    .reduce((s, t) => s + t.amount, 0);

  const { year, month, todayDay, spentDays, noSpendCount } =
    calculateNoSpendStats(transactions);
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const recurring = transactions.filter((t) => t.isRecurring);
  const recurringMonthly = recurring.reduce((s, t) => s + t.amount, 0);

  return (
    <section className="view active">
      <div className="card">
        <h2 className="section-title">Spending by Category</h2>
        <div className="donut-layout">
          <svg className="donut-svg" viewBox="0 0 160 160">
            {total === 0 ? (
              <circle
                cx="80"
                cy="80"
                r={radius}
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="20"
              />
            ) : (
              segments.map((s) => (
                <circle
                  key={s.cat.id}
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  stroke={s.cat.color}
                  strokeWidth="20"
                  strokeDasharray={`${s.seg} ${circumference - s.seg}`}
                  strokeDashoffset={-s.offset}
                />
              ))
            )}
          </svg>
          <div className="donut-center-text">
            <span className="donut-label">Total</span>
            <span className="donut-total">{formatMoney(total, currency)}</span>
          </div>
        </div>

        <div className="category-bars">
          {ranked.length ? (
            ranked.map((item) => {
              const pct = total ? Math.round((item.amt / total) * 100) : 0;
              return (
                <div key={item.cat.id} className="cat-bar-row">
                  <div className="cat-bar-top">
                    <span>
                      {item.cat.icon} {item.cat.name}
                    </span>
                    <span>
                      {formatMoney(item.amt, currency)} ({pct}%)
                    </span>
                  </div>
                  <div className="cat-bar-track">
                    <div
                      className="cat-bar-fill"
                      style={{ width: `${pct}%`, background: item.cat.color }}
                    />
                  </div>
                </div>
              );
            })
          ) : (
            <p className="muted-text">Add expenses to see category breakdown.</p>
          )}
        </div>
      </div>

      <div className="card">
        <h2 className="section-title">Mindful Spending</h2>
        <p className="muted-text">How your tagged purchases felt this month</p>
        <div className="sentiment-cards">
          <div className="mini-stat worth">
            <span className="mini-emoji">👍</span>
            <div>
              <div className="mini-label">Worth It</div>
              <div className="mini-value">{formatMoney(worthTotal, currency)}</div>
            </div>
          </div>
          <div className="mini-stat impulse">
            <span className="mini-emoji">😅</span>
            <div>
              <div className="mini-label">Impulse</div>
              <div className="mini-value">{formatMoney(impulseTotal, currency)}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="section-header">
          <h2 className="section-title">No-Spend Calendar</h2>
          <span className="badge-green">{noSpendCount} no-spend days</span>
        </div>
        <p className="muted-text">
          Green days = $0 discretionary spending (excluding fixed bills)
        </p>
        <div className="calendar-weekdays">
          <span>S</span>
          <span>M</span>
          <span>T</span>
          <span>W</span>
          <span>T</span>
          <span>F</span>
          <span>S</span>
        </div>
        <div className="calendar-grid">
          {Array.from({ length: firstWeekday }).map((_, idx) => (
            <div key={`empty-${idx}`} className="cal-day empty" />
          ))}
          {Array.from({ length: daysInMonth }).map((_, idx) => {
            const d = idx + 1;
            let cls = 'cal-day';
            if (d > todayDay) cls += ' future';
            else if (spentDays.has(d)) cls += ' spent';
            else cls += ' no-spend';
            if (d === todayDay) cls += ' today';
            return (
              <div key={d} className={cls}>
                {d}
              </div>
            );
          })}
        </div>
      </div>

      <div className="card">
        <div className="section-header">
          <h2 className="section-title">Subscription Radar</h2>
          <span className="stat-val">{formatMoney(recurringMonthly, currency)}/mo</span>
        </div>
        <div className="tx-list">
          {recurring.length ? (
            recurring.map((tx) => (
              <TransactionRow
                key={tx.id}
                tx={tx}
                category={getCategory(tx.categoryId)}
                currency={currency}
                onSelect={onEditTx}
              />
            ))
          ) : (
            <div className="empty-state">No recurring subscriptions marked yet.</div>
          )}
        </div>
      </div>
    </section>
  );
}

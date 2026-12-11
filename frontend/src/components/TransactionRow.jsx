import { formatMoney } from '../data/defaults';

export default function TransactionRow({ tx, category, currency, onSelect }) {
  const sentimentBadge =
    tx.sentiment === 'worth_it' ? '👍' : tx.sentiment === 'impulse' ? '😅' : '';

  return (
    <div className="tx-item" onClick={() => onSelect(tx)} role="button" tabIndex={0}>
      <div className="tx-left">
        <div
          className="tx-icon"
          style={{ background: `${category.color}20`, color: category.color }}
        >
          {category.icon}
        </div>
        <div className="tx-info">
          <div className="tx-title">
            {tx.note || category.name} {sentimentBadge}
          </div>
          <div className="tx-meta">
            {category.name} · {tx.date}
            {tx.isRecurring ? ' · 🔁 Recurring' : ''}
          </div>
        </div>
      </div>
      <div className="tx-amount">-{formatMoney(tx.amount, currency)}</div>
    </div>
  );
}

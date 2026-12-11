import { useState } from 'react';
import TransactionRow from './TransactionRow';

const FILTER_CHIPS = [
  { id: 'all', label: 'All' },
  { id: 'worth_it', label: '👍 Worth it' },
  { id: 'impulse', label: '😅 Impulse' },
  { id: 'recurring', label: '🔁 Recurring' },
];

export default function HistoryView({
  transactions,
  categories,
  currency,
  getCategory,
  onEditTx,
}) {
  const [query, setQuery] = useState('');
  const [selectedCat, setSelectedCat] = useState('all');
  const [chipFilter, setChipFilter] = useState('all');

  const lower = query.trim().toLowerCase();
  const filtered = transactions
    .filter((tx) => {
      const cat = getCategory(tx.categoryId);
      const matchesQuery =
        !lower ||
        (tx.note || '').toLowerCase().includes(lower) ||
        cat.name.toLowerCase().includes(lower);
      const matchesCat = selectedCat === 'all' || tx.categoryId === selectedCat;
      const matchesChip =
        chipFilter === 'all' ||
        (chipFilter === 'recurring' && tx.isRecurring) ||
        tx.sentiment === chipFilter;
      return matchesQuery && matchesCat && matchesChip;
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  const grouped = [];
  let lastDate = '';
  for (const tx of filtered) {
    if (tx.date !== lastDate) {
      lastDate = tx.date;
      grouped.push({ type: 'date', date: tx.date });
    }
    grouped.push({ type: 'tx', tx });
  }

  return (
    <section className="view active">
      <div className="section-block">
        <h2 className="section-title">Transaction History</h2>
        <div className="filter-bar">
          <input
            type="search"
            className="input-field"
            placeholder="Search notes or categories..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            className="input-field"
            value={selectedCat}
            onChange={(e) => setSelectedCat(e.target.value)}
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.icon} {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-chips">
          {FILTER_CHIPS.map((chip) => (
            <button
              key={chip.id}
              type="button"
              className={`chip ${chipFilter === chip.id ? 'active' : ''}`}
              onClick={() => setChipFilter(chip.id)}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      <div className="tx-list">
        {grouped.length ? (
          grouped.map((item) =>
            item.type === 'date' ? (
              <div key={`date-${item.date}`} className="date-group-label">
                {item.date}
              </div>
            ) : (
              <TransactionRow
                key={item.tx.id}
                tx={item.tx}
                category={getCategory(item.tx.categoryId)}
                currency={currency}
                onSelect={onEditTx}
              />
            )
          )
        ) : (
          <div className="empty-state">No matching transactions found.</div>
        )}
      </div>
    </section>
  );
}

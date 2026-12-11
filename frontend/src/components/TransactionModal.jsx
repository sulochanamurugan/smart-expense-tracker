import { useState } from 'react';
import { formatDateISO } from '../data/defaults';

export default function TransactionModal({ tx, categories, onClose, onSave, onDelete }) {
  const isEdit = Boolean(tx?.id);
  const [amount, setAmount] = useState(tx ? String(tx.amount) : '');
  const [categoryId, setCategoryId] = useState(tx?.categoryId || categories[0]?.id || 'other');
  const [date, setDate] = useState(tx?.date || formatDateISO(new Date()));
  const [note, setNote] = useState(tx?.note || '');
  const [sentiment, setSentiment] = useState(tx?.sentiment || '');
  const [isRecurring, setIsRecurring] = useState(Boolean(tx?.isRecurring));

  const handleSubmit = (e) => {
    e.preventDefault();
    const parsedAmount = parseFloat(amount);
    if (!parsedAmount || parsedAmount <= 0) return;

    onSave({
      id: tx?.id || crypto.randomUUID(),
      amount: parsedAmount,
      categoryId,
      date,
      note: note.trim(),
      sentiment: sentiment || null,
      isRecurring,
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>{isEdit ? 'Edit Expense' : 'Add Expense'}</h3>
          <button type="button" className="icon-btn" onClick={onClose}>
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="stack-form">
          <label className="field-label">
            Amount
            <input
              type="number"
              step="0.01"
              min="0.01"
              className="input-field"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              autoFocus
            />
          </label>

          <label className="field-label">
            Category
            <select
              className="input-field"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              required
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.icon} {c.name}
                </option>
              ))}
            </select>
          </label>

          <label className="field-label">
            Date
            <input
              type="date"
              className="input-field"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </label>

          <label className="field-label">
            Note
            <input
              type="text"
              className="input-field"
              placeholder="Coffee, groceries, etc."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>

          <label className="field-label">
            How did it feel?
            <select
              className="input-field"
              value={sentiment}
              onChange={(e) => setSentiment(e.target.value)}
            >
              <option value="">Neutral / Skip</option>
              <option value="worth_it">👍 Worth it</option>
              <option value="impulse">😅 Impulse</option>
            </select>
          </label>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={isRecurring}
              onChange={(e) => setIsRecurring(e.target.checked)}
            />
            <span>Recurring monthly subscription / fixed bill</span>
          </label>

          <div className="modal-actions">
            {isEdit && (
              <button
                type="button"
                className="btn-danger-outline"
                onClick={() => onDelete(tx.id)}
              >
                Delete
              </button>
            )}
            <button type="submit" className="btn-primary">
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

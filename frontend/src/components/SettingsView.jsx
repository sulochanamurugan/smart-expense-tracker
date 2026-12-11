import { useState } from 'react';

export default function SettingsView({
  settings,
  categories,
  onSaveSettings,
  onAddCategory,
  onTogglePin,
  onExportCsv,
  onExportJson,
  onResetDemo,
}) {
  const [budget, setBudget] = useState(String(settings.monthlyBudget));
  const [currency, setCurrency] = useState(settings.currency);
  const [newIcon, setNewIcon] = useState('');
  const [newName, setNewName] = useState('');
  const [newColor, setNewColor] = useState('#6366f1');

  const handleSettingsSubmit = (e) => {
    e.preventDefault();
    onSaveSettings({
      ...settings,
      monthlyBudget: parseFloat(budget) || 1800,
      currency,
    });
  };

  const handleCatSubmit = (e) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddCategory({
      id: `cat_${Date.now()}`,
      name: newName.trim(),
      icon: newIcon.trim() || '🏷️',
      color: newColor,
      keywords: [newName.trim().toLowerCase()],
    });
    setNewName('');
    setNewIcon('');
  };

  return (
    <section className="view active">
      <div className="card">
        <h2 className="section-title">Budget & Currency</h2>
        <form onSubmit={handleSettingsSubmit} className="stack-form">
          <label className="field-label">
            Monthly Budget
            <input
              type="number"
              step="1"
              min="1"
              className="input-field"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              required
            />
          </label>
          <label className="field-label">
            Currency Symbol
            <select
              className="input-field"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              <option value="$">$ (USD)</option>
              <option value="₹">₹ (INR)</option>
              <option value="€">€ (EUR)</option>
              <option value="£">£ (GBP)</option>
            </select>
          </label>
          <button type="submit" className="btn-primary">
            Save Settings
          </button>
        </form>
      </div>

      <div className="card">
        <h2 className="section-title">Categories</h2>
        <div className="category-pills">
          {categories.map((c) => (
            <span
              key={c.id}
              className="cat-pill"
              style={{ borderColor: `${c.color}40` }}
            >
              {c.icon} {c.name}
            </span>
          ))}
        </div>
        <form onSubmit={handleCatSubmit} className="inline-form">
          <input
            type="text"
            className="input-field icon-input"
            placeholder="🎯"
            maxLength={2}
            value={newIcon}
            onChange={(e) => setNewIcon(e.target.value)}
          />
          <input
            type="text"
            className="input-field"
            placeholder="New category name"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            required
          />
          <input
            type="color"
            className="color-input"
            value={newColor}
            onChange={(e) => setNewColor(e.target.value)}
          />
          <button type="submit" className="btn-secondary">
            Add
          </button>
        </form>
      </div>

      <div className="card">
        <h2 className="section-title">Privacy & Data</h2>
        <div className="stack-actions">
          <div className="pin-row">
            <div>
              <strong>4-Digit PIN Lock</strong>
              <p className="muted-text">
                {settings.pin ? 'Enabled (4-digit PIN set)' : 'Disabled'}
              </p>
            </div>
            <button type="button" className="btn-secondary" onClick={onTogglePin}>
              {settings.pin ? 'Remove PIN' : 'Set PIN'}
            </button>
          </div>
          <hr className="divider" />
          <div className="btn-row">
            <button type="button" className="btn-secondary" onClick={onExportCsv}>
              Export CSV
            </button>
            <button type="button" className="btn-secondary" onClick={onExportJson}>
              Backup JSON
            </button>
            <button type="button" className="btn-danger-outline" onClick={onResetDemo}>
              Reset Demo
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

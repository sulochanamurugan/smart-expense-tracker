import { useEffect, useState } from 'react';
import {
  STORAGE_KEY,
  calculateNoSpendStats,
  createDemoState,
  formatMoney,
} from './data/defaults';
import HomeView from './components/HomeView';
import HistoryView from './components/HistoryView';
import InsightsView from './components/InsightsView';
import SettingsView from './components/SettingsView';
import TransactionModal from './components/TransactionModal';
import PinOverlay from './components/PinOverlay';

const API_BASE = 'http://localhost:5000/api';

function mapApiItemToTx(item) {
  return {
    id: item.id,
    amount: Number(item.amount) || 0,
    categoryId: item.category || 'other',
    note: item.title || '',
    date: item.date || new Date().toISOString().slice(0, 10),
    mood: item.mood || 'worth_it',
  };
}

function loadInitialState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : createDemoState();
  } catch {
    return createDemoState();
  }
}

export default function App() {
  const [state, setState] = useState(loadInitialState);
  const [activeView, setActiveView] = useState('home');
  const [modalTx, setModalTx] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLocked, setIsLocked] = useState(() => Boolean(loadInitialState().settings.pin));
  const [toast, setToast] = useState(null);
  const [lastDeleted, setLastDeleted] = useState(null);
  const [apiStatus, setApiStatus] = useState('checking');

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  useEffect(() => {
    let cancelled = false;
    fetch(`${API_BASE}/items`)
      .then((res) => (res.ok ? res.json() : Promise.reject(res.statusText)))
      .then((items) => {
        if (!cancelled) {
          setApiStatus('connected');
          if (Array.isArray(items)) {
            setState((prev) => ({
              ...prev,
              transactions: items.map(mapApiItemToTx),
            }));
          }
        }
      })
      .catch(() => {
        if (!cancelled) setApiStatus('offline');
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  const showToast = (msg, canUndo = false) => {
    setToast({ msg, canUndo });
  };

  const getCategory = (id) =>
    state.categories.find((c) => c.id === id) ||
    state.categories[state.categories.length - 1];

  const handleQuickAdd = async (tx) => {
    const cat = getCategory(tx.categoryId);
    try {
      const res = await fetch(`${API_BASE}/items`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: tx.note || cat.name,
          amount: tx.amount,
          category: tx.categoryId,
          type: 'expense',
          mood: tx.mood || 'worth_it',
          date: tx.date,
        }),
      });
      if (res.ok) {
        const created = await res.json();
        setState((prev) => ({
          ...prev,
          transactions: [mapApiItemToTx(created), ...prev.transactions],
        }));
      } else {
        setState((prev) => ({
          ...prev,
          transactions: [...prev.transactions, tx],
        }));
      }
    } catch {
      setState((prev) => ({
        ...prev,
        transactions: [...prev.transactions, tx],
      }));
    }
    showToast(`Added ${formatMoney(tx.amount, state.settings.currency)} (${cat.name})`);
  };

  const handleSaveTx = async (payload) => {
    const exists = state.transactions.some((t) => t.id === payload.id);
    if (!exists) {
      const cat = getCategory(payload.categoryId);
      try {
        const res = await fetch(`${API_BASE}/items`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: payload.note || cat.name,
            amount: payload.amount,
            category: payload.categoryId,
            type: 'expense',
            mood: payload.mood || 'worth_it',
            date: payload.date,
          }),
        });
        if (res.ok) {
          const created = await res.json();
          setState((prev) => ({
            ...prev,
            transactions: [mapApiItemToTx(created), ...prev.transactions],
          }));
          setIsModalOpen(false);
          setModalTx(null);
          showToast('Expense added');
          return;
        }
      } catch {
        // Fallback to local state
      }
    }

    setState((prev) => ({
      ...prev,
      transactions: exists
        ? prev.transactions.map((t) => (t.id === payload.id ? payload : t))
        : [...prev.transactions, payload],
    }));
    setIsModalOpen(false);
    setModalTx(null);
    showToast(modalTx?.id ? 'Expense updated' : 'Expense added');
  };

  const handleDeleteTx = async (id) => {
    const target = state.transactions.find((t) => t.id === id);
    if (!target) return;
    setLastDeleted(target);
    try {
      await fetch(`${API_BASE}/items/${id}`, { method: 'DELETE' });
    } catch {
      // Ignore network error and update local state
    }
    setState((prev) => ({
      ...prev,
      transactions: prev.transactions.filter((t) => t.id !== id),
    }));
    setIsModalOpen(false);
    setModalTx(null);
    showToast('Expense deleted', true);
  };

  const handleUndo = () => {
    if (!lastDeleted) return;
    setState((prev) => ({
      ...prev,
      transactions: [...prev.transactions, lastDeleted],
    }));
    setLastDeleted(null);
    setToast(null);
  };

  const handleSaveSettings = (newSettings) => {
    setState((prev) => ({ ...prev, settings: newSettings }));
    showToast('Settings saved');
  };

  const handleAddCategory = (cat) => {
    setState((prev) => ({ ...prev, categories: [...prev.categories, cat] }));
    showToast(`Category "${cat.name}" added`);
  };

  const handleTogglePin = () => {
    if (state.settings.pin) {
      setState((prev) => ({ ...prev, settings: { ...prev.settings, pin: null } }));
      showToast('PIN lock removed');
    } else {
      const pin = window.prompt('Enter a 4-digit PIN (e.g. 1234):');
      if (pin && /^\d{4}$/.test(pin)) {
        setState((prev) => ({ ...prev, settings: { ...prev.settings, pin } }));
        showToast('PIN lock enabled');
      } else if (pin !== null) {
        showToast('PIN must be 4 digits');
      }
    }
  };

  const downloadFile = (filename, content, type) => {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCsv = () => {
    const rows = [['Date', 'Amount', 'Category', 'Note', 'Sentiment', 'Recurring']];
    for (const t of state.transactions) {
      rows.push([
        t.date,
        t.amount,
        getCategory(t.categoryId).name,
        t.note || '',
        t.sentiment || '',
        t.isRecurring,
      ]);
    }
    const csv = rows
      .map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    downloadFile('solospend-export.csv', csv, 'text/csv');
  };

  const handleExportJson = () => {
    downloadFile('solospend-backup.json', JSON.stringify(state, null, 2), 'application/json');
  };

  const handleResetDemo = () => {
    setState(createDemoState());
    showToast('Demo data restored');
  };

  const { streak } = calculateNoSpendStats(state.transactions);
  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <span className="brand-logo">S</span>
          <div>
            <h1 className="brand-title">SoloSpend</h1>
            <p className="brand-sub">
              {todayLabel} ·{' '}
              <span
                style={{
                  color:
                    apiStatus === 'connected'
                      ? '#16a34a'
                      : apiStatus === 'offline'
                        ? '#dc2626'
                        : '#6b7280',
                  fontWeight: 600,
                }}
              >
                {apiStatus === 'connected'
                  ? 'API Connected'
                  : apiStatus === 'offline'
                    ? 'API Offline'
                    : 'Checking API...'}
              </span>
            </p>
          </div>
        </div>
        <div className="topbar-actions">
          <button
            type="button"
            className="streak-pill"
            title="View No-Spend Streak in Insights"
            onClick={() => setActiveView('insights')}
          >
            <span>🔥</span>
            <span>{streak}d streak</span>
          </button>
          {state.settings.pin && (
            <button
              type="button"
              className="icon-btn"
              title="Lock App"
              onClick={() => setIsLocked(true)}
            >
              🔒
            </button>
          )}
        </div>
      </header>

      <main className="main-content">
        {activeView === 'home' && (
          <HomeView
            transactions={state.transactions}
            categories={state.categories}
            settings={state.settings}
            getCategory={getCategory}
            onQuickAdd={handleQuickAdd}
            onOpenModal={() => {
              setModalTx(null);
              setIsModalOpen(true);
            }}
            onEditTx={(tx) => {
              setModalTx(tx);
              setIsModalOpen(true);
            }}
            onNavigate={setActiveView}
          />
        )}

        {activeView === 'history' && (
          <HistoryView
            transactions={state.transactions}
            categories={state.categories}
            currency={state.settings.currency}
            getCategory={getCategory}
            onEditTx={(tx) => {
              setModalTx(tx);
              setIsModalOpen(true);
            }}
          />
        )}

        {activeView === 'insights' && (
          <InsightsView
            transactions={state.transactions}
            currency={state.settings.currency}
            getCategory={getCategory}
            onEditTx={(tx) => {
              setModalTx(tx);
              setIsModalOpen(true);
            }}
          />
        )}

        {activeView === 'settings' && (
          <SettingsView
            settings={state.settings}
            categories={state.categories}
            onSaveSettings={handleSaveSettings}
            onAddCategory={handleAddCategory}
            onTogglePin={handleTogglePin}
            onExportCsv={handleExportCsv}
            onExportJson={handleExportJson}
            onResetDemo={handleResetDemo}
          />
        )}
      </main>

      <nav className="bottom-nav" aria-label="Main navigation">
        {[
          { id: 'home', icon: '🏠', label: 'Home' },
          { id: 'history', icon: '📋', label: 'History' },
          { id: 'insights', icon: '📊', label: 'Insights' },
          { id: 'settings', icon: '⚙️', label: 'Settings' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            className={`nav-btn ${activeView === item.id ? 'active' : ''}`}
            onClick={() => setActiveView(item.id)}
          >
            <span className="nav-icon">{item.icon}</span>
            <span className="nav-label">{item.label}</span>
          </button>
        ))}
      </nav>

      {isModalOpen && (
        <TransactionModal
          tx={modalTx}
          categories={state.categories}
          onClose={() => {
            setIsModalOpen(false);
            setModalTx(null);
          }}
          onSave={handleSaveTx}
          onDelete={handleDeleteTx}
        />
      )}

      {isLocked && state.settings.pin && (
        <PinOverlay
          expectedPin={state.settings.pin}
          onUnlock={() => setIsLocked(false)}
        />
      )}

      {toast && (
        <div className="toast">
          <span>{toast.msg}</span>
          {toast.canUndo && (
            <button type="button" className="toast-undo" onClick={handleUndo}>
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  );
}

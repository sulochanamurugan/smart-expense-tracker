export const STORAGE_KEY = 'solospend_react_v1';

export const DEFAULT_CATEGORIES = [
  {
    id: 'food',
    name: 'Food',
    icon: '🍔',
    color: '#f97316',
    keywords: ['coffee', 'lunch', 'dinner', 'breakfast', 'groceries', 'pizza', 'tea', 'snack', 'cafe', 'food'],
  },
  {
    id: 'transport',
    name: 'Transport',
    icon: '🚕',
    color: '#3b82f6',
    keywords: ['uber', 'lyft', 'bus', 'train', 'metro', 'gas', 'fuel', 'taxi', 'cab', 'parking'],
  },
  {
    id: 'bills',
    name: 'Bills & Subs',
    icon: '🧾',
    color: '#8b5cf6',
    keywords: ['rent', 'internet', 'wifi', 'netflix', 'spotify', 'electric', 'water', 'phone', 'bill', 'icloud'],
  },
  {
    id: 'shopping',
    name: 'Shopping',
    icon: '🛍️',
    color: '#ec4899',
    keywords: ['amazon', 'clothes', 'shoes', 'shirt', 'target', 'shop', 'order', 'gift'],
  },
  {
    id: 'fun',
    name: 'Entertainment',
    icon: '🎬',
    color: '#14b8a6',
    keywords: ['movie', 'game', 'concert', 'bar', 'drinks', 'cinema', 'book'],
  },
  {
    id: 'health',
    name: 'Health',
    icon: '💊',
    color: '#10b981',
    keywords: ['pharmacy', 'gym', 'doctor', 'meds', 'vitamins', 'health'],
  },
  {
    id: 'other',
    name: 'Other',
    icon: '✨',
    color: '#64748b',
    keywords: [],
  },
];

export function formatDateISO(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatMoney(val, currency = '$') {
  return `${currency}${Number(val).toFixed(2)}`;
}

export function createDemoState() {
  const today = new Date();
  const y = today.getFullYear();
  const m = today.getMonth();
  const day = (d) => formatDateISO(new Date(y, m, Math.min(d, today.getDate())));

  return {
    settings: {
      monthlyBudget: 1800,
      currency: '$',
      pin: null,
    },
    categories: structuredClone(DEFAULT_CATEGORIES),
    transactions: [
      { id: crypto.randomUUID(), amount: 15.99, categoryId: 'bills', date: day(1), note: 'Netflix Subscription', sentiment: 'worth_it', isRecurring: true },
      { id: crypto.randomUUID(), amount: 11.99, categoryId: 'bills', date: day(2), note: 'Spotify Premium', sentiment: 'worth_it', isRecurring: true },
      { id: crypto.randomUUID(), amount: 48.5, categoryId: 'food', date: day(Math.max(1, today.getDate() - 4)), note: 'Weekly groceries', sentiment: 'worth_it', isRecurring: false },
      { id: crypto.randomUUID(), amount: 18.0, categoryId: 'transport', date: day(Math.max(1, today.getDate() - 3)), note: 'Uber ride', sentiment: 'worth_it', isRecurring: false },
      { id: crypto.randomUUID(), amount: 34.0, categoryId: 'shopping', date: day(Math.max(1, today.getDate() - 3)), note: 'Late night gadget', sentiment: 'impulse', isRecurring: false },
      { id: crypto.randomUUID(), amount: 6.5, categoryId: 'food', date: day(today.getDate()), note: 'Morning coffee', sentiment: 'impulse', isRecurring: false },
    ],
  };
}

export function parseQuickInput(text, categories) {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const match = trimmed.match(/^(\d+(?:\.\d{1,2})?)\s*(.*)$/);
  if (!match) return null;

  const amount = parseFloat(match[1]);
  const note = match[2].trim() || 'Expense';
  const lower = note.toLowerCase();

  let matchedCat = categories.find((c) => c.id === 'other') || categories[0];
  for (const cat of categories) {
    if (cat.keywords?.some((kw) => lower.includes(kw))) {
      matchedCat = cat;
      break;
    }
  }
  return { amount, note, category: matchedCat };
}

export function getCurrentMonthTransactions(transactions) {
  const now = new Date();
  const prefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return transactions.filter((t) => t.date.startsWith(prefix));
}

export function calculateNoSpendStats(transactions) {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const todayDay = now.getDate();
  const monthTxs = getCurrentMonthTransactions(transactions).filter((t) => !t.isRecurring);

  const spentDays = new Set(monthTxs.map((t) => Number(t.date.split('-')[2])));
  let noSpendCount = 0;
  let streak = 0;

  for (let d = 1; d <= todayDay; d++) {
    if (!spentDays.has(d)) noSpendCount++;
  }
  for (let d = todayDay; d >= 1; d--) {
    if (!spentDays.has(d)) streak++;
    else break;
  }

  return { year, month, todayDay, spentDays, noSpendCount, streak };
}

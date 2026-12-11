const path = require('path');
const Database = require('better-sqlite3');

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    amount REAL NOT NULL DEFAULT 0,
    category TEXT NOT NULL DEFAULT 'Other',
    type TEXT NOT NULL DEFAULT 'expense',
    mood TEXT DEFAULT 'worth_it',
    date TEXT NOT NULL DEFAULT (date('now')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

const { count } = db.prepare('SELECT COUNT(*) AS count FROM items').get();
if (count === 0) {
  const insert = db.prepare(`
    INSERT INTO items (title, amount, category, type, mood, date)
    VALUES (@title, @amount, @category, @type, @mood, @date)
  `);

  const today = new Date().toISOString().slice(0, 10);
  const seedRows = [
    {
      title: 'Morning Coffee',
      amount: 4.5,
      category: 'Food & Drink',
      type: 'expense',
      mood: 'worth_it',
      date: today,
    },
    {
      title: 'Subway Pass',
      amount: 33.0,
      category: 'Transport',
      type: 'expense',
      mood: 'worth_it',
      date: today,
    },
  ];

  const insertMany = db.transaction((rows) => {
    for (const row of rows) {
      insert.run(row);
    }
  });

  insertMany(seedRows);
}

module.exports = db;

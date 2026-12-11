const express = require('express');
const cors = require('cors');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/items', (req, res) => {
  try {
    const items = db
      .prepare('SELECT * FROM items ORDER BY created_at DESC, id DESC')
      .all();
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch items' });
  }
});

app.post('/api/items', (req, res) => {
  const { title, amount, category, type, mood, date } = req.body || {};

  if (typeof title !== 'string' || title.trim().length === 0) {
    return res.status(400).json({ error: 'title is required and must be a non-empty string' });
  }

  const parsedAmount = amount === undefined ? 0 : Number(amount);
  if (Number.isNaN(parsedAmount) || parsedAmount < 0) {
    return res.status(400).json({ error: 'amount must be a non-negative number' });
  }

  const itemDate =
    typeof date === 'string' && date.trim().length > 0
      ? date.trim()
      : new Date().toISOString().slice(0, 10);

  try {
    const stmt = db.prepare(`
      INSERT INTO items (title, amount, category, type, mood, date)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const info = stmt.run(
      title.trim(),
      parsedAmount,
      typeof category === 'string' && category.trim() ? category.trim() : 'Other',
      type === 'income' ? 'income' : 'expense',
      typeof mood === 'string' && mood.trim() ? mood.trim() : 'worth_it',
      itemDate
    );

    const created = db.prepare('SELECT * FROM items WHERE id = ?').get(info.lastInsertRowid);
    res.status(201).json(created);
  } catch (err) {
    res.status(500).json({ error: 'Failed to create item' });
  }
});

app.delete('/api/items/:id', (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid item id' });
  }

  try {
    const info = db.prepare('DELETE FROM items WHERE id = ?').run(id);
    if (info.changes === 0) {
      return res.status(404).json({ error: 'Item not found' });
    }
    res.json({ deleted: true, id });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete item' });
  }
});

app.listen(PORT, () => {
  console.log(`Backend server running on http://localhost:${PORT}`);
});

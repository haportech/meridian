import { Router } from 'express';
import { getDb } from '../db.js';

const router = Router();

// Get or create today's journal
router.get('/today', (req, res) => {
  const db = getDb();
  const today = new Date().toISOString().slice(0, 10);
  const title = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  let note = db.prepare("SELECT * FROM notes WHERE folder = 'journal' AND title LIKE ?").get(`${today}%`);

  if (!note) {
    // Get template
    const tpl = db.prepare('SELECT template FROM journal_template WHERE id = 1').get();
    const body = tpl ? tpl.template : '';

    const result = db.prepare(
      "INSERT INTO notes (title, body, folder, updated_at) VALUES (?, ?, 'journal', datetime('now'))"
    ).run(title, body);

    note = db.prepare('SELECT * FROM notes WHERE id = ?').get(result.lastInsertRowid);
  }

  note.tags = [];
  res.json(note);
});

// Update journal template
router.get('/template', (req, res) => {
  const db = getDb();
  const tpl = db.prepare('SELECT template FROM journal_template WHERE id = 1').get();
  res.json({ template: tpl?.template || '' });
});

router.put('/template', (req, res) => {
  const db = getDb();
  db.prepare('UPDATE journal_template SET template = ? WHERE id = 1').run(req.body.template || '');
  res.json({ template: req.body.template || '' });
});

// Get streak
router.get('/streak', (req, res) => {
  const db = getDb();
  const days = db.prepare(`
    SELECT DISTINCT substr(updated_at, 1, 10) as day
    FROM notes WHERE folder = 'journal'
    ORDER BY day DESC
  `).all().map(r => r.day);

  let streak = 0;
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);

  // Check if today or yesterday has an entry
  let checkDate = days[0] === today ? today : days[0] === yesterday ? yesterday : null;

  if (checkDate) {
    const dateSet = new Set(days);
    const d = new Date(checkDate);
    while (dateSet.has(d.toISOString().slice(0, 10))) {
      streak++;
      d.setDate(d.getDate() - 1);
    }
  }

  res.json({ streak, totalDays: days.length });
});

// Get heatmap data
router.get('/heatmap', (req, res) => {
  const db = getDb();
  const { year } = req.query;
  const yr = parseInt(year) || new Date().getFullYear();

  const days = db.prepare(`
    SELECT DISTINCT substr(updated_at, 1, 10) as day
    FROM notes WHERE folder = 'journal' AND substr(updated_at, 1, 4) = ?
    ORDER BY day ASC
  `).all(String(yr));

  res.json(days.map(d => d.day));
});

export default router;

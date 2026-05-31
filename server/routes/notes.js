import { Router } from 'express';
import { getDb, syncLinks, syncTags, getWordCount, getReadingTime } from '../db.js';

const router = Router();

// List all notes with optional filters & sorting
router.get('/', (req, res) => {
  const db = getDb();
  const { sort = 'updated', tag, folder, orphan, search, page = 1, limit = 50 } = req.query;
  const offset = (parseInt(page) - 1) * parseInt(limit);

  let where = [];
  let params = [];

  if (tag) {
    where.push(`n.id IN (SELECT note_id FROM note_tags nt JOIN tags t ON nt.tag_id = t.id WHERE t.name = ?)`);
    params.push(tag.toLowerCase());
  }
  if (folder !== undefined) {
    where.push('n.folder = ?');
    params.push(folder);
  }
  if (orphan === 'true') {
    where.push(`n.id NOT IN (SELECT DISTINCT source_note_id FROM links) AND n.id NOT IN (SELECT DISTINCT target_note_id FROM links)`);
  }
  if (search) {
    where.push(`n.id IN (SELECT rowid FROM notes_fts WHERE notes_fts MATCH ?)`);
    params.push(`"${search}"*`);
  }

  const whereClause = where.length ? 'WHERE ' + where.join(' AND ') : '';

  const orderMap = {
    updated: 'n.updated_at DESC',
    created: 'n.created_at DESC',
    title: 'n.title COLLATE NOCASE ASC',
    linked: '(SELECT COUNT(*) FROM links WHERE source_note_id = n.id OR target_note_id = n.id) DESC',
  };
  const order = orderMap[sort] || orderMap.updated;

  const countSql = `SELECT COUNT(*) as total FROM notes n ${whereClause}`;
  const { total } = db.prepare(countSql).get(...params);

  const sql = `
    SELECT n.*,
      (SELECT COUNT(*) FROM links WHERE source_note_id = n.id OR target_note_id = n.id) as link_count,
      (SELECT GROUP_CONCAT(t.name) FROM note_tags nt JOIN tags t ON nt.tag_id = t.id WHERE nt.note_id = n.id) as tags
    FROM notes n
    ${whereClause}
    ORDER BY ${order}
    LIMIT ? OFFSET ?
  `;

  const notes = db.prepare(sql).all(...params, parseInt(limit), offset);

  res.json({
    notes: notes.map(n => ({
      ...n,
      tags: n.tags ? n.tags.split(',') : [],
      wordCount: getWordCount(n.body),
      readingTime: getReadingTime(n.body),
    })),
    total,
    page: parseInt(page),
    totalPages: Math.ceil(total / parseInt(limit)),
  });
});

// Get all starred notes
router.get('/starred', (req, res) => {
  const db = getDb();
  const notes = db.prepare(`
    SELECT n.*,
      (SELECT GROUP_CONCAT(t.name) FROM note_tags nt JOIN tags t ON nt.tag_id = t.id WHERE nt.note_id = n.id) as tags
    FROM notes n WHERE n.starred = 1 ORDER BY n.updated_at DESC
  `).all();

  res.json(notes.map(n => ({ ...n, tags: n.tags ? n.tags.split(',') : [] })));
});

// Full-text search
router.get('/search', (req, res) => {
  const db = getDb();
  const { q, limit = 20 } = req.query;
  if (!q) return res.json({ results: [] });

  try {
    const results = db.prepare(`
      SELECT n.*, snippet(notes_fts, 0, '<mark>', '</mark>', '...', 32) as snippet,
        (SELECT GROUP_CONCAT(t.name) FROM note_tags nt JOIN tags t ON nt.tag_id = t.id WHERE nt.note_id = n.id) as tags
      FROM notes_fts f
      JOIN notes n ON f.rowid = n.id
      WHERE notes_fts MATCH ?
      ORDER BY rank
      LIMIT ?
    `).all(`"${q}"*`, parseInt(limit));

    res.json({
      results: results.map(n => ({
        ...n,
        tags: n.tags ? n.tags.split(',') : [],
      })),
    });
  } catch (e) {
    // Fallback: search without snippet
    const results = db.prepare(`
      SELECT n.*,
        (SELECT GROUP_CONCAT(t.name) FROM note_tags nt JOIN tags t ON nt.tag_id = t.id WHERE nt.note_id = n.id) as tags
      FROM notes_fts f
      JOIN notes n ON f.rowid = n.id
      WHERE notes_fts MATCH ?
      ORDER BY rank
      LIMIT ?
    `).all(`"${q}"*`, parseInt(limit));

    res.json({
      results: results.map(n => ({
        ...n,
        tags: n.tags ? n.tags.split(',') : [],
        snippet: null,
      })),
    });
  }
});

// Get single note
router.get('/:id', (req, res) => {
  const db = getDb();
  const note = db.prepare(`
    SELECT n.*,
      (SELECT GROUP_CONCAT(t.name) FROM note_tags nt JOIN tags t ON nt.tag_id = t.id WHERE nt.note_id = n.id) as tags
    FROM notes n WHERE n.id = ?
  `).get(req.params.id);

  if (!note) return res.status(404).json({ error: 'Note not found' });
  note.tags = note.tags ? note.tags.split(',') : [];
  note.wordCount = getWordCount(note.body);
  note.readingTime = getReadingTime(note.body);

  res.json(note);
});

// Get note backlinks
router.get('/:id/backlinks', (req, res) => {
  const db = getDb();
  const backlinks = db.prepare(`
    SELECT n.id, n.title, n.updated_at,
      substring(n.body, 1, 200) as context
    FROM links l
    JOIN notes n ON l.source_note_id = n.id
    WHERE l.target_note_id = ?
    ORDER BY n.updated_at DESC
  `).all(req.params.id);

  res.json(backlinks);
});

// Create note
router.post('/', (req, res) => {
  const db = getDb();
  const { title, body = '', folder = '', cover_image = null, starred = 0 } = req.body;

  if (!title?.trim()) return res.status(400).json({ error: 'Title is required' });

  const result = db.prepare(
    'INSERT INTO notes (title, body, folder, cover_image, starred) VALUES (?, ?, ?, ?, ?)'
  ).run(title.trim(), body, folder, cover_image, starred ? 1 : 0);

  syncLinks(db, result.lastInsertRowid, body);
  syncTags(db, result.lastInsertRowid, body);

  const note = db.prepare('SELECT * FROM notes WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(note);
});

// Update note
router.put('/:id', (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM notes WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Note not found' });

  const { title, body, folder, cover_image, starred } = req.body;
  const updates = {
    title: title !== undefined ? title : existing.title,
    body: body !== undefined ? body : existing.body,
    folder: folder !== undefined ? folder : existing.folder,
    cover_image: cover_image !== undefined ? cover_image : existing.cover_image,
    starred: starred !== undefined ? (starred ? 1 : 0) : existing.starred,
    updated_at: new Date().toISOString().replace('T', ' ').slice(0, 19),
  };

  db.prepare(`
    UPDATE notes SET title=?, body=?, folder=?, cover_image=?, starred=?, updated_at=? WHERE id=?
  `).run(updates.title, updates.body, updates.folder, updates.cover_image, updates.starred, updates.updated_at, req.params.id);

  syncLinks(db, req.params.id, updates.body);
  syncTags(db, req.params.id, updates.body);

  const note = db.prepare('SELECT * FROM notes WHERE id = ?').get(req.params.id);
  res.json(note);
});

// Toggle star
router.patch('/:id/star', (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM notes WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Note not found' });

  db.prepare('UPDATE notes SET starred = ? WHERE id = ?').run(existing.starred ? 0 : 1, req.params.id);
  res.json({ starred: existing.starred ? 0 : 1 });
});

// Delete note
router.delete('/:id', (req, res) => {
  const db = getDb();
  const result = db.prepare('DELETE FROM notes WHERE id = ?').run(req.params.id);
  if (result.changes === 0) return res.status(404).json({ error: 'Note not found' });
  res.json({ deleted: true });
});

export default router;

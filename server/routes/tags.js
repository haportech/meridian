import { Router } from 'express';
import { getDb } from '../db.js';

const router = Router();

// List all tags
router.get('/', (req, res) => {
  const db = getDb();
  const tags = db.prepare(`
    SELECT t.*, COUNT(nt.note_id) as note_count
    FROM tags t
    LEFT JOIN note_tags nt ON t.id = nt.tag_id
    GROUP BY t.id
    ORDER BY note_count DESC, t.name ASC
  `).all();
  res.json(tags);
});

// Delete a tag
router.delete('/:id', (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM tags WHERE id = ?').run(req.params.id);
  res.json({ deleted: true });
});

export default router;

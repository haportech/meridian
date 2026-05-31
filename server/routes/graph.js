import { Router } from 'express';
import { getDb } from '../db.js';

const router = Router();

// Get graph data
router.get('/', (req, res) => {
  const db = getDb();
  const { tag } = req.query;

  let nodeFilter = '';
  let params = [];

  if (tag) {
    nodeFilter = `WHERE n.id IN (SELECT note_id FROM note_tags nt JOIN tags t ON nt.tag_id = t.id WHERE t.name = ?)`;
    params.push(tag.toLowerCase());
  }

  const nodes = db.prepare(`
    SELECT n.id, n.title,
      (SELECT COUNT(*) FROM links WHERE source_note_id = n.id OR target_note_id = n.id) as degree
    FROM notes n ${nodeFilter}
    ORDER BY degree DESC
  `).all(...params);

  const nodeIds = new Set(nodes.map(n => n.id));

  const edges = db.prepare(`
    SELECT l.source_note_id, l.target_note_id
    FROM links l
    WHERE l.source_note_id IN (SELECT id FROM notes ${nodeFilter || ''})
      AND l.target_note_id IN (SELECT id FROM notes ${nodeFilter || ''})
  `).all(...(tag ? [...params, ...params] : []));

  const filteredEdges = edges.filter(
    e => nodeIds.has(e.source_note_id) && nodeIds.has(e.target_note_id)
  );

  res.json({ nodes, edges: filteredEdges });
});

export default router;

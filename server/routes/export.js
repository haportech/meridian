import { Router } from 'express';
import { getDb, syncLinks, syncTags } from '../db.js';
import archiver from 'archiver';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const router = Router();
const upload = multer({ dest: '/tmp/meridian-uploads' });

// Export single note as markdown
router.get('/note/:id', (req, res) => {
  const db = getDb();
  const note = db.prepare('SELECT * FROM notes WHERE id = ?').get(req.params.id);
  if (!note) return res.status(404).json({ error: 'Note not found' });

  let md = `# ${note.title}\n\n`;
  if (note.cover_image) md += `![cover](${note.cover_image})\n\n`;
  md += note.body;
  md += `\n\n---\n*Created: ${note.created_at} | Updated: ${note.updated_at}*`;

  res.setHeader('Content-Type', 'text/markdown');
  res.setHeader('Content-Disposition', `attachment; filename="${note.title.replace(/[^a-zA-Z0-9]/g, '_')}.md"`);
  res.send(md);
});

// Export entire vault as zip
router.get('/vault', (req, res) => {
  const db = getDb();
  const notes = db.prepare('SELECT * FROM notes ORDER BY folder, title').all();

  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', 'attachment; filename="meridian-vault.zip"');

  const archive = archiver('zip', { zlib: { level: 9 } });
  archive.pipe(res);

  for (const note of notes) {
    let md = `# ${note.title}\n\n`;
    if (note.cover_image) md += `![cover](${note.cover_image})\n\n`;
    md += note.body;
    md += `\n\n---\n*Created: ${note.created_at} | Updated: ${note.updated_at}*`;

    const folder = note.folder ? `${note.folder}/` : '';
    archive.append(md, { name: `${folder}${note.title.replace(/[^a-zA-Z0-9]/g, '_')}.md` });
  }

  archive.finalize();
});

// Import markdown files
router.post('/import', upload.array('files', 100), (req, res) => {
  const db = getDb();
  const files = req.files || [];
  const imported = [];
  const errors = [];

  const insertNote = db.prepare(
    'INSERT INTO notes (title, body, folder, updated_at) VALUES (?, ?, ?, datetime(\'now\'))'
  );

  for (const file of files) {
    try {
      const content = fs.readFileSync(file.path, 'utf-8');
      const lines = content.split('\n');
      let title = path.basename(file.originalname, '.md');
      let body = content;

      // Extract title from first H1
      const h1Match = content.match(/^#\s+(.+)/m);
      if (h1Match) {
        title = h1Match[1].trim();
        body = content.replace(/^#\s+.+\n\n?/, '');
      }

      // Parse wiki links from body to sync later
      const result = insertNote.run(title.trim(), body.trim());
      syncLinks(db, result.lastInsertRowid, body);
      syncTags(db, result.lastInsertRowid, body);

      imported.push({ id: result.lastInsertRowid, title });
    } catch (e) {
      errors.push({ file: file.originalname, error: e.message });
    } finally {
      fs.unlinkSync(file.path);
    }
  }

  res.json({ imported, errors, total: imported.length });
});

// Upload cover image
router.post('/upload-cover', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file' });

  const ext = path.extname(req.file.originalname);
  const destName = `cover_${Date.now()}${ext}`;
  const destPath = path.join(path.dirname(req.file.path), destName);

  fs.renameSync(req.file.path, destPath);

  // For self-hosted, store as base64 data URL or local file reference
  const data = fs.readFileSync(destPath);
  const b64 = data.toString('base64');
  const mime = req.file.mimetype || 'image/png';
  const url = `data:${mime};base64,${b64}`;

  fs.unlinkSync(destPath);
  res.json({ url });
});

export default router;

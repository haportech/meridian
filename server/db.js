import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_PATH = join(__dirname, 'meridian.db');

let db;

export function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
    initSchema();
  }
  return db;
}

function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      body TEXT NOT NULL DEFAULT '',
      starred INTEGER DEFAULT 0,
      cover_image TEXT,
      folder TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE VIRTUAL TABLE IF NOT EXISTS notes_fts USING fts5(
      title, body, content='notes', content_rowid='id'
    );

    CREATE TABLE IF NOT EXISTS tags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE COLLATE NOCASE
    );

    CREATE TABLE IF NOT EXISTS note_tags (
      note_id INTEGER NOT NULL,
      tag_id INTEGER NOT NULL,
      PRIMARY KEY (note_id, tag_id),
      FOREIGN KEY (note_id) REFERENCES notes(id) ON DELETE CASCADE,
      FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS links (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      source_note_id INTEGER NOT NULL,
      target_note_id INTEGER NOT NULL,
      UNIQUE(source_note_id, target_note_id),
      FOREIGN KEY (source_note_id) REFERENCES notes(id) ON DELETE CASCADE,
      FOREIGN KEY (target_note_id) REFERENCES notes(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS journal_template (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      template TEXT NOT NULL DEFAULT '## Morning intentions\n\n## Tasks\n\n## Reflections'
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );

    -- FTS triggers
    CREATE TRIGGER IF NOT EXISTS notes_ai AFTER INSERT ON notes BEGIN
      INSERT INTO notes_fts(rowid, title, body) VALUES (new.id, new.title, new.body);
    END;

    CREATE TRIGGER IF NOT EXISTS notes_ad AFTER DELETE ON notes BEGIN
      INSERT INTO notes_fts(notes_fts, rowid, title, body) VALUES('delete', old.id, old.title, old.body);
    END;

    CREATE TRIGGER IF NOT EXISTS notes_au AFTER UPDATE ON notes BEGIN
      INSERT INTO notes_fts(notes_fts, rowid, title, body) VALUES('delete', old.id, old.title, old.body);
      INSERT INTO notes_fts(rowid, title, body) VALUES (new.id, new.title, new.body);
    END;
  `);

  // Ensure journal template exists
  const row = db.prepare('SELECT COUNT(*) as c FROM journal_template').get();
  if (row.c === 0) {
    db.prepare('INSERT INTO journal_template (id, template) VALUES (1, ?)').run(
      '## Morning intentions\n\n## Tasks\n\n## Reflections'
    );
  }
}

// ── Helpers ──

export function extractWikiLinks(body) {
  const re = /\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;
  const links = [];
  let m;
  while ((m = re.exec(body)) !== null) {
    links.push({ title: (m[1] || '').trim(), alias: m[2] ? m[2].trim() : null });
  }
  return links;
}

export function extractTags(body) {
  const re = /(?:^|\s)#([a-zA-Z0-9_\-\p{L}]+)/gu;
  const tags = [];
  let m;
  while ((m = re.exec(body)) !== null) {
    tags.push(m[1].toLowerCase());
  }
  return [...new Set(tags)];
}

export function syncLinks(db, noteId, body) {
  const links = extractWikiLinks(body);
  db.prepare('DELETE FROM links WHERE source_note_id = ?').run(noteId);

  const findNote = db.prepare('SELECT id FROM notes WHERE title = ? COLLATE NOCASE');
  const insertLink = db.prepare(
    'INSERT OR IGNORE INTO links (source_note_id, target_note_id) VALUES (?, ?)'
  );

  for (const link of links) {
    const target = findNote.get(link.title);
    if (target) {
      insertLink.run(noteId, target.id);
    }
  }
}

export function syncTags(db, noteId, body) {
  const tags = extractTags(body);
  db.prepare('DELETE FROM note_tags WHERE note_id = ?').run(noteId);

  const ensureTag = db.prepare('INSERT OR IGNORE INTO tags (name) VALUES (?)');
  const getTag = db.prepare('SELECT id FROM tags WHERE name = ?');
  const linkTag = db.prepare('INSERT OR IGNORE INTO note_tags (note_id, tag_id) VALUES (?, ?)');

  for (const tag of tags) {
    ensureTag.run(tag);
    const t = getTag.get(tag);
    if (t) linkTag.run(noteId, t.id);
  }
}

export function getWordCount(body) {
  return body.trim() ? body.trim().split(/\s+/).length : 0;
}

export function getReadingTime(body) {
  const words = getWordCount(body);
  return Math.max(1, Math.ceil(words / 200));
}

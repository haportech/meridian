import express from 'express';
import cors from 'cors';
import { getDb } from './db.js';

import notesRouter from './routes/notes.js';
import tagsRouter from './routes/tags.js';
import graphRouter from './routes/graph.js';
import journalRouter from './routes/journal.js';
import exportRouter from './routes/export.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

// API routes
app.use('/api/notes', notesRouter);
app.use('/api/tags', tagsRouter);
app.use('/api/graph', graphRouter);
app.use('/api/journal', journalRouter);
app.use('/api/export', exportRouter);

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Serve static frontend in production
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
const __dirname = dirname(fileURLToPath(import.meta.url));
const clientDist = join(__dirname, '..', 'client', 'dist');

import { existsSync } from 'fs';
if (existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res) => {
    if (!req.path.startsWith('/api')) {
      res.sendFile(join(clientDist, 'index.html'));
    }
  });
}

// Init DB
getDb();

app.listen(PORT, () => {
  console.log(`Meridian server running on http://localhost:${PORT}`);
});

import { useState, useCallback, useEffect } from 'react';
import { Routes, Route, useNavigate, useParams } from 'react-router-dom';
import { useTheme } from './hooks/useTheme';
import Sidebar from './components/sidebar/Sidebar';
import NoteEditor from './components/editor/NoteEditor';
import GraphView from './components/graph/GraphView';
import SearchPalette from './components/search/SearchPalette';
import JournalPage from './components/journal/JournalPage';
import StatusBar from './components/common/StatusBar';
import { api } from './utils/api';

export default function App() {
  const { theme, toggle: toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    function handleKeyDown(e) {
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key === 'k') { e.preventDefault(); setPaletteOpen(true); }
      if (mod && e.key === 'n') { e.preventDefault(); navigate('/new'); }
      if (mod && e.key === 'g') { e.preventDefault(); navigate('/graph'); }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [navigate]);

  const refresh = useCallback(() => setRefreshKey(k => k + 1), []);

  return (
    <>
      <div className="app-layout">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} refreshKey={refreshKey} />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<HomePage onOpenPalette={() => setPaletteOpen(true)} />} />
            <Route path="/new" element={<NoteEditor key={`new-${refreshKey}`} onSave={refresh} />} />
            <Route path="/note/:id" element={<NoteEditor key={useParams().id} onSave={refresh} />} />
            <Route path="/graph" element={<GraphView onNavigate={(path) => navigate(path)} />} />
            <Route path="/journal" element={<JournalPage />} />
            <Route path="/tag/:tag" element={<TagPage />} />
          </Routes>
        </main>

        {/* Mobile menu button */}
        <button
          className="btn btn-icon mobile-menu-btn"
          onClick={() => setSidebarOpen(o => !o)}
          aria-label="Toggle sidebar"
          style={{
            position: 'fixed', bottom: 48, left: 16, zIndex: 50, display: 'none',
            background: 'var(--glass-strong)', backdropFilter: 'blur(16px)',
            boxShadow: 'var(--shadow-lg)',
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M3 12h18M3 6h18M3 18h18"/>
          </svg>
        </button>
      </div>

      <StatusBar onOpenPalette={() => setPaletteOpen(true)} onToggleTheme={toggleTheme} theme={theme} />

      {paletteOpen && (
        <SearchPalette onClose={() => setPaletteOpen(false)} onNavigate={(path) => { setPaletteOpen(false); navigate(path); }} />
      )}
    </>
  );
}

function HomePage({ onOpenPalette }) {
  const [recentNotes, setRecentNotes] = useState([]);
  const [dailyNote, setDailyNote] = useState(null);
  const [streak, setStreak] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    Promise.all([
      api.notes.list({ sort: 'updated', limit: 8 }),
      api.journal.today(),
      api.journal.streak(),
    ]).then(([notesRes, journal, strk]) => {
      setRecentNotes(notesRes.notes);
      setDailyNote(journal);
      setStreak(strk);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  return (
    <div className="home-container slide-up">
      <div className="home-hero">
        <h1 className="home-title">Meridian</h1>
        <p className="home-subtitle">
          Your second brain. Navigate ideas, connect thoughts, build knowledge.
        </p>
      </div>

      <div className="home-actions">
        <button className="btn btn-primary btn-lg" onClick={() => navigate('/journal')}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
          Today's Journal
          {streak && <span style={{ marginLeft: 6, opacity: 0.8, fontSize: 'var(--text-xs)' }}>🔥 {streak.streak}d</span>}
        </button>
        <button className="btn btn-lg" onClick={() => navigate('/new')}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          New Note
        </button>
        <button className="btn btn-lg" onClick={() => navigate('/graph')}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
          Graph View
        </button>
        <button className="btn btn-lg" onClick={onOpenPalette}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          Search
          <kbd style={{ fontSize: 10, padding: '2px 6px', borderRadius: 4, background: 'rgba(255,255,255,0.08)', marginLeft: 4 }}>⌘K</kbd>
        </button>
      </div>

      {/* Daily note card */}
      {dailyNote && (
        <div className="home-section">
          <h2 className="home-section-title">Today's Journal</h2>
          <div className="note-card" onClick={() => navigate(`/note/${dailyNote.id}`)}>
            <div className="note-card-title">{dailyNote.title}</div>
            <div className="note-card-meta">
              {dailyNote.body ? dailyNote.body.replace(/<[^>]+>/g, '').slice(0, 150) + '…' : 'Start writing today…'}
            </div>
          </div>
        </div>
      )}

      {/* Recent notes */}
      {!loading && recentNotes.length > 0 && (
        <div className="home-section">
          <h2 className="home-section-title">Recent Notes</h2>
          <div className="stagger-children">
            {recentNotes.map(note => (
              <div key={note.id} className="note-card" onClick={() => navigate(`/note/${note.id}`)}>
                <div className="note-card-title">{note.title}</div>
                <div className="note-card-meta">
                  <span>{note.updated_at?.slice(0, 10)}</span>
                  <span>·</span>
                  <span>{note.wordCount} words</span>
                  <span>·</span>
                  <span>{note.readingTime} min read</span>
                  {note.tags?.length > 0 && <><span>·</span><span>{note.tags.map(t => '#'+t).join(' ')}</span></>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {loading && (
        <div className="home-section stagger-children">
          {[1,2,3,4].map(i => <div key={i} className="skeleton" style={{ height: 56, marginBottom: 8, borderRadius: 'var(--radius-lg)' }} />)}
        </div>
      )}

      {!loading && recentNotes.length === 0 && (
        <div className="empty-state">
          <div className="empty-state-icon">📝</div>
          <p>No notes yet. Create your first note to get started.</p>
          <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => navigate('/new')}>
            Create Note
          </button>
        </div>
      )}
    </div>
  );
}

function TagPage() {
  const { tag } = useParams();
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    if (tag) {
      api.notes.list({ tag, sort: 'updated' }).then(r => {
        setNotes(r.notes); setLoading(false);
      }).catch(() => setLoading(false));
    }
  }, [tag]);

  return (
    <div className="editor-container slide-up">
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-2xl)', fontWeight: 600, marginBottom: 24, letterSpacing: '-0.02em' }}>
        <span className="inline-tag" style={{ fontSize: 'inherit' }}>{tag}</span>
      </h1>

      {loading && [1,2,3].map(i => <div key={i} className="skeleton" style={{ height: 48, marginBottom: 8, borderRadius: 'var(--radius-lg)' }} />)}

      {!loading && notes.map(note => (
        <div key={note.id} className="note-card" onClick={() => navigate(`/note/${note.id}`)}>
          <div className="note-card-title">{note.title}</div>
          <div className="note-card-meta">{note.updated_at?.slice(0, 10)}</div>
        </div>
      ))}

      {!loading && notes.length === 0 && (
        <div className="empty-state"><div className="empty-state-icon">#</div><p>No notes with this tag yet.</p></div>
      )}
    </div>
  );
}

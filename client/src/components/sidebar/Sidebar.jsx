import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { api } from '../../utils/api';

const SVG = {
  star: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
  file: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>,
  folder: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>,
  journal: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
  graph: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>,
  tag: <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/></svg>,
  plus: <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  chevronRight: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6"/></svg>,
};

export default function Sidebar({ isOpen, onClose, refreshKey }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [notes, setNotes] = useState([]);
  const [starredNotes, setStarredNotes] = useState([]);
  const [tags, setTags] = useState([]);
  const [expandedFolders, setExpandedFolders] = useState(new Set());
  const [sortBy, setSortBy] = useState('updated');

  useEffect(() => {
    api.notes.list({ sort: sortBy, limit: 200 }).then(r => setNotes(r.notes)).catch(() => {});
    api.notes.starred().then(setStarredNotes).catch(() => {});
    api.tags.list().then(setTags).catch(() => {});
  }, [refreshKey, sortBy]);

  const folders = {};
  const rootNotes = [];
  notes.forEach(n => {
    if (n.folder) {
      if (!folders[n.folder]) folders[n.folder] = [];
      folders[n.folder].push(n);
    } else { rootNotes.push(n); }
  });

  const isActive = (id) => location.pathname === `/note/${id}`;
  const nav = (path) => { navigate(path); onClose?.(); };

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      {/* Brand header */}
      <div className="sidebar-header">
        <div className="sidebar-brand">
          <div className="sidebar-brand-icon">M</div>
          <h1>Meridian</h1>
        </div>
        <div className="sidebar-actions">
          <button className="btn btn-ghost btn-icon btn-sm" onClick={() => nav('/new')} aria-label="New note" title="New note (⌘N)">
            {SVG.plus}
          </button>
        </div>
      </div>

      {/* Scroll area */}
      <div className="sidebar-scroll">
        {/* Quick links */}
        <div className="sidebar-section">
          <div className={`sidebar-item ${location.pathname === '/journal' ? 'active' : ''}`} onClick={() => nav('/journal')}>
            {SVG.journal}<span className="sidebar-note-title">Today's Journal</span>
          </div>
          <div className={`sidebar-item ${location.pathname === '/graph' ? 'active' : ''}`} onClick={() => nav('/graph')}>
            {SVG.graph}<span className="sidebar-note-title">Knowledge Graph</span>
          </div>
        </div>

        {/* Starred */}
        {starredNotes.length > 0 && (
          <div className="sidebar-section">
            <div className="sidebar-section-title">Starred</div>
            <div className="stagger-children">
              {starredNotes.map(note => (
                <div key={`star-${note.id}`} className={`sidebar-item ${isActive(note.id) ? 'active' : ''}`} onClick={() => nav(`/note/${note.id}`)}>
                  {SVG.star}<span className="sidebar-note-title">{note.title}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Sort */}
        <div className="sidebar-section">
          <select className="sidebar-sort-select" value={sortBy} onChange={e => setSortBy(e.target.value)}>
            <option value="updated">Last modified</option>
            <option value="created">Newest first</option>
            <option value="title">Title A–Z</option>
            <option value="linked">Most linked</option>
          </select>
        </div>

        {/* Note tree */}
        <div className="sidebar-section">
          <div className="sidebar-section-title">All Notes</div>

          {Object.entries(folders).sort(([a],[b]) => a.localeCompare(b)).map(([folder, folderNotes]) => (
            <div key={folder}>
              <div className="sidebar-item" onClick={() => {
                setExpandedFolders(prev => { const n = new Set(prev); n.has(folder) ? n.delete(folder) : n.add(folder); return n; });
              }}>
                <span style={{ display:'flex', transform: expandedFolders.has(folder) ? 'rotate(90deg)' : '', transition: 'transform var(--duration-fast) var(--ease-out)' }}>
                  {SVG.chevronRight}
                </span>
                {SVG.folder}
                <span className="sidebar-note-title">{folder}</span>
                <span className="sidebar-badge">{folderNotes.length}</span>
              </div>
              {expandedFolders.has(folder) && folderNotes.map(note => (
                <div key={note.id} className={`sidebar-item ${isActive(note.id) ? 'active' : ''}`}
                  onClick={() => nav(`/note/${note.id}`)} style={{ paddingLeft: 36 }}>
                  {SVG.file}<span className="sidebar-note-title">{note.title}</span>
                </div>
              ))}
            </div>
          ))}

          {rootNotes.map((note, i) => (
            <div key={note.id} className={`sidebar-item ${isActive(note.id) ? 'active' : ''}`}
              onClick={() => nav(`/note/${note.id}`)}
              style={{ animationDelay: `${i * 20}ms` }}>
              {SVG.file}<span className="sidebar-note-title">{note.title}</span>
            </div>
          ))}
        </div>

        {/* Tags */}
        {tags.length > 0 && (
          <div className="sidebar-section">
            <div className="sidebar-section-title">Tags</div>
            {tags.slice(0, 30).map(tag => (
              <div key={tag.id} className={`sidebar-item ${location.pathname === `/tag/${tag.name}` ? 'active' : ''}`}
                onClick={() => nav(`/tag/${tag.name}`)}>
                {SVG.tag}
                <span className="sidebar-note-title">#{tag.name}</span>
                <span className="sidebar-badge">{tag.note_count}</span>
              </div>
            ))}
          </div>
        )}

        <div style={{ height: 40 }} />
      </div>
    </aside>
  );
}

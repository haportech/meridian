import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../../utils/api';

export default function SearchPalette({ onClose, onNavigate }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => { inputRef.current?.focus(); }, []);

  useEffect(() => {
    if (!query.trim()) { setResults([]); return; }
    setLoading(true);
    const timer = setTimeout(() => {
      api.notes.search(query).then(r => {
        setResults(r.results || []); setLoading(false); setSelectedIdx(0);
      }).catch(() => setLoading(false));
    }, 200);
    return () => clearTimeout(timer);
  }, [query]);

  const commands = [
    { icon: '＋', label: 'Create New Note', action: () => navigate('/new'), shortcut: '⌘N' },
    { icon: '📅', label: "Open Today's Journal", action: () => navigate('/journal') },
    { icon: '⬡', label: 'Open Knowledge Graph', action: () => navigate('/graph'), shortcut: '⌘G' },
  ];

  const filteredCommands = query.trim()
    ? commands.filter(c => c.label.toLowerCase().includes(query.toLowerCase()))
    : commands;

  const items = [
    ...filteredCommands.map(c => ({ type: 'command', ...c })),
    ...results.map(r => ({ type: 'note', ...r })),
  ];

  const execute = (item) => {
    if (item.type === 'command') { item.action(); }
    else { onNavigate(`/note/${item.id}`); }
    onClose();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSelectedIdx(i => Math.min(i + 1, items.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSelectedIdx(i => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter' && items[selectedIdx]) { e.preventDefault(); execute(items[selectedIdx]); }
    else if (e.key === 'Escape') { onClose(); }
  };

  return (
    <div className="palette-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="palette">
        <div className="palette-input-wrapper">
          <svg className="palette-input-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input
            ref={inputRef}
            className="palette-input"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search notes, commands, or create new…"
            aria-label="Search"
          />
        </div>

        <div className="palette-results">
          {loading && <div className="palette-empty">Searching…</div>}

          {!loading && items.length === 0 && query.trim() && (
            <div className="palette-empty">
              <p>No results for "{query}"</p>
              <button className="btn btn-sm" style={{ marginTop: 8 }} onClick={() => { navigate('/new'); onClose(); }}>
                Create "{query}"
              </button>
            </div>
          )}

          {!loading && items.length === 0 && !query.trim() && (
            <div className="palette-empty">Type to search your notes…</div>
          )}

          {!loading && filteredCommands.length > 0 && (
            <>
              <div className="palette-section-title">Commands</div>
              {filteredCommands.map((item, idx) => {
                const globalIdx = items.indexOf(item);
                return (
                  <div key={item.label} className={`palette-item ${globalIdx === selectedIdx ? 'selected' : ''}`}
                    onClick={() => execute(item)} onMouseEnter={() => setSelectedIdx(globalIdx)}>
                    <div className="palette-item-icon">{item.icon}</div>
                    <div className="palette-item-content">
                      <div className="palette-item-title">{item.label}</div>
                    </div>
                    {item.shortcut && <span className="palette-item-shortcut">{item.shortcut}</span>}
                  </div>
                );
              })}
            </>
          )}

          {!loading && results.length > 0 && (
            <>
              <div className="palette-section-title">Notes</div>
              {results.map((item, idx) => {
                const globalIdx = filteredCommands.length + idx;
                return (
                  <div key={item.id} className={`palette-item ${globalIdx === selectedIdx ? 'selected' : ''}`}
                    onClick={() => execute({ type: 'note', ...item })} onMouseEnter={() => setSelectedIdx(globalIdx)}>
                    <div className="palette-item-icon">📄</div>
                    <div className="palette-item-content">
                      <div className="palette-item-title">{item.title}</div>
                      {item.snippet && (
                        <div className="palette-item-snippet" dangerouslySetInnerHTML={{ __html: item.snippet }} />
                      )}
                      {!item.snippet && <div className="palette-item-subtitle">{item.updated_at?.slice(0, 10)}</div>}
                    </div>
                  </div>
                );
              })}
            </>
          )}
        </div>

        <div className="palette-footer">
          <span><kbd>↑↓</kbd> navigate</span>
          <span><kbd>↵</kbd> select</span>
          <span><kbd>esc</kbd> close</span>
        </div>
      </div>
    </div>
  );
}

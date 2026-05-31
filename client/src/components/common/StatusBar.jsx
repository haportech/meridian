export default function StatusBar({ onOpenPalette, onToggleTheme, theme }) {
  return (
    <div className="status-bar">
      <div className="status-bar-left">
        <span style={{ fontWeight: 600, fontFamily: 'var(--font-display)', color: 'var(--text-secondary)' }}>Meridian</span>
        <button onClick={onOpenPalette}>
          <kbd style={{ padding: '1px 5px', borderRadius: 3, background: 'var(--glass-hover)', border: '1px solid var(--glass-border)', fontFamily: 'var(--font-mono)', fontSize: 10, marginRight: 4 }}>⌘K</kbd>
          Search
        </button>
      </div>
      <div className="status-bar-right">
        <span>v1.0</span>
        <button onClick={onToggleTheme} aria-label="Toggle theme">
          {theme === 'dark' ? '☀ Light' : '☾ Dark'}
        </button>
      </div>
    </div>
  );
}

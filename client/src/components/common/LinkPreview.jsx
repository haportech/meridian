export default function LinkPreview({ note, position, onNavigate }) {
  if (!note) return null;

  const style = {
    left: Math.min(position.x, window.innerWidth - 360),
    top: Math.min(position.y, window.innerHeight - 200),
  };

  return (
    <div className="link-preview" style={style}>
      <div className="link-preview-title">{note.title}</div>
      {note.snippet && (
        <div className="link-preview-snippet" dangerouslySetInnerHTML={{ __html: note.snippet }} />
      )}
      {!note.snippet && note.body && (
        <div className="link-preview-snippet">
          {note.body.replace(/<[^>]+>/g, '').slice(0, 180)}…
        </div>
      )}
      <div style={{ marginTop: 12 }}>
        <button className="btn btn-sm btn-primary" onClick={() => onNavigate(note.id)}>
          Open Note →
        </button>
      </div>
    </div>
  );
}

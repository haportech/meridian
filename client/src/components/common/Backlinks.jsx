export default function Backlinks({ backlinks, onNavigate }) {
  if (!backlinks?.length) return null;

  return (
    <div className="backlinks-panel">
      <div className="backlinks-header">
        <h3 className="backlinks-title">Linked References</h3>
        <span className="backlinks-count">{backlinks.length}</span>
      </div>
      {backlinks.map(bl => (
        <div key={bl.id} className="backlink-item" onClick={() => onNavigate(bl.id)}>
          <div className="backlink-item-title">{bl.title}</div>
          {bl.context && (
            <div className="backlink-item-context">
              {bl.context.replace(/<[^>]+>/g, '').slice(0, 200)}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

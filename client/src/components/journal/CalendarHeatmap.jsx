import { useMemo } from 'react';

export default function CalendarHeatmap({ days }) {
  const weeks = useMemo(() => {
    const today = new Date();
    const daySet = new Set(days);
    const all = [];

    for (let i = 364; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().slice(0, 10);
      all.push({ date: dateStr, hasEntry: daySet.has(dateStr), level: daySet.has(dateStr) ? 1 : 0 });
    }

    // Calculate intensity levels
    const entryDates = all.filter(c => c.hasEntry);
    // Simple: if it has an entry, show it with some variation
    const w = [];
    for (let i = 0; i < all.length; i += 7) {
      const week = all.slice(i, i + 7);
      // Count entries per week for intensity
      const entriesInWeek = week.filter(c => c.hasEntry).length;
      week.forEach(c => {
        if (c.hasEntry) {
          c.level = Math.min(4, Math.max(1, Math.ceil(entriesInWeek / 2)));
        }
      });
      w.push(week);
    }
    return w;
  }, [days]);

  // Day labels
  const dayLabels = ['', 'Mon', '', 'Wed', '', 'Fri', ''];

  return (
    <div style={{ overflowX: 'auto', paddingBottom: 4 }}>
      <div style={{ display: 'flex', gap: 3 }}>
        {/* Day labels */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3, marginRight: 4, justifyContent: 'space-around' }}>
          {dayLabels.map((label, i) => (
            <div key={i} style={{ height: 11, fontSize: 9, color: 'var(--text-tertiary)', lineHeight: '11px' }}>
              {label}
            </div>
          ))}
        </div>
        {/* Weeks */}
        {weeks.map((week, wi) => (
          <div key={wi} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            {week.map((cell) => (
              <div
                key={cell.date}
                className={`heatmap-cell ${cell.hasEntry ? `level-${cell.level}` : ''}`}
                title={`${cell.date}${cell.hasEntry ? ' — journal entry' : ''}`}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

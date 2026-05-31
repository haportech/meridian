import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import { api } from '../../utils/api';
import CalendarHeatmap from './CalendarHeatmap';

export default function JournalPage() {
  const navigate = useNavigate();
  const [journalNote, setJournalNote] = useState(null);
  const [streak, setStreak] = useState(null);
  const [heatmapDays, setHeatmapDays] = useState([]);
  const [template, setTemplate] = useState('');
  const [editingTemplate, setEditingTemplate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] } }),
      Placeholder.configure({ placeholder: "What's on your mind today?" }),
    ],
    content: '',
    editorProps: { attributes: { class: 'tiptap-editor' } },
    onUpdate: ({ editor }) => {
      if (journalNote) debouncedSave(editor.getHTML());
    },
  });

  let saveTimer;
  const debouncedSave = (html) => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => autoSave(html), 1000);
  };

  useEffect(() => {
    Promise.all([
      api.journal.today(),
      api.journal.streak(),
      api.journal.heatmap(),
      api.journal.template(),
    ]).then(([note, strk, days, tpl]) => {
      setJournalNote(note); editor?.commands.setContent(note.body || '');
      setStreak(strk); setHeatmapDays(days); setTemplate(tpl.template);
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  const autoSave = async (body) => {
    if (!journalNote) return;
    setSaving(true);
    try { await api.notes.update(journalNote.id, { title: journalNote.title, body }); }
    catch (e) { console.error(e); }
    setSaving(false);
  };

  const saveTemplate = async () => {
    await api.journal.updateTemplate(template);
    setEditingTemplate(false);
  };

  if (loading) {
    return (
      <div className="journal-layout">
        <div className="skeleton" style={{ height: 40, width: 300, marginBottom: 16 }} />
        <div className="skeleton" style={{ height: 160, marginBottom: 24, borderRadius: 'var(--radius-xl)' }} />
        <div className="skeleton" style={{ height: 300, borderRadius: 'var(--radius-xl)' }} />
      </div>
    );
  }

  return (
    <div className="journal-layout slide-up">
      <div className="journal-header">
        <div>
          <h1 className="journal-title">📅 {journalNote?.title}</h1>
          {streak && (
            <div className="streak-counter">
              <span className="streak-flame">🔥</span>
              {streak.streak} day streak · {streak.totalDays} total days
            </div>
          )}
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-sm" onClick={() => setEditingTemplate(!editingTemplate)}>
            {editingTemplate ? 'Done' : 'Template'}
          </button>
          {journalNote && (
            <button className="btn btn-sm" onClick={() => navigate(`/note/${journalNote.id}`)}>
              Full Editor →
            </button>
          )}
        </div>
      </div>

      {editingTemplate && (
        <div className="journal-template-editor">
          <label style={{ fontSize: 'var(--text-sm)', fontWeight: 600, display: 'block', marginBottom: 8, color: 'var(--text-secondary)', fontFamily: 'var(--font-display)' }}>
            Daily Note Template
          </label>
          <textarea
            className="input"
            value={template}
            onChange={e => setTemplate(e.target.value)}
            rows={6}
            style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--text-sm)' }}
            placeholder="## Morning intentions&#10;&#10;## Tasks&#10;&#10;## Reflections"
          />
          <div style={{ marginTop: 8 }}>
            <button className="btn btn-primary btn-sm" onClick={saveTemplate}>Save Template</button>
          </div>
        </div>
      )}

      <div className="heatmap-container">
        <h3 className="heatmap-title">Activity</h3>
        <CalendarHeatmap days={heatmapDays} />
      </div>

      <div className="journal-editor-card">
        <EditorContent editor={editor} />
        <div style={{ marginTop: 16, fontSize: 'var(--text-xs)', color: saving ? 'var(--text-tertiary)' : 'transparent' }}>
          {saving ? 'Saving…' : '·'}
        </div>
      </div>
    </div>
  );
}

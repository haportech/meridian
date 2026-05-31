import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import ImageExt from '@tiptap/extension-image';
import TaskList from '@tiptap/extension-task-list';
import TaskItem from '@tiptap/extension-task-item';
import Placeholder from '@tiptap/extension-placeholder';
import CodeBlockLowlight from '@tiptap/extension-code-block';
import Highlight from '@tiptap/extension-highlight';
import { api } from '../../utils/api';
import Backlinks from '../common/Backlinks';
import LinkPreview from '../common/LinkPreview';

function renderWikiSyntax(html) {
  if (!html) return html;
  let result = html;
  result = result.replace(
    /\[\[([^\]]+)\]\]/g,
    (_, inner) => {
      const parts = inner.split('|');
      const title = parts[0].trim();
      const alias = parts[1]?.trim() || title;
      const escapedTitle = title.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
      const escapedAlias = alias.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
      return `<a class="wiki-link" data-note-title="${escapedTitle}">${escapedAlias}</a>`;
    }
  );
  result = result.replace(
    /(?:^|\s)(#[a-zA-Z0-9_\-À-ɏ]+)/g,
    (match, tag) => {
      const prefix = match.startsWith(' ') ? ' ' : '';
      const tagName = tag.slice(1);
      return `${prefix}<a class="inline-tag">${tagName}</a>`;
    }
  );
  return result;
}

const ICONS = {
  bold: 'B', italic: 'I', strike: 'S', code: '</>',
  h1: 'H1', h2: 'H2', h3: 'H3',
  bullet: '•', ordered: '1.', task: '☑',
  quote: '"', codeBlock: '{}', divider: '—',
};

export default function NoteEditor({ onSave }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const isNew = !id;
  const [note, setNote] = useState(null);
  const [title, setTitle] = useState('');
  const [coverImage, setCoverImage] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [backlinks, setBacklinks] = useState([]);
  const [hoverPreview, setHoverPreview] = useState(null);
  const [previewPos, setPreviewPos] = useState({ x: 0, y: 0 });
  const [dragOverCover, setDragOverCover] = useState(false);
  const saveTimeout = useRef(null);
  const lastSavedContent = useRef('');
  const fileInputRef = useRef(null);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ heading: { levels: [1, 2, 3] }, codeBlock: false }),
      Underline,
      Link.configure({ openOnClick: false }),
      ImageExt.configure({ allowBase64: true }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Placeholder.configure({ placeholder: 'Type / for commands, [[ for links, # for tags...' }),
      CodeBlockLowlight,
      Highlight,
    ],
    content: '',
    editorProps: {
      attributes: { class: 'tiptap-editor' },
      handleDOMEvents: {
        mouseover: (view, event) => {
          const target = event.target;
          if (target.classList.contains('wiki-link') && target.dataset.noteTitle) {
            const rect = target.getBoundingClientRect();
            setPreviewPos({ x: rect.left, y: rect.bottom + 4 });
            api.notes.search(target.dataset.noteTitle).then(r => {
              if (r.results?.length > 0) setHoverPreview(r.results[0]);
            });
          }
        },
        mouseout: (view, event) => {
          if (event.target.classList.contains('wiki-link')) setHoverPreview(null);
        },
      },
    },
    onUpdate: () => {
      if (saveTimeout.current) clearTimeout(saveTimeout.current);
      saveTimeout.current = setTimeout(() => autoSave(), 800);
    },
  });

  useEffect(() => {
    if (isNew) {
      setNote(null); setTitle(''); editor?.commands.setContent('');
      setCoverImage(null); setBacklinks([]); lastSavedContent.current = '';
      return;
    }
    api.notes.get(id).then(n => {
      setNote(n); setTitle(n.title); setCoverImage(n.cover_image);
      const rendered = renderWikiSyntax(n.body);
      editor?.commands.setContent(rendered);
      lastSavedContent.current = rendered;
      api.notes.backlinks(id).then(setBacklinks);
    }).catch(() => navigate('/'));
  }, [id, isNew, editor, navigate]);

  const getBodyForSave = useCallback(() => editor?.getHTML() || '', [editor]);

  const autoSave = useCallback(async () => {
    if (!title.trim()) return;
    const body = getBodyForSave();
    if (body === lastSavedContent.current && !isNew) return;
    lastSavedContent.current = body;
    setSaving(true);
    try {
      if (isNew) {
        const created = await api.notes.create({ title, body, cover_image: coverImage });
        setNote(created);
        navigate(`/note/${created.id}`, { replace: true });
        onSave?.();
      } else if (note) {
        await api.notes.update(note.id, { title, body, cover_image: coverImage });
        onSave?.();
      }
      setSaved(true); setTimeout(() => setSaved(false), 2000);
    } catch (e) { console.error('Save failed:', e); }
    setSaving(false);
  }, [title, isNew, note, coverImage, navigate, onSave, getBodyForSave]);

  const uploadImage = async (file) => {
    const fd = new FormData(); fd.append('image', file);
    try { const { url } = await api.export.uploadCover(fd); return url; }
    catch (err) { console.error(err); return null; }
  };

  const handleCoverUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await uploadImage(file);
    if (url) setCoverImage(url);
  };

  const handleCoverDrop = async (e) => {
    e.preventDefault(); setDragOverCover(false);
    const file = e.dataTransfer.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const url = await uploadImage(file);
    if (url) setCoverImage(url);
  };

  const handleImageDrop = async (e) => {
    const file = e.dataTransfer.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    e.preventDefault();
    const url = await uploadImage(file);
    if (url) editor?.chain().focus().setImage({ src: url }).run();
  };

  const wordCount = editor?.getText().trim().split(/\s+/).filter(Boolean).length || 0;
  const readingTime = Math.max(1, Math.ceil(wordCount / 200));

  if (!note && !isNew) {
    return (
      <div className="empty-state">
        <div className="empty-state-icon">…</div>
        <p>Loading note…</p>
      </div>
    );
  }

  return (
    <div className="editor-container slide-up">
      {/* ── Cover Image ── */}
      {coverImage ? (
        <div className="cover-image-wrapper">
          <img src={coverImage} alt="Cover" className="cover-image" />
          <div className="cover-image-overlay" />
          <button
            className="btn btn-sm cover-image-remove"
            onClick={() => setCoverImage(null)}
            style={{ background: 'var(--glass-strong)', backdropFilter: 'blur(12px)' }}
          >
            ✕ Remove cover
          </button>
        </div>
      ) : (
        <div
          className={`cover-image-dropzone ${dragOverCover ? 'dragover' : ''}`}
          onClick={() => fileInputRef.current?.click()}
          onDragOver={e => { e.preventDefault(); setDragOverCover(true); }}
          onDragLeave={() => setDragOverCover(false)}
          onDrop={handleCoverDrop}
        >
          <div className="cover-image-dropzone-icon">🖼</div>
          <p style={{ fontWeight: 500, marginBottom: 4 }}>Add a cover image</p>
          <p style={{ fontSize: 'var(--text-xs)' }}>Drag & drop or click to browse</p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleCoverUpload}
            hidden
          />
        </div>
      )}

      {/* ── Title ── */}
      <input
        className="editor-title-input"
        value={title}
        onChange={e => setTitle(e.target.value)}
        placeholder="Untitled"
        autoFocus={isNew}
      />

      {/* ── Toolbar ── */}
      <div className="editor-toolbar">
        <button className="btn btn-ghost btn-sm" onClick={() => editor?.chain().focus().toggleBold().run()} aria-label="Bold">
          <strong>B</strong>
        </button>
        <button className="btn btn-ghost btn-sm" onClick={() => editor?.chain().focus().toggleItalic().run()} aria-label="Italic">
          <em>I</em>
        </button>
        <button className="btn btn-ghost btn-sm" onClick={() => editor?.chain().focus().toggleStrike().run()} aria-label="Strikethrough">
          <s>S</s>
        </button>
        <button className="btn btn-ghost btn-sm" onClick={() => editor?.chain().focus().toggleCode().run()} aria-label="Inline code">
          {'</>'}
        </button>

        <span className="editor-toolbar-divider" />

        <button className="btn btn-ghost btn-sm" onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}>H1</button>
        <button className="btn btn-ghost btn-sm" onClick={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}>H2</button>
        <button className="btn btn-ghost btn-sm" onClick={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}>H3</button>

        <span className="editor-toolbar-divider" />

        <button className="btn btn-ghost btn-sm" onClick={() => editor?.chain().focus().toggleBulletList().run()}>• List</button>
        <button className="btn btn-ghost btn-sm" onClick={() => editor?.chain().focus().toggleOrderedList().run()}>1. List</button>
        <button className="btn btn-ghost btn-sm" onClick={() => editor?.chain().focus().toggleTaskList().run()}>☑ Tasks</button>
        <button className="btn btn-ghost btn-sm" onClick={() => editor?.chain().focus().toggleBlockquote().run()}>❝ Quote</button>
        <button className="btn btn-ghost btn-sm" onClick={() => editor?.chain().focus().toggleCodeBlock().run()}>{'{} Code'}</button>
        <button className="btn btn-ghost btn-sm" onClick={() => editor?.chain().focus().setHorizontalRule().run()}>— Divider</button>
      </div>

      {/* ── Editor ── */}
      <div onDragOver={e => e.preventDefault()} onDrop={handleImageDrop}>
        <EditorContent editor={editor} />
      </div>

      {/* ── Status bar ── */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        marginTop: 'var(--sp-8)', paddingTop: 'var(--sp-4)',
        borderTop: '1px solid var(--glass-border)',
        fontSize: 'var(--text-xs)', color: 'var(--text-tertiary)'
      }}>
        <span>{wordCount} words · {readingTime} min read</span>
        <span style={{ color: saving ? 'var(--color-warning)' : saved ? 'var(--color-success)' : 'transparent' }}>
          {saving ? 'Saving…' : saved ? '✓ Saved' : '·'}
        </span>
      </div>

      {/* ── Actions ── */}
      {note && (
        <div style={{ marginTop: 'var(--sp-4)', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            className={`btn btn-sm ${note.starred ? 'btn-primary' : ''}`}
            onClick={() => {
              api.notes.star(note.id).then(() => {
                setNote({ ...note, starred: note.starred ? 0 : 1 });
                onSave?.();
              });
            }}
          >
            {note.starred ? '★ Starred' : '☆ Star'}
          </button>
          <button className="btn btn-sm" onClick={() => {
            if (note) window.open(`/api/export/note/${note.id}`, '_blank');
          }}>
            Export .md
          </button>
          <button className="btn btn-sm btn-danger" onClick={() => {
            if (note && confirm('Delete this note permanently?')) {
              api.notes.delete(note.id).then(() => { onSave?.(); navigate('/'); });
            }
          }}>
            Delete
          </button>
        </div>
      )}

      {/* ── Backlinks ── */}
      {backlinks.length > 0 && <Backlinks backlinks={backlinks} onNavigate={(nid) => navigate(`/note/${nid}`)} />}

      {/* ── Link hover preview ── */}
      {hoverPreview && (
        <LinkPreview
          note={hoverPreview}
          position={previewPos}
          onNavigate={(nid) => { setHoverPreview(null); navigate(`/note/${nid}`); }}
        />
      )}
    </div>
  );
}

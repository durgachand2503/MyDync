import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
  Bold,
  ChevronLeft,
  ChevronRight,
  Heading2,
  Italic,
  List,
  Maximize2,
  Minimize2,
  Printer,
  Quote,
  Search,
} from 'lucide-react';
import { useAuth } from '@/app/AuthContext';
import { useUserData } from '@/app/useUserData';
import { upsertDiaryEntry } from '@/db/actions';
import { formatReadableDate, shiftDateStr, todayLocal } from '@/lib/dates';
import { Button, Card, Input } from '@/components/ui/primitives';
import { RatingPicker } from '@/components/cards/CommonCards';

const MOOD_EMOJIS = ['😞', '😕', '😐', '🙂', '😄'];

export function DiaryPage() {
  const { date: dateParam } = useParams<{ date: string }>();
  const navigate = useNavigate();
  const { userId } = useAuth();
  const { diaryEntries } = useUserData();

  const currentDate = dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : todayLocal();
  const entry = useMemo(
    () => diaryEntries.find((d) => d.entry_date === currentDate),
    [diaryEntries, currentDate],
  );

  const [title, setTitle] = useState(entry?.title ?? '');
  const [mood, setMood] = useState<1 | 2 | 3 | 4 | 5>(entry?.mood ?? 3);
  const [search, setSearch] = useState('');
  const [focusMode, setFocusMode] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const saveTimerRef = useRef<number | null>(null);

  const editor = useEditor({
    extensions: [StarterKit],
    content: entry?.body_json ?? { type: 'doc', content: [] },
    onUpdate: ({ editor: ed }) => {
      scheduleSave(title, ed.getJSON(), ed.getText(), mood);
    },
  });

  // Sync editor when navigating to another date
  useEffect(() => {
    setTitle(entry?.title ?? '');
    setMood(entry?.mood ?? 3);
    if (editor && !editor.isDestroyed) {
      editor.commands.setContent(entry?.body_json ?? { type: 'doc', content: [] }, { emitUpdate: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentDate, entry?.id]);

  const scheduleSave = (
    nextTitle: string,
    nextJson: Record<string, unknown>,
    nextText: string,
    nextMood: 1 | 2 | 3 | 4 | 5,
  ) => {
    if (!userId) return;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(async () => {
      await upsertDiaryEntry(userId, currentDate, {
        title: nextTitle,
        body_json: nextJson,
        body_text: nextText,
        mood: nextMood,
      });
      setSavedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    }, 550);
  };

  const wordCount = useMemo(() => {
    const text = editor?.getText() ?? entry?.body_text ?? '';
    return text.trim() ? text.trim().split(/\s+/).length : 0;
  }, [editor?.state.doc.content.size, entry?.body_text]);

  const entryDates = useMemo(() => {
    const set = new Set<string>();
    for (const d of diaryEntries) {
      if (d.body_text.trim().length > 0 || d.title.trim().length > 0) {
        set.add(d.entry_date);
      }
    }
    return set;
  }, [diaryEntries]);

  const calendarDays = useMemo(() => {
    const [yr, mo] = currentDate.split('-').map(Number);
    const firstDow = new Date(yr, (mo ?? 1) - 1, 1).getDay();
    const daysInMonth = new Date(yr, mo ?? 1, 0).getDate();
    const label = new Date(yr, (mo ?? 1) - 1, 1).toLocaleDateString(undefined, {
      month: 'long',
      year: 'numeric',
    });
    const cells: Array<{ date: string; day: number } | null> = [];
    for (let i = 0; i < firstDow; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        day: d,
        date: `${yr}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`,
      });
    }
    return { label, cells };
  }, [currentDate]);

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...diaryEntries]
      .sort((a, b) => b.entry_date.localeCompare(a.entry_date))
      .filter((d) => {
        if (!q) return true;
        return (
          d.title.toLowerCase().includes(q) ||
          d.body_text.toLowerCase().includes(q) ||
          d.entry_date.includes(q)
        );
      })
      .slice(0, 12);
  }, [diaryEntries, search]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <h1 className="text-[1.75rem] font-bold tracking-tight">Diary</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Private daily reflections with offline autosave.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setFocusMode((f) => !f)}>
            {focusMode ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            {focusMode ? 'Exit focus' : 'Focus mode'}
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Print / PDF
          </Button>
        </div>
      </div>

      <div className={`grid gap-5 items-start ${focusMode ? 'grid-cols-1 max-w-[780px] mx-auto' : 'grid-cols-1 lg:grid-cols-[1fr_290px]'}`}>
        <Card className="p-5 sm:p-6 space-y-4">
          {/* Date navigation */}
          <div className="flex items-center justify-between gap-2 no-print">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Previous day"
              onClick={() => navigate(`/diary/${shiftDateStr(currentDate, -1)}`)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div className="text-center">
              <p className="text-base font-semibold">{formatReadableDate(currentDate)}</p>
              <p className="text-[11px] text-[var(--text-muted)]">{currentDate}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Next day"
              onClick={() => navigate(`/diary/${shiftDateStr(currentDate, 1)}`)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          <input
            value={title}
            onChange={(e) => {
              const next = e.target.value;
              setTitle(next);
              if (editor) scheduleSave(next, editor.getJSON(), editor.getText(), mood);
            }}
            placeholder="Entry title (optional)..."
            className="w-full bg-transparent text-xl font-bold outline-none placeholder:text-[var(--text-muted)]"
          />

          {/* Toolbar */}
          {editor && (
            <div className="flex flex-wrap items-center gap-1 border-y border-[var(--border)] py-2 no-print">
              <button
                type="button"
                aria-label="Bold"
                onClick={() => editor.chain().focus().toggleBold().run()}
                className={`p-2 rounded-[10px] cursor-pointer ${editor.isActive('bold') ? 'bg-[var(--surface-alt)] text-[var(--accent-diary)]' : 'text-[var(--text-muted)] hover:bg-[var(--surface-alt)]'}`}
              >
                <Bold className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Italic"
                onClick={() => editor.chain().focus().toggleItalic().run()}
                className={`p-2 rounded-[10px] cursor-pointer ${editor.isActive('italic') ? 'bg-[var(--surface-alt)] text-[var(--accent-diary)]' : 'text-[var(--text-muted)] hover:bg-[var(--surface-alt)]'}`}
              >
                <Italic className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Heading"
                onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
                className={`p-2 rounded-[10px] cursor-pointer ${editor.isActive('heading', { level: 2 }) ? 'bg-[var(--surface-alt)] text-[var(--accent-diary)]' : 'text-[var(--text-muted)] hover:bg-[var(--surface-alt)]'}`}
              >
                <Heading2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Bullet list"
                onClick={() => editor.chain().focus().toggleBulletList().run()}
                className={`p-2 rounded-[10px] cursor-pointer ${editor.isActive('bulletList') ? 'bg-[var(--surface-alt)] text-[var(--accent-diary)]' : 'text-[var(--text-muted)] hover:bg-[var(--surface-alt)]'}`}
              >
                <List className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Quote"
                onClick={() => editor.chain().focus().toggleBlockquote().run()}
                className={`p-2 rounded-[10px] cursor-pointer ${editor.isActive('blockquote') ? 'bg-[var(--surface-alt)] text-[var(--accent-diary)]' : 'text-[var(--text-muted)] hover:bg-[var(--surface-alt)]'}`}
              >
                <Quote className="h-4 w-4" />
              </button>
            </div>
          )}

          <EditorContent editor={editor} className="text-[15px]" />

          <div className="pt-3 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
            <div className="w-[240px] no-print">
              <RatingPicker
                value={mood}
                onChange={(m) => {
                  setMood(m);
                  if (editor) scheduleSave(title, editor.getJSON(), editor.getText(), m);
                }}
                labels={MOOD_EMOJIS}
                color="var(--accent-diary)"
              />
            </div>
            <div className="text-xs text-[var(--text-muted)] tabular-nums">
              {wordCount} words{savedAt ? ` · Saved ${savedAt}` : ''}
            </div>
          </div>
        </Card>

        {!focusMode && (
          <Card className="p-4 space-y-4 no-print">
            {/* Compact month calendar with dots for entry days */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-center">{calendarDays.label}</p>
              <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-[var(--text-muted)]">
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((wd, idx) => (
                  <span key={`${wd}-${idx}`}>{wd}</span>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {calendarDays.cells.map((cell, i) => {
                  if (!cell) return <span key={`empty-${i}`} />;
                  const selected = cell.date === currentDate;
                  const hasEntry = entryDates.has(cell.date);
                  return (
                    <button
                      key={cell.date}
                      type="button"
                      onClick={() => navigate(`/diary/${cell.date}`)}
                      className={`relative flex flex-col items-center justify-center h-8 rounded-[10px] text-xs tabular-nums transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[var(--accent-diary)] text-white font-semibold'
                          : 'hover:bg-[var(--surface-alt)] text-[var(--text)]'
                      }`}
                    >
                      <span>{cell.day}</span>
                      {hasEntry && (
                        <span
                          className={`absolute bottom-1 h-1 w-1 rounded-full ${
                            selected ? 'bg-white' : 'bg-[var(--accent-diary)]'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="relative pt-2 border-t border-[var(--border)]">
              <Search className="h-4 w-4 text-[var(--text-muted)] absolute left-3 top-[calc(50%+4px)] -translate-y-1/2" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search entries..."
                className="pl-9 h-9"
              />
            </div>
            <div className="space-y-1.5 max-h-[420px] overflow-y-auto">
              {filteredEntries.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] text-center py-4">No matching entries.</p>
              ) : (
                filteredEntries.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => navigate(`/diary/${d.entry_date}`)}
                    className={`w-full text-left rounded-[12px] px-3 py-2.5 text-sm transition-colors cursor-pointer ${
                      d.entry_date === currentDate
                        ? 'bg-[var(--surface-alt)] font-semibold'
                        : 'hover:bg-[var(--surface-alt)]'
                    }`}
                  >
                    <p className="truncate">{d.title || formatReadableDate(d.entry_date)}</p>
                    <p className="text-[11px] text-[var(--text-muted)] truncate mt-0.5">
                      {d.entry_date} · {d.body_text.slice(0, 48) || 'Empty'}
                    </p>
                  </button>
                ))
              )}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}

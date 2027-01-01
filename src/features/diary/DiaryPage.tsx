import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import {
  Bold,
  ChevronLeft,
  ChevronRight,
  Code,
  ExternalLink,
  Flame,
  Heading2,
  Italic,
  List,
  ListOrdered,
  Maximize2,
  Minimize2,
  Printer,
  Quote,
  Redo2,
  Search,
  Sparkles,
  Strikethrough,
  Trash2,
  Undo2,
  Video,
  X,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useUserData } from '@/app/useUserData';
import { upsertDiaryEntry } from '@/db/actions';
import { useUIStore } from '@/app/store';
import { formatReadableDate, shiftDateStr, todayLocal } from '@/lib/dates';
import {
  extractYouTubeVideoId,
  getYouTubeEmbedUrl,
  getYouTubeWatchUrl,
} from '@/lib/utils';
import type { DiaryEntry } from '@/types';
import { Button, Card, Chip, Input, Label, Modal, Select } from '@/components/ui/primitives';
import { RatingPicker } from '@/features/home';
import { confirmAction } from '@/components/ui/ConfirmDialog';

const MOOD_EMOJIS = ['😞', '😕', '😐', '🙂', '😄'];
const PROMPTS = [
  'What gave you the most energy today?',
  'One small win worth celebrating today:',
  'What is on your mind right now that you want to let go of?',
  'If today were a chapter title, what would it be?',
];

const REFLECTION_TEMPLATES: Array<{ id: string; label: string; html: string }> = [
  {
    id: 'gratitude',
    label: 'Gratitude',
    html: '<h2>Three things I appreciate today</h2><ul><li></li><li></li><li></li></ul><p><strong>A person or moment that helped me:</strong> </p>',
  },
  {
    id: 'wins',
    label: 'Wins & Lessons',
    html: '<h2>Wins & Lessons</h2><p><strong>Biggest win today:</strong> </p><p><strong>One thing I learned:</strong> </p><p><strong>What I will try differently tomorrow:</strong> </p>',
  },
  {
    id: 'reset',
    label: 'Evening Reset',
    html: '<h2>Evening Reset</h2><p><strong>What drained my energy:</strong> </p><p><strong>What recharged me:</strong> </p><p><strong>Top priority for tomorrow morning:</strong> </p>',
  },
  {
    id: 'stoic',
    label: 'Stoic Check-in',
    html: '<h2>Stoic Check-in</h2><p><strong>What was inside my control today?</strong> </p><p><strong>What can I let go of tonight?</strong> </p><p><strong>Where did I act with calm and patience?</strong> </p>',
  },
];

function getEntryVideoUrl(entry?: DiaryEntry): string {
  if (!entry?.body_json) return '';
  const val = (entry.body_json as { videoUrl?: unknown }).videoUrl;
  return typeof val === 'string' ? val : '';
}

function getTipTapDoc(entry?: DiaryEntry): Record<string, unknown> {
  if (!entry?.body_json) return { type: 'doc', content: [] };
  const doc = entry.body_json as { type?: string; content?: unknown[] };
  return {
    type: doc.type === 'doc' ? 'doc' : 'doc',
    content: Array.isArray(doc.content) ? doc.content : [],
  };
}

function shiftMonth(monthKey: string, delta: number): string {
  const [yr, mo] = monthKey.split('-').map(Number);
  const d = new Date(yr, (mo ?? 1) - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function DiaryPage() {
  const { date: dateParam } = useParams<{ date: string }>();
  const navigate = useNavigate();
  const { userId } = useAuth();
  const { diaryEntries } = useUserData();
  const { pushToast } = useUIStore();

  const today = todayLocal();
  const currentDate = dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : today;
  const entry = useMemo(
    () => diaryEntries.find((d) => d.entry_date === currentDate),
    [diaryEntries, currentDate],
  );

  const [title, setTitle] = useState(entry?.title ?? '');
  const [mood, setMood] = useState<1 | 2 | 3 | 4 | 5>(entry?.mood ?? 3);
  const [tags, setTags] = useState<string[]>(entry?.tags ?? []);
  const [tagInput, setTagInput] = useState('');
  const [videoUrl, setVideoUrl] = useState(getEntryVideoUrl(entry));
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [videoDraft, setVideoDraft] = useState('');
  const [videoError, setVideoError] = useState<string | null>(null);

  const [calendarMonth, setCalendarMonth] = useState(currentDate.slice(0, 7));
  const [search, setSearch] = useState('');
  const [moodFilter, setMoodFilter] = useState<string>('');
  const [onlyVlogs, setOnlyVlogs] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [savedAt, setSavedAt] = useState<string | null>(null);

  const saveTimerRef = useRef<number | null>(null);
  const saveChainRef = useRef<Promise<void>>(Promise.resolve());
  const selfSavedAtRef = useRef<string | null>(null);
  const latestRef = useRef<{
    date: string;
    title: string;
    json: Record<string, unknown>;
    text: string;
    mood: 1 | 2 | 3 | 4 | 5;
    tags: string[];
    videoUrl: string;
  } | null>(null);

  const persistNow = (payload: NonNullable<typeof latestRef.current>) => {
    if (!userId) return Promise.resolve();
    // Serialize writes so rapid auto-saves/blur flushes never race or duplicate a diary row
    saveChainRef.current = saveChainRef.current.then(async () => {
      setSaveState('saving');
      const bodyJson: Record<string, unknown> = {
        ...payload.json,
        ...(payload.videoUrl ? { videoUrl: payload.videoUrl } : {}),
      };
      const saved = await upsertDiaryEntry(userId, payload.date, {
        title: payload.title,
        body_json: bodyJson,
        body_text: payload.text,
        mood: payload.mood,
        tags: payload.tags,
      });
      selfSavedAtRef.current = saved.updated_at;
      setSaveState('saved');
      setSavedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    });
    return saveChainRef.current;
  };

  const scheduleSave = (
    nextTitle: string,
    nextJson: Record<string, unknown>,
    nextText: string,
    nextMood: 1 | 2 | 3 | 4 | 5,
    nextTags: string[],
    nextVideoUrl: string,
  ) => {
    if (!userId) return;
    const payload = {
      date: currentDate,
      title: nextTitle,
      json: nextJson,
      text: nextText,
      mood: nextMood,
      tags: nextTags,
      videoUrl: nextVideoUrl,
    };
    latestRef.current = payload;
    setSaveState('saving');
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      const pending = latestRef.current;
      latestRef.current = null;
      if (pending) void persistNow(pending);
    }, 550);
  };

  const editor = useEditor({
    extensions: [StarterKit],
    content: getTipTapDoc(entry),
    editorProps: {
      attributes: {
        spellcheck: 'true',
        autocorrect: 'on',
        autocapitalize: 'sentences',
        autocomplete: 'on',
      },
    },
    onUpdate: ({ editor: ed }) => {
      scheduleSave(title, ed.getJSON(), ed.getText(), mood, tags, videoUrl);
    },
  });

  // Flush any pending save before switching away from a date
  const navigateToDate = (nextDate: string) => {
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (latestRef.current) {
      const pending = latestRef.current;
      latestRef.current = null;
      void persistNow(pending);
    }
    navigate(`/diary/${nextDate}`);
  };

  // Sync editor when navigating to another date
  useEffect(() => {
    setTitle(entry?.title ?? '');
    setMood(entry?.mood ?? 3);
    setTags(entry?.tags ?? []);
    setVideoUrl(getEntryVideoUrl(entry));
    setCalendarMonth(currentDate.slice(0, 7));
    setSaveState('idle');
    selfSavedAtRef.current = entry?.updated_at ?? null;
    if (editor && !editor.isDestroyed) {
      editor.commands.setContent(getTipTapDoc(entry), { emitUpdate: false });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentDate, entry?.id]);

  // Reflect external updates (e.g., Quick Add diary note) when no local save is pending
  useEffect(() => {
    if (!entry || !editor || editor.isDestroyed) return;
    if (latestRef.current || saveState === 'saving') return;
    if (entry.updated_at === selfSavedAtRef.current) return;
    selfSavedAtRef.current = entry.updated_at;
    setTitle(entry.title ?? '');
    setMood(entry.mood ?? 3);
    setTags(entry.tags ?? []);
    setVideoUrl(getEntryVideoUrl(entry));
    editor.commands.setContent(getTipTapDoc(entry), { emitUpdate: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry?.updated_at]);

  // Flush on unmount
  useEffect(() => {
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      if (latestRef.current) {
        void persistNow(latestRef.current);
        latestRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const videoId = useMemo(() => extractYouTubeVideoId(videoUrl), [videoUrl]);

  const wordCount = useMemo(() => {
    const text = editor?.getText() ?? entry?.body_text ?? '';
    return text.trim() ? text.trim().split(/\s+/).length : 0;
  }, [editor?.state.doc.content.size, entry?.body_text]);

  // Entry map & journaling streak
  const { entryDates, vlogDates, streak } = useMemo(() => {
    const eDates = new Set<string>();
    const vDates = new Set<string>();
    for (const d of diaryEntries) {
      const vUrl = getEntryVideoUrl(d);
      const hasText = d.body_text.trim().length > 0 || d.title.trim().length > 0;
      if (hasText || vUrl) eDates.add(d.entry_date);
      if (vUrl && extractYouTubeVideoId(vUrl)) vDates.add(d.entry_date);
    }
    let s = 0;
    let cursor = eDates.has(today) ? today : shiftDateStr(today, -1);
    while (eDates.has(cursor)) {
      s += 1;
      cursor = shiftDateStr(cursor, -1);
    }
    return { entryDates: eDates, vlogDates: vDates, streak: s };
  }, [diaryEntries, today]);

  const calendarDays = useMemo(() => {
    const [yr, mo] = calendarMonth.split('-').map(Number);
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
  }, [calendarMonth]);

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...diaryEntries]
      .sort((a, b) => b.entry_date.localeCompare(a.entry_date))
      .filter((d) => {
        const hasVlog = Boolean(extractYouTubeVideoId(getEntryVideoUrl(d)));
        if (onlyVlogs && !hasVlog) return false;
        if (moodFilter && String(d.mood ?? '') !== moodFilter) return false;
        if (!q) return true;
        return (
          d.title.toLowerCase().includes(q) ||
          d.body_text.toLowerCase().includes(q) ||
          d.entry_date.includes(q) ||
          d.tags.some((t) => t.toLowerCase().includes(q))
        );
      })
      .slice(0, 20);
  }, [diaryEntries, search, moodFilter, onlyVlogs]);

  const openVideoModal = () => {
    setVideoDraft(videoUrl);
    setVideoError(null);
    setVideoModalOpen(true);
  };

  const handleSaveVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = videoDraft.trim();
    if (!trimmed) {
      setVideoError('Paste a YouTube link or click Remove.');
      return;
    }
    const id = extractYouTubeVideoId(trimmed);
    if (!id) {
      setVideoError('Please enter a valid YouTube link (youtube.com, youtu.be, or shorts).');
      return;
    }
    const canonical = getYouTubeWatchUrl(id);
    setVideoUrl(canonical);
    setVideoModalOpen(false);
    if (editor) {
      await persistNow({
        date: currentDate,
        title,
        json: editor.getJSON(),
        text: editor.getText(),
        mood,
        tags,
        videoUrl: canonical,
      });
    }
    pushToast({ title: 'Daily vlog attached', variant: 'success' });
  };

  const handleRemoveVideo = async () => {
    const ok = await confirmAction({
      title: 'Remove attached vlog?',
      description: 'This removes the YouTube link from today’s diary entry.',
      confirmLabel: 'Remove',
      variant: 'danger',
    });
    if (!ok) return;
    setVideoUrl('');
    setVideoModalOpen(false);
    if (editor) {
      await persistNow({
        date: currentDate,
        title,
        json: editor.getJSON(),
        text: editor.getText(),
        mood,
        tags,
        videoUrl: '',
      });
    }
    pushToast({ title: 'Video link removed' });
  };

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = tagInput.trim().toLowerCase().replace(/^#/, '');
    if (!clean || tags.includes(clean)) {
      setTagInput('');
      return;
    }
    const next = [...tags, clean];
    setTags(next);
    setTagInput('');
    if (editor) scheduleSave(title, editor.getJSON(), editor.getText(), mood, next, videoUrl);
  };

  const handleRemoveTag = (tag: string) => {
    const next = tags.filter((t) => t !== tag);
    setTags(next);
    if (editor) scheduleSave(title, editor.getJSON(), editor.getText(), mood, next, videoUrl);
  };

  const insertPrompt = () => {
    if (!editor) return;
    const prompt = PROMPTS[Number(currentDate.slice(8)) % PROMPTS.length];
    editor.chain().focus().insertContent(`<p><strong>${prompt}</strong></p><p></p>`).run();
  };

  const insertTemplate = (html: string) => {
    if (!editor) return;
    editor.chain().focus().insertContent(html).run();
    scheduleSave(title, editor.getJSON(), editor.getText(), mood, tags, videoUrl);
  };

  const ToolbarBtn = ({
    label,
    active,
    onClick,
    children,
  }: {
    label: string;
    active?: boolean;
    onClick: () => void;
    children: React.ReactNode;
  }) => (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={`p-2 rounded-[10px] cursor-pointer transition-colors ${
        active
          ? 'bg-[var(--surface-alt)] text-[var(--accent-diary)]'
          : 'text-[var(--text-muted)] hover:bg-[var(--surface-alt)] hover:text-[var(--text)]'
      }`}
    >
      {children}
    </button>
  );

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-[1.75rem] font-bold tracking-tight">Diary</h1>
            {streak > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--accent-diary)_14%,transparent)] text-[var(--accent-diary)] px-2.5 py-1 text-xs font-semibold tabular-nums">
                <Flame className="h-3.5 w-3.5" /> {streak}d streak
              </span>
            )}
          </div>
          <p className="text-sm text-[var(--text-muted)]">
            Private written reflections & daily YouTube video vlogs, autosaved offline.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" onClick={openVideoModal}>
            <Video className="h-4 w-4 text-[var(--accent-diary)]" />
            {videoId ? 'Edit vlog' : 'Add YouTube vlog'}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setFocusMode((f) => !f)}>
            {focusMode ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            {focusMode ? 'Exit focus' : 'Focus mode'}
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Print / PDF
          </Button>
        </div>
      </div>

      <div
        className={`grid gap-6 items-start ${
          focusMode ? 'grid-cols-1 max-w-3xl mx-auto' : 'grid-cols-1 lg:grid-cols-[minmax(0,48rem)_310px] justify-center'
        }`}
      >
        <Card className="p-5 sm:p-6 space-y-4">
          {/* Date navigation */}
          <div className="flex items-center justify-between gap-2 no-print">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Previous day"
              onClick={() => navigateToDate(shiftDateStr(currentDate, -1))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div className="text-center">
              <p className="text-base font-semibold">{formatReadableDate(currentDate)}</p>
              <div className="flex items-center justify-center gap-2 text-[11px] text-[var(--text-muted)]">
                <span>{currentDate}</span>
                {currentDate !== today && (
                  <button
                    type="button"
                    onClick={() => navigateToDate(today)}
                    className="text-[var(--accent-diary)] font-medium hover:underline cursor-pointer"
                  >
                    Today
                  </button>
                )}
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Next day"
              onClick={() => navigateToDate(shiftDateStr(currentDate, 1))}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          {/* YouTube Daily Vlog Embed */}
          {videoId && (
            <div className="space-y-2 rounded-[16px] border border-[var(--border)] bg-[var(--surface-alt)] p-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text)]">
                  <Video className="h-4 w-4 text-[var(--accent-diary)]" /> Daily vlog
                </span>
                <div className="flex items-center gap-2 no-print">
                  <a
                    href={getYouTubeWatchUrl(videoId)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--text)]"
                  >
                    Open <ExternalLink className="h-3 w-3" />
                  </a>
                  <button
                    type="button"
                    onClick={openVideoModal}
                    className="text-[var(--primary)] hover:underline cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    aria-label="Remove vlog"
                    onClick={() => void handleRemoveVideo()}
                    className="text-[var(--text-muted)] hover:text-[var(--danger)] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="aspect-video w-full overflow-hidden rounded-[12px] bg-black no-print">
                <iframe
                  src={getYouTubeEmbedUrl(videoId)}
                  title={`Daily vlog for ${currentDate}`}
                  loading="lazy"
                  referrerPolicy="strict-origin-when-cross-origin"
                  className="h-full w-full"
                  allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
              <p className="hidden print:block text-xs">
                Video diary: {getYouTubeWatchUrl(videoId)}
              </p>
            </div>
          )}

          {/* Title */}
          <input
            type="text"
            autoComplete="on"
            autoCorrect="on"
            autoCapitalize="sentences"
            spellCheck
            value={title}
            onChange={(e) => {
              const next = e.target.value;
              setTitle(next);
              if (editor) scheduleSave(next, editor.getJSON(), editor.getText(), mood, tags, videoUrl);
            }}
            placeholder="Entry title (optional)..."
            className="w-full bg-transparent text-xl font-bold outline-none caret-[var(--accent-diary)] placeholder:text-[var(--text-muted)]"
          />

          {/* Daily prompt & reflection templates when empty */}
          {wordCount === 0 && (
            <div className="flex flex-wrap items-center gap-2 no-print">
              <button
                type="button"
                onClick={insertPrompt}
                className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[var(--border)] px-3 py-1.5 text-xs text-[var(--text-muted)] hover:border-[var(--accent-diary)] hover:text-[var(--accent-diary)] transition-colors cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" /> Prompt
              </button>
              {REFLECTION_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => insertTemplate(tpl.html)}
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--surface-alt)]/60 px-3 py-1.5 text-xs font-medium text-[var(--text-muted)] hover:border-[var(--accent-diary)] hover:text-[var(--text)] transition-colors cursor-pointer"
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          )}

          {/* Rich Text Toolbar */}
          {editor && (
            <div className="flex flex-wrap items-center gap-0.5 sticky top-16 z-10 rounded-[14px] border border-[var(--border)] bg-[var(--glass-strong)] backdrop-blur-xl px-2 py-1.5 no-print">
              <ToolbarBtn label="Bold" active={editor.isActive('bold')} onClick={() => editor.chain().focus().toggleBold().run()}>
                <Bold className="h-4 w-4" />
              </ToolbarBtn>
              <ToolbarBtn label="Italic" active={editor.isActive('italic')} onClick={() => editor.chain().focus().toggleItalic().run()}>
                <Italic className="h-4 w-4" />
              </ToolbarBtn>
              <ToolbarBtn label="Strikethrough" active={editor.isActive('strike')} onClick={() => editor.chain().focus().toggleStrike().run()}>
                <Strikethrough className="h-4 w-4" />
              </ToolbarBtn>
              <ToolbarBtn
                label="Heading"
                active={editor.isActive('heading', { level: 2 })}
                onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
              >
                <Heading2 className="h-4 w-4" />
              </ToolbarBtn>
              <ToolbarBtn label="Bullet list" active={editor.isActive('bulletList')} onClick={() => editor.chain().focus().toggleBulletList().run()}>
                <List className="h-4 w-4" />
              </ToolbarBtn>
              <ToolbarBtn label="Numbered list" active={editor.isActive('orderedList')} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
                <ListOrdered className="h-4 w-4" />
              </ToolbarBtn>
              <ToolbarBtn label="Quote" active={editor.isActive('blockquote')} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
                <Quote className="h-4 w-4" />
              </ToolbarBtn>
              <ToolbarBtn label="Inline code" active={editor.isActive('code')} onClick={() => editor.chain().focus().toggleCode().run()}>
                <Code className="h-4 w-4" />
              </ToolbarBtn>
              <div className="mx-1 h-4 w-px bg-[var(--border)]" />
              <ToolbarBtn label="Undo" onClick={() => editor.chain().focus().undo().run()}>
                <Undo2 className="h-4 w-4" />
              </ToolbarBtn>
              <ToolbarBtn label="Redo" onClick={() => editor.chain().focus().redo().run()}>
                <Redo2 className="h-4 w-4" />
              </ToolbarBtn>
            </div>
          )}

          <EditorContent editor={editor} className="text-[15px]" />

          {/* Tags */}
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[var(--border)] no-print">
            {tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-alt)] px-2.5 py-1 text-xs font-medium"
              >
                #{tag}
                <button
                  type="button"
                  aria-label={`Remove tag ${tag}`}
                  onClick={() => handleRemoveTag(tag)}
                  className="text-[var(--text-muted)] hover:text-[var(--danger)] cursor-pointer"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
            <form onSubmit={handleAddTag} className="inline-flex">
              <input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                placeholder="+ Add tag"
                className="bg-transparent text-xs px-2 py-1 outline-none w-[96px] placeholder:text-[var(--text-muted)]"
              />
            </form>
          </div>

          {/* Mood & status footer */}
          <div className="pt-2 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
            <div className="w-[260px] no-print">
              <RatingPicker
                value={mood}
                onChange={(m) => {
                  setMood(m);
                  if (editor) scheduleSave(title, editor.getJSON(), editor.getText(), m, tags, videoUrl);
                }}
                moodFaces
                labels={MOOD_EMOJIS}
                color="var(--accent-diary)"
              />
            </div>
            <div className="text-xs text-[var(--text-muted)] tabular-nums">
              {wordCount} words
              {saveState === 'saving'
                ? ' · Saving...'
                : savedAt
                  ? ` · Saved ${savedAt}`
                  : ''}
            </div>
          </div>
        </Card>

        {!focusMode && (
          <Card className="p-4 space-y-4 no-print">
            {/* Month calendar with independent navigation */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() => setCalendarMonth((m) => shiftMonth(m, -1))}
                  className="rounded-full p-1 text-[var(--text-muted)] hover:bg-[var(--surface-alt)] cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <p className="text-xs font-semibold">{calendarDays.label}</p>
                <button
                  type="button"
                  aria-label="Next month"
                  onClick={() => setCalendarMonth((m) => shiftMonth(m, 1))}
                  className="rounded-full p-1 text-[var(--text-muted)] hover:bg-[var(--surface-alt)] cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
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
                  const hasVlog = vlogDates.has(cell.date);
                  return (
                    <button
                      key={cell.date}
                      type="button"
                      onClick={() => navigateToDate(cell.date)}
                      title={hasVlog ? `${cell.date} (has video vlog)` : cell.date}
                      className={`relative flex flex-col items-center justify-center h-8 rounded-[10px] text-xs tabular-nums transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[var(--accent-diary)] text-white font-semibold'
                          : 'hover:bg-[var(--surface-alt)] text-[var(--text)]'
                      }`}
                    >
                      <span>{cell.day}</span>
                      {(hasEntry || hasVlog) && (
                        <span className="absolute bottom-1 flex gap-0.5">
                          {hasEntry && (
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                selected ? 'bg-[var(--primary-foreground)]' : 'bg-[var(--accent-diary)] shadow-[0_0_6px_color-mix(in_srgb,var(--accent-diary)_70%,transparent)]'
                              }`}
                            />
                          )}
                          {hasVlog && (
                            <span
                              className={`h-1 w-1 rounded-full ${
                                selected ? 'bg-[var(--primary-foreground)]' : 'bg-[var(--primary)]'
                              }`}
                            />
                          )}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Search & filters */}
            <div className="space-y-2.5 pt-2 border-t border-[var(--border)]">
              <div className="relative">
                <Search className="h-4 w-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search entries or #tags..."
                  className="pl-9 h-9"
                />
              </div>
              <div className="flex items-center gap-2">
                <Select
                  aria-label="Filter by mood"
                  value={moodFilter}
                  onChange={(e) => setMoodFilter(e.target.value)}
                  className="h-8 text-xs flex-1"
                >
                  <option value="">All moods</option>
                  {MOOD_EMOJIS.map((em, idx) => (
                    <option key={idx} value={String(idx + 1)}>
                      {em} ({idx + 1}/5)
                    </option>
                  ))}
                </Select>
                <Chip
                  active={onlyVlogs}
                  accent="var(--accent-diary)"
                  onClick={() => setOnlyVlogs((v) => !v)}
                  className="h-8 min-h-0 px-2.5"
                >
                  <Video className="h-3 w-3" /> Vlogs
                </Chip>
              </div>
            </div>

            <div className="space-y-1.5 max-h-[340px] overflow-y-auto">
              {filteredEntries.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] text-center py-4">
                  No matching entries.
                </p>
              ) : (
                filteredEntries.map((d) => {
                  const hasVlog = Boolean(extractYouTubeVideoId(getEntryVideoUrl(d)));
                  return (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => navigateToDate(d.entry_date)}
                      className={`w-full text-left rounded-[12px] px-3 py-2.5 text-sm transition-colors cursor-pointer ${
                        d.entry_date === currentDate
                          ? 'bg-[var(--surface-alt)] font-semibold'
                          : 'hover:bg-[var(--surface-alt)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate">{d.title || formatReadableDate(d.entry_date)}</p>
                        {hasVlog && (
                          <Video className="h-3.5 w-3.5 shrink-0 text-[var(--accent-diary)]" />
                        )}
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)] truncate mt-0.5">
                        {d.entry_date}
                        {d.body_text.trim() ? ` · ${d.body_text.slice(0, 42)}` : hasVlog ? ' · Video vlog' : ''}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </Card>
        )}
      </div>

      {/* Add / Edit YouTube Daily Vlog Modal */}
      <Modal
        open={videoModalOpen}
        onOpenChange={setVideoModalOpen}
        title={videoId ? 'Edit YouTube vlog' : 'Attach YouTube daily vlog'}
        description="Paste a YouTube link (watch, youtu.be, or shorts — unlisted videos work great for private diaries)."
      >
        <form onSubmit={handleSaveVideo} className="space-y-4">
          <div>
            <Label htmlFor="yt-url">YouTube URL</Label>
            <Input
              id="yt-url"
              autoFocus
              value={videoDraft}
              onChange={(e) => {
                setVideoDraft(e.target.value);
                setVideoError(null);
              }}
              placeholder="https://youtu.be/dQw4w9WgXcQ"
            />
            {videoError && <p className="text-xs text-[var(--danger)] mt-1.5">{videoError}</p>}
          </div>
          {extractYouTubeVideoId(videoDraft) && (
            <div className="aspect-video w-full overflow-hidden rounded-[12px] bg-black">
              <iframe
                src={getYouTubeEmbedUrl(extractYouTubeVideoId(videoDraft)!)}
                title="YouTube preview"
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
                className="h-full w-full"
                allow="accelerometer; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          )}
          <div className="flex items-center justify-between gap-2">
            <div>
              {videoId && (
                <Button type="button" variant="ghost" onClick={() => void handleRemoveVideo()}>
                  <Trash2 className="h-4 w-4 text-[var(--danger)]" /> Remove
                </Button>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => setVideoModalOpen(false)}>Cancel</Button>
              <Button type="submit" style={{ backgroundColor: 'var(--accent-diary)' }}>
                Save video
              </Button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}

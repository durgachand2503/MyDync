import { useEffect, useRef, useState } from 'react';
import { Download, Sparkles } from 'lucide-react';
import { Button, Modal } from '@/components/ui/primitives';

export interface WeeklyReportData {
  displayName: string;
  themeName: string;
  dateRange: string;
  lifeScore: number;
  habitAvgPct: number;
  focusHours: string;
  bestStreak: number;
  waterAvgMl: number;
  sleepAvgHours: string | null;
  spentLabel: string;
  tasksDone: number;
}

interface WeeklyReportModalProps {
  open: boolean;
  onClose: () => void;
  data: WeeklyReportData;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function WeeklyReportModal({ open, onClose, data }: WeeklyReportModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const styles = getComputedStyle(document.documentElement);
    const bg = styles.getPropertyValue('--bg').trim() || '#09090B';
    const surface = styles.getPropertyValue('--surface').trim() || '#18181B';
    const border = styles.getPropertyValue('--border-strong').trim() || 'rgba(255,255,255,0.14)';
    const text = styles.getPropertyValue('--text').trim() || '#FAFAFA';
    const muted = styles.getPropertyValue('--text-muted').trim() || '#A1A1AA';
    const primary = styles.getPropertyValue('--primary').trim() || '#6366F1';
    const habits = styles.getPropertyValue('--accent-habits').trim() || '#10B981';
    const wellness = styles.getPropertyValue('--accent-wellness').trim() || '#0EA5E9';
    const finance = styles.getPropertyValue('--accent-finance').trim() || '#F59E0B';
    const tasks = styles.getPropertyValue('--accent-tasks').trim() || '#8B5CF6';

    const W = 900;
    const H = 1080;
    canvas.width = W;
    canvas.height = H;

    // Background + soft aurora glow
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(W * 0.5, 110, 40, W * 0.5, 180, 520);
    glow.addColorStop(0, primary + '44');
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Outer card frame
    drawRoundedRect(ctx, 48, 48, W - 96, H - 96, 42);
    ctx.fillStyle = surface;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = border;
    ctx.stroke();

    // Brand header
    ctx.fillStyle = primary;
    ctx.font = '700 26px system-ui, -apple-system, sans-serif';
    ctx.fillText('MYDYNC', 96, 126);

    ctx.fillStyle = muted;
    ctx.font = '500 22px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(data.themeName, W - 96, 126);
    ctx.textAlign = 'left';

    // Title
    ctx.fillStyle = text;
    ctx.font = '800 54px system-ui, -apple-system, sans-serif';
    ctx.fillText('Weekly Report', 96, 206);

    ctx.fillStyle = muted;
    ctx.font = '500 24px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${data.displayName}  ·  ${data.dateRange}`, 96, 248);

    // Life score ring block
    const cx = 200;
    const cy = 398;
    const radius = 84;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = border;
    ctx.lineWidth = 18;
    ctx.stroke();

    const pct = Math.max(0.02, Math.min(1, data.lifeScore / 100));
    ctx.beginPath();
    ctx.arc(cx, cy, radius, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
    ctx.strokeStyle = primary;
    ctx.lineWidth = 18;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.fillStyle = text;
    ctx.textAlign = 'center';
    ctx.font = '800 52px system-ui, -apple-system, sans-serif';
    ctx.fillText(String(data.lifeScore), cx, cy + 12);
    ctx.fillStyle = muted;
    ctx.font = '600 18px system-ui, -apple-system, sans-serif';
    ctx.fillText('LIFE SCORE', cx, cy + 40);
    ctx.textAlign = 'left';

    // Right of ring: headline stats
    ctx.fillStyle = text;
    ctx.font = '700 34px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${data.habitAvgPct}% Habit Consistency`, 332, 376);
    ctx.fillStyle = muted;
    ctx.font = '500 24px system-ui, -apple-system, sans-serif';
    ctx.fillText(`${data.tasksDone} tasks completed this week`, 332, 418);
    ctx.fillText(`Best active streak: ${data.bestStreak} days`, 332, 456);

    // 2x3 Metric Grid
    const metrics = [
      { label: 'HABITS AVG', value: `${data.habitAvgPct}%`, color: habits },
      { label: 'DEEP FOCUS', value: `${data.focusHours}h`, color: tasks },
      { label: 'AVG HYDRATION', value: `${(data.waterAvgMl / 1000).toFixed(1)}L/d`, color: wellness },
      { label: 'AVG SLEEP', value: data.sleepAvgHours ? `${data.sleepAvgHours}h` : '—', color: primary },
      { label: 'TASKS DONE', value: String(data.tasksDone), color: habits },
      { label: '7-DAY SPEND', value: data.spentLabel, color: finance },
    ];

    const colW = 336;
    const rowH = 136;
    metrics.forEach((m, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 96 + col * (colW + 36);
      const y = 534 + row * (rowH + 24);

      drawRoundedRect(ctx, x, y, colW, rowH, 26);
      ctx.fillStyle = bg;
      ctx.globalAlpha = 0.6;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = border;
      ctx.stroke();

      // Accent pill dot
      ctx.fillStyle = m.color;
      ctx.beginPath();
      ctx.arc(x + 30, y + 38, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = muted;
      ctx.font = '700 17px system-ui, -apple-system, sans-serif';
      ctx.fillText(m.label, x + 46, y + 44);

      ctx.fillStyle = text;
      ctx.font = '800 40px system-ui, -apple-system, sans-serif';
      ctx.fillText(m.value, x + 28, y + 102);
    });

    // Footer
    ctx.fillStyle = muted;
    ctx.textAlign = 'center';
    ctx.font = '500 20px system-ui, -apple-system, sans-serif';
    ctx.fillText('Tracked privately with MyDync', W / 2, H - 84);
    ctx.textAlign = 'left';

    setPreviewUrl(canvas.toDataURL('image/png'));
  }, [open, data]);

  const handleDownload = () => {
    if (!previewUrl) return;
    const a = document.createElement('a');
    a.href = previewUrl;
    a.download = `mydync-weekly-report-${new Date().toISOString().slice(0, 10)}.png`;
    a.click();
  };

  return (
    <Modal open={open} onOpenChange={(next) => { if (!next) onClose(); }} title="Weekly Report Card">
      <div className="space-y-4">
        <canvas ref={canvasRef} className="hidden" />
        {previewUrl && (
          <img
            src={previewUrl}
            alt="MyDync Weekly Report"
            className="w-full rounded-[18px] border border-[var(--border)] shadow-sm"
          />
        )}
        <p className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
          <Sparkles className="h-3.5 w-3.5 text-[var(--primary)]" />
          Styled automatically with your active <strong>{data.themeName}</strong> theme.
        </p>
        <div className="flex items-center justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>
          <Button size="sm" onClick={handleDownload} disabled={!previewUrl}>
            <Download className="h-4 w-4" /> Download PNG
          </Button>
        </div>
      </div>
    </Modal>
  );
}

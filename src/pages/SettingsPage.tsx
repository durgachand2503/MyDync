import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Calendar,
  Copy,
  Download,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '@/app/AuthContext';
import { useUserData } from '@/app/useUserData';
import { db } from '@/db';
import { putAndQueue } from '@/db/actions';
import { useUIStore } from '@/store';
import { requestNotificationPermission } from '@/lib/notifications';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { downloadTextFile, generateFeedToken, sha256Hex, uuid } from '@/lib/utils';
import type { ThemeMode, WaterUnit } from '@/types';
import { Button, Card, Input, Label, Select } from '@/components/ui/primitives';

export function SettingsPage() {
  const { userId, email, isLocalPreview, refreshProfile, signOut } = useAuth();
  const { profile, settings } = useUserData();
  const { theme, setTheme, pushToast } = useUIStore();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState(profile?.display_name ?? '');
  const [currency, setCurrency] = useState(profile?.currency ?? 'INR');
  const [units, setUnits] = useState<WaterUnit>(profile?.units ?? 'ml');
  const [waterGoal, setWaterGoal] = useState(String(settings?.water_goal_ml ?? 2000));
  const [sleepGoal, setSleepGoal] = useState(String((settings?.sleep_goal_min ?? 480) / 60));
  const [studyGoal, setStudyGoal] = useState(String(settings?.study_goal_min ?? 120));
  const [consistency, setConsistency] = useState(String(settings?.consistency_threshold ?? 80));
  const [feedUrl, setFeedUrl] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.display_name);
      setCurrency(profile.currency);
      setUnits(profile.units);
    }
  }, [profile]);

  useEffect(() => {
    if (settings) {
      setWaterGoal(String(settings.water_goal_ml));
      setSleepGoal(String(settings.sleep_goal_min / 60));
      setStudyGoal(String(settings.study_goal_min));
      setConsistency(String(settings.consistency_threshold));
    }
  }, [settings]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userId || !profile || !settings) return;
    const now = new Date().toISOString();
    const nextProfile = {
      ...profile,
      display_name: displayName.trim() || profile.display_name,
      currency,
      units,
      theme,
      updated_at: now,
    };
    await db.profiles.put(nextProfile);
    if (isSupabaseConfigured && supabase && !isLocalPreview) {
      await supabase
        .from('profiles')
        .update({
          display_name: nextProfile.display_name,
          currency: nextProfile.currency,
          units: nextProfile.units,
          theme: nextProfile.theme,
        })
        .eq('id', userId);
    }
    await putAndQueue('user_settings', {
      ...settings,
      water_goal_ml: Math.max(500, Number(waterGoal) || 2000),
      sleep_goal_min: Math.max(180, Math.round((Number(sleepGoal) || 8) * 60)),
      study_goal_min: Math.max(15, Number(studyGoal) || 120),
      consistency_threshold: Math.min(100, Math.max(1, Number(consistency) || 80)),
    });
    await refreshProfile();
    pushToast({ title: 'Settings saved', variant: 'success' });
  };

  const handleGenerateFeed = async () => {
    if (!userId) return;
    const token = generateFeedToken();
    const tokenHash = await sha256Hex(token);
    const now = new Date().toISOString();
    await putAndQueue('calendar_feeds', {
      id: uuid(),
      user_id: userId,
      token_hash: tokenHash,
      revoked_at: null,
      created_at: now,
      updated_at: now,
      deleted_at: null,
    });
    const base = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || 'https://<project-ref>.supabase.co';
    setFeedUrl(`${base}/functions/v1/ics-feed?token=${token}`);
    pushToast({ title: 'Private calendar link generated', variant: 'success' });
  };

  const handleExportJson = async () => {
    const dump: Record<string, unknown> = { exportedAt: new Date().toISOString() };
    for (const table of db.tables) {
      if (table.name === 'outbox' || table.name === 'sync_meta') continue;
      dump[table.name] = await table.toArray();
    }
    downloadTextFile('life-tracker-backup.json', JSON.stringify(dump, null, 2));
    pushToast({ title: 'Export downloaded', variant: 'success' });
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Record<string, unknown[]>;
      for (const table of db.tables) {
        if (table.name === 'outbox' || table.name === 'sync_meta') continue;
        const rows = parsed[table.name];
        if (Array.isArray(rows) && rows.length > 0) {
          await table.bulkPut(rows as never[]);
        }
      }
      pushToast({ title: 'Backup imported', variant: 'success' });
    } catch {
      pushToast({ title: 'Could not import file. Make sure it is a valid JSON export.', variant: 'danger' });
    }
  };

  const handleEnableNotifications = async () => {
    const perm = await requestNotificationPermission();
    pushToast({
      title:
        perm === 'granted'
          ? 'Notifications enabled'
          : perm === 'unsupported'
            ? 'Notifications are not supported in this browser.'
            : 'Notification permission was denied.',
    });
  };

  const handleDeleteAccount = async () => {
    const ok = window.confirm('Delete your account and all data permanently? This cannot be undone.');
    if (!ok) return;
    setDeleting(true);
    try {
      if (isSupabaseConfigured && supabase && !isLocalPreview) {
        const { error } = await supabase.functions.invoke('delete-account');
        if (error) throw error;
      }
      await signOut();
      navigate('/login');
    } catch {
      pushToast({ title: 'Could not delete account right now.', variant: 'danger' });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-[760px]">
      <div>
        <h1 className="text-[1.75rem] font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-[var(--text-muted)]">
          {email ?? 'Account'} · {isLocalPreview ? 'Local offline preview' : 'Cloud synced'}
        </p>
      </div>

      {/* Profile, Appearance & Goals */}
      <Card className="p-6">
        <form onSubmit={handleSaveProfile} className="space-y-4">
          <h2 className="text-base font-semibold">Profile & preferences</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="st-name">Display name</Label>
              <Input
                id="st-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="st-theme">Theme</Label>
              <Select
                id="st-theme"
                value={theme}
                onChange={(e) => setTheme(e.target.value as ThemeMode)}
              >
                <option value="system">System</option>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="st-curr">Currency</Label>
              <Select id="st-curr" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
                <option value="GBP">GBP (£)</option>
                <option value="AED">AED (د.إ)</option>
                <option value="SGD">SGD ($)</option>
                <option value="CAD">CAD ($)</option>
                <option value="AUD">AUD ($)</option>
                <option value="NZD">NZD ($)</option>
                <option value="CHF">CHF (Fr)</option>
                <option value="JPY">JPY (¥)</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="st-unit">Water unit</Label>
              <Select id="st-unit" value={units} onChange={(e) => setUnits(e.target.value as WaterUnit)}>
                <option value="ml">Milliliters (ml)</option>
                <option value="oz">Fluid ounces (oz)</option>
              </Select>
            </div>
          </div>

          <h3 className="text-sm font-semibold pt-2">Daily goals</h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <Label htmlFor="st-water">Water (ml)</Label>
              <Input id="st-water" type="number" value={waterGoal} onChange={(e) => setWaterGoal(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="st-sleep">Sleep (hrs)</Label>
              <Input id="st-sleep" type="number" step="0.5" value={sleepGoal} onChange={(e) => setSleepGoal(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="st-study">Study (min)</Label>
              <Input id="st-study" type="number" value={studyGoal} onChange={(e) => setStudyGoal(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="st-cons">Consistency %</Label>
              <Input id="st-cons" type="number" min={1} max={100} value={consistency} onChange={(e) => setConsistency(e.target.value)} />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <Button type="submit">Save preferences</Button>
          </div>
        </form>
      </Card>

      {/* Calendar Feed (Phase 1 MVP) */}
      <Card className="p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-[var(--primary)]" />
          <h2 className="text-base font-semibold">Calendar feed (.ics)</h2>
        </div>
        <p className="text-sm text-[var(--text-muted)]">
          Subscribe to your tasks, focus blocks, and habit reminders from Google Calendar, Apple
          Calendar, or Outlook without granting Google Calendar write access.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => void handleGenerateFeed()}>
            <RefreshCw className="h-4 w-4" /> Generate private feed link
          </Button>
        </div>
        {feedUrl && (
          <div className="flex items-center gap-2 rounded-[12px] border border-[var(--border)] bg-[var(--surface-alt)] p-2.5 text-xs">
            <code className="flex-1 truncate">{feedUrl}</code>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                void navigator.clipboard?.writeText(feedUrl);
                pushToast({ title: 'Link copied' });
              }}
            >
              <Copy className="h-3.5 w-3.5" />
            </Button>
          </div>
        )}
      </Card>

      {/* Notifications */}
      <Card className="p-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold flex items-center gap-2">
            <Bell className="h-4 w-4 text-[var(--primary)]" /> Notifications
          </h2>
          <p className="text-sm text-[var(--text-muted)]">
            Enable reminders for habits, hydration, focus phases, and check-ins.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => void handleEnableNotifications()}>
          Enable alerts
        </Button>
      </Card>

      {/* Data Export / Import */}
      <Card className="p-6 space-y-3">
        <h2 className="text-base font-semibold">Data & backups</h2>
        <p className="text-sm text-[var(--text-muted)]">
          Your data belongs to you. Export a full JSON backup or restore from a previous file.
        </p>
        <div className="flex flex-wrap gap-2.5">
          <Button variant="outline" size="sm" onClick={() => void handleExportJson()}>
            <Download className="h-4 w-4" /> Export JSON
          </Button>
          <label className="inline-flex items-center gap-2 rounded-[14px] border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-sm font-medium hover:bg-[var(--surface-alt)] cursor-pointer min-h-[34px]">
            <Upload className="h-4 w-4" /> Import JSON
            <input
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleImportJson(file);
                e.target.value = '';
              }}
            />
          </label>
        </div>
      </Card>

      {/* Danger Zone */}
      <Card className="p-6 border-[color-mix(in_srgb,var(--danger)_35%,transparent)] flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-[var(--danger)]">Delete account</h2>
          <p className="text-sm text-[var(--text-muted)]">
            Permanently removes your profile and all synced and local data.
          </p>
        </div>
        <Button variant="danger" size="sm" disabled={deleting} onClick={() => void handleDeleteAccount()}>
          <Trash2 className="h-4 w-4" /> {deleting ? 'Deleting...' : 'Delete account'}
        </Button>
      </Card>
    </div>
  );
}

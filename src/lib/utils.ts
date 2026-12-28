import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { WaterUnit } from '@/types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function uuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function getBrowserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

const TIMEZONE_TO_CURRENCY: Array<[RegExp, string]> = [
  [/^Asia\/(Kolkata|Calcutta)$/i, 'INR'],
  [/^Asia\/(Dubai|Muscat)$/i, 'AED'],
  [/^Asia\/Singapore$/i, 'SGD'],
  [/^Asia\/Tokyo$/i, 'JPY'],
  [/^Europe\/London$/i, 'GBP'],
  [/^Europe\/Zurich$/i, 'CHF'],
  [/^Europe\/(Berlin|Paris|Madrid|Rome|Amsterdam|Brussels|Vienna|Dublin|Lisbon|Athens|Helsinki|Warsaw|Prague|Stockholm|Oslo|Copenhagen)/i, 'EUR'],
  [/^Australia\//i, 'AUD'],
  [/^Pacific\/Auckland$/i, 'NZD'],
  [/^America\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|Montreal|St_Johns)/i, 'CAD'],
  [/^America\/(New_York|Chicago|Denver|Los_Angeles|Phoenix|Anchorage|Detroit|Honolulu|Indiana|Kentucky)/i, 'USD'],
];

const REGION_TO_CURRENCY: Record<string, string> = {
  IN: 'INR',
  US: 'USD',
  GB: 'GBP',
  CA: 'CAD',
  AU: 'AUD',
  NZ: 'NZD',
  JP: 'JPY',
  SG: 'SGD',
  AE: 'AED',
  CH: 'CHF',
  DE: 'EUR',
  FR: 'EUR',
  ES: 'EUR',
  IT: 'EUR',
  NL: 'EUR',
  PT: 'EUR',
  IE: 'EUR',
  BE: 'EUR',
  AT: 'EUR',
  FI: 'EUR',
  GR: 'EUR',
};

/**
 * Detects currency from the user's timezone first (reliable even when OS/browser
 * language is set to en-US), then browser locale region, falling back to INR.
 */
export function getBrowserCurrency(
  timezoneOverride?: string,
  localeOverride?: string,
): string {
  try {
    const tz = timezoneOverride ?? getBrowserTimezone();
    for (const [pattern, code] of TIMEZONE_TO_CURRENCY) {
      if (pattern.test(tz)) return code;
    }

    const candidates = localeOverride
      ? [localeOverride]
      : [...(navigator.languages ?? []), navigator.language].filter(Boolean);

    for (const tag of candidates) {
      const match = tag.match(/[-_]([A-Za-z]{2})\b/);
      const region = match?.[1]?.toUpperCase();
      if (region && REGION_TO_CURRENCY[region]) {
        return REGION_TO_CURRENCY[region];
      }
    }
    return 'INR';
  } catch {
    return 'INR';
  }
}

export function formatMoney(amountMinor: number, currency = 'INR'): string {
  const zeroDecimal = currency === 'JPY';
  const value = zeroDecimal ? amountMinor : amountMinor / 100;
  try {
    const locale = currency === 'INR' ? 'en-IN' : undefined;
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: zeroDecimal ? 0 : 2,
    }).format(value);
  } catch {
    return `${currency} ${value.toFixed(zeroDecimal ? 0 : 2)}`;
  }
}

export function parseMajorToMinor(raw: string, currency = 'INR'): number {
  const stripped = raw.replace(/[^0-9.,-]/g, '').trim();
  if (!stripped) return 0;
  let normalized = stripped;
  const hasDot = stripped.includes('.');
  const hasComma = stripped.includes(',');
  if (hasDot && hasComma) {
    // Whichever separator appears last is treated as the decimal separator.
    if (stripped.lastIndexOf(',') > stripped.lastIndexOf('.')) {
      normalized = stripped.replace(/\./g, '').replace(',', '.');
    } else {
      normalized = stripped.replace(/,/g, '');
    }
  } else if (hasComma) {
    const parts = stripped.split(',');
    // Single comma with 1–2 trailing digits (e.g. "12,5" or "12,50") => decimal comma;
    // otherwise treat commas as thousands separators (e.g. "1,000" or "1,00,000").
    if (parts.length === 2 && parts[1].length > 0 && parts[1].length <= 2) {
      normalized = `${parts[0]}.${parts[1]}`;
    } else {
      normalized = stripped.replace(/,/g, '');
    }
  }
  const num = Number.parseFloat(normalized);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return currency === 'JPY' ? Math.round(num) : Math.round(num * 100);
}

const ML_PER_OZ = 29.5735;

export function formatWater(ml: number, unit: WaterUnit = 'ml'): string {
  if (unit === 'oz') {
    return `${(ml / ML_PER_OZ).toFixed(ml % 100 === 0 ? 0 : 1)} oz`;
  }
  if (ml >= 1000 && ml % 100 === 0) {
    return `${(ml / 1000).toFixed(ml % 1000 === 0 ? 0 : 1)} L`;
  }
  return `${ml} ml`;
}

export async function sha256Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateFeedToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function downloadTextFile(filename: string, content: string, mime = 'application/json') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtu.be',
  'www.youtu.be',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

/**
 * Strictly parses a YouTube video URL (watch, youtu.be, shorts, embed) and
 * returns the 11-character video ID, or null if invalid / unsafe.
 */
export function extractYouTubeVideoId(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  let parsed: URL;
  try {
    parsed = new URL(trimmed.startsWith('http') ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
  const host = parsed.hostname.toLowerCase();
  if (!YOUTUBE_HOSTS.has(host)) return null;

  let candidate: string | null = null;
  if (host === 'youtu.be' || host === 'www.youtu.be') {
    candidate = parsed.pathname.split('/').filter(Boolean)[0] ?? null;
  } else if (parsed.pathname === '/watch') {
    candidate = parsed.searchParams.get('v');
  } else {
    const parts = parsed.pathname.split('/').filter(Boolean);
    if ((parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live') && parts[1]) {
      candidate = parts[1];
    }
  }

  return candidate && YOUTUBE_ID_RE.test(candidate) ? candidate : null;
}

export function getYouTubeEmbedUrl(videoId: string): string {
  return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0`;
}

export function getYouTubeWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

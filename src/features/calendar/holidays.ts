/**
 * Public holiday fetcher & cache client.
 * Pulls dates dynamically from a maintained source (Google's public holiday .ics calendars
 * via the `public-holidays` Edge Function, with Nager.Date public API fallback for supported countries).
 * ZERO hardcoded festival dates!
 */

export interface HolidayRegionOption {
  code: string;
  countryCode: string;
  label: string;
  stateName?: string;
  googleCalendarId: string;
}

export const HOLIDAY_REGIONS: HolidayRegionOption[] = [
  {
    code: 'IN-AP',
    countryCode: 'IN',
    stateName: 'Andhra Pradesh',
    label: 'India — Andhra Pradesh',
    googleCalendarId: 'en.indian#holiday@group.v.calendar.google.com',
  },
  {
    code: 'IN',
    countryCode: 'IN',
    label: 'India — National',
    googleCalendarId: 'en.indian#holiday@group.v.calendar.google.com',
  },
  {
    code: 'IN-TG',
    countryCode: 'IN',
    stateName: 'Telangana',
    label: 'India — Telangana',
    googleCalendarId: 'en.indian#holiday@group.v.calendar.google.com',
  },
  {
    code: 'IN-TN',
    countryCode: 'IN',
    stateName: 'Tamil Nadu',
    label: 'India — Tamil Nadu',
    googleCalendarId: 'en.indian#holiday@group.v.calendar.google.com',
  },
  {
    code: 'IN-KA',
    countryCode: 'IN',
    stateName: 'Karnataka',
    label: 'India — Karnataka',
    googleCalendarId: 'en.indian#holiday@group.v.calendar.google.com',
  },
  {
    code: 'IN-MH',
    countryCode: 'IN',
    stateName: 'Maharashtra',
    label: 'India — Maharashtra',
    googleCalendarId: 'en.indian#holiday@group.v.calendar.google.com',
  },
  {
    code: 'US',
    countryCode: 'US',
    label: 'United States',
    googleCalendarId: 'en.usa#holiday@group.v.calendar.google.com',
  },
  {
    code: 'GB',
    countryCode: 'GB',
    label: 'United Kingdom',
    googleCalendarId: 'en.uk#holiday@group.v.calendar.google.com',
  },
  {
    code: 'CA',
    countryCode: 'CA',
    label: 'Canada',
    googleCalendarId: 'en.canadian#holiday@group.v.calendar.google.com',
  },
  {
    code: 'AU',
    countryCode: 'AU',
    label: 'Australia',
    googleCalendarId: 'en.australian#holiday@group.v.calendar.google.com',
  },
];

export interface PublicHoliday {
  date: string; // YYYY-MM-DD
  name: string;
  description: string;
  type: 'public' | 'regional' | 'observance';
  source: 'google-ics' | 'nager-date';
}

export interface HolidayFetchResult {
  region: string;
  year: number;
  items: PublicHoliday[];
  source: 'google-ics' | 'nager-date' | 'unavailable';
  fetchedAt: string;
  message?: string;
}

export function getRegionMeta(code: string): HolidayRegionOption {
  return HOLIDAY_REGIONS.find((r) => r.code === code) ?? HOLIDAY_REGIONS[0];
}

const HOLIDAY_MEM_TTL_MS = 24 * 60 * 60 * 1000;
const holidayMemCache = new Map<string, { expiresAt: number; result: HolidayFetchResult }>();
const holidayInflight = new Map<string, Promise<HolidayFetchResult>>();

/**
 * Fetches holidays dynamically with in-memory TTL caching + in-flight deduplication:
 * 1. Tries Supabase Edge Function `public-holidays` (proxies & caches Google's maintained `.ics` feed).
 * 2. Falls back directly to Nager.Date public API for countries supported by it (US/GB/CA/AU etc.).
 * 3. Returns empty list with honest `source: 'unavailable'` when offline/blocked (never hardcodes dates!).
 */
export async function fetchPublicHolidays(
  regionCode: string,
  year: number,
  supabaseUrl?: string,
  supabaseAnonKey?: string,
): Promise<HolidayFetchResult> {
  const region = getRegionMeta(regionCode);
  const cacheKey = `${region.code}:${year}`;
  const cached = holidayMemCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.result;
  }
  const existingPromise = holidayInflight.get(cacheKey);
  if (existingPromise) {
    return existingPromise;
  }

  const job = loadPublicHolidays(region, year, supabaseUrl, supabaseAnonKey).then((result) => {
    holidayInflight.delete(cacheKey);
    if (result.items.length > 0) {
      holidayMemCache.set(cacheKey, {
        expiresAt: Date.now() + HOLIDAY_MEM_TTL_MS,
        result,
      });
    }
    return result;
  });
  holidayInflight.set(cacheKey, job);
  return job;
}

async function loadPublicHolidays(
  region: HolidayRegionOption,
  year: number,
  supabaseUrl?: string,
  supabaseAnonKey?: string,
): Promise<HolidayFetchResult> {
  const fetchedAt = new Date().toISOString();

  // 1. Primary: Supabase Edge Function (parses Google's official public holiday .ics calendar)
  if (supabaseUrl && supabaseAnonKey) {
    const backoffKey = 'mydync-holiday-fn-backoff';
    let skipPrimary = false;
    try {
      const until = Number(sessionStorage.getItem(backoffKey) || '0');
      if (until > Date.now()) skipPrimary = true;
    } catch {
      // ignore storage errors
    }
    if (!skipPrimary) {
      try {
        const fnUrl = `${supabaseUrl.replace(/\/+$/, '')}/functions/v1/public-holidays?region=${encodeURIComponent(region.code)}&year=${year}`;
        const res = await fetch(fnUrl, {
          headers: {
            apikey: supabaseAnonKey,
            Authorization: `Bearer ${supabaseAnonKey}`,
          },
        });
        if (res.ok) {
          const data = (await res.json()) as {
            items?: PublicHoliday[];
            source?: PublicHoliday['source'];
          };
          if (Array.isArray(data.items) && data.items.length > 0) {
            return {
              region: region.code,
              year,
              items: data.items,
              source: data.source ?? 'google-ics',
              fetchedAt,
            };
          }
        }
      } catch {
        // Back off for 10 min when undeployed/offline to avoid spamming CORS errors
        try {
          sessionStorage.setItem(backoffKey, String(Date.now() + 10 * 60 * 1000));
        } catch {
          // ignore
        }
      }
    }
  }

  // 2. Fallback: Nager.Date public API (CORS-enabled maintained open source feed)
  try {
    const nagerUrl = `https://date.nager.at/api/v3/PublicHolidays/${year}/${region.countryCode}`;
    const res = await fetch(nagerUrl);
    if (res.ok) {
      const rows = (await res.json()) as Array<{
        date: string;
        localName?: string;
        name: string;
        counties?: string[] | null;
      }>;
      const items: PublicHoliday[] = rows
        .filter((r) => {
          if (!r.counties || r.counties.length === 0) return true;
          return r.counties.includes(region.code);
        })
        .map((r) => ({
          date: r.date,
          name: r.name,
          description: r.localName && r.localName !== r.name ? r.localName : '',
          type: r.counties && r.counties.length > 0 ? 'regional' : 'public',
          source: 'nager-date',
        }));

      if (items.length > 0) {
        return {
          region: region.code,
          year,
          items,
          source: 'nager-date',
          fetchedAt,
        };
      }
    }
  } catch {
    // Offline or blocked
  }

  return {
    region: region.code,
    year,
    items: [],
    source: 'unavailable',
    fetchedAt,
    message:
      'Holiday feed unreachable right now. Deploy the `public-holidays` Edge Function (Google Holiday .ics) or check your connection to refresh.',
  };
}

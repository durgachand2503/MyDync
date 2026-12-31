// Supabase Edge Function: public-holidays
// Fetches maintained public holidays from Google's official public holiday .ics calendars
// (zero hardcoded festival dates!) and caches them in public.holidays_cache.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const GOOGLE_HOLIDAY_CALENDARS: Record<string, { calendarId: string; stateName?: string }> = {
  'IN-AP': { calendarId: 'en.indian#holiday@group.v.calendar.google.com', stateName: 'Andhra Pradesh' },
  IN: { calendarId: 'en.indian#holiday@group.v.calendar.google.com' },
  'IN-TG': { calendarId: 'en.indian#holiday@group.v.calendar.google.com', stateName: 'Telangana' },
  'IN-TN': { calendarId: 'en.indian#holiday@group.v.calendar.google.com', stateName: 'Tamil Nadu' },
  'IN-KA': { calendarId: 'en.indian#holiday@group.v.calendar.google.com', stateName: 'Karnataka' },
  'IN-MH': { calendarId: 'en.indian#holiday@group.v.calendar.google.com', stateName: 'Maharashtra' },
  US: { calendarId: 'en.usa#holiday@group.v.calendar.google.com' },
  GB: { calendarId: 'en.uk#holiday@group.v.calendar.google.com' },
  CA: { calendarId: 'en.canadian#holiday@group.v.calendar.google.com' },
  AU: { calendarId: 'en.australian#holiday@group.v.calendar.google.com' },
};

const corsHeaders = {
  'Access-Control-Allow-Origin': Deno.env.get('ALLOWED_ORIGIN') ?? '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
};

interface ParsedHoliday {
  date: string;
  name: string;
  description: string;
  type: 'public' | 'regional' | 'observance';
  source: 'google-ics';
}

function unescapeIcs(text: string): string {
  return (text || '')
    .replaceAll('\\n', '\n')
    .replaceAll('\\N', '\n')
    .replaceAll('\\,', ',')
    .replaceAll('\\;', ';')
    .replaceAll('\\\\', '\\');
}

function parseGoogleHolidayIcs(icsText: string, year: number, stateName?: string): ParsedHoliday[] {
  const unfolded = icsText.replace(/\r?\n[ \t]/g, '');
  const lines = unfolded.split(/\r?\n/);

  const items: ParsedHoliday[] = [];
  const seen = new Set<string>();
  let inEvent = false;
  let summary = '';
  let description = '';
  let dateStr = '';

  for (const line of lines) {
    if (line === 'BEGIN:VEVENT') {
      inEvent = true;
      summary = '';
      description = '';
      dateStr = '';
      continue;
    }
    if (line === 'END:VEVENT') {
      if (inEvent && summary && dateStr.startsWith(`${year}-`)) {
        const descLower = description.toLowerCase();
        const isPublic = descLower.includes('public holiday');
        const isRegional = Boolean(stateName && descLower.includes(stateName.toLowerCase()));
        const isRestricted = descLower.includes('restricted holiday');

        // Keep public holidays + holidays relevant to the selected region (e.g. Andhra Pradesh)
        // when regional state is chosen; filter out unrelated states if explicitly listed.
        const include =
          !stateName ||
          isPublic ||
          isRegional ||
          !isRestricted ||
          descLower.includes('observance');

        const key = `${dateStr}::${summary}`;
        if (include && !seen.has(key)) {
          seen.add(key);
          items.push({
            date: dateStr,
            name: summary,
            description: description.slice(0, 240),
            type: isRegional ? 'regional' : isPublic ? 'public' : 'observance',
            source: 'google-ics',
          });
        }
      }
      inEvent = false;
      continue;
    }
    if (!inEvent) continue;

    if (line.startsWith('SUMMARY:')) {
      summary = unescapeIcs(line.slice('SUMMARY:'.length).trim());
    } else if (line.startsWith('DESCRIPTION:')) {
      description = unescapeIcs(line.slice('DESCRIPTION:'.length).trim());
    } else if (line.startsWith('DTSTART')) {
      const idx = line.indexOf(':');
      if (idx !== -1) {
        const raw = line.slice(idx + 1).trim();
        const m = raw.match(/^(\d{4})(\d{2})(\d{2})/);
        if (m) dateStr = `${m[1]}-${m[2]}-${m[3]}`;
      }
    }
  }

  return items.sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'GET') return new Response('Method not allowed', { status: 405, headers: corsHeaders });

  const url = new URL(req.url);
  const region = (url.searchParams.get('region') ?? 'IN-AP').toUpperCase();
  const year = Number(url.searchParams.get('year') ?? new Date().getUTCFullYear());
  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    return new Response(JSON.stringify({ error: 'Invalid year' }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const config = GOOGLE_HOLIDAY_CALENDARS[region] ?? GOOGLE_HOLIDAY_CALENDARS['IN-AP'];
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const admin = supabaseUrl && serviceKey ? createClient(supabaseUrl, serviceKey) : null;

  // Serve from Supabase holidays_cache if refreshed within the last 7 days
  if (admin) {
    const start = `${year}-01-01`;
    const end = `${year}-12-31`;
    const { data: cached } = await admin
      .from('holidays_cache')
      .select('holiday_date, name, description, holiday_type, source, fetched_at')
      .eq('region_code', region)
      .gte('holiday_date', start)
      .lte('holiday_date', end)
      .order('holiday_date', { ascending: true });

    if (cached && cached.length > 0) {
      const ageMs = Date.now() - new Date(cached[0].fetched_at).getTime();
      if (ageMs < 7 * 24 * 60 * 60 * 1000) {
        return new Response(
          JSON.stringify({
            region,
            year,
            source: cached[0].source,
            items: cached.map((r) => ({
              date: r.holiday_date,
              name: r.name,
              description: r.description,
              type: r.holiday_type,
              source: r.source,
            })),
          }),
          {
            status: 200,
            headers: {
              ...corsHeaders,
              'Content-Type': 'application/json',
              'Cache-Control': 'public, max-age=86400',
            },
          },
        );
      }
    }
  }

  // Pull fresh dates directly from Google's maintained public holiday .ics calendar
  const encodedId = encodeURIComponent(config.calendarId);
  const icsUrl = `https://calendar.google.com/calendar/ical/${encodedId}/public/basic.ics`;
  const upstream = await fetch(icsUrl);
  if (!upstream.ok) {
    return new Response(JSON.stringify({ error: 'Upstream holiday feed unavailable' }), {
      status: 502,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const icsText = await upstream.text();
  const items = parseGoogleHolidayIcs(icsText, year, config.stateName);

  // Cache in Postgres for fast offline/repeat lookups
  if (admin && items.length > 0) {
    const nowIso = new Date().toISOString();
    await admin.from('holidays_cache').upsert(
      items.map((h) => ({
        region_code: region,
        holiday_date: h.date,
        name: h.name,
        description: h.description,
        holiday_type: h.type,
        source: h.source,
        fetched_at: nowIso,
      })),
      { onConflict: 'region_code,holiday_date,name' },
    );
  }

  return new Response(JSON.stringify({ region, year, source: 'google-ics', items }), {
    status: 200,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
      'Cache-Control': 'public, max-age=86400',
    },
  });
});

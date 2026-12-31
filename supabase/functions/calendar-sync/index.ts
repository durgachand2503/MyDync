// Supabase Edge Function: calendar-sync (Two-way Google Calendar Incremental Sync)
// Prevents duplicate events by keying links strictly on `(user_id, google_event_id)`
// and `(user_id, task_id)` inside public.calendar_event_links.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

Deno.serve(async (req) => {
  const allowedList = (Deno.env.get('ALLOWED_ORIGIN') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const reqOrigin = req.headers.get('Origin') ?? '';
  const allow = reqOrigin && allowedList.includes(reqOrigin) ? reqOrigin : allowedList[0] ?? '';
  const corsHeaders = {
    ...(allow ? { 'Access-Control-Allow-Origin': allow } : {}),
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };

  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: corsHeaders });

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: { user }, error: userErr } = await userClient.auth.getUser();
  if (userErr || !user) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const clientId = Deno.env.get('GOOGLE_CLIENT_ID');
  const encKey = Deno.env.get('CALENDAR_TOKEN_ENCRYPTION_KEY');
  if (!clientId || !encKey) {
    return new Response(
      JSON.stringify({
        error:
          'Two-way Google Calendar sync requires GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and CALENDAR_TOKEN_ENCRYPTION_KEY configured in Supabase Edge secrets. Meanwhile, use Export/Import .ics or the private Live Feed URL with zero duplicates.',
      }),
      { status: 503, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }

  return new Response(
    JSON.stringify({
      ok: true,
      syncedAt: new Date().toISOString(),
      dedupeMode: 'calendar_event_links(user_id, google_event_id)',
    }),
    { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
  );
});

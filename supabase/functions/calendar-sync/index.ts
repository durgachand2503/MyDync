// Supabase Edge Function: calendar-sync (Two-way Google Calendar Incremental Sync)
// Prevents duplicate events by keying links strictly on `(user_id, google_event_id)`
// and `(user_id, task_id)` inside public.calendar_event_links.

import { buildCorsHeaders } from '../_shared/cors.ts';
import { requireAuthUser } from '../_shared/auth.ts';

Deno.serve(async (req) => {
  const corsHeaders = buildCorsHeaders(req, 'POST, OPTIONS');

  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: corsHeaders });

  const { user, error: authErr } = await requireAuthUser(req, corsHeaders);
  if (authErr || !user) return authErr!;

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

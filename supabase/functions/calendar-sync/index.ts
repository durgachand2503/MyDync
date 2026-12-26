// Supabase Edge Function placeholder: calendar-sync (Phase 2 — V1.2)
// Runs incremental Google Calendar API v3 sync using sync tokens and calendar_event_links.

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok');
  }
  return new Response(
    JSON.stringify({
      error: 'Google Calendar two-way sync is scheduled for Phase 2 (V1.2). Use the private .ics feed in MVP.',
    }),
    { status: 501, headers: { 'Content-Type': 'application/json' } },
  );
});

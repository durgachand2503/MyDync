// Supabase Edge Function placeholder: calendar-connect (Phase 2 — V1.2)
// Handles Google OAuth authorization-code exchange for calendar.events scope,
// encrypts the refresh token with CALENDAR_TOKEN_ENCRYPTION_KEY (Edge secret),
// and stores it in calendar_connections (service role only).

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

// Supabase Edge Function placeholder: send-push (Web Push via VAPID)
// Configure VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY in Edge Function secrets before enabling.

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok');
  }
  return new Response(
    JSON.stringify({
      error: 'Configure VAPID keys and push subscription delivery before invoking send-push.',
    }),
    { status: 501, headers: { 'Content-Type': 'application/json' } },
  );
});

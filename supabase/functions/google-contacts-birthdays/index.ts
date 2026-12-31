// Supabase Edge Function: google-contacts-birthdays
// Fetches contact birthdays ONLY after explicit user permission using an opt-in
// Google OAuth token scoped strictly to `contacts.readonly`. Never stores the token.

import { buildCorsHeaders } from '../_shared/cors.ts';
import { requireAuthUser } from '../_shared/auth.ts';

Deno.serve(async (req) => {
  const corsHeaders = buildCorsHeaders(req, 'POST, OPTIONS');

  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: corsHeaders });

  const { user, error: authErr } = await requireAuthUser(req, corsHeaders);
  if (authErr || !user) return authErr!;

  const body = (await req.json().catch(() => ({}))) as { googleAccessToken?: string };
  const token = body.googleAccessToken?.trim();
  if (!token) {
    return new Response(
      JSON.stringify({
        error: 'Provide an opt-in Google OAuth access token with contacts.readonly scope.',
      }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } },
    );
  }

  const res = await fetch(
    'https://people.googleapis.com/v1/people/me/connections?personFields=names,birthdays&pageSize=200',
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  if (!res.ok) {
    return new Response(JSON.stringify({ error: 'Google Contacts permission denied or expired.' }), {
      status: 403,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }

  const json = await res.json();
  return new Response(JSON.stringify({ connections: json.connections ?? [] }), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
});

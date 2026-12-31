// Supabase Edge Function: google-contacts-birthdays
// Fetches contact birthdays ONLY after explicit user permission using an opt-in
// Google OAuth token scoped strictly to `contacts.readonly`. Never stores the token.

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

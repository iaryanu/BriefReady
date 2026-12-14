const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

export function supabaseReady() { return Boolean(url && key); }
export async function db<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!url || !key) throw new Error('Supabase server configuration is incomplete. Add SUPABASE_SERVICE_ROLE_KEY in Vercel and redeploy.');
  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      Prefer: 'return=representation',
      ...(init.headers || {}),
    },
    cache: 'no-store',
  });
  const body = await response.text();
  if (!response.ok) throw new Error(`Supabase request failed (${response.status}): ${body.slice(0, 500)}`);
  return (body ? JSON.parse(body) : null) as T;
}

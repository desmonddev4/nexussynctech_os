import { supabase } from './supabase';

export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add the VITE_SUPABASE settings first.');
  }

  const { data, error } = await supabase.auth.getSession();
  if (error) throw new Error(`Could not read your session: ${error.message}`);
  if (!data.session) throw new Error('Your session has expired. Please sign in again.');

  const response = await fetch(path, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${data.session.access_token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const result: unknown = await response.json();

  if (!response.ok) {
    const message =
      typeof result === 'object' &&
      result !== null &&
      'error' in result &&
      typeof result.error === 'string'
        ? result.error
        : `Request failed with status ${response.status}.`;
    throw new Error(message);
  }

  return result as T;
}

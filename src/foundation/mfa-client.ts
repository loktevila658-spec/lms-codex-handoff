/** Server-side provider adapter; never logs or persists factor secrets or session tokens. */
export function createMfaClient(origin: string, appKey: string, request: typeof fetch = fetch) {
 const url = new URL(origin);
 if (url.origin !== origin || (url.protocol !== 'https:' && !(url.protocol === 'http:' && url.hostname === '127.0.0.1'))) throw Error('MFA_CONFIG');
 const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
 async function post(path: string, token: string, body: unknown, api = false): Promise<Record<string, unknown>> {
  const response = await request(origin + path, { method: 'POST', redirect: 'error', cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(15000),
   headers: { apikey: appKey, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', ...(api ? { 'Content-Profile': 'api' } : {}) }, body: JSON.stringify(body) }).catch(() => { throw Error('MFA_PROVIDER'); });
  if (!response.ok) { await response.body?.cancel(); throw Error(`MFA_PROVIDER_HTTP_${response.status}`); }
  if (response.redirected || !response.headers.get('content-type')?.includes('application/json') || !response.body) throw Error('MFA_PROVIDER');
  const reader = response.body.getReader(); let length = 0; const chunks: Uint8Array[] = []; let oversized=false;
  try { for (;;) { const { done, value } = await reader.read(); if (done) break; length += value.length; if (length > (path === '/auth/v1/factors' ? 8388608 : 65536)) { oversized=true; throw Error(); } chunks.push(value); } }
  catch { await reader.cancel().catch(() => {}); throw Error(oversized ? 'MFA_RESPONSE_TOO_LARGE' : 'MFA_RESPONSE_STREAM'); } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(length); let offset=0; for (const chunk of chunks) { bytes.set(chunk,offset); offset+=chunk.length; }
  let data: unknown; try { data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)); } catch { throw Error('MFA_RESPONSE_JSON'); }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error('MFA_RESPONSE_SHAPE');
  return data as Record<string,unknown>;
 }
 async function bootstrap(token: string) {
  const data = await post('/rest/v1/rpc/security_context', token, { p_bootstrap: true }, true);
  if (data.allowed !== true) throw Error('MFA_FORBIDDEN');
 }
 return Object.freeze({
  async enroll(token: string) { await bootstrap(token); return post('/auth/v1/factors',token,{factor_type:'totp',friendly_name:'LMS authenticator'}); },
  async challenge(token: string, factorId: string) { if (!uuid.test(factorId)) throw Error('MFA_INPUT'); await bootstrap(token); return post(`/auth/v1/factors/${factorId}/challenge`,token,{}); },
  async verify(token: string, factorId: string, challengeId: string, code: string) {
   if (!uuid.test(factorId) || !uuid.test(challengeId) || !/^\d{6}$/.test(code)) throw Error('MFA_INPUT');
   await bootstrap(token); return post(`/auth/v1/factors/${factorId}/verify`,token,{challenge_id:challengeId,code});
  },
 });
}

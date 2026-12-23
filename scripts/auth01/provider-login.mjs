import { createHash, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const pins = JSON.parse(readFileSync(new URL('./target-pins.json', import.meta.url), 'utf8'));
export const digest = value => createHash('sha256').update(value).digest('hex');
export function readConfig(env) {
  const origin = env.AUTH01_PROJECT_URL;
  if (typeof origin !== 'string' || !/^https:\/\/[a-z0-9]{20}\.supabase\.co$/.test(origin) || digest(origin) !== pins.origin ||
      !/^sb_publishable_[A-Za-z0-9_-]+$/.test(env.AUTH01_PUBLISHABLE_KEY ?? '') ||
      !env.AUTH01_A_PASSWORD || !env.AUTH01_B_PASSWORD) throw new Error('AUTH01_CONFIG_BLOCKED');
  return { origin, key: env.AUTH01_PUBLISHABLE_KEY, users: ['A', 'B'].map(label => ({ label,
    email: `lms-auth01-${label.toLowerCase()}-20261212@tests.invalid`, password: env[`AUTH01_${label}_PASSWORD`], idHash: pins[label] })) };
}
// Auth v2.199.0 defaults to the legacy error envelope when no API version is sent.
export function authError(body, status) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { format: 'UNKNOWN' };
  if (typeof body.code === 'string' && body.error_code === undefined) return { format: 'VERSIONED', code: body.code };
  if (body.code === status && typeof body.error_code === 'string') return { format: 'LEGACY', code: body.error_code };
  if (body.code === undefined && body.error_code === undefined && body.error === 'invalid_grant' && body.error_description === 'Invalid login credentials')
    return { format: 'OAUTH', code: 'invalid_credentials' };
  return { format: 'UNKNOWN' };
}
const safeCodes = new Set(['invalid_credentials', 'bad_jwt', 'no_authorization', 'invalid_jwt', 'captcha_failed',
  'over_request_rate_limit', 'over_email_send_rate_limit', 'email_not_confirmed', 'user_banned', 'unexpected_failure']);
async function boundedJson(response) {
  if (!response.headers.get('content-type')?.includes('application/json') || !response.body) throw new Error('INVALID_RESPONSE');
  const reader = response.body.getReader(); const chunks = []; let size = 0;
  try {
    for (;;) { const { done, value } = await reader.read(); if (done) break;
      size += value.byteLength; if (size > 65536) throw new Error('RESPONSE_TOO_LARGE'); chunks.push(value); }
  } catch (error) { await reader.cancel().catch(() => {}); throw error; } finally { reader.releaseLock(); }
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks)));
}
export async function runAuthProbe(config, request) {
  const report = { status: 'FAIL', cases: [], cleanup: [] }; const sessions = []; let phase = 'START'; let diagnostic = { stage: 'REQUEST' };
  const send = async (path, method = 'GET', token, body) => {
    diagnostic = { stage: 'REQUEST' };
    const response = await request(`${config.origin}/auth/v1/${path}`, { method,
      headers: { apikey: config.key, Accept: 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}), redirect: 'error', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(15000) });
    diagnostic = { stage: 'PARSE', status: response.status };
    if (response.redirected) throw new Error('REDIRECT_BLOCKED'); return response;
  };
  const parse = async response => {
    const data = await boundedJson(response); const error = authError(data, response.status);
    diagnostic = { stage: 'ASSERTION', status: response.status, ...(response.status >= 400 ? {
      format: error.format, errorCode: safeCodes.has(error.code) ? error.code : 'UNRECOGNIZED' } : {}) };
    return data;
  };
  const pass = status => report.cases.push({ id: phase, outcome: 'PASS', status,
    ...(diagnostic.errorCode ? { errorCode: diagnostic.errorCode, format: diagnostic.format } : {}) });
  try {
    for (const user of config.users) {
      phase = `LOGIN_${user.label}`;
      const response = await send('token?grant_type=password', 'POST', undefined, { email: user.email, password: user.password });
      const data = await parse(response);
      if (typeof data.access_token === 'string') sessions.push({ label: user.label, token: data.access_token });
      if (response.status !== 200 || typeof data.access_token !== 'string' || typeof data.user?.id !== 'string' || digest(data.user.id) !== user.idHash) throw new Error('LOGIN_FAILED');
      pass(response.status); phase = `IDENTITY_${user.label}`;
      const identityResponse = await send('user', 'GET', data.access_token); const identity = await parse(identityResponse);
      if (identityResponse.status !== 200 || identity.id !== data.user.id || digest(identity.id) !== user.idHash) throw new Error('IDENTITY_FAILED');
      pass(identityResponse.status);
    }
    phase = 'WRONG_PASSWORD';
    const response = await send('token?grant_type=password', 'POST', undefined, { email: config.users[0].email, password: `invalid-${randomUUID()}` });
    const data = await parse(response);
    if (typeof data.access_token === 'string') sessions.push({ label: 'UNEXPECTED', token: data.access_token });
    if (response.status !== 400 || data.access_token || authError(data, response.status).code !== 'invalid_credentials') throw new Error('DENY_FAILED');
    pass(response.status);
    for (const [id, token] of [['MISSING_BEARER', undefined], ['MALFORMED_BEARER', 'auth01-invalid']]) {
      phase = id; const denied = await send('user', 'GET', token); const body = await parse(denied);
      if (![401, 403].includes(denied.status) || body.id || !['bad_jwt', 'no_authorization', 'invalid_jwt'].includes(authError(body, denied.status).code)) throw new Error('DENY_FAILED');
      pass(denied.status);
    }
    report.status = 'PASS';
  } catch { report.cases.push({ id: phase, outcome: 'FAIL', reason: 'AUTH01_CHECK_FAILED', ...diagnostic }); }
  finally {
    for (const session of sessions) {
      try { const response = await send('logout?scope=local', 'POST', session.token); await response.body?.cancel();
        if (response.status !== 204) throw new Error('CLEANUP_FAILED'); report.cleanup.push({ label: session.label, outcome: 'PASS', status: 204 });
      } catch { report.cleanup.push({ label: session.label, outcome: 'FAIL' }); report.status = 'FAIL'; }
    }
  }
  return report;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  let report;
  try { report = await runAuthProbe(readConfig(process.env), fetch); }
  catch { report = { status: 'BLOCKED', reason: 'AUTH01_CONFIG_BLOCKED' }; }
  process.stdout.write(`${JSON.stringify(report)}\n`);
  process.exitCode = report.status === 'PASS' ? 0 : report.status === 'BLOCKED' ? 2 : 1;
}

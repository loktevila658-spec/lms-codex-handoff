import { test } from 'node:test';
import assert from 'node:assert/strict';
import { authError, digest, readConfig, runAuthProbe } from '../../scripts/auth01/provider-login.mjs';
const config = { origin: 'https://offline.invalid', key: 'synthetic-key', users: ['A', 'B'].map(label => ({ label, email: `${label}@tests.invalid`, password: `synthetic-private-${label}`, idHash: digest(label) })) };
function fake(options: Record<string, boolean> = {}) {
  const calls: { url: string; init: RequestInit }[] = [];
  const request = async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    if (options.network) throw new Error('PRIVATE_RESPONSE_MUST_NOT_LEAK');
    if (url.includes('logout')) return new Response(null, { status: options.cleanupFail ? 503 : 204 });
    const json = (body: unknown, status: number) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
    if (url.includes('token?')) {
      const body = JSON.parse(init.body as string);
      if (body.password.startsWith('invalid-')) {
        if (options.malformed) return new Response('PRIVATE_RESPONSE_MUST_NOT_LEAK', { status: 400, headers: { 'content-type': 'application/json' } });
        const status = options.falseDeny ? 503 : options.rateLimit ? 429 : 400;
        return json(options.legacy ? { code: status, error_code: options.rateLimit ? 'over_request_rate_limit' : 'invalid_credentials', msg: 'PRIVATE_RESPONSE_MUST_NOT_LEAK' }
          : { code: options.unknown ? 'PRIVATE_RESPONSE_MUST_NOT_LEAK' : options.rateLimit ? 'over_request_rate_limit' : 'invalid_credentials' }, status);
      }
      const label = body.email[0]; return json({ access_token: `synthetic-token-${label}`, user: { id: label } }, 200);
    }
    const token = (init.headers as Record<string, string>).Authorization;
    if (!token || token.endsWith('auth01-invalid')) return json(options.legacy ? { code: 401, error_code: 'bad_jwt', msg: 'PRIVATE_RESPONSE_MUST_NOT_LEAK' } : { code: 'bad_jwt' }, 401);
    return json({ id: options.foreign ? 'foreign' : token.at(-1) }, 200);
  };
  return { calls, request };
}
test('Auth runner checks both identities, expected denials and closes only issued sessions', async () => {
  const transport = fake(); const report = await runAuthProbe(config, transport.request);
  assert.equal(report.status, 'PASS'); assert.equal(report.cases.length, 7); assert.equal(report.cleanup.length, 2);
  assert.equal(transport.calls.length, 9);
  for (const { init } of transport.calls) { assert.equal(init.redirect, 'error'); assert.equal(init.credentials, 'omit'); assert.ok(init.signal); }
  assert.doesNotMatch(JSON.stringify(report), /synthetic|tests.invalid|private|token/i);
});
test('Foreign server identity fails and its newly issued session is closed', async () => {
  const transport = fake({ foreign: true }); const report = await runAuthProbe(config, transport.request);
  assert.equal(report.status, 'FAIL'); assert.equal(report.cases.at(-1).id, 'IDENTITY_A');
  assert.equal(report.cleanup.length, 1); assert.equal(transport.calls.length, 3);
});
test('Network failures, unrelated HTTP errors and failed cleanup never pass or leak responses', async () => {
  for (const option of ['network', 'falseDeny', 'cleanupFail']) {
    const report = await runAuthProbe(config, fake({ [option]: true }).request);
    assert.equal(report.status, 'FAIL'); assert.doesNotMatch(JSON.stringify(report), /PRIVATE_RESPONSE|synthetic|tests.invalid/);
  }
});
test('Configuration blocks absent credentials, alternate destinations and privileged keys', () => {
  for (const env of [{}, { AUTH01_PROJECT_URL: 'https://elsewhere.invalid' }, { AUTH01_PUBLISHABLE_KEY: 'sb_secret_forbidden' }]) {
    assert.throws(() => readConfig(env), /AUTH01_CONFIG_BLOCKED/);
  }
});

test('Owner-approved shared synthetic password still checks each pinned identity separately', async () => {
  const shared = { ...config, users: config.users.map(user => ({ ...user, password: 'synthetic-shared' })) };
  const transport = fake(); const report = await runAuthProbe(shared, transport.request);
  assert.equal(report.status, 'PASS');
  assert.deepEqual(report.cases.slice(0, 4).map(item => item.id), ['LOGIN_A', 'IDENTITY_A', 'LOGIN_B', 'IDENTITY_B']);
  assert.equal(report.cleanup.length, 2);
});

test('Provider legacy envelopes reproduce the old false failure and now pass all three denials', async () => {
  const legacy = { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' };
  assert.notEqual(legacy.code, 'invalid_credentials');
  const report = await runAuthProbe(config, fake({ legacy: true }).request);
  assert.equal(report.status, 'PASS');
  assert.deepEqual(report.cases.slice(4).map(item => [item.status, item.errorCode, item.format]),
    [[400, 'invalid_credentials', 'LEGACY'], [401, 'bad_jwt', 'LEGACY'], [401, 'bad_jwt', 'LEGACY']]);
  assert.doesNotMatch(JSON.stringify(report), /PRIVATE_RESPONSE|synthetic|tests.invalid/);
});
test('Error envelopes require consistent shape and preserve narrow OAuth compatibility', () => {
  assert.equal(authError({ code: 400, error_code: 'invalid_credentials' }, 401).code, undefined);
  assert.equal(authError({ code: 'invalid_credentials', error_code: 'bad_jwt' }, 400).code, undefined);
  assert.equal(authError({ error: 'invalid_grant', error_description: 'Invalid login credentials' }, 400).code, 'invalid_credentials');
  for (const body of [null, [], 400, { code: 400 }, { error: 'invalid_grant', error_description: 'different' }])
    assert.equal(authError(body, 400).code, undefined);
});
test('Safe diagnostics retain status and stage but never untrusted error strings or malformed bodies', async () => {
  for (const option of ['unknown', 'rateLimit', 'malformed']) {
    const transport = fake({ [option]: true }); const report = await runAuthProbe(config, transport.request);
    assert.equal(report.status, 'FAIL');
    const last = report.cases.at(-1);
    assert.equal(last.id, 'WRONG_PASSWORD'); assert.equal(last.status, option === 'rateLimit' ? 429 : 400);
    assert.equal(last.stage, option === 'malformed' ? 'PARSE' : 'ASSERTION');
    if (option === 'rateLimit') assert.equal(last.errorCode, 'over_request_rate_limit');
    if (option === 'unknown') assert.equal(last.errorCode, 'UNRECOGNIZED');
    assert.equal(transport.calls.filter(call => call.url.includes('token?')).length, 3);
    assert.equal(report.cleanup.length, 2);
    assert.doesNotMatch(JSON.stringify(report), /PRIVATE_RESPONSE|synthetic|tests.invalid/);
  }
});

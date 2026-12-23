import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSupabaseReadPort } from '../../src/foundation/supabase-read-port.ts';
import { createBaselineReadService } from '../../src/foundation/read-service.ts';

// Synthetic configuration only. No live fetch, provider account, network or real credentials.
const config = { projectUrl: 'https://aaaaaaaaaaaaaaaaaaaa.supabase.co', publishableKey: 'sb_publishable_synthetic', userAccessToken: 'synthetic.user.token' };
const id = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
const profile = { id, first_name: 'Synthetic', last_name: 'Learner', locale: 'ru', timezone: 'Europe/Moscow' };
function response(rows: unknown = [], range = '*/0', status = 200) {
  return new Response(JSON.stringify(rows), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Content-Range': range } });
}
function fake(makeResponse: () => Response = () => response()) {
  const calls: { url: string; init: RequestInit | undefined }[] = [];
  const fetchRequest: typeof fetch = async (input, init) => { calls.push({ url: String(input), init }); return makeResponse(); };
  return { port: createSupabaseReadPort(config, fetchRequest), calls };
}

test('adapter construction is dormant and requires hosted origin, publishable key and JWT syntax', () => {
  const { port, calls } = fake(); assert.equal(calls.length, 0); assert.equal(Object.isFrozen(port), true);
  for (const projectUrl of ['http://aaaaaaaaaaaaaaaaaaaa.supabase.co', 'http://localhost:54321',
    'https://user:pass@aaaaaaaaaaaaaaaaaaaa.supabase.co', `${config.projectUrl}/rest/v1/`,
    `${config.projectUrl}?q=x`, `${config.projectUrl}/#x`, `${config.projectUrl}.example.com`, 'https://127.0.0.1']) {
    assert.throws(() => createSupabaseReadPort({ ...config, projectUrl }, async () => response()), /^Error: INVALID_READ_TRANSPORT_CONFIG$/);
  }
  for (const publishableKey of ['', 'sb_secret_synthetic', 'legacy.jwt.key', 'sb_publishable_bad\r\nheader']) {
    assert.throws(() => createSupabaseReadPort({ ...config, publishableKey }, async () => response()), /INVALID_READ_TRANSPORT_CONFIG/);
  }
  for (const userAccessToken of ['', 'sb_publishable_synthetic', 'Bearer synthetic.user.token', 'synthetic.user.token\n']) {
    assert.throws(() => createSupabaseReadPort({ ...config, userAccessToken }, async () => response()), /INVALID_READ_TRANSPORT_CONFIG/);
  }
});

test('all three reads use fixed RPC paths, POST api schema, distinct key/token headers and no redirects/cookies/cache', async () => {
  const { port, calls } = fake();
  await port.call('my_profile', {}); await port.call('list_enrollments', { p_group: null }); await port.call('my_course_runs', {});
  assert.deepEqual(calls.map(x => x.url), ['my_profile', 'list_enrollments', 'my_course_runs'].map(n => `${config.projectUrl}/rest/v1/rpc/${n}`));
  assert.deepEqual(calls.map(x => x.init?.body), ['{}', '{"p_group":null}', '{}']);
  for (const { init } of calls) {
    assert.equal(init?.method, 'POST'); assert.equal(init?.redirect, 'error'); assert.equal(init?.credentials, 'omit');
    assert.equal(init?.cache, 'no-store'); assert.equal(init?.referrerPolicy, 'no-referrer');
    assert.deepEqual(init?.headers, { apikey: config.publishableKey, Authorization: `Bearer ${config.userAccessToken}`,
      'Content-Type': 'application/json', Accept: 'application/json', 'Content-Profile': 'api', Prefer: 'count=exact' });
    assert.ok(init?.signal instanceof AbortSignal);
  }
});

test('runtime write/path names and malformed/getter arguments fail before network dispatch', async () => {
  const { port, calls } = fake(); let gets = 0;
  const getter = Object.defineProperty({}, 'p_group', { enumerable: true, get() { gets++; return id; } });
  for (const [name, args] of [['publish_course', { p_version: id }], ['../table', {}], ['list_enrollments', {}],
    ['my_profile', { actor: id }], ['list_enrollments', getter], ['my_course_runs', { toJSON() { gets++; } }]]) {
    // Deliberately bypass TS for runtime boundary tests.
    await assert.rejects(port.call(name as never, args as never), /^Error: READ_TRANSPORT_FAILED$/);
  }
  assert.equal(gets, 0); assert.equal(calls.length, 0);
});

test('argument/config snapshots prevent changes after construction or while a call is pending', async () => {
  const mutable = { ...config }; const calls: RequestInit[] = [];
  const port = createSupabaseReadPort(mutable, async (_url, init) => { calls.push(init!); return response(); });
  mutable.publishableKey = 'changed'; mutable.userAccessToken = 'changed'; mutable.projectUrl = 'changed';
  let gets = 0; const original = { p_group: id };
  const proxy = new Proxy(original, { get() { gets++; throw new Error('unexpected get'); } });
  const pending = port.call('list_enrollments', proxy as never); original.p_group = 'changed';
  await pending;
  assert.equal(calls[0].body, JSON.stringify({ p_group: id })); assert.equal(gets, 0);
  assert.equal((calls[0].headers as Record<string, string>).apikey, config.publishableKey);
});

test('complete JSON rows flow through the real service/DTO code, without an SDK envelope', async () => {
  const { port } = fake(() => response([profile], '0-0/1'));
  const result = await createBaselineReadService(port).getMyProfile();
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.value?.displayName, 'Synthetic Learner');
  assert.deepEqual(await createBaselineReadService(fake().port).getMyProfile(), { ok: true, value: null });
});

test('partial, capped, missing or inconsistent counts never become a complete DTO list', async () => {
  for (const range of ['0-0/*', '0-0/2', '1-1/1', '*/1', '', '0-1/1']) {
    const { port } = fake(() => response([profile], range));
    await assert.rejects(port.call('my_profile', {}), /READ_TRANSPORT_FAILED/);
  }
  await assert.rejects(fake(() => response([], '*/0', 206)).port.call('my_profile', {}), /READ_TRANSPORT_FAILED/);
});

test('HTTP errors are not parsed or echoed and never retried, with best effort body cancellation', async () => {
  for (const status of [301, 302, 400, 401, 403, 404, 429, 500, 503]) {
    const { port, calls } = fake(() => new Response('synthetic-sensitive-provider-message', { status }));
    const result = await createBaselineReadService(port).getMyProfile();
    assert.deepEqual(result, { ok: false, error: { code: 'READ_SOURCE_FAILED' } }); assert.equal(calls.length, 1);
  }
});

test('invalid JSON, UTF-8, MIME type and raw SDK envelopes are transport failures', async () => {
  const responses = [new Response('bad json', { headers: { 'Content-Type': 'application/json' } }),
    new Response(new Uint8Array([0xff]), { headers: { 'Content-Type': 'application/json' } }),
    new Response('[]', { headers: { 'Content-Type': 'text/html', 'Content-Range': '*/0' } }),
    response({ data: [], error: null })];
  for (const r of responses) await assert.rejects(fake(() => r).port.call('my_profile', {}), /^Error: READ_TRANSPORT_FAILED$/);
});

test('declared and streamed oversized bodies are rejected and streams cancelled', async () => {
  await assert.rejects(fake(() => new Response('[]', { headers: { 'Content-Type': 'application/json', 'Content-Length': '1048577' } })).port.call('my_profile', {}), /READ_TRANSPORT_FAILED/);
  let cancelled = false;
  const stream = new ReadableStream<Uint8Array>({
    start(controller) { controller.enqueue(new Uint8Array(1_048_577)); }, cancel() { cancelled = true; },
  });
  await assert.rejects(fake(() => new Response(stream, { headers: { 'Content-Type': 'application/json' } })).port.call('my_profile', {}), /READ_TRANSPORT_FAILED/);
  assert.equal(cancelled, true);
});

test('fetch/abort failures are sanitized without retained causes or credential values', async () => {
  for (const cause of [new Error(config.userAccessToken), new DOMException('synthetic', 'TimeoutError')]) {
    const port = createSupabaseReadPort(config, async () => { throw cause; });
    await assert.rejects(port.call('my_profile', {}), (e: unknown) => {
      assert.ok(e instanceof Error); assert.equal(e.message, 'READ_TRANSPORT_FAILED'); assert.equal(e.cause, undefined); return true;
    });
  }
});

test('valid transport with malformed row data remains a DTO validation failure', async () => {
  const { port } = fake(() => response([{ ...profile, answer_key: 'synthetic-sensitive' }], '0-0/1'));
  assert.deepEqual(await createBaselineReadService(port).getMyProfile(), { ok: false, error: { code: 'INVALID_READ_RPC_RESULT' } });
});

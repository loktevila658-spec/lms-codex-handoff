import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createBaselineReadService } from '../../src/foundation/read-service.ts';
import type { ReadRpcPort } from '../../src/foundation/read-service.ts';

const id = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
const profile = () => ({ id, first_name: 'Synthetic', last_name: 'Learner', locale: 'ru', timezone: 'Europe/Moscow' });
const error = (code: string) => ({ ok: false, error: { code } });
function fake(rows: unknown = []) {
  const calls: { name: string; args: unknown }[] = [];
  const port: ReadRpcPort = { async call(name, args) { calls.push({ name, args }); return rows; } };
  return { service: createBaselineReadService(port), calls };
}

test('service dispatches each read exactly once and projects normalized rows', async () => {
  const p = fake([profile()]);
  const result = await p.service.getMyProfile();
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.value?.displayName, 'Synthetic Learner');
  assert.deepEqual(p.calls, [{ name: 'my_profile', args: {} }]);
  const e = fake([{ id, student_id: id, first_name: 'Synthetic', last_name: '', status: 'active' }]);
  const enrollment = await e.service.listEnrollments({ p_group: id });
  if (enrollment.ok) assert.equal(enrollment.value[0].studentId, id);
  else assert.fail('expected enrollment projection');
  assert.deepEqual(e.calls, [{ name: 'list_enrollments', args: { p_group: id } }]);
  const r = fake([{ enrollment_course_id: id, course_run_id: id, course_version_id: id, title: 'Synthetic course' }]);
  const runs = await r.service.getMyCourseRuns();
  if (runs.ok) assert.equal(runs.value[0].title, 'Synthetic course');
  else assert.fail('expected course projection');
  assert.deepEqual(r.calls, [{ name: 'my_course_runs', args: {} }]);
});

test('empty reads remain successful absence, without invented authorization outcomes', async () => {
  const { service } = fake();
  assert.deepEqual(await service.getMyProfile(), { ok: true, value: null });
  assert.deepEqual(await service.listEnrollments({ p_group: id }), { ok: true, value: [] });
  assert.deepEqual(await service.getMyCourseRuns(), { ok: true, value: [] });
});

test('invalid enrollment arguments never reach source, including invented command metadata', async () => {
  const { service, calls } = fake();
  for (const args of [undefined, null, {}, [], { p_group: 'bad' }, { p_group: undefined },
    { p_group: id, actor: id }, { p_group: id, idempotencyKey: id }, { p_group: id, revision: 1 },
    Object.create({ p_group: id }), { p_group: id, [Symbol('extra')]: true }]) {
    assert.deepEqual(await service.listEnrollments(args), error('INVALID_READ_RPC_ARGUMENTS'));
  }
  assert.equal(calls.length, 0);
});

test('explicit SQL NULL remains representable; null-prototype arguments are accepted', async () => {
  const { service, calls } = fake();
  await service.listEnrollments({ p_group: null });
  await service.listEnrollments(Object.assign(Object.create(null), { p_group: id }));
  assert.deepEqual(calls.map(x => x.args), [{ p_group: null }, { p_group: id }]);
});

test('argument getters are never invoked; revoked proxies fail before dispatch', async () => {
  const { service, calls } = fake(); let gets = 0;
  const args = Object.defineProperty({}, 'p_group', { enumerable: true, get() { gets++; return id; } });
  const { proxy, revoke } = Proxy.revocable({}, {}); revoke();
  for (const input of [args, proxy]) assert.deepEqual(await service.listEnrollments(input), error('INVALID_READ_RPC_ARGUMENTS'));
  assert.equal(gets, 0); assert.equal(calls.length, 0);
});

test('pending source receives a frozen detached argument snapshot, with no property get trap', async () => {
  let release!: () => void;
  const pending = new Promise<void>(resolve => { release = resolve; });
  let received: unknown; let gets = 0;
  const service = createBaselineReadService({ async call(_name, args) { received = args; await pending; return []; } });
  const original = { p_group: id };
  const proxy = new Proxy(original, { get() { gets++; throw new Error('unexpected get'); } });
  const result = service.listEnrollments(proxy);
  original.p_group = 'changed';
  assert.deepEqual(received, { p_group: id }); assert.equal(Object.isFrozen(received), true);
  assert.equal(gets, 0); assert.equal(Object.isFrozen(original), false);
  release(); assert.deepEqual(await result, { ok: true, value: [] });
});

test('source throw/rejection becomes a generic frozen failure without retry or message echo', async () => {
  for (const asyncFailure of [false, true]) {
    let calls = 0;
    const service = createBaselineReadService({ call() {
      calls++; const cause = new Error('synthetic-private-provider-detail');
      if (asyncFailure) return Promise.reject(cause);
      throw cause;
    } });
    const result = await service.getMyProfile();
    assert.deepEqual(result, error('READ_SOURCE_FAILED'));
    assert.equal(JSON.stringify(result).includes('synthetic-private'), false);
    assert.equal(Object.isFrozen(result), true); assert.equal(Object.isFrozen(result.error), true);
    assert.equal(calls, 1);
  }
});

test('malformed rows and raw SDK envelopes are data failures, without partial rows or leakage', async () => {
  for (const rows of [null, { data: [], error: null }, [profile(), profile()],
    [{ ...profile(), access_token: 'synthetic-sensitive' }]]) {
    const { service, calls } = fake(rows);
    assert.deepEqual(await service.getMyProfile(), error('INVALID_READ_RPC_RESULT'));
    assert.equal(calls.length, 1);
  }
  const service = createBaselineReadService({ async call() { return undefined; } });
  assert.deepEqual(await service.getMyProfile(), error('INVALID_READ_RPC_RESULT'));
});

test('separate services do not share data and repeated reads are not cached', async () => {
  const a = fake([profile()]); const b = fake([]);
  assert.equal((await a.service.getMyProfile()).ok, true);
  assert.deepEqual(await b.service.getMyProfile(), { ok: true, value: null });
  await a.service.getMyProfile(); assert.equal(a.calls.length, 2); assert.equal(b.calls.length, 1);
});

test('source rows stay mutable while returned DTOs and service are frozen and detached', async () => {
  const row = profile(); const input = [row]; const { service } = fake(input);
  const result = await service.getMyProfile();
  row.first_name = 'Changed'; input.length = 0;
  assert.equal(Object.isFrozen(service), true); assert.equal(Object.isFrozen(row), false);
  if (result.ok && result.value) {
    assert.equal(result.value.firstName, 'Synthetic');
    assert.equal(Object.isFrozen(result.value), true); assert.equal(Object.isFrozen(result), true);
  } else assert.fail('expected profile');
});

test('nested invalid data differs from top-level Promise assimilation failure', async () => {
  const { proxy, revoke } = Proxy.revocable({}, {}); revoke();
  assert.deepEqual(await fake([proxy]).service.getMyProfile(), error('INVALID_READ_RPC_RESULT'));
  // Resolving a Promise reads then: a revoked top-level Proxy rejects before projection.
  assert.deepEqual(await fake(proxy).service.getMyProfile(), error('READ_SOURCE_FAILED'));
});

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RPC_SIGNATURES, isRpcName, isUuid, isRpcArgs, isRpcResult } from '../../src/foundation/rpc-contracts.ts';
import type { RpcName } from '../../src/foundation/rpc-contracts.ts';

const source = readFileSync(new URL('../../sources/legacy-foundation/original/lms-db-v2/supabase/migrations/20261205000500_security_api.sql', import.meta.url), 'utf8');
const catalog = JSON.parse(readFileSync(new URL('../../audit/evidence/baseline-nonsuper-owner/catalog.json', import.meta.url), 'utf8'));
const id = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
const other = '00000000-0000-0000-0000-000000000000';
const profile = { id, first_name: '', last_name: 'Synthetic', locale: 'ru', timezone: 'UTC' };
const enrollment = { id, student_id: other, first_name: 'Synthetic', last_name: 'Learner', status: 'pending' };
const run = { enrollment_course_id: id, course_run_id: other, title: 'Synthetic course', course_version_id: id };
const normalized = (s: string) => s.replace(/\s+/g, '').toLowerCase();

test('all five RPC signatures and source line references agree with original SQL and saved catalog', () => {
  const sqlFunctions = [...source.matchAll(/create function api\.(\w+)\(([^)]*)\) returns (table\([^)]*\)|uuid|void)/g)];
  assert.deepEqual(Object.keys(RPC_SIGNATURES).sort(), sqlFunctions.map((m) => m[1]).sort());
  const actual = catalog.functions.filter((f: { schema: string }) => f.schema === 'api');
  assert.deepEqual(Object.keys(RPC_SIGNATURES).sort(), actual.map((f: { proname: string }) => f.proname).sort());
  for (const [name, contract] of Object.entries(RPC_SIGNATURES)) {
    const sql = sqlFunctions.find((m) => m[1] === name)!;
    const row = actual.find((f: { proname: string }) => f.proname === name);
    assert.equal(normalized(contract.arguments), normalized(sql[2]), name);
    assert.equal(normalized(contract.result), normalized(sql[3]), name);
    assert.equal(normalized(contract.arguments), normalized(row.arguments), name);
    assert.equal(normalized(contract.result), normalized(row.result), name);
    assert.match(source.split('\n')[contract.sourceLine - 1], new RegExp(`create function api\\.${name}\\(`));
    assert.equal(contract.schema, 'api');
  }
});

test('argument names are exact; unknown, actor, idempotency and revision fields are never silently accepted', () => {
  assert.equal(isRpcArgs('my_profile', {}), true);
  assert.equal(isRpcArgs('my_course_runs', Object.create(null)), true);
  assert.equal(isRpcArgs('list_enrollments', { p_group: id }), true);
  assert.equal(isRpcArgs('enroll_student', { p_student: id, p_group: other }), true);
  assert.equal(isRpcArgs('publish_course', { p_version: id }), true);
  assert.equal(isRpcArgs('list_enrollments', {}), false);
  assert.equal(isRpcArgs('list_enrollments', { groupId: id }), false);
  assert.equal(isRpcArgs('enroll_student', { p_student: id }), false);
  assert.equal(isRpcArgs('my_profile', undefined), false);
  for (const extra of ['actor_id', 'role', 'idempotency_key', 'expectedRevision']) {
    assert.equal(isRpcArgs('enroll_student', { p_student: id, p_group: other, [extra]: id }), false);
  }
});

test('explicit SQL NULL remains representable; no parameter defaults or STRICT are invented', () => {
  assert.equal(isRpcArgs('list_enrollments', { p_group: null }), true);
  assert.equal(isRpcArgs('enroll_student', { p_student: null, p_group: null }), true);
  assert.equal(isRpcArgs('publish_course', { p_version: null }), true);
  assert.equal(isRpcArgs('publish_course', { p_version: undefined }), false);
  for (const match of source.matchAll(/create function api\.\w+\(([^)]*)\)([\s\S]*?) as \$\$/g)) {
    assert.doesNotMatch(match[1], /\bdefault\b|=/i);
    assert.doesNotMatch(match[2], /\bstrict\b|returns null on null input/i);
  }
});

test('standard-form UUID guard accepts nil/uppercase and rejects invalid/coercible inputs', () => {
  for (const value of [id, id.toUpperCase(), other]) assert.equal(isUuid(value), true);
  for (const value of [null, undefined, 7, '', ` ${id}`, id + '\n', id.replaceAll('-', ''), `{${id}}`, 'g' + id.slice(1)]) {
    assert.equal(isUuid(value), false);
  }
  assert.equal(isUuid({ toString() { throw new Error('must not coerce'); } }), false);
});

test('read RPCs accept empty rowsets and exact rows; profile is zero-or-one, not a scalar or SDK envelope', () => {
  for (const name of ['my_profile', 'list_enrollments', 'my_course_runs'] as const) assert.equal(isRpcResult(name, []), true);
  assert.equal(isRpcResult('my_profile', [profile]), true);
  assert.equal(isRpcResult('my_profile', [profile, profile]), false);
  assert.equal(isRpcResult('my_profile', profile), false);
  assert.equal(isRpcResult('my_profile', { data: [profile], error: null }), false);
  assert.equal(isRpcResult('list_enrollments', [enrollment]), true);
  assert.equal(isRpcResult('my_course_runs', [run]), true);
  assert.equal(isRpcResult('my_profile', [{ ...profile, email: 'not-in-contract@example.invalid' }]), false);
  assert.equal(isRpcResult('my_profile', [{ ...profile, locale: null }]), false);
  assert.equal(isRpcResult('my_course_runs', [{ ...run, course_version_id: 'not-a-uuid' }]), false);
});

test('enrollment status is checked against its own actual domain without target aliases', () => {
  for (const status of ['pending', 'active', 'suspended', 'completed', 'withdrawn', 'cancelled']) {
    assert.equal(isRpcResult('list_enrollments', [{ ...enrollment, status }]), true);
  }
  for (const status of ['enrolled', 'invited', 'archived', null, 1]) {
    assert.equal(isRpcResult('list_enrollments', [{ ...enrollment, status }]), false);
  }
});

test('write results preserve UUID/void distinction and do not invent publication DTOs', () => {
  assert.equal(isRpcResult('enroll_student', id), true);
  for (const value of [null, undefined, [id], { id }, { error: null, data: id }]) assert.equal(isRpcResult('enroll_student', value), false);
  assert.equal(isRpcResult('publish_course', undefined), true);
  for (const value of [null, {}, [], id, { revision: 1 }, { status: 'published' }]) assert.equal(isRpcResult('publish_course', value), false);
});

test('only actual api function names are recognized; private helpers and prototype names are rejected', () => {
  for (const value of ['constructor', '__proto__', 'private.active_user', 'active_user', 'api.my_profile', null, {}, 1]) {
    assert.equal(isRpcName(value), false);
    assert.equal(isRpcArgs(value as RpcName, {}), false);
    assert.equal(isRpcResult(value as RpcName, []), false);
  }
});

test('inherited fields, accessors and malformed arrays are rejected without executing getters', () => {
  const inherited = Object.create({ p_group: id });
  assert.equal(isRpcArgs('list_enrollments', inherited), false);
  const accessor = Object.defineProperty({}, 'p_group', { enumerable: true, get() { throw new Error('must not read getter'); } });
  assert.equal(isRpcArgs('list_enrollments', accessor), false);
  const rowAccessor = { ...profile };
  Object.defineProperty(rowAccessor, 'id', { enumerable: true, get() { throw new Error('must not read getter'); } });
  assert.equal(isRpcResult('my_profile', [rowAccessor]), false);
  const hole = Array(1);
  assert.equal(isRpcResult('my_profile', hole), false);
  const arrayAccessor = Object.defineProperty([], '0', { enumerable: true, get() { throw new Error('must not read getter'); } });
  assert.equal(isRpcResult('my_profile', arrayAccessor), false);
  const symbols = { p_group: id, [Symbol('hidden')]: true };
  assert.equal(isRpcArgs('list_enrollments', symbols), false);
  const { proxy, revoke } = Proxy.revocable({}, {}); revoke();
  assert.equal(isRpcArgs('my_profile', proxy), false);
  assert.equal(isRpcResult('my_profile', proxy), false);
});

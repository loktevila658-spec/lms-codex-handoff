import { test } from 'node:test';
import assert from 'node:assert/strict';
import { projectMyProfile, projectEnrollments, projectMyCourseRuns } from '../../src/foundation/read-dtos.ts';

const id = 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11';
const other = '00000000-0000-0000-0000-000000000000';
function profile() { return { id, first_name: 'Ирина', last_name: 'Тестовая', locale: 'ru', timezone: 'Europe/Moscow' }; }
function enrollment() { return { id, student_id: other, first_name: 'Synthetic', last_name: 'Learner', status: 'pending' }; }
function run() { return { enrollment_course_id: id, course_run_id: other, title: 'Synthetic course', course_version_id: id }; }
const invalid = { ok: false, error: { code: 'INVALID_READ_RPC_RESULT' } };

test('profile uses an explicit camelCase projection without adding role, access or revision', () => {
  const result = projectMyProfile([profile()]);
  assert.deepEqual(result, { ok: true, value: {
    id, firstName: 'Ирина', lastName: 'Тестовая', displayName: 'Ирина Тестовая', locale: 'ru', timezone: 'Europe/Moscow',
  } });
  assert.equal(result.ok, true);
  if (result.ok && result.value) {
    assert.equal('role' in result.value, false);
    assert.equal('revision' in result.value, false);
    assert.equal('status' in result.value, false);
  }
});

test('empty reads remain data absence, distinct from invalid data and authorization outcomes', () => {
  assert.deepEqual(projectMyProfile([]), { ok: true, value: null });
  assert.deepEqual(projectEnrollments([]), { ok: true, value: [] });
  assert.deepEqual(projectMyCourseRuns([]), { ok: true, value: [] });
  for (const project of [projectMyProfile, projectEnrollments, projectMyCourseRuns]) {
    assert.deepEqual(project(null), invalid);
    assert.deepEqual(project(undefined), invalid);
    assert.deepEqual(project({ data: [], error: null }), invalid);
  }
});

test('enrollment list preserves actual statuses, ids and order without inferred group/context', () => {
  const statuses = ['pending', 'active', 'suspended', 'completed', 'withdrawn', 'cancelled'];
  const result = projectEnrollments(statuses.map((status) => ({ ...enrollment(), status })));
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.deepEqual(result.value.map((x) => x.status), statuses);
    assert.deepEqual(result.value[0], { id, studentId: other, firstName: 'Synthetic', lastName: 'Learner', displayName: 'Synthetic Learner', status: 'pending' });
    assert.equal('groupId' in result.value[0], false);
    assert.equal('revision' in result.value[0], false);
  }
});

test('course-run DTO maps only the four actual output fields', () => {
  const result = projectMyCourseRuns([run()]);
  assert.deepEqual(result, { ok: true, value: [{ enrollmentCourseId: id, courseRunId: other, title: 'Synthetic course', courseVersionId: id }] });
  if (result.ok) {
    for (const field of ['status', 'accessMode', 'groupId', 'revision', 'isAccessible']) assert.equal(field in result.value[0], false);
  }
});

test('invalid rows fail the whole result rather than return partial or fabricated data', () => {
  assert.deepEqual(projectMyProfile([profile(), profile()]), invalid);
  assert.deepEqual(projectMyProfile([{ ...profile(), id: 'invalid' }]), invalid);
  assert.deepEqual(projectMyProfile([{ ...profile(), locale: null }]), invalid);
  const { timezone, ...partial } = profile();
  assert.deepEqual(projectMyProfile([partial]), invalid);
  assert.deepEqual(projectEnrollments([enrollment(), { ...enrollment(), status: 'enrolled' }]), invalid);
  assert.deepEqual(projectMyCourseRuns([run(), { ...run(), course_version_id: 'invalid' }]), invalid);
});

test('unexpected sensitive columns are rejected and errors never echo input values', () => {
  const marker = 'synthetic-sensitive-marker';
  for (const [project, row] of [[projectMyProfile, profile()], [projectEnrollments, enrollment()], [projectMyCourseRuns, run()]] as const) {
    for (const key of ['email', 'roles', 'access_token', 'answer_key']) {
      const result = project([{ ...row, [key]: marker }]);
      assert.deepEqual(result, invalid);
      assert.equal(JSON.stringify(result).includes(marker), false);
    }
  }
});

test('getters, toJSON and array iterators are not invoked to obtain input data', () => {
  let calls = 0;
  const row = Object.defineProperty(profile(), 'first_name', { enumerable: true, get() { calls++; throw new Error('getter'); } });
  assert.deepEqual(projectMyProfile([row]), invalid);
  const array = Object.defineProperty([], '0', { enumerable: true, get() { calls++; throw new Error('array getter'); } });
  assert.deepEqual(projectMyProfile(array), invalid);
  const withToJson = { ...profile(), toJSON() { calls++; throw new Error('toJSON'); } };
  assert.deepEqual(projectMyProfile([withToJson]), invalid);
  const withIterator = [profile()];
  withIterator[Symbol.iterator] = () => { calls++; throw new Error('iterator'); };
  assert.deepEqual(projectMyProfile(withIterator), invalid);
  assert.equal(calls, 0);
});

test('projection uses validated own-property snapshots, not proxy get results', () => {
  let gets = 0;
  const row = new Proxy(profile(), { get() { gets++; throw new Error('must not read source via get'); } });
  const input = new Proxy([row], { get() { gets++; throw new Error('must not read source via get'); } });
  const result = projectMyProfile(input);
  assert.equal(result.ok, true);
  if (result.ok && result.value) assert.equal(result.value.firstName, 'Ирина');
  assert.equal(gets, 0);
});

test('DTOs are detached/frozen while input records and arrays remain untouched', () => {
  const row = enrollment(); const input = [row];
  const result = projectEnrollments(input);
  assert.equal(result.ok, true);
  assert.equal(Object.isFrozen(input), false);
  assert.equal(Object.isFrozen(row), false);
  if (result.ok) {
    row.first_name = 'Changed'; input.push(enrollment());
    assert.equal(result.value.length, 1);
    assert.equal(result.value[0].firstName, 'Synthetic');
    assert.equal(Object.isFrozen(result), true);
    assert.equal(Object.isFrozen(result.value), true);
    assert.equal(Object.isFrozen(result.value[0]), true);
    assert.equal(Reflect.set(result.value[0], 'status', 'active'), false);
  }
  const profileResult = projectMyProfile([profile()]);
  if (profileResult.ok && profileResult.value) assert.equal(Object.isFrozen(profileResult.value), true);
  const runResult = projectMyCourseRuns([run()]);
  if (runResult.ok) assert.equal(Object.isFrozen(runResult.value[0]), true);
});

test('text is preserved; displayName joins only non-empty first/last parts without a new identity field', () => {
  for (const [first, last, expected] of [['', 'Learner', 'Learner'], ['Synthetic', '', 'Synthetic'], ['', '', ''], [' A ', 'Б', ' A  Б']]) {
    const result = projectMyProfile([{ ...profile(), first_name: first, last_name: last }]);
    assert.equal(result.ok, true);
    if (result.ok && result.value) {
      assert.equal(result.value.firstName, first);
      assert.equal(result.value.lastName, last);
      assert.equal(result.value.displayName, expected);
    }
  }
  const result = projectMyCourseRuns([{ ...run(), title: '<plain text, not HTML rendering>' }]);
  if (result.ok) assert.equal(result.value[0].title, '<plain text, not HTML rendering>');
});

test('revoked proxies, sparse arrays, cycles and inherited row data return a generic failure', () => {
  const { proxy, revoke } = Proxy.revocable({}, {}); revoke();
  assert.deepEqual(projectMyProfile(proxy), invalid);
  assert.deepEqual(projectMyProfile([proxy]), invalid);
  assert.deepEqual(projectMyProfile(Array(1)), invalid);
  assert.deepEqual(projectMyProfile([Object.create(profile())]), invalid);
  const cycle: Record<string, unknown> = profile(); cycle.first_name = cycle;
  assert.deepEqual(projectMyProfile([cycle]), invalid);
  assert.equal(Object.isFrozen(projectMyProfile(null)), true);
});

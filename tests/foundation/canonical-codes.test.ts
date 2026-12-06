import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ROLE_SCOPES, PERMISSION_KEYS, BLOCK_TYPES, STATUS_CODES,
  isRoleCode, roleMatchesScope, isPermissionKey, isBlockType, isStatusCode,
} from '../../src/foundation/canonical-codes.ts';
import type { StatusEntity } from '../../src/foundation/canonical-codes.ts';

const original = new URL('../../sources/legacy-foundation/original/lms-db-v2/supabase/migrations/', import.meta.url);
const identity = readFileSync(new URL('20261205000200_identity.sql', original), 'utf8');
const academic = readFileSync(new URL('20261205000300_academic_content.sql', original), 'utf8');
const delivery = readFileSync(new URL('20261205000400_delivery.sql', original), 'utf8');

function quoted(sql: string): string[] {
  return [...sql.matchAll(/'([^']+)'/g)].map((match) => match[1]);
}
function table(sql: string, name: string): string {
  const start = sql.indexOf(`create table ${name} (`);
  assert.notEqual(start, -1, `source table ${name} exists`);
  const end = sql.indexOf('\n);', start);
  assert.notEqual(end, -1, `source table ${name} closes`);
  return sql.slice(start, end);
}
function sourceStatuses(sql: string, name: string): string[] {
  const values = table(sql, name).match(/status text[^\n]*?check\(status in \(([^)]+)\)\)/);
  assert.ok(values, `source status CHECK for ${name}`);
  return quoted(values[1]);
}

test('approved five role scopes match immutable SQL seed; student remains ownership-based', () => {
  const seed = identity.split('insert into identity.roles(code,name,scope) values')[1].split(';')[0];
  const pairs = [...seed.matchAll(/\('([^']+)','[^']+','([^']+)'\)/g)].map((x) => [x[1], x[2]]);
  assert.deepEqual(ROLE_SCOPES, Object.fromEntries(pairs));
  assert.equal(isRoleCode('student'), false);
  assert.equal(isRoleCode('registrar'), false);
  assert.equal(roleMatchesScope('teacher', 'global'), false);
  assert.equal(roleMatchesScope('teacher', 'group'), true);
  assert.equal(roleMatchesScope('methodologist', 'group'), false);
});

test('all eight permission keys match SQL; proposed aliases do not broaden capabilities', () => {
  const seed = identity.split('insert into identity.permissions values ')[1].split(';')[0];
  const keys = [...seed.matchAll(/\('([^']+)','[^']+'\)/g)].map((x) => x[1]);
  assert.deepEqual(PERMISSION_KEYS, keys);
  for (const proposed of ['courses.publish', 'students.manage', 'grades.publish', 'attendance.mark', 'enrollments.read_all']) {
    assert.equal(isPermissionKey(proposed), false, proposed);
  }
  assert.equal(isPermissionKey('content.publish'), true);
});

test('status sets match each actual SQL CHECK without introducing full-target retired', () => {
  const sources: Record<StatusEntity, [string, string]> = {
    profile: [identity, 'identity.profiles'], student: [academic, 'academic.students'],
    teacher: [academic, 'academic.teachers'], program: [academic, 'academic.programs'],
    group: [academic, 'academic.groups'], enrollment: [academic, 'academic.enrollments'],
    courseVersion: [academic, 'content.course_versions'], lessonVersion: [academic, 'content.lesson_versions'],
    courseRun: [delivery, 'delivery.course_runs'], enrollmentCourse: [delivery, 'delivery.enrollment_courses'],
  };
  for (const [entity, [sql, name]] of Object.entries(sources)) {
    assert.deepEqual(STATUS_CODES[entity as StatusEntity], sourceStatuses(sql, name), name);
  }
  assert.equal(isStatusCode('courseVersion', 'retired'), false);
  assert.equal(isStatusCode('enrollment', 'enrolled'), false);
  assert.equal(isStatusCode('enrollment', 'cancelled'), true);
  assert.equal(isStatusCode('enrollmentCourse', 'cancelled'), false);
  assert.equal(isStatusCode('profile', 'pending'), false);
});

test('all twelve block types match SQL; UI labels never become DB codes', () => {
  const check = table(academic, 'content.lesson_blocks').match(/block_type in \(([^)]+)\)/);
  assert.ok(check);
  assert.deepEqual(BLOCK_TYPES, quoted(check[1]));
  for (const invalid of ['text', 'file', 'Rich_Text', ' rich_text']) assert.equal(isBlockType(invalid), false);
  for (const valid of BLOCK_TYPES) assert.equal(isBlockType(valid), true);
});

test('untrusted values are rejected without coercion or prototype property lookups', () => {
  const values: unknown[] = [null, undefined, 0, true, [], {}, '__proto__', 'constructor', 'toString', 'ADMIN', 'admin '];
  const noCoercion = { toString() { throw new Error('must never coerce input'); } };
  for (const value of [...values, noCoercion]) {
    assert.equal(isRoleCode(value), false);
    assert.equal(isPermissionKey(value), false);
    assert.equal(isBlockType(value), false);
    assert.equal(isStatusCode('profile', value), false);
  }
  assert.equal(isStatusCode('__proto__' as StatusEntity, 'active'), false);
  assert.equal(isStatusCode('constructor' as StatusEntity, 'active'), false);
  assert.equal(isStatusCode(noCoercion as unknown as StatusEntity, 'active'), false);
});

test('shared canonical registries cannot be mutated by a consumer', () => {
  assert.equal(Reflect.set(ROLE_SCOPES, 'teacher', 'global'), false);
  assert.equal(ROLE_SCOPES.teacher, 'group');
  assert.equal(Object.isFrozen(PERMISSION_KEYS), true);
  assert.equal(Object.isFrozen(BLOCK_TYPES), true);
  assert.equal(Object.isFrozen(STATUS_CODES), true);
  for (const codes of Object.values(STATUS_CODES)) assert.equal(Object.isFrozen(codes), true);
});

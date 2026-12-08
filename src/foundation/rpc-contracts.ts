/** Actual Foundation RPC data contracts. No executor, HTTP adapter, or authorization. */
import { isStatusCode } from './canonical-codes.ts';
import type { StatusCode } from './canonical-codes.ts';

declare const uuidBrand: unique symbol;
export type Uuid = string & { readonly [uuidBrand]: true };

/** Standard hyphenated representation; not a parser for every PostgreSQL UUID input spelling. */
export function isUuid(value: unknown): value is Uuid {
  return typeof value === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export const RPC_SIGNATURES = Object.freeze({
  my_profile: Object.freeze({ schema: 'api', arguments: '', result: 'TABLE(id uuid, first_name text, last_name text, locale text, timezone text)', sourceLine: 21 }),
  list_enrollments: Object.freeze({ schema: 'api', arguments: 'p_group uuid', result: 'TABLE(id uuid, student_id uuid, first_name text, last_name text, status text)', sourceLine: 24 }),
  my_course_runs: Object.freeze({ schema: 'api', arguments: '', result: 'TABLE(enrollment_course_id uuid, course_run_id uuid, title text, course_version_id uuid)', sourceLine: 27 }),
  enroll_student: Object.freeze({ schema: 'api', arguments: 'p_student uuid, p_group uuid', result: 'uuid', sourceLine: 30 }),
  publish_course: Object.freeze({ schema: 'api', arguments: 'p_version uuid', result: 'void', sourceLine: 41 }),
} as const);
export type RpcName = keyof typeof RPC_SIGNATURES;
export type NoArgs = Readonly<Record<string, never>>;

/** No STRICT/default clauses in original005: explicit SQL NULL is representable, omission is not.
 * Representable arguments do not imply a valid or authorized business command.
 */
export interface RpcArguments {
  my_profile: NoArgs;
  list_enrollments: Readonly<{ p_group: Uuid | null }>;
  my_course_runs: NoArgs;
  enroll_student: Readonly<{ p_student: Uuid | null; p_group: Uuid | null }>;
  publish_course: Readonly<{ p_version: Uuid | null }>;
}
export interface MyProfileRow {
  readonly id: Uuid;
  readonly first_name: string;
  readonly last_name: string;
  readonly locale: string;
  readonly timezone: string;
}
export interface EnrollmentRow {
  readonly id: Uuid;
  readonly student_id: Uuid;
  readonly first_name: string;
  readonly last_name: string;
  readonly status: StatusCode<'enrollment'>;
}
export interface CourseRunRow {
  readonly enrollment_course_id: Uuid;
  readonly course_run_id: Uuid;
  readonly title: string;
  readonly course_version_id: Uuid;
}
export interface RpcResults {
  my_profile: readonly [] | readonly [MyProfileRow];
  list_enrollments: readonly EnrollmentRow[];
  my_course_runs: readonly CourseRunRow[];
  enroll_student: Uuid;
  /** Normalized JavaScript void acknowledgement, NOT a PostgREST wire-response claim. */
  publish_course: void;
}

type Check = (value: unknown) => boolean;
type Fields = Readonly<Record<string, Check>>;
const text: Check = (value) => typeof value === 'string';
const nullableUuid: Check = (value) => value === null || isUuid(value);
const args: Readonly<Record<RpcName, Fields>> = Object.freeze({
  my_profile: Object.freeze({}),
  list_enrollments: Object.freeze({ p_group: nullableUuid }),
  my_course_runs: Object.freeze({}),
  enroll_student: Object.freeze({ p_student: nullableUuid, p_group: nullableUuid }),
  publish_course: Object.freeze({ p_version: nullableUuid }),
});
const profile: Fields = Object.freeze({ id: isUuid, first_name: text, last_name: text, locale: text, timezone: text });
const enrollment: Fields = Object.freeze({
  id: isUuid, student_id: isUuid, first_name: text, last_name: text,
  status: (value: unknown) => isStatusCode('enrollment', value),
});
const courseRun: Fields = Object.freeze({ enrollment_course_id: isUuid, course_run_id: isUuid, title: text, course_version_id: isUuid });

export function isRpcName(value: unknown): value is RpcName {
  return typeof value === 'string' && Object.hasOwn(RPC_SIGNATURES, value);
}

/** Require exact, enumerable, own data properties. Never read a caller's getter. */
function isExactRecord(value: unknown, fields: Fields): boolean {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const prototype = Object.getPrototypeOf(value);
  if (prototype !== Object.prototype && prototype !== null) return false;
  const keys = Reflect.ownKeys(value);
  if (keys.length !== Object.keys(fields).length) return false;
  return keys.every((key) => {
    if (typeof key !== 'string' || !Object.hasOwn(fields, key)) return false;
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    return descriptor !== undefined && descriptor.enumerable && 'value' in descriptor && fields[key](descriptor.value);
  });
}

function isRows(value: unknown, fields: Fields, maximum?: number): boolean {
  if (!Array.isArray(value)) return false;
  const length = Object.getOwnPropertyDescriptor(value, 'length')?.value;
  if (!Number.isSafeInteger(length) || length < 0 || (maximum !== undefined && length > maximum)) return false;
  // Dense arrays only; exclude holes, custom keys and symbols rather than silently skipping them.
  if (Reflect.ownKeys(value).length !== length + 1) return false;
  for (let index = 0; index < length; index++) {
    const descriptor = Object.getOwnPropertyDescriptor(value, String(index));
    if (!descriptor || !descriptor.enumerable || !('value' in descriptor) || !isExactRecord(descriptor.value, fields)) return false;
  }
  return true;
}

export function isRpcArgs<N extends RpcName>(name: N, value: unknown): value is RpcArguments[N] {
  try {
    return isRpcName(name) && isExactRecord(value, args[name]);
  } catch {
    // Hostile/revoked proxies are outside JSON data; a guard still must not throw.
    return false;
  }
}

/** Checks normalized DB data, not raw HTTP bodies, SDK envelopes, or error responses. */
export function isRpcResult<N extends RpcName>(name: N, value: unknown): value is RpcResults[N] {
  try {
    if (!isRpcName(name)) return false;
    switch (name) {
      case 'my_profile': return isRows(value, profile, 1);
      case 'list_enrollments': return isRows(value, enrollment);
      case 'my_course_runs': return isRows(value, courseRun);
      case 'enroll_student': return isUuid(value);
      case 'publish_course': return value === undefined;
      default: return false;
    }
  } catch {
    return false;
  }
}

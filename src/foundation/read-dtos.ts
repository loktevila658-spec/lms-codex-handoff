/** Read-only projections of normalized baseline data. No transport or authorization. */
import { isRpcResult } from './rpc-contracts.ts';
import type { RpcResults, Uuid } from './rpc-contracts.ts';
import type { StatusCode } from './canonical-codes.ts';

export interface MyProfileReadDto {
  readonly id: Uuid;
  readonly firstName: string;
  readonly lastName: string;
  readonly displayName: string;
  readonly locale: string;
  readonly timezone: string;
}
export interface EnrollmentListItemDto {
  readonly id: Uuid;
  readonly studentId: Uuid;
  readonly firstName: string;
  readonly lastName: string;
  readonly displayName: string;
  readonly status: StatusCode<'enrollment'>;
}
export interface MyCourseRunListItemDto {
  readonly enrollmentCourseId: Uuid;
  readonly courseRunId: Uuid;
  readonly title: string;
  readonly courseVersionId: Uuid;
}
export interface InvalidReadData {
  readonly ok: false;
  readonly error: Readonly<{ code: 'INVALID_READ_RPC_RESULT' }>;
}
export type ReadProjection<T> = Readonly<{ ok: true; value: T }> | InvalidReadData;
type ReadRpcName = 'my_profile' | 'list_enrollments' | 'my_course_runs';
const invalid: InvalidReadData = Object.freeze({
  ok: false,
  error: Object.freeze({ code: 'INVALID_READ_RPC_RESULT' }),
});
function success<T>(value: T): ReadProjection<T> {
  return Object.freeze({ ok: true, value });
}

/** Snapshot own string data properties before validation/projection. Never invoke input getters,
 * iterators, toJSON or property get traps while copying. Reflection traps can still run/throw;
 * this is a data boundary, not a sandbox for arbitrary JavaScript.
 */
function snapshotRows(input: unknown, maximum?: number): unknown {
  try {
    if (!Array.isArray(input)) return undefined;
    const length: unknown = Object.getOwnPropertyDescriptor(input, 'length')?.value;
    if (typeof length !== 'number' || !Number.isSafeInteger(length) || length < 0) return undefined;
    if (maximum !== undefined && length > maximum) return undefined;
    if (Reflect.ownKeys(input).length !== length + 1) return undefined;
    const rows: Readonly<Record<string, string>>[] = [];
    for (let index = 0; index < length; index++) {
      const slot = Object.getOwnPropertyDescriptor(input, String(index));
      if (!slot || !slot.enumerable || !('value' in slot)) return undefined;
      const row: unknown = slot.value;
      if (typeof row !== 'object' || row === null || Array.isArray(row)) return undefined;
      const prototype = Object.getPrototypeOf(row);
      if (prototype !== Object.prototype && prototype !== null) return undefined;
      const copy: Record<string, string> = Object.create(null);
      for (const key of Reflect.ownKeys(row)) {
        if (typeof key !== 'string') return undefined;
        const field = Object.getOwnPropertyDescriptor(row, key);
        if (!field || !field.enumerable || !('value' in field) || typeof field.value !== 'string') return undefined;
        copy[key] = field.value;
      }
      rows.push(Object.freeze(copy));
    }
    return Object.freeze(rows);
  } catch {
    return undefined;
  }
}

function readResult<N extends ReadRpcName>(name: N, input: unknown): ReadProjection<RpcResults[N]> {
  const snapshot = snapshotRows(input, name === 'my_profile' ? 1 : undefined);
  return isRpcResult(name, snapshot) ? success(snapshot) : invalid;
}

function displayName(firstName: string, lastName: string): string {
  // Preserve source text; no case folding, trimming, guessed middle name, or fallback identity.
  return [firstName, lastName].filter((part) => part !== '').join(' ');
}

export function projectMyProfile(input: unknown): ReadProjection<MyProfileReadDto | null> {
  const result = readResult('my_profile', input);
  if (!result.ok) return result;
  const row = result.value[0];
  if (row === undefined) return success(null);
  return success(Object.freeze({
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    displayName: displayName(row.first_name, row.last_name),
    locale: row.locale,
    timezone: row.timezone,
  }));
}

export function projectEnrollments(input: unknown): ReadProjection<readonly EnrollmentListItemDto[]> {
  const result = readResult('list_enrollments', input);
  if (!result.ok) return result;
  return success(Object.freeze(result.value.map((row) => Object.freeze({
    id: row.id,
    studentId: row.student_id,
    firstName: row.first_name,
    lastName: row.last_name,
    displayName: displayName(row.first_name, row.last_name),
    status: row.status,
  }))));
}

export function projectMyCourseRuns(input: unknown): ReadProjection<readonly MyCourseRunListItemDto[]> {
  const result = readResult('my_course_runs', input);
  if (!result.ok) return result;
  return success(Object.freeze(result.value.map((row) => Object.freeze({
    enrollmentCourseId: row.enrollment_course_id,
    courseRunId: row.course_run_id,
    title: row.title,
    courseVersionId: row.course_version_id,
  }))));
}

/** Provider-neutral reads. The trusted adapter must bind the request identity and return normalized rows. */
import { isRpcArgs } from './rpc-contracts.ts';
import type { RpcArguments } from './rpc-contracts.ts';
import { projectMyProfile, projectEnrollments, projectMyCourseRuns } from './read-dtos.ts';
import type { ReadProjection, MyProfileReadDto, EnrollmentListItemDto, MyCourseRunListItemDto } from './read-dtos.ts';

export type ReadRpcName = 'my_profile' | 'list_enrollments' | 'my_course_runs';
export interface ReadRpcPort {
  call<N extends ReadRpcName>(name: N, args: RpcArguments[N]): Promise<unknown>;
}
type ServiceErrorCode = 'INVALID_READ_RPC_ARGUMENTS' | 'READ_SOURCE_FAILED';
export type ReadServiceResult<T> = ReadProjection<T> | Readonly<{
  ok: false; error: Readonly<{ code: ServiceErrorCode }>;
}>;
export interface BaselineReadService {
  readonly getMyProfile: () => Promise<ReadServiceResult<MyProfileReadDto | null>>;
  readonly listEnrollments: (args: unknown) => Promise<ReadServiceResult<readonly EnrollmentListItemDto[]>>;
  readonly getMyCourseRuns: () => Promise<ReadServiceResult<readonly MyCourseRunListItemDto[]>>;
}
function failure(code: ServiceErrorCode) {
  return Object.freeze({ ok: false as const, error: Object.freeze({ code }) });
}
const invalidArgs = failure('INVALID_READ_RPC_ARGUMENTS');
const sourceFailed = failure('READ_SOURCE_FAILED');
const noArgs = Object.freeze({});

/** Copy before checking; never validate one value and later read a different Proxy/getter value. */
function enrollmentArgs(input: unknown): RpcArguments['list_enrollments'] | undefined {
  try {
    if (typeof input !== 'object' || input === null || Array.isArray(input)) return undefined;
    const prototype = Object.getPrototypeOf(input);
    if (prototype !== Object.prototype && prototype !== null) return undefined;
    const keys = Reflect.ownKeys(input);
    if (keys.length !== 1 || keys[0] !== 'p_group') return undefined;
    const field = Object.getOwnPropertyDescriptor(input, 'p_group');
    if (!field || !field.enumerable || !('value' in field)) return undefined;
    const snapshot = Object.freeze({ p_group: field.value as unknown });
    return isRpcArgs('list_enrollments', snapshot) ? snapshot : undefined;
  } catch {
    return undefined;
  }
}

export function createBaselineReadService(port: ReadRpcPort): BaselineReadService {
  async function read<N extends ReadRpcName, T>(
    name: N, args: RpcArguments[N], project: (input: unknown) => ReadProjection<T>,
  ): Promise<ReadServiceResult<T>> {
    let rows: unknown;
    try {
      rows = await port.call(name, args);
    } catch {
      // Do not leak provider messages, tokens, SQL details, or infer HTTP/auth status.
      return sourceFailed;
    }
    return project(rows);
  }
  return Object.freeze({
    getMyProfile: () => read('my_profile', noArgs, projectMyProfile),
    listEnrollments: async (input: unknown) => {
      const args = enrollmentArgs(input);
      if (args === undefined) return invalidArgs;
      return read('list_enrollments', args, projectEnrollments);
    },
    getMyCourseRuns: () => read('my_course_runs', noArgs, projectMyCourseRuns),
  });
}

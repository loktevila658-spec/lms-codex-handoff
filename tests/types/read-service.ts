/** Compile-only assertions, never invoked; independent of Node test typings. */
import type { ReadRpcPort, BaselineReadService } from '../../src/foundation/read-service.ts';
import type { Uuid } from '../../src/foundation/rpc-contracts.ts';
function check(port: ReadRpcPort, service: BaselineReadService, id: Uuid) {
  port.call('list_enrollments', { p_group: id });
  // @ts-expect-error write RPCs are outside the read port
  port.call('enroll_student', { p_student: id, p_group: id });
  // @ts-expect-error argument keys must match the selected read
  port.call('my_profile', { p_group: id });
  // @ts-expect-error required RPC argument cannot be omitted
  port.call('list_enrollments', {});
  // @ts-expect-error service methods are immutable
  service.getMyProfile = async () => ({ ok: true, value: null });
  service.getMyCourseRuns().then(result => {
    if (result.ok) {
      // @ts-expect-error DTO collections are immutable
      result.value.push({});
      // @ts-expect-error DTO fields are immutable
      result.value[0].title = 'changed';
    }
  });
}
void check;

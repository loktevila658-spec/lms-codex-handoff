/** ADR-011 compatibility values from original Foundation 001–005.
 * These checks validate codes only. They never grant access or enforce state transitions.
 */
export const ROLE_SCOPES = Object.freeze({
  super_admin: 'global',
  admin: 'global',
  director: 'global',
  teacher: 'group',
  methodologist: 'course',
} as const);
export type RoleCode = keyof typeof ROLE_SCOPES;
export type RoleScope = (typeof ROLE_SCOPES)[RoleCode];

export function isRoleCode(value: unknown): value is RoleCode {
  return typeof value === 'string' && Object.hasOwn(ROLE_SCOPES, value);
}

export function roleMatchesScope(role: unknown, scope: unknown): boolean {
  return isRoleCode(role) && ROLE_SCOPES[role] === scope;
}

export const PERMISSION_KEYS = Object.freeze([
  'academic.read', 'academic.manage', 'content.read', 'content.manage',
  'content.publish', 'delivery.read', 'delivery.manage', 'identity.manage',
] as const);
export type PermissionKey = (typeof PERMISSION_KEYS)[number];

export const BLOCK_TYPES = Object.freeze([
  'rich_text', 'image', 'video', 'audio', 'document', 'presentation',
  'link', 'callout', 'code', 'assessment', 'table', 'divider',
] as const);
export type BlockType = (typeof BLOCK_TYPES)[number];

/** Status sets are deliberately separate: e.g. cancelled is not an enrollment_course status. */
export const STATUS_CODES = Object.freeze({
  profile: Object.freeze(['invited', 'active', 'suspended', 'archived'] as const),
  student: Object.freeze(['active', 'inactive', 'archived'] as const),
  teacher: Object.freeze(['active', 'inactive', 'archived'] as const),
  program: Object.freeze(['draft', 'active', 'archived'] as const),
  group: Object.freeze(['planned', 'recruiting', 'active', 'completed', 'cancelled', 'archived'] as const),
  enrollment: Object.freeze(['pending', 'active', 'suspended', 'completed', 'withdrawn', 'cancelled'] as const),
  courseVersion: Object.freeze(['draft', 'published'] as const),
  lessonVersion: Object.freeze(['draft', 'published'] as const),
  courseRun: Object.freeze(['planned', 'active', 'completed', 'cancelled'] as const),
  enrollmentCourse: Object.freeze(['pending', 'active', 'suspended', 'completed', 'withdrawn'] as const),
});
export type StatusEntity = keyof typeof STATUS_CODES;
export type StatusCode<E extends StatusEntity> = (typeof STATUS_CODES)[E][number];

function contains(values: readonly string[], input: unknown): boolean {
  return typeof input === 'string' && values.includes(input);
}

export function isPermissionKey(value: unknown): value is PermissionKey {
  return contains(PERMISSION_KEYS, value);
}

export function isBlockType(value: unknown): value is BlockType {
  return contains(BLOCK_TYPES, value);
}

export function isStatusCode<E extends StatusEntity>(entity: E, value: unknown): value is StatusCode<E> {
  // Also reject unknown runtime keys, even when a caller bypasses TypeScript.
  return typeof entity === 'string' && Object.hasOwn(STATUS_CODES, entity) && contains(STATUS_CODES[entity], value);
}

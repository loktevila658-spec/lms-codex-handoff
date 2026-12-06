# Security specification

Internal schemas: no USAGE, table privileges or direct client policies for anon/authenticated. RLS enabled. API functions use trusted owner, fixed search_path, explicit permission/ownership checks. Anonymous EXECUTE revoked. No service keys in frontend.

| RPC | Authorization |
|---|---|
| my_profile | active own profile |
| list_enrollments | active user + global academic.read, group academic.read or own student record |
| my_course_runs | active profile, student, enrollment, enrollment_course and run; access interval |
| enroll_student | global academic.manage; group lock; active student and group; capacity |
| publish_course | global or course content.publish; draft only |

Required integration tests before release (not executed): two students in different groups; teacher scoped to one group; expired roles; suspended profile; anonymous call; direct schema access; duplicate enrollments; group capacity race; cross-group FK; unpublished run; concurrent publication/child edit; mutation/deletion of published blocks; course role denied on another course. Validate all with authenticated JWT claims and PostgREST, not just postgres superuser. Add audit and rate limits. Check permissions of migration owner and inherited roles. No direct file access in this milestone.

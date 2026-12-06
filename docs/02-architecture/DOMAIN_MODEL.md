# Доменная модель: actual Foundation и полный target

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.


Account, Student и Enrollment — разные сущности; Course/Version/Run/Placement также разделены. Фактически есть 26 таблиц четырёх доменов; target содержит 63 таблицы 11 table-bearing доменов + reporting views. Реестр: MASTER_SCHEMA_RECONCILIATION, а не исторический TARGET_DATA_DICTIONARY.

| Домен | Target агрегаты / источник истины | Actual coverage |
|---|---|---|
| Identity | Profiles, role/permission assignments, preferences; credentials только Auth | 8 tables, text role keys, student ownership |
| Academic | Organizations/branches, students/teachers, programs/groups/enrollments | 8 tables; curriculum/activation gaps |
| Content | Courses/versions, lessons/versions, modules/placements/blocks | 7 tables; draft/published immutable |
| Delivery | CourseRun/EnrollmentCourse/RunModule/RunAssessment | 3 tables; RunAssessment не создан |
| Learning | LessonProgress, derived CourseProgress, CompletionRule/Completion | 4 design-only |
| Scheduling | Room,Session,Attendance с run context | 3 design-only |
| Assessment | Assessment/Question versions, placement/options/private keys, Participation,Attempt,immutable Submission/Answer/File | 12 design-only |
| Grading | Rubric/criteria,Result/Feedback/RubricScore,GradeRevision,derived GradebookEntry | 7 design-only |
| Certification | Template,Certificate с immutable recipient/program snapshots и revocation metadata | 2 design-only |
| Automation | EventOutbox,Job,Notification,Delivery | 4 design-only |
| System | File,Setting,AuditLog,IdempotencyKey | 4 design-only |
| Reporting | Permission-filtered views/read models | Не добавляет таблицы в 63 |

Учебный work-flow: assignment version → run assignment → participation(enrollment_course) → attempt → immutable submission → result → publication/gradebook. Правка оценки создаёт новый result+grade revision с причиной, а не перезаписывает submission. Text/file задания используют тот же контекст; код ученика не исполняется в MVP.

EventOutbox фиксируется в transaction с domain write и audit. Jobs берут lease/retry и материализуют notifications/deliveries. API actor/context доверены только после verified identity+active/scope/AAL/session boundary; переключатель UI прав не выдаёт.

Source-compatible core не переписывается автоматически под общие UUID/retired/direct RLS примеры. Исторический student role в S12 противоречит Foundation ownership — MD01; агрегат Director не получает работы/PII по одному названию роли. Invitation/security/session read models — поздние P расширения вне 63, не реализованы.

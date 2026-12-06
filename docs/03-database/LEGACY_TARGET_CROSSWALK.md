# Master Schema / SQL Foundation / v0.9 reconciliation

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.


Сопоставление rc1 всех 26 таблиц дополнено полным S12 §§1–26; точные existing DDL в DATA_DICTIONARY. Полный target-реестр и source lines — MASTER_SCHEMA_RECONCILIATION; решения/отклонения — MASTER_DECISION_MATRIX.

| Область | Историческая Master / v0.9 P | Подтверждённый baseline ZIP | Решение для передачи |
|---|---|---|---|
| Profiles | UUID auth FK; v0.9 display_name | first_name,last_name,locale,timezone,status,created_at,updated_at | displayName — DTO projection; не добавлять второй источник имени без нужды |
| Roles/permissions | UUID id; student role | text code PK; roles(scope), permissions(code); пять ролей, student через ownership | Сохранить text PK. Registrar/auditor/fine-grained permissions — отдельная P evolution |
| Assignment | role_id/profile_id либо user_id | user_id,role_code,generated scope; composite scope FK; group/course — без assigned_at | Не переименовывать source; добавить audit metadata отдельно при необходимости |
| Preferences | settings / notification_preferences | user_id,theme,notifications JSON object | Прямой mapping UI, расширять allowlist |
| Academic | organizations/branches/student/teacher/program/group/enrollment/program_courses | Все 8 присутствуют; поля сокращены, program_courses composite PK без id | Это достаточный baseline; реквизиты/PII добавлять только по необходимости/Q02 |
| Enrollment | enrolled/granted/revoked | pending,active,suspended,completed,withdrawn,cancelled; ec pending/active/suspended/completed/withdrawn | Canonical SQL statuses сохранить. enrolled→pending только как явный migration mapping если понадобится; сейчас target API изменён на baseline |
| Capacity | pending/enrolled/active разные варианты | RPC считает pending,active,suspended, lock group | Принять как baseline; P доработки должны сохранять seats under concurrency |
| Content | course/status, retired version, positions>0 | course.archived_at; draft/published only; positions>=0 | Не вводить retired через UI без отдельного ADR/migration |
| Blocks | target text/link/file | rich_text,image,video,audio,document,presentation,link,callout,code,assessment,table,divider | M1 renderer поддерживает rich_text/link; document после Storage. Unsupported не рендерить небезопасно |
| Delivery | course_run start/end, access windows, context FKs | start_at/end_at; group_id/version_id denormalized для composite FK; exactly 3 tables | Сохранить context columns. run_assessments появится с Assessment |
| Immutability | обещание всех published данных | Rows/children guards с parent locks; files ещё отсутствуют | SQL guard сильный для существующих rows; не обещать file freeze до storage |
| Concurrency | row_version / revision | Нет ни одной revision/row_version column | Target expectedRevision требует отдельной миграции, не подставлять 1 в DTO |
| Runtime coverage | Learning/Scheduling/Assessment и прочие | SQL только Identity/Academic/Content/Delivery | Не считать целевые сущности созданными; модули после фундаментальных gates |
| Architecture source | Полный consolidated S12 §§1–26 | ZIP MASTER_SCHEMA_V2.md только Foundation | Missing-source blocker закрыт; acceptance решений отдельно |

## Полный охват существующих таблиц

Identity (8): profiles, roles, permissions, role_permissions, global_roles, group_roles, course_roles, user_preferences. Academic (8): organizations, branches, students, teachers, programs, groups, enrollments, program_courses. Content (7): courses, course_versions, modules, lessons, lesson_versions, module_lessons, lesson_blocks. Delivery (3): course_runs, enrollment_courses, run_modules. Ни одна из 26 таблиц не оставлена за пределами actual dictionary/catalog/ERD.

Из доступной Master: §4 Identity→8, §5 Academic→8, §6 Content→7, §7.1–7.3 Delivery→3. §7.4 run_assessments отсутствует намеренно; §§8 Learning,9 Scheduling и 10 Assessment описаны концептуально, не реализованы. Более поздние домены не восстанавливаются по догадке.


## Дополнения полного источника S12

Все 26 baseline table names входят в 63 target names; отсутствуют 37 target таблиц. Assessment имеет 12 сущностей через Participation/Attempt/Submission/Result flow, Grading7, Certification2, Automation4,System4. В rc1 упрощённые будущие submissions/grade_revisions не кодировались: они superseded в текущем target. Canonical outbox — automation.event_outbox, не system.outbox; system.files использует storage_path,size_bytes,checksum,uploaded_by,scan_status. См. ASSESSMENT_GRADING_CONTRACTS/MD06–09. Табличные определения S12 — design, не исполненный SQL.

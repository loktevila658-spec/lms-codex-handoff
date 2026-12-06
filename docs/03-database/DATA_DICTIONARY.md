# Фактический словарь данных Foundation

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.

**Фактический Foundation 0.1 из полученного ZIP.** Извлечён из PostgreSQL catalog после выполнения неизменённых 001–005, не из P-модели v0.9.

26 таблиц, 162 колонки, 130 constraints: PK=26, UNIQUE=27, FK=43, CHECK=34; 55 индексов, 7 триггеров. Полные definitions и ACL: audit/evidence/baseline-nonsuper-owner/catalog.json.

Enum в источнике реализован text+CHECK, positions>=0. FK по умолчанию NO ACTION, profile→auth.users explicit ON DELETE RESTRICT. Identity roles/permissions имеют text PK; student не роль. Опубликованные версии только draft/published, без retired.

Исторические P-поля сохранены в [TARGET_DATA_DICTIONARY.md](TARGET_DATA_DICTIONARY.md), но не заменяют этот baseline. Текущий полный target из S12 — [MASTER_SCHEMA_RECONCILIATION.md](MASTER_SCHEMA_RECONCILIATION.md);63 таблицы включают эти 26 и 37 design-only. Точные дельты и DTO mapping — [BASELINE_TARGET_CONTRACT.md](../05-backend/BASELINE_TARGET_CONTRACT.md).

## `academic.branches`

RLS: enabled; FORCE: false; policies: 0; owner локального второго прогона: `lms_audit_owner`.

| Поле | Тип | Nullable | Default / generated |
|---|---|---|---|
| `id` | uuid | NO | `gen_random_uuid()` |
| `organization_id` | uuid | NO | — |
| `code` | text | NO | — |
| `name` | text | NO | — |
| `address` | text | YES | — |
| `timezone` | text | NO | `'UTC'::text` |
| `is_active` | bool | NO | `true` |

Ограничения:

- `branches_code_key`: `UNIQUE (code)`
- `branches_organization_id_fkey`: `FOREIGN KEY (organization_id) REFERENCES academic.organizations(id)`
- `branches_pkey`: `PRIMARY KEY (id)`

Индексы:

- `CREATE UNIQUE INDEX branches_code_key ON academic.branches USING btree (code)`
- `CREATE UNIQUE INDEX branches_pkey ON academic.branches USING btree (id)`

## `academic.enrollments`

RLS: enabled; FORCE: false; policies: 0; owner локального второго прогона: `lms_audit_owner`.

| Поле | Тип | Nullable | Default / generated |
|---|---|---|---|
| `id` | uuid | NO | `gen_random_uuid()` |
| `student_id` | uuid | NO | — |
| `group_id` | uuid | NO | — |
| `status` | text | NO | `'pending'::text` |
| `enrolled_at` | timestamptz | NO | `now()` |
| `enrolled_by` | uuid | NO | — |
| `started_at` | timestamptz | YES | — |
| `completed_at` | timestamptz | YES | — |
| `withdrawn_at` | timestamptz | YES | — |
| `status_reason` | text | YES | — |

Ограничения:

- `enrollments_check`: `CHECK (((status <> 'completed'::text) OR (completed_at IS NOT NULL)))`
- `enrollments_enrolled_by_fkey`: `FOREIGN KEY (enrolled_by) REFERENCES identity.profiles(id)`
- `enrollments_group_id_fkey`: `FOREIGN KEY (group_id) REFERENCES academic.groups(id)`
- `enrollments_id_group_id_key`: `UNIQUE (id, group_id)`
- `enrollments_pkey`: `PRIMARY KEY (id)`
- `enrollments_status_check`: `CHECK ((status = ANY (ARRAY['pending'::text, 'active'::text, 'suspended'::text, 'completed'::text, 'withdrawn'::text, 'cancelled'::text])))`
- `enrollments_student_id_fkey`: `FOREIGN KEY (student_id) REFERENCES academic.students(id)`
- `enrollments_student_id_group_id_key`: `UNIQUE (student_id, group_id)`

Индексы:

- `CREATE INDEX enrollments_group_status_idx ON academic.enrollments USING btree (group_id, status)`
- `CREATE UNIQUE INDEX enrollments_id_group_id_key ON academic.enrollments USING btree (id, group_id)`
- `CREATE UNIQUE INDEX enrollments_pkey ON academic.enrollments USING btree (id)`
- `CREATE UNIQUE INDEX enrollments_student_id_group_id_key ON academic.enrollments USING btree (student_id, group_id)`

## `academic.groups`

RLS: enabled; FORCE: false; policies: 0; owner локального второго прогона: `lms_audit_owner`.

| Поле | Тип | Nullable | Default / generated |
|---|---|---|---|
| `id` | uuid | NO | `gen_random_uuid()` |
| `program_id` | uuid | NO | — |
| `branch_id` | uuid | YES | — |
| `code` | text | NO | — |
| `name` | text | NO | — |
| `start_date` | date | NO | — |
| `end_date` | date | YES | — |
| `capacity` | int4 | YES | — |
| `learning_mode` | text | NO | — |
| `status` | text | NO | `'planned'::text` |

Ограничения:

- `groups_branch_id_fkey`: `FOREIGN KEY (branch_id) REFERENCES academic.branches(id)`
- `groups_capacity_check`: `CHECK ((capacity > 0))`
- `groups_check`: `CHECK ((end_date >= start_date))`
- `groups_code_key`: `UNIQUE (code)`
- `groups_learning_mode_check`: `CHECK ((learning_mode = ANY (ARRAY['classroom'::text, 'online'::text, 'self_paced'::text, 'blended'::text])))`
- `groups_pkey`: `PRIMARY KEY (id)`
- `groups_program_id_fkey`: `FOREIGN KEY (program_id) REFERENCES academic.programs(id)`
- `groups_status_check`: `CHECK ((status = ANY (ARRAY['planned'::text, 'recruiting'::text, 'active'::text, 'completed'::text, 'cancelled'::text, 'archived'::text])))`

Индексы:

- `CREATE UNIQUE INDEX groups_code_key ON academic.groups USING btree (code)`
- `CREATE UNIQUE INDEX groups_pkey ON academic.groups USING btree (id)`

## `academic.organizations`

RLS: enabled; FORCE: false; policies: 0; owner локального второго прогона: `lms_audit_owner`.

| Поле | Тип | Nullable | Default / generated |
|---|---|---|---|
| `id` | uuid | NO | `gen_random_uuid()` |
| `singleton` | bool | NO | `true` |
| `name` | text | NO | — |
| `timezone` | text | NO | `'UTC'::text` |
| `default_locale` | text | NO | `'ru'::text` |

Ограничения:

- `organizations_pkey`: `PRIMARY KEY (id)`
- `organizations_singleton_check`: `CHECK (singleton)`
- `organizations_singleton_key`: `UNIQUE (singleton)`

Индексы:

- `CREATE UNIQUE INDEX organizations_pkey ON academic.organizations USING btree (id)`
- `CREATE UNIQUE INDEX organizations_singleton_key ON academic.organizations USING btree (singleton)`

## `academic.program_courses`

RLS: enabled; FORCE: false; policies: 0; owner локального второго прогона: `lms_audit_owner`.

| Поле | Тип | Nullable | Default / generated |
|---|---|---|---|
| `program_id` | uuid | NO | — |
| `course_id` | uuid | NO | — |
| `position` | int4 | NO | — |
| `is_required` | bool | NO | `true` |

Ограничения:

- `program_courses_course_id_fkey`: `FOREIGN KEY (course_id) REFERENCES content.courses(id)`
- `program_courses_pkey`: `PRIMARY KEY (program_id, course_id)`
- `program_courses_position_check`: `CHECK (("position" >= 0))`
- `program_courses_program_id_fkey`: `FOREIGN KEY (program_id) REFERENCES academic.programs(id)`
- `program_courses_program_id_position_key`: `UNIQUE (program_id, "position")`

Индексы:

- `CREATE UNIQUE INDEX program_courses_pkey ON academic.program_courses USING btree (program_id, course_id)`
- `CREATE UNIQUE INDEX program_courses_program_id_position_key ON academic.program_courses USING btree (program_id, "position")`

## `academic.programs`

RLS: enabled; FORCE: false; policies: 0; owner локального второго прогона: `lms_audit_owner`.

| Поле | Тип | Nullable | Default / generated |
|---|---|---|---|
| `id` | uuid | NO | `gen_random_uuid()` |
| `code` | text | NO | — |
| `title` | text | NO | — |
| `description` | text | YES | — |
| `status` | text | NO | `'draft'::text` |

Ограничения:

- `programs_code_key`: `UNIQUE (code)`
- `programs_pkey`: `PRIMARY KEY (id)`
- `programs_status_check`: `CHECK ((status = ANY (ARRAY['draft'::text, 'active'::text, 'archived'::text])))`

Индексы:

- `CREATE UNIQUE INDEX programs_code_key ON academic.programs USING btree (code)`
- `CREATE UNIQUE INDEX programs_pkey ON academic.programs USING btree (id)`

## `academic.students`

RLS: enabled; FORCE: false; policies: 0; owner локального второго прогона: `lms_audit_owner`.

| Поле | Тип | Nullable | Default / generated |
|---|---|---|---|
| `id` | uuid | NO | `gen_random_uuid()` |
| `profile_id` | uuid | YES | — |
| `student_number` | text | NO | — |
| `first_name` | text | NO | — |
| `last_name` | text | NO | — |
| `contact_email` | text | YES | — |
| `contact_phone` | text | YES | — |
| `status` | text | NO | `'active'::text` |
| `created_at` | timestamptz | NO | `now()` |

Ограничения:

- `students_pkey`: `PRIMARY KEY (id)`
- `students_profile_id_fkey`: `FOREIGN KEY (profile_id) REFERENCES identity.profiles(id)`
- `students_profile_id_key`: `UNIQUE (profile_id)`
- `students_status_check`: `CHECK ((status = ANY (ARRAY['active'::text, 'inactive'::text, 'archived'::text])))`
- `students_student_number_key`: `UNIQUE (student_number)`

Индексы:

- `CREATE UNIQUE INDEX students_pkey ON academic.students USING btree (id)`
- `CREATE UNIQUE INDEX students_profile_id_key ON academic.students USING btree (profile_id)`
- `CREATE UNIQUE INDEX students_student_number_key ON academic.students USING btree (student_number)`

## `academic.teachers`

RLS: enabled; FORCE: false; policies: 0; owner локального второго прогона: `lms_audit_owner`.

| Поле | Тип | Nullable | Default / generated |
|---|---|---|---|
| `id` | uuid | NO | `gen_random_uuid()` |
| `profile_id` | uuid | NO | — |
| `employee_number` | text | NO | — |
| `specialization` | text | YES | — |
| `status` | text | NO | `'active'::text` |

Ограничения:

- `teachers_employee_number_key`: `UNIQUE (employee_number)`
- `teachers_pkey`: `PRIMARY KEY (id)`
- `teachers_profile_id_fkey`: `FOREIGN KEY (profile_id) REFERENCES identity.profiles(id)`
- `teachers_profile_id_key`: `UNIQUE (profile_id)`
- `teachers_status_check`: `CHECK ((status = ANY (ARRAY['active'::text, 'inactive'::text, 'archived'::text])))`

Индексы:

- `CREATE UNIQUE INDEX teachers_employee_number_key ON academic.teachers USING btree (employee_number)`
- `CREATE UNIQUE INDEX teachers_pkey ON academic.teachers USING btree (id)`
- `CREATE UNIQUE INDEX teachers_profile_id_key ON academic.teachers USING btree (profile_id)`

## `content.course_versions`

RLS: enabled; FORCE: false; policies: 0; owner локального второго прогона: `lms_audit_owner`.

| Поле | Тип | Nullable | Default / generated |
|---|---|---|---|
| `id` | uuid | NO | `gen_random_uuid()` |
| `course_id` | uuid | NO | — |
| `version_number` | int4 | NO | — |
| `title` | text | NO | — |
| `description` | text | YES | — |
| `status` | text | NO | `'draft'::text` |
| `created_by` | uuid | NO | — |
| `published_at` | timestamptz | YES | — |
| `published_by` | uuid | YES | — |

Ограничения:

- `course_versions_check`: `CHECK (((status = 'published'::text) = ((published_at IS NOT NULL) AND (published_by IS NOT NULL))))`
- `course_versions_course_id_fkey`: `FOREIGN KEY (course_id) REFERENCES content.courses(id)`
- `course_versions_course_id_version_number_key`: `UNIQUE (course_id, version_number)`
- `course_versions_created_by_fkey`: `FOREIGN KEY (created_by) REFERENCES identity.profiles(id)`
- `course_versions_pkey`: `PRIMARY KEY (id)`
- `course_versions_published_by_fkey`: `FOREIGN KEY (published_by) REFERENCES identity.profiles(id)`
- `course_versions_status_check`: `CHECK ((status = ANY (ARRAY['draft'::text, 'published'::text])))`
- `course_versions_version_number_check`: `CHECK ((version_number > 0))`

Индексы:

- `CREATE UNIQUE INDEX course_versions_course_id_version_number_key ON content.course_versions USING btree (course_id, version_number)`
- `CREATE UNIQUE INDEX course_versions_pkey ON content.course_versions USING btree (id)`

Триггеры:

- `CREATE TRIGGER course_version_guard BEFORE INSERT OR DELETE OR UPDATE ON content.course_versions FOR EACH ROW EXECUTE FUNCTION private.guard_version()`

## `content.courses`

RLS: enabled; FORCE: false; policies: 0; owner локального второго прогона: `lms_audit_owner`.

| Поле | Тип | Nullable | Default / generated |
|---|---|---|---|
| `id` | uuid | NO | `gen_random_uuid()` |
| `code` | text | NO | — |
| `title` | text | NO | — |
| `description` | text | YES | — |
| `created_by` | uuid | NO | — |
| `archived_at` | timestamptz | YES | — |

Ограничения:

- `courses_code_key`: `UNIQUE (code)`
- `courses_created_by_fkey`: `FOREIGN KEY (created_by) REFERENCES identity.profiles(id)`
- `courses_pkey`: `PRIMARY KEY (id)`

Индексы:

- `CREATE UNIQUE INDEX courses_code_key ON content.courses USING btree (code)`
- `CREATE UNIQUE INDEX courses_pkey ON content.courses USING btree (id)`

## `content.lesson_blocks`

RLS: enabled; FORCE: false; policies: 0; owner локального второго прогона: `lms_audit_owner`.

| Поле | Тип | Nullable | Default / generated |
|---|---|---|---|
| `id` | uuid | NO | `gen_random_uuid()` |
| `lesson_version_id` | uuid | NO | — |
| `block_type` | text | NO | — |
| `content` | jsonb | NO | — |
| `position` | int4 | NO | — |
| `is_required` | bool | NO | `true` |

Ограничения:

- `lesson_blocks_block_type_check`: `CHECK ((block_type = ANY (ARRAY['rich_text'::text, 'image'::text, 'video'::text, 'audio'::text, 'document'::text, 'presentation'::text, 'link'::text, 'callout'::text, 'code'::text, 'assessment'::text, 'table'::text, 'divider'::text])))`
- `lesson_blocks_content_check`: `CHECK ((jsonb_typeof(content) = 'object'::text))`
- `lesson_blocks_lesson_version_id_fkey`: `FOREIGN KEY (lesson_version_id) REFERENCES content.lesson_versions(id)`
- `lesson_blocks_lesson_version_id_position_key`: `UNIQUE (lesson_version_id, "position")`
- `lesson_blocks_pkey`: `PRIMARY KEY (id)`
- `lesson_blocks_position_check`: `CHECK (("position" >= 0))`

Индексы:

- `CREATE UNIQUE INDEX lesson_blocks_lesson_version_id_position_key ON content.lesson_blocks USING btree (lesson_version_id, "position")`
- `CREATE UNIQUE INDEX lesson_blocks_pkey ON content.lesson_blocks USING btree (id)`

Триггеры:

- `CREATE TRIGGER blocks_guard BEFORE INSERT OR DELETE OR UPDATE ON content.lesson_blocks FOR EACH ROW EXECUTE FUNCTION private.guard_content_child()`

## `content.lesson_versions`

RLS: enabled; FORCE: false; policies: 0; owner локального второго прогона: `lms_audit_owner`.

| Поле | Тип | Nullable | Default / generated |
|---|---|---|---|
| `id` | uuid | NO | `gen_random_uuid()` |
| `lesson_id` | uuid | NO | — |
| `version_number` | int4 | NO | — |
| `title` | text | NO | — |
| `summary` | text | YES | — |
| `status` | text | NO | `'draft'::text` |
| `created_by` | uuid | NO | — |
| `published_at` | timestamptz | YES | — |
| `published_by` | uuid | YES | — |

Ограничения:

- `lesson_versions_check`: `CHECK (((status = 'published'::text) = ((published_at IS NOT NULL) AND (published_by IS NOT NULL))))`
- `lesson_versions_created_by_fkey`: `FOREIGN KEY (created_by) REFERENCES identity.profiles(id)`
- `lesson_versions_lesson_id_fkey`: `FOREIGN KEY (lesson_id) REFERENCES content.lessons(id)`
- `lesson_versions_lesson_id_version_number_key`: `UNIQUE (lesson_id, version_number)`
- `lesson_versions_pkey`: `PRIMARY KEY (id)`
- `lesson_versions_published_by_fkey`: `FOREIGN KEY (published_by) REFERENCES identity.profiles(id)`
- `lesson_versions_status_check`: `CHECK ((status = ANY (ARRAY['draft'::text, 'published'::text])))`
- `lesson_versions_version_number_check`: `CHECK ((version_number > 0))`

Индексы:

- `CREATE UNIQUE INDEX lesson_versions_lesson_id_version_number_key ON content.lesson_versions USING btree (lesson_id, version_number)`
- `CREATE UNIQUE INDEX lesson_versions_pkey ON content.lesson_versions USING btree (id)`

Триггеры:

- `CREATE TRIGGER lesson_version_guard BEFORE INSERT OR DELETE OR UPDATE ON content.lesson_versions FOR EACH ROW EXECUTE FUNCTION private.guard_version()`

## `content.lessons`

RLS: enabled; FORCE: false; policies: 0; owner локального второго прогона: `lms_audit_owner`.

| Поле | Тип | Nullable | Default / generated |
|---|---|---|---|
| `id` | uuid | NO | `gen_random_uuid()` |
| `code` | text | NO | — |
| `title` | text | NO | — |
| `created_by` | uuid | NO | — |
| `archived_at` | timestamptz | YES | — |

Ограничения:

- `lessons_code_key`: `UNIQUE (code)`
- `lessons_created_by_fkey`: `FOREIGN KEY (created_by) REFERENCES identity.profiles(id)`
- `lessons_pkey`: `PRIMARY KEY (id)`

Индексы:

- `CREATE UNIQUE INDEX lessons_code_key ON content.lessons USING btree (code)`
- `CREATE UNIQUE INDEX lessons_pkey ON content.lessons USING btree (id)`

## `content.module_lessons`

RLS: enabled; FORCE: false; policies: 0; owner локального второго прогона: `lms_audit_owner`.

| Поле | Тип | Nullable | Default / generated |
|---|---|---|---|
| `id` | uuid | NO | `gen_random_uuid()` |
| `module_id` | uuid | NO | — |
| `course_version_id` | uuid | NO | — |
| `lesson_version_id` | uuid | NO | — |
| `position` | int4 | NO | — |
| `is_required` | bool | NO | `true` |

Ограничения:

- `module_lessons_id_course_version_id_key`: `UNIQUE (id, course_version_id)`
- `module_lessons_lesson_version_id_fkey`: `FOREIGN KEY (lesson_version_id) REFERENCES content.lesson_versions(id)`
- `module_lessons_module_id_course_version_id_fkey`: `FOREIGN KEY (module_id, course_version_id) REFERENCES content.modules(id, course_version_id)`
- `module_lessons_module_id_position_key`: `UNIQUE (module_id, "position")`
- `module_lessons_pkey`: `PRIMARY KEY (id)`
- `module_lessons_position_check`: `CHECK (("position" >= 0))`

Индексы:

- `CREATE UNIQUE INDEX module_lessons_id_course_version_id_key ON content.module_lessons USING btree (id, course_version_id)`
- `CREATE UNIQUE INDEX module_lessons_module_id_position_key ON content.module_lessons USING btree (module_id, "position")`
- `CREATE UNIQUE INDEX module_lessons_pkey ON content.module_lessons USING btree (id)`

Триггеры:

- `CREATE TRIGGER module_lessons_guard BEFORE INSERT OR DELETE OR UPDATE ON content.module_lessons FOR EACH ROW EXECUTE FUNCTION private.guard_content_child()`

## `content.modules`

RLS: enabled; FORCE: false; policies: 0; owner локального второго прогона: `lms_audit_owner`.

| Поле | Тип | Nullable | Default / generated |
|---|---|---|---|
| `id` | uuid | NO | `gen_random_uuid()` |
| `course_version_id` | uuid | NO | — |
| `title` | text | NO | — |
| `position` | int4 | NO | — |
| `is_required` | bool | NO | `true` |

Ограничения:

- `modules_course_version_id_fkey`: `FOREIGN KEY (course_version_id) REFERENCES content.course_versions(id)`
- `modules_course_version_id_position_key`: `UNIQUE (course_version_id, "position")`
- `modules_id_course_version_id_key`: `UNIQUE (id, course_version_id)`
- `modules_pkey`: `PRIMARY KEY (id)`
- `modules_position_check`: `CHECK (("position" >= 0))`

Индексы:

- `CREATE UNIQUE INDEX modules_course_version_id_position_key ON content.modules USING btree (course_version_id, "position")`
- `CREATE UNIQUE INDEX modules_id_course_version_id_key ON content.modules USING btree (id, course_version_id)`
- `CREATE UNIQUE INDEX modules_pkey ON content.modules USING btree (id)`

Триггеры:

- `CREATE TRIGGER modules_guard BEFORE INSERT OR DELETE OR UPDATE ON content.modules FOR EACH ROW EXECUTE FUNCTION private.guard_content_child()`

## `delivery.course_runs`

RLS: enabled; FORCE: false; policies: 0; owner локального второго прогона: `lms_audit_owner`.

| Поле | Тип | Nullable | Default / generated |
|---|---|---|---|
| `id` | uuid | NO | `gen_random_uuid()` |
| `group_id` | uuid | NO | — |
| `course_version_id` | uuid | NO | — |
| `title` | text | NO | — |
| `position` | int4 | NO | — |
| `status` | text | NO | `'planned'::text` |
| `access_mode` | text | NO | `'open'::text` |
| `start_at` | timestamptz | YES | — |
| `end_at` | timestamptz | YES | — |

Ограничения:

- `course_runs_access_mode_check`: `CHECK ((access_mode = ANY (ARRAY['open'::text, 'sequential'::text, 'scheduled'::text])))`
- `course_runs_check`: `CHECK ((end_at >= start_at))`
- `course_runs_course_version_id_fkey`: `FOREIGN KEY (course_version_id) REFERENCES content.course_versions(id)`
- `course_runs_group_id_fkey`: `FOREIGN KEY (group_id) REFERENCES academic.groups(id)`
- `course_runs_group_id_position_key`: `UNIQUE (group_id, "position")`
- `course_runs_id_course_version_id_key`: `UNIQUE (id, course_version_id)`
- `course_runs_id_group_id_key`: `UNIQUE (id, group_id)`
- `course_runs_pkey`: `PRIMARY KEY (id)`
- `course_runs_position_check`: `CHECK (("position" >= 0))`
- `course_runs_status_check`: `CHECK ((status = ANY (ARRAY['planned'::text, 'active'::text, 'completed'::text, 'cancelled'::text])))`

Индексы:

- `CREATE UNIQUE INDEX course_runs_group_id_position_key ON delivery.course_runs USING btree (group_id, "position")`
- `CREATE UNIQUE INDEX course_runs_id_course_version_id_key ON delivery.course_runs USING btree (id, course_version_id)`
- `CREATE UNIQUE INDEX course_runs_id_group_id_key ON delivery.course_runs USING btree (id, group_id)`
- `CREATE UNIQUE INDEX course_runs_pkey ON delivery.course_runs USING btree (id)`

Триггеры:

- `CREATE TRIGGER run_guard BEFORE INSERT OR UPDATE ON delivery.course_runs FOR EACH ROW EXECUTE FUNCTION private.guard_run()`

## `delivery.enrollment_courses`

RLS: enabled; FORCE: false; policies: 0; owner локального второго прогона: `lms_audit_owner`.

| Поле | Тип | Nullable | Default / generated |
|---|---|---|---|
| `id` | uuid | NO | `gen_random_uuid()` |
| `enrollment_id` | uuid | NO | — |
| `course_run_id` | uuid | NO | — |
| `group_id` | uuid | NO | — |
| `status` | text | NO | `'pending'::text` |
| `access_from` | timestamptz | YES | — |
| `access_until` | timestamptz | YES | — |
| `started_at` | timestamptz | YES | — |
| `completed_at` | timestamptz | YES | — |

Ограничения:

- `enrollment_courses_check`: `CHECK ((access_until >= access_from))`
- `enrollment_courses_check1`: `CHECK (((status <> 'completed'::text) OR (completed_at IS NOT NULL)))`
- `enrollment_courses_course_run_id_group_id_fkey`: `FOREIGN KEY (course_run_id, group_id) REFERENCES delivery.course_runs(id, group_id)`
- `enrollment_courses_enrollment_id_course_run_id_key`: `UNIQUE (enrollment_id, course_run_id)`
- `enrollment_courses_enrollment_id_group_id_fkey`: `FOREIGN KEY (enrollment_id, group_id) REFERENCES academic.enrollments(id, group_id)`
- `enrollment_courses_id_course_run_id_key`: `UNIQUE (id, course_run_id)`
- `enrollment_courses_pkey`: `PRIMARY KEY (id)`
- `enrollment_courses_status_check`: `CHECK ((status = ANY (ARRAY['pending'::text, 'active'::text, 'suspended'::text, 'completed'::text, 'withdrawn'::text])))`

Индексы:

- `CREATE UNIQUE INDEX enrollment_courses_enrollment_id_course_run_id_key ON delivery.enrollment_courses USING btree (enrollment_id, course_run_id)`
- `CREATE UNIQUE INDEX enrollment_courses_id_course_run_id_key ON delivery.enrollment_courses USING btree (id, course_run_id)`
- `CREATE UNIQUE INDEX enrollment_courses_pkey ON delivery.enrollment_courses USING btree (id)`
- `CREATE INDEX enrollment_courses_run_idx ON delivery.enrollment_courses USING btree (course_run_id, status)`

## `delivery.run_modules`

RLS: enabled; FORCE: false; policies: 0; owner локального второго прогона: `lms_audit_owner`.

| Поле | Тип | Nullable | Default / generated |
|---|---|---|---|
| `id` | uuid | NO | `gen_random_uuid()` |
| `course_run_id` | uuid | NO | — |
| `course_version_id` | uuid | NO | — |
| `module_id` | uuid | NO | — |
| `available_from` | timestamptz | YES | — |
| `available_until` | timestamptz | YES | — |
| `is_visible` | bool | NO | `true` |

Ограничения:

- `run_modules_check`: `CHECK ((available_until >= available_from))`
- `run_modules_course_run_id_course_version_id_fkey`: `FOREIGN KEY (course_run_id, course_version_id) REFERENCES delivery.course_runs(id, course_version_id)`
- `run_modules_course_run_id_module_id_key`: `UNIQUE (course_run_id, module_id)`
- `run_modules_module_id_course_version_id_fkey`: `FOREIGN KEY (module_id, course_version_id) REFERENCES content.modules(id, course_version_id)`
- `run_modules_pkey`: `PRIMARY KEY (id)`

Индексы:

- `CREATE UNIQUE INDEX run_modules_course_run_id_module_id_key ON delivery.run_modules USING btree (course_run_id, module_id)`
- `CREATE UNIQUE INDEX run_modules_pkey ON delivery.run_modules USING btree (id)`

## `identity.course_roles`

RLS: enabled; FORCE: false; policies: 0; owner локального второго прогона: `lms_audit_owner`.

| Поле | Тип | Nullable | Default / generated |
|---|---|---|---|
| `user_id` | uuid | NO | — |
| `role_code` | text | NO | — |
| `scope` | text | YES | `'course'::text` |
| `course_id` | uuid | NO | — |
| `assigned_by` | uuid | YES | — |
| `expires_at` | timestamptz | YES | — |

Ограничения:

- `course_roles_assigned_by_fkey`: `FOREIGN KEY (assigned_by) REFERENCES identity.profiles(id)`
- `course_roles_course_id_fkey`: `FOREIGN KEY (course_id) REFERENCES content.courses(id)`
- `course_roles_pkey`: `PRIMARY KEY (user_id, role_code, course_id)`
- `course_roles_role_code_scope_fkey`: `FOREIGN KEY (role_code, scope) REFERENCES identity.roles(code, scope)`
- `course_roles_user_id_fkey`: `FOREIGN KEY (user_id) REFERENCES identity.profiles(id)`

Индексы:

- `CREATE UNIQUE INDEX course_roles_pkey ON identity.course_roles USING btree (user_id, role_code, course_id)`

## `identity.global_roles`

RLS: enabled; FORCE: false; policies: 0; owner локального второго прогона: `lms_audit_owner`.

| Поле | Тип | Nullable | Default / generated |
|---|---|---|---|
| `user_id` | uuid | NO | — |
| `role_code` | text | NO | — |
| `scope` | text | YES | `'global'::text` |
| `assigned_by` | uuid | YES | — |
| `assigned_at` | timestamptz | NO | `now()` |
| `expires_at` | timestamptz | YES | — |

Ограничения:

- `global_roles_assigned_by_fkey`: `FOREIGN KEY (assigned_by) REFERENCES identity.profiles(id)`
- `global_roles_pkey`: `PRIMARY KEY (user_id, role_code)`
- `global_roles_role_code_scope_fkey`: `FOREIGN KEY (role_code, scope) REFERENCES identity.roles(code, scope)`
- `global_roles_user_id_fkey`: `FOREIGN KEY (user_id) REFERENCES identity.profiles(id)`

Индексы:

- `CREATE UNIQUE INDEX global_roles_pkey ON identity.global_roles USING btree (user_id, role_code)`

## `identity.group_roles`

RLS: enabled; FORCE: false; policies: 0; owner локального второго прогона: `lms_audit_owner`.

| Поле | Тип | Nullable | Default / generated |
|---|---|---|---|
| `user_id` | uuid | NO | — |
| `role_code` | text | NO | — |
| `scope` | text | YES | `'group'::text` |
| `group_id` | uuid | NO | — |
| `assigned_by` | uuid | YES | — |
| `expires_at` | timestamptz | YES | — |

Ограничения:

- `group_roles_assigned_by_fkey`: `FOREIGN KEY (assigned_by) REFERENCES identity.profiles(id)`
- `group_roles_group_id_fkey`: `FOREIGN KEY (group_id) REFERENCES academic.groups(id)`
- `group_roles_pkey`: `PRIMARY KEY (user_id, role_code, group_id)`
- `group_roles_role_code_scope_fkey`: `FOREIGN KEY (role_code, scope) REFERENCES identity.roles(code, scope)`
- `group_roles_user_id_fkey`: `FOREIGN KEY (user_id) REFERENCES identity.profiles(id)`

Индексы:

- `CREATE UNIQUE INDEX group_roles_pkey ON identity.group_roles USING btree (user_id, role_code, group_id)`

## `identity.permissions`

RLS: enabled; FORCE: false; policies: 0; owner локального второго прогона: `lms_audit_owner`.

| Поле | Тип | Nullable | Default / generated |
|---|---|---|---|
| `code` | text | NO | — |
| `description` | text | NO | — |

Ограничения:

- `permissions_pkey`: `PRIMARY KEY (code)`

Индексы:

- `CREATE UNIQUE INDEX permissions_pkey ON identity.permissions USING btree (code)`

## `identity.profiles`

RLS: enabled; FORCE: false; policies: 0; owner локального второго прогона: `lms_audit_owner`.

| Поле | Тип | Nullable | Default / generated |
|---|---|---|---|
| `id` | uuid | NO | — |
| `first_name` | text | NO | — |
| `last_name` | text | NO | — |
| `locale` | text | NO | `'ru'::text` |
| `timezone` | text | NO | `'UTC'::text` |
| `status` | text | NO | `'invited'::text` |
| `created_at` | timestamptz | NO | `now()` |
| `updated_at` | timestamptz | NO | `now()` |

Ограничения:

- `profiles_id_fkey`: `FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE RESTRICT`
- `profiles_pkey`: `PRIMARY KEY (id)`
- `profiles_status_check`: `CHECK ((status = ANY (ARRAY['invited'::text, 'active'::text, 'suspended'::text, 'archived'::text])))`

Индексы:

- `CREATE UNIQUE INDEX profiles_pkey ON identity.profiles USING btree (id)`

Триггеры:

- `CREATE TRIGGER profiles_touch BEFORE UPDATE ON identity.profiles FOR EACH ROW EXECUTE FUNCTION private.touch()`

## `identity.role_permissions`

RLS: enabled; FORCE: false; policies: 0; owner локального второго прогона: `lms_audit_owner`.

| Поле | Тип | Nullable | Default / generated |
|---|---|---|---|
| `role_code` | text | NO | — |
| `permission_code` | text | NO | — |

Ограничения:

- `role_permissions_permission_code_fkey`: `FOREIGN KEY (permission_code) REFERENCES identity.permissions(code) ON DELETE RESTRICT`
- `role_permissions_pkey`: `PRIMARY KEY (role_code, permission_code)`
- `role_permissions_role_code_fkey`: `FOREIGN KEY (role_code) REFERENCES identity.roles(code) ON DELETE RESTRICT`

Индексы:

- `CREATE UNIQUE INDEX role_permissions_pkey ON identity.role_permissions USING btree (role_code, permission_code)`

## `identity.roles`

RLS: enabled; FORCE: false; policies: 0; owner локального второго прогона: `lms_audit_owner`.

| Поле | Тип | Nullable | Default / generated |
|---|---|---|---|
| `code` | text | NO | — |
| `name` | text | NO | — |
| `scope` | text | NO | — |

Ограничения:

- `roles_code_scope_key`: `UNIQUE (code, scope)`
- `roles_pkey`: `PRIMARY KEY (code)`
- `roles_scope_check`: `CHECK ((scope = ANY (ARRAY['global'::text, 'group'::text, 'course'::text])))`

Индексы:

- `CREATE UNIQUE INDEX roles_code_scope_key ON identity.roles USING btree (code, scope)`
- `CREATE UNIQUE INDEX roles_pkey ON identity.roles USING btree (code)`

## `identity.user_preferences`

RLS: enabled; FORCE: false; policies: 0; owner локального второго прогона: `lms_audit_owner`.

| Поле | Тип | Nullable | Default / generated |
|---|---|---|---|
| `user_id` | uuid | NO | — |
| `theme` | text | NO | `'system'::text` |
| `notifications` | jsonb | NO | `'{}'::jsonb` |

Ограничения:

- `user_preferences_notifications_check`: `CHECK ((jsonb_typeof(notifications) = 'object'::text))`
- `user_preferences_pkey`: `PRIMARY KEY (user_id)`
- `user_preferences_theme_check`: `CHECK ((theme = ANY (ARRAY['light'::text, 'dark'::text, 'system'::text])))`
- `user_preferences_user_id_fkey`: `FOREIGN KEY (user_id) REFERENCES identity.profiles(id)`

Индексы:

- `CREATE UNIQUE INDEX user_preferences_pkey ON identity.user_preferences USING btree (user_id)`

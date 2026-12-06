# Исторический v0.9 черновик — не использовать как текущую target-схему

Полный S12 теперь получен. Для новых37 доменных таблиц использовать MASTER_SCHEMA_RECONCILIATION и ASSESSMENT_GRADING_CONTRACTS. Упрощённые submissions/grade_revisions и system.outbox ниже **superseded**; текст сохранён только для lineage.

# Исторические P-предложения v0.9 для целевой модели

Сохранено для прослеживаемости. **Не актуальная спецификация существующих таблиц.** Поля существующих сущностей берутся из DATA_DICTIONARY.md и изменений, отдельно перечисленных в BASELINE_TARGET_CONTRACT.md. Не создавать дубль roles с UUID или retired/file status из этого текста. Новые домены остаются черновиками до полного Master Schema.

# Словарь данных: целевая модель

Версия комплекта: 0.9 · 2026-12-05 · Статус: проект для ревизии.

**Целевой P-словарь, не извлечённая фактическая схема legacy SQL.** Поля могут отличаться от оригинала; сверка обязательна на B01. Порядок таблиц не является порядком SQL migrations. Архитектурная версия — v0.9-target.

`?` = nullable, иначе NOT NULL; uuid идентификаторы; FK ссылаются на id указанной сущности, если не указан composite. `enum(...)` описывает допустимые значения, не требует PostgreSQL ENUM (CHECK или lookup выбираются при миграции). Все будущие mutable записи имеют timestamps/revision, если этого требует команда. Значения по умолчанию и ON DELETE не считаются определёнными SQL.

Классы данных: identity/academic — персональные; grades/submissions/progress — учебные персональные; auth_events IP/UA — security personal; content — внутренний; outbox/audit — минимизированные служебные. Доступ и retention в security spec.

## `identity.profiles`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK FK auth.users |
| `display_name` | text |
| `status` | enum(invited,active,suspended) |
| `locale` | text |
| `timezone` | text |
| `revision` | int |
| `created_at` | timestamptz |
| `updated_at` | timestamptz |

## `identity.roles`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `code` | text UNIQUE |
| `title` | text |
| `is_privileged` | boolean |

## `identity.permissions`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `code` | text UNIQUE |
| `description` | text |

## `identity.role_permissions`

| Поле / ограничение | Тип / смысл |
|---|---|
| `role_id` | uuid FK roles |
| `permission_id` | uuid FK permissions |
| `PK(role_id,permission_id)` | Ограничение |

## `identity.global_roles`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `profile_id` | uuid FK profiles |
| `role_id` | uuid FK roles |
| `expires_at` | timestamptz? |
| `granted_by` | uuid FK profiles |
| `UNIQUE(profile_id,role_id)` | Ограничение |

## `identity.group_roles`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `profile_id` | uuid FK profiles |
| `role_id` | uuid FK roles |
| `group_id` | uuid FK academic.groups |
| `expires_at` | timestamptz? |
| `UNIQUE(profile_id,role_id,group_id)` | Ограничение |

## `identity.course_roles`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `profile_id` | uuid FK profiles |
| `role_id` | uuid FK roles |
| `course_id` | uuid FK content.courses |
| `expires_at` | timestamptz? |
| `UNIQUE(profile_id,role_id,course_id)` | Ограничение |

## `identity.user_preferences`

| Поле / ограничение | Тип / смысл |
|---|---|
| `profile_id` | uuid PK FK profiles |
| `settings` | jsonb (allowlisted UI settings only) |
| `updated_at` | timestamptz |

## `identity.invitations`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `student_id` | uuid? FK students |
| `email` | text |
| `state` | enum(pending,sent,accepted,expired,revoked,failed) |
| `provider_user_id` | uuid? |
| `expires_at` | timestamptz |
| `invited_by` | uuid FK profiles |
| `request_id` | uuid |
| `created_at` | timestamptz |

## `academic.organizations`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `singleton_key` | int UNIQUE CHECK=1 |
| `name` | text |
| `timezone` | text |
| `default_locale` | text |

## `academic.branches`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `organization_id` | uuid FK organizations |
| `code` | text UNIQUE |
| `name` | text |
| `timezone` | text |
| `is_active` | boolean |

## `academic.students`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `profile_id` | uuid? UNIQUE FK profiles |
| `student_number` | text UNIQUE |
| `first_name` | text |
| `last_name` | text |
| `contact_email` | text? |
| `status` | enum(active,archived) |
| `external_id` | text? UNIQUE |
| `registration_date` | date |
| `revision` | int |

## `academic.teachers`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `profile_id` | uuid UNIQUE FK profiles |
| `employee_number` | text UNIQUE |
| `status` | enum(active,archived) |
| `specialization` | text? |

## `academic.programs`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `code` | text UNIQUE |
| `title` | text |
| `status` | enum(draft,active,archived) |
| `duration_hours` | numeric(8,2)? |
| `created_by` | uuid FK profiles |

## `academic.program_courses`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `program_id` | uuid FK programs |
| `course_id` | uuid FK courses |
| `position` | int |
| `is_required` | boolean |
| `UNIQUE(program_id,course_id)` | Ограничение |
| `UNIQUE(program_id,position)` | Ограничение |

## `academic.groups`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `program_id` | uuid FK programs |
| `branch_id` | uuid? FK branches |
| `code` | text UNIQUE |
| `name` | text |
| `capacity` | int? |
| `learning_mode` | enum(classroom,online,self_paced,blended) |
| `status` | enum(planned,recruiting,active,completed,cancelled,archived) |
| `start_date` | date |
| `end_date` | date? |
| `revision` | int |

## `academic.enrollments`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `student_id` | uuid FK students |
| `group_id` | uuid FK groups |
| `status` | enum(enrolled,active,completed,withdrawn,cancelled) |
| `enrolled_at` | timestamptz |
| `enrolled_by` | uuid FK profiles |
| `completed_at` | timestamptz? |
| `withdrawn_at` | timestamptz? |
| `status_reason` | text? |
| `revision` | int |
| `UNIQUE(student_id,group_id)` | Ограничение |
| `UNIQUE(id,group_id)` | Ограничение |

## `content.courses`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `code` | text UNIQUE |
| `title` | text |
| `description` | text? |
| `status` | enum(draft,active,archived) |
| `created_by` | uuid FK profiles |

## `content.course_versions`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `course_id` | uuid FK courses |
| `version_number` | int |
| `title` | text |
| `status` | enum(draft,published,retired) |
| `published_at` | timestamptz? |
| `published_by` | uuid? FK profiles |
| `revision` | int |
| `UNIQUE(course_id,version_number)` | Ограничение |

## `content.modules`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `course_version_id` | uuid FK course_versions |
| `title` | text |
| `position` | int |
| `is_required` | boolean |
| `UNIQUE(course_version_id,position)` | Ограничение |
| `UNIQUE(id,course_version_id)` | Ограничение |

## `content.lessons`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `code` | text UNIQUE |
| `title` | text |
| `created_by` | uuid FK profiles |
| `archived_at` | timestamptz? |

## `content.lesson_versions`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `lesson_id` | uuid FK lessons |
| `version_number` | int |
| `title` | text |
| `status` | enum(draft,published,retired) |
| `published_at` | timestamptz? |
| `UNIQUE(lesson_id,version_number)` | Ограничение |

## `content.module_lessons`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `module_id` | uuid FK modules |
| `lesson_version_id` | uuid FK lesson_versions |
| `position` | int |
| `is_required` | boolean |
| `UNIQUE(module_id,position)` | Ограничение |

## `content.lesson_blocks`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `lesson_version_id` | uuid FK lesson_versions |
| `block_type` | enum(text,link,file) |
| `content` | jsonb (schemaVersion=1) |
| `position` | int |
| `UNIQUE(lesson_version_id,position)` | Ограничение |

## `delivery.course_runs`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `group_id` | uuid FK groups |
| `course_version_id` | uuid FK course_versions |
| `title` | text |
| `status` | enum(planned,active,completed,cancelled) |
| `access_mode` | enum(open,sequential,scheduled) |
| `starts_at` | timestamptz? |
| `ends_at` | timestamptz? |
| `revision` | int |
| `UNIQUE(id,group_id)` | Ограничение |

## `delivery.enrollment_courses`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `enrollment_id` | uuid FK enrollments |
| `course_run_id` | uuid FK course_runs |
| `group_id` | uuid |
| `status` | enum(granted,active,completed,revoked) |
| `access_from` | timestamptz? |
| `access_until` | timestamptz? |
| `UNIQUE(enrollment_id,course_run_id)` | Ограничение |
| `composite` | FK(enrollment_id,group_id) |
| `composite` | FK(course_run_id,group_id) |

## `delivery.run_modules`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `course_run_id` | uuid FK course_runs |
| `module_id` | uuid FK modules |
| `course_version_id` | uuid |
| `available_from` | timestamptz? |
| `available_until` | timestamptz? |
| `is_visible` | boolean |
| `UNIQUE(course_run_id,module_id)` | Ограничение |

## `learning.lesson_progress`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `enrollment_course_id` | uuid FK enrollment_courses |
| `module_lesson_id` | uuid FK module_lessons |
| `status` | enum(not_started,in_progress,completed) |
| `started_at` | timestamptz? |
| `completed_at` | timestamptz? |
| `UNIQUE(enrollment_course_id,module_lesson_id)` | Ограничение |

## `learning.course_progress`

| Поле / ограничение | Тип / смысл |
|---|---|
| `enrollment_course_id` | uuid PK FK enrollment_courses |
| `total_required_lessons` | int |
| `completed_required_lessons` | int |
| `progress_percent` | numeric(5,2) |
| `calculated_at` | timestamptz (derived cache) |

## `learning.completion_rules`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `course_version_id` | uuid? FK course_versions |
| `module_lesson_id` | uuid? FK module_lessons |
| `rule_type` | text |
| `config` | jsonb |
| `is_required` | boolean |
| `CHECK` | exactly one target |

## `learning.completions`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `enrollment_course_id` | uuid FK enrollment_courses |
| `completion_rule_id` | uuid FK completion_rules |
| `status` | text |
| `fulfilled_at` | timestamptz? |
| `evidence` | jsonb? |
| `UNIQUE(enrollment_course_id,completion_rule_id)` | Ограничение |

## `scheduling.rooms`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `branch_id` | uuid FK branches |
| `name` | text |
| `capacity` | int? |
| `is_active` | boolean |

## `scheduling.sessions`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `course_run_id` | uuid FK course_runs |
| `teacher_id` | uuid FK teachers |
| `room_id` | uuid? FK rooms |
| `module_lesson_id` | uuid? FK module_lessons |
| `starts_at` | timestamptz |
| `ends_at` | timestamptz |
| `delivery_mode` | text |
| `meeting_url` | text? |
| `status` | enum(planned,completed,cancelled) |

## `scheduling.attendance`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `session_id` | uuid FK sessions |
| `enrollment_course_id` | uuid FK enrollment_courses |
| `status` | enum(present,absent,late,excused,not_marked) |
| `marked_by` | uuid FK profiles |
| `marked_at` | timestamptz |
| `UNIQUE(session_id,enrollment_course_id)` | Ограничение |

## `assessment.assessments`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `code` | text UNIQUE |
| `title` | text |
| `assessment_type` | enum(text,file_upload) |
| `created_by` | uuid FK profiles |

## `assessment.assessment_versions`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `assessment_id` | uuid FK assessments |
| `version_number` | int |
| `instructions` | jsonb |
| `max_score` | numeric(10,4) |
| `status` | text |
| `UNIQUE(assessment_id,version_number)` | Ограничение |

## `delivery.run_assessments`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `course_run_id` | uuid FK course_runs |
| `assessment_version_id` | uuid FK assessment_versions |
| `due_at` | timestamptz? |
| `closes_at` | timestamptz? |
| `attempt_limit` | int |
| `status` | text |

## `assessment.submissions`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `run_assessment_id` | uuid FK run_assessments |
| `enrollment_course_id` | uuid FK enrollment_courses |
| `attempt_number` | int |
| `status` | enum(draft,submitted,reviewed) |
| `text_body` | text? |
| `submitted_at` | timestamptz? |
| `revision` | int |
| `UNIQUE(run_assessment_id,enrollment_course_id,attempt_number)` | Ограничение |

## `grading.grade_revisions`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `submission_id` | uuid FK submissions |
| `revision` | int |
| `score` | numeric(10,4) |
| `feedback` | text? |
| `reason` | text? |
| `graded_by` | uuid FK profiles |
| `published_at` | timestamptz? |
| `UNIQUE(submission_id,revision)` | Ограничение |

## `system.files`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `object_key` | text UNIQUE |
| `bucket` | text |
| `owner_profile_id` | uuid FK profiles |
| `state` | enum(quarantined,ready,rejected,deleted) |
| `mime` | text |
| `byte_size` | bigint |
| `sha256` | text |
| `created_at` | timestamptz |

## `system.audit_logs`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `event_code` | text |
| `actor_profile_id` | uuid? |
| `subject_type` | text |
| `subject_id` | uuid? |
| `request_id` | uuid |
| `occurred_at` | timestamptz |
| `reason` | text? |
| `safe_diff` | jsonb |

## `system.outbox`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `event_type` | text |
| `event_version` | int |
| `aggregate_id` | uuid |
| `dedupe_key` | text UNIQUE |
| `payload` | jsonb |
| `state` | enum(pending,processing,sent,dead) |
| `attempts` | int |
| `available_at` | timestamptz |
| `locked_until` | timestamptz? |

## `system.idempotency_keys`

| Поле / ограничение | Тип / смысл |
|---|---|
| `actor_profile_id` | uuid |
| `operation` | text |
| `key` | text |
| `request_hash` | text |
| `result_ref` | uuid? |
| `expires_at` | timestamptz |
| `UNIQUE(actor_profile_id,operation,key)` | Ограничение |

## `security.auth_events`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `source` | text |
| `source_event_id` | text |
| `event_code` | text |
| `outcome` | text |
| `subject_profile_id` | uuid? |
| `occurred_at` | timestamptz |
| `ingested_at` | timestamptz |
| `session_id` | uuid? |
| `ip` | inet? |
| `safe_user_agent` | text? |
| `UNIQUE(source,source_event_id)` | Ограничение |

## `security.session_revocations`

| Поле / ограничение | Тип / смысл |
|---|---|
| `session_id` | uuid PK |
| `profile_id` | uuid FK profiles |
| `revoked_at` | timestamptz |
| `reason` | text |
| `actor_profile_id` | uuid FK profiles |

## `security.security_alerts`

| Поле / ограничение | Тип / смысл |
|---|---|
| `id` | uuid PK |
| `rule_code` | text |
| `subject_profile_id` | uuid? |
| `event_id` | uuid? FK auth_events |
| `status` | enum(open,acknowledged,closed) |
| `created_at` | timestamptz |

## Дополнительные ограничения и индексы

Position>0; capacity>0 либо null; access_until>access_from при обоих значениях; score>=0 и <=max_score по версии задания; completion percent 0..100. Окно времени полуоткрыто. FK на version/placement не заменяют проверки общей версии/run. Teacher/room time overlap обеспечивается exclusion/lock после выбора PostgreSQL extensions. Attendance context проверяется через run.

Индексы P: все используемые FK для join/delete; enrollments(group_id,status), global_roles(profile_id,expires_at), group_roles(profile_id,group_id), course_runs(group_id,status), lesson_progress(enrollment_course_id), audit_logs(subject_type,subject_id,occurred_at), auth_events(subject_profile_id,occurred_at), outbox(state,available_at). После EXPLAIN скорректировать.

Delete policy P: запрет cascade удаления учебной истории от auth.users; unlink/псевдонимизация по утверждённой политике. Контент referenced version не удаляется. Удаление outbox payload и security data — отдельная retention job.

## После MVP, до проектирования не создавать

assessment.questions/question_versions/question_options/answer_keys, timed attempts/answers, rubrics, grading schemes, certification.certificates/revocations, automation rule designer, reporting materializations. S03 обрывается на answer_keys; полные исходные определения этих и последующих доменов неизвестны. Для quiz правильные ответы должны храниться отдельно и быть недоступны learner DTO.

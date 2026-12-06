# LMS Database Master Schema v2.0 — consolidated handoff

Источник: спецификация из диалога о LMS, разделы 1–26. Это консолидированное текстовое воспроизведение технических требований, не дословный экспорт интерактивных иллюстраций. Не заменяет оригинальные миграции. Все решения ниже являются проектными, если не подтверждены отдельным протоколом тестирования. При противоречии с SQL или аудитом фиксировать расхождение, не исправлять молча.

## 1. Паспорт
Собственная LMS+SIS, 500–2000 учеников, Next.js/TypeScript, PostgreSQL/Supabase, единая БД, UUID, RBAC+RLS, SQL migrations/Git. Без финансов, CRM, SaaS. Очное, онлайн, самостоятельное и смешанное обучение. Внедрение последовательно.

## 2. Схемы
identity (8), academic (8), content (7), delivery (4), learning (4), scheduling (3), assessment (12), grading (7), certification (2), automation (4), system (4), reporting (views). Итого 63 целевые прикладные таблицы; private — вспомогательные функции; auth/storage — управляемые Supabase. На этапе Foundation дополнительно введена схема api для RPC. Не изменять внутреннее устройство auth/storage.

## 3. Стандарты
snake_case, множественное число таблиц, UUID PK default gen_random_uuid(), timestamptz UTC, date, text, numeric(10,4) для баллов, jsonb для гибких структур, integer для позиции, boolean, FK с RESTRICT по умолчанию. Изменяемые сущности имеют created_at и updated_at timestamptz not null default now(); при необходимости created_by, updated_by, archived_at, row_version integer default 1 для оптимистической блокировки. Неизменяемые сущности не требуют updated_at. Ниже ? означает nullable; неуказанные поля обязательны по умолчанию. Служебные поля добавляются там, где применимы. Это логико-физическая спецификация, не готовый SQL всех таблиц.

## 4. Identity
- profiles: id uuid PK FK auth.users.id, first_name text, last_name text, middle_name text?, phone text?, avatar_file_id uuid? FK, locale text, timezone text, status text (invited/active/suspended/archived), last_login_at timestamptz?, created_at, updated_at. Пароли, токены и email входа в Auth.
- roles: id uuid PK, code text unique, name text, description text?, is_system bool, is_active bool. Роли super_admin/admin/director/methodologist/teacher/student.
- permissions: id uuid PK, code text unique, module text, description text. Примеры courses.publish, students.manage, grades.publish, attendance.mark.
- role_permissions: role_id uuid FK, permission_id uuid FK; composite PK.
- global_roles: user_id, role_id, assigned_by (uuid FK), assigned_at timestamptz, expires_at timestamptz?.
- group_roles: аналогично + group_id uuid FK.
- course_roles: аналогично + course_id uuid FK.
- user_preferences: user_id uuid PK FK, theme, notification_preferences jsonb.
Назначения уникальны в контексте. Раздельные таблицы обеспечивают настоящие FK. Роль + разрешение + контекст; преподаватель не получает доступ ко всем группам.

## 5. Academic
- organizations: id uuid PK, name text, legal_name/registration_number/address/email/phone/website text?, logo_file_id uuid? FK, timezone/default_locale text. Одна организация.
- branches: id uuid PK, organization_id uuid FK, name text, code text unique, address text?, timezone text, is_active boolean.
- students: id uuid PK, profile_id uuid? FK unique, student_number text unique, first_name/last_name text, birth_date date?, contact_email/contact_phone text?, registration_date date, status text, external_id text? unique. Ученик возможен без аккаунта; административные имена синхронизируются контролируемым сервисом.
- teachers: id uuid PK, profile_id uuid FK unique, employee_number text unique, specialization/qualification/biography text?, status text.
- programs: id uuid PK, code text unique, title text, description/category text?, duration_hours numeric(8,2)?, qualification text?, status text (draft/active/archived), created_by uuid FK.
- program_courses: id uuid PK, program_id/course_id uuid FK, position integer, is_required bool, required_hours numeric(8,2)?; unique(program_id,course_id), unique(program_id,position).
- groups: id uuid PK, program_id uuid FK, branch_id uuid? FK, code text unique, name text, description text?, start_date date, end_date date?, capacity integer?, learning_mode text (classroom/online/self_paced/blended), status text (planned/recruiting/active/completed/cancelled/archived).
- enrollments: id uuid PK, student_id/group_id uuid FK, status text (pending/active/suspended/completed/withdrawn/cancelled), enrolled_at timestamptz, started_at/completed_at/withdrawn_at timestamptz?, enrolled_by uuid FK, status_reason text?. unique(student_id,group_id). Повтор в другой группе — новое зачисление; повтор в той же группе требует расширения модели. Статус обучения относится к зачислению, не аккаунту.

## 6. Content
- courses: id uuid PK, code text unique, title text, description text?, cover_file_id uuid? FK, status text, created_by uuid FK.
- course_versions: id uuid PK, course_id uuid FK, version_number integer, title text, description text?, duration_minutes integer?, status text (draft/published/retired), changelog text?, created_by uuid FK, published_by uuid? FK, published_at timestamptz?; unique(course_id,version_number). Опубликованное содержание неизменно.
- modules: id uuid PK, course_version_id uuid FK, title text, description text?, position integer, is_required bool.
- lessons: id uuid PK, code text unique, title text, created_by uuid FK, archived_at timestamptz?.
- lesson_versions: id uuid PK, lesson_id uuid FK, version_number integer, title text, summary text?, duration_minutes integer?, status text, created_by uuid FK, published_at timestamptz?; unique(lesson_id,version_number).
- module_lessons: id uuid PK, module_id/lesson_version_id uuid FK, position integer, is_required bool. Размещение конкретной версии урока, а не шаблона.
- lesson_blocks: id uuid PK, lesson_version_id uuid FK, block_type text, content jsonb, position integer, is_required bool. Типы rich_text/image/video/audio/document/presentation/link/callout/code/assessment/table/divider. Пример видео: schemaVersion=1, provider=external_video, assetId, title, durationSeconds=900, requiredWatchPercent=80. Критичные связи файлов и заданий предпочтительно FK, а не невалидируемые JSON ссылки.

## 7. Delivery
- course_runs: id uuid PK, group_id/course_version_id uuid FK, title text, start_at/end_at timestamptz?, status text, position integer, access_mode text (open/sequential/scheduled).
- enrollment_courses: id uuid PK, enrollment_id/course_run_id uuid FK, status text (pending/active/suspended/completed/withdrawn), access_from/access_until/started_at/completed_at timestamptz?; unique(enrollment_id,course_run_id). Один group_id для enrollment и run через composite FK либо транзакционную проверку.
- run_modules: id uuid PK, course_run_id/module_id uuid FK, available_from/available_until timestamptz?, is_visible bool.
- run_assessments: id uuid PK, course_run_id/assessment_version_id uuid FK, module_lesson_id uuid? FK, available_from/due_at/closes_at timestamptz?, attempt_limit integer?, status text, is_required bool.
Шаблон курса, версия и запуск разделены; старые группы продолжают по закреплённой версии.

## 8. Learning
- lesson_progress: id uuid PK, enrollment_course_id/module_lesson_id uuid FK, status text, started_at/completed_at/last_accessed_at timestamptz?, completion_percent numeric(5,2), time_spent_seconds bigint; unique(enrollment_course_id,module_lesson_id). Прогресс относится к размещению урока.
- course_progress: enrollment_course_id uuid PK FK, total_required_lessons/completed_required_lessons integer, progress_percent numeric(5,2), status text, calculated_at timestamptz. Производный кэш, источник истины — уроки и результаты.
- completion_rules: id uuid PK, module_lesson_id/course_version_id uuid? FK (ровно один контекст), rule_type text, config jsonb, is_required bool. manual/all_lessons_completed/quiz_passed/assignment_accepted/minimum_attendance/teacher_approval/video_watched.
- completions: id uuid PK, enrollment_course_id/completion_rule_id uuid FK, status text, fulfilled_at timestamptz?, evidence jsonb?, evaluated_by uuid? FK; unique(enrollment_course_id,completion_rule_id).
100% уроков не гарантирует завершение курса без обязательной аттестации.

## 9. Scheduling
- rooms: id uuid PK, branch_id uuid FK, name text, capacity integer?, description text?, is_active bool.
- sessions: id uuid PK, course_run_id uuid FK, module_lesson_id uuid? FK, teacher_id uuid FK, room_id uuid? FK, title text, description text?, starts_at/ends_at timestamptz, delivery_mode text, meeting_url text?, status text. ends_at > starts_at; запрет пересечений активных занятий преподавателя и аудитории.
- attendance: id uuid PK, session_id/enrollment_course_id uuid FK, status text (present/absent/late/excused/not_marked), attended_minutes integer?, marked_by uuid FK, marked_at timestamptz, comment text?; unique(session_id,enrollment_course_id). Занятие и зачисление одного запуска.

## 10. Assessment Engine
### 10.1 assessments
id uuid PK, code text UNIQUE, title text, assessment_type text (quiz/text/file_upload/practical/oral/project/programming), created_by uuid FK, archived_at timestamptz?.
### 10.2 assessment_versions
id uuid PK, assessment_id uuid FK, version_number integer, title text, instructions jsonb, max_score numeric(10,4), passing_score numeric(10,4)?, time_limit_seconds integer?, attempt_limit integer, grading_policy text (best/last/first/average), result_visibility text, rubric_id uuid? FK, settings jsonb, status text, published_at timestamptz?. Проходной балл <= максимума, число попыток >0, время >0 если задано.
### 10.3 questions
id uuid PK, code text UNIQUE, category text?, created_by uuid FK, archived_at timestamptz?.
### 10.4 question_versions
id uuid PK, question_id uuid FK, version_number integer, question_type text, prompt jsonb, default_points numeric(10,4), config jsonb, status text.
### 10.5 question_options
id uuid PK, question_version_id uuid FK, content jsonb, position integer. Нет признака правильности в данных, доступных ученику.
### 10.6 answer_keys
question_version_id uuid PK FK, correct_answer jsonb, grading_config jsonb, explanation jsonb?. Правильные ответы отдельно от вопросов и вариантов; запрещён прямой доступ ученика через Data API даже при прямом запросе.
### 10.7 assessment_questions
id uuid PK, assessment_version_id uuid FK, question_version_id uuid FK, position integer, points numeric(10,4), is_required boolean.
### 10.8 participations
id uuid PK, run_assessment_id uuid FK, enrollment_course_id uuid FK, status text, individual_deadline timestamptz?, additional_attempts integer, extra_time_seconds integer. unique(run_assessment_id,enrollment_course_id). Индивидуальное время и пересдачи.
### 10.9 attempts
id uuid PK, participation_id uuid FK, attempt_number integer, status text, started_at timestamptz, expires_at timestamptz?, submitted_at timestamptz?, question_order jsonb, answer_option_order jsonb. unique(participation_id,attempt_number). Только одна активная попытка на участие.
### 10.10 submissions
id uuid PK, attempt_id uuid FK, version_number integer, submitted_by uuid FK, submitted_at timestamptz, content jsonb?, checksum text?, idempotency_key uuid UNIQUE. Отправленная работа после фиксации неизменяема.
### 10.11 answers
id uuid PK, submission_id uuid FK, assessment_question_id uuid FK, answer jsonb, created_at timestamptz. unique(submission_id,assessment_question_id). Черновики автосохранения — отдельная будущая таблица attempt_drafts, не смешивать с неизменяемой сдачей.
### 10.12 submission_files
submission_id uuid FK, file_id uuid FK, position integer. composite PK(submission_id,file_id). Расширенные экзамены (индивидуальные сессии, допуск, контроль) могут получить exam_configs позднее; базовые настройки в assessment_versions.settings.

## 11. Grading Engine
### 11.1 rubrics
id uuid PK, title text, version_number integer, previous_version_id uuid? FK, description text?, max_score numeric(10,4), status text, created_by uuid FK.
### 11.2 rubric_criteria
id uuid PK, rubric_id uuid FK, title text, description text?, max_score numeric(10,4), scoring_levels jsonb, position integer.
### 11.3 results
id uuid PK, submission_id uuid FK, result_number integer, assessment_method text (automatic/manual/hybrid), score/max_score numeric(10,4), passed boolean?, status text (pending/grading/graded/published/superseded/invalidated), graded_by uuid? FK, graded_at/published_at timestamptz?.
### 11.4 feedback
id uuid PK, result_id uuid FK, author_id uuid? FK, feedback_type text, content jsonb, visibility text, created_at timestamptz.
### 11.5 rubric_scores
id uuid PK, result_id/criterion_id uuid FK, score numeric(10,4), comment text?; unique(result_id,criterion_id).
### 11.6 grade_revisions
id uuid PK, participation_id uuid FK, previous_result_id uuid? FK, new_result_id uuid FK, reason text, changed_by uuid FK, changed_at timestamptz.
### 11.7 gradebook_entries
id uuid PK, participation_id uuid FK UNIQUE, selected_result_id uuid? FK, final_score numeric(10,4)?, final_percent numeric(5,2)?, status text, calculated_at timestamptz. Итог по опубликованным результатам и правилу оценки. Среднее может учитывать веса; конкретные веса не утверждены.

## 12. Certification
### 12.1 certificate_templates
id uuid PK, title text, version_number integer, template_file_id uuid? FK, configuration jsonb, status text.
### 12.2 certificates
id uuid PK, enrollment_id/template_id uuid FK, certificate_number text UNIQUE, verification_token uuid UNIQUE, issued_at timestamptz, issued_by uuid? FK, recipient_snapshot/program_snapshot jsonb, pdf_file_id uuid? FK, status text, revoked_at timestamptz?, revocation_reason text?. Снимки неизменны после выдачи. QR ведёт на публичную проверку с минимальным раскрытием информации.

## 13. Automation
### 13.1 event_outbox
id uuid PK, event_type text, aggregate_type text, aggregate_id uuid, payload jsonb, occurred_at timestamptz, processed_at timestamptz?, attempts integer, last_error text?. Событие записывается атомарно с бизнес-операцией.
### 13.2 jobs
id uuid PK, job_type text, payload jsonb, status text, priority integer, run_at timestamptz, started_at/finished_at/lease_until timestamptz?, worker_id text?, attempts/max_attempts integer, deduplication_key text? UNIQUE, last_error text?.
### 13.3 notifications
id uuid PK, user_id uuid FK, notification_type/title/body text, metadata jsonb, read_at timestamptz?, created_at timestamptz.
### 13.4 notification_deliveries
id uuid PK, notification_id uuid FK, channel/status text, provider_message_id text?, sent_at timestamptz?, attempts integer, last_error text?.
Жизненный цикл задач pending → processing → completed либо retry scheduled → pending либо failed. Повторное выполнение идемпотентно; не выдавать второй сертификат, не изменять оценку дважды.

## 14. System
- files: id uuid, bucket/storage_path/original_name/mime_type text, size_bytes bigint, checksum text?, uploaded_by uuid, scan_status text, created_at timestamptz; unique(bucket,storage_path).
- settings: key text PK, value jsonb, updated_by uuid?, updated_at timestamptz.
- audit_logs: id uuid, actor_id uuid?, action/entity_type text, entity_id uuid?, old_values/new_values jsonb?, request_id uuid?, created_at timestamptz. Защита от изменения обычными пользователями, включая прикладных администраторов; исключать пароли, токены, ключи ответов и лишние ПД.
- idempotency_keys: id uuid, actor_id uuid, operation/request_hash text, response jsonb?, created_at/expires_at timestamptz.

## 15. Центральная ER-модель
```mermaid
erDiagram
 PROFILE ||--o| STUDENT : has
 PROFILE ||--o| TEACHER : has
 PROGRAM ||--o{ GROUP : organizes
 STUDENT ||--o{ ENROLLMENT : enrolls
 GROUP ||--o{ ENROLLMENT : includes
 COURSE ||--o{ COURSE_VERSION : versions
 COURSE_VERSION ||--o{ MODULE : contains
 MODULE ||--o{ MODULE_LESSON : includes
 LESSON ||--o{ LESSON_VERSION : versions
 LESSON_VERSION ||--o{ MODULE_LESSON : placed
 LESSON_VERSION ||--o{ LESSON_BLOCK : contains
 GROUP ||--o{ COURSE_RUN : launches
 COURSE_VERSION ||--o{ COURSE_RUN : delivered
 ENROLLMENT ||--o{ ENROLLMENT_COURSE : receives
 COURSE_RUN ||--o{ ENROLLMENT_COURSE : grants
 ENROLLMENT_COURSE ||--o{ LESSON_PROGRESS : tracks
 MODULE_LESSON ||--o{ LESSON_PROGRESS : completed
 COURSE_RUN ||--o{ SESSION : schedules
 SESSION ||--o{ ATTENDANCE : records
 ENROLLMENT_COURSE ||--o{ ATTENDANCE : attends
 ASSESSMENT ||--o{ ASSESSMENT_VERSION : versions
 ASSESSMENT_VERSION ||--o{ RUN_ASSESSMENT : assigned
 COURSE_RUN ||--o{ RUN_ASSESSMENT : includes
 RUN_ASSESSMENT ||--o{ PARTICIPATION : receives
 ENROLLMENT_COURSE ||--o{ PARTICIPATION : performs
 PARTICIPATION ||--o{ ATTEMPT : starts
 ATTEMPT ||--o{ SUBMISSION : submits
 SUBMISSION ||--o{ RESULT : evaluated
 RESULT ||--o{ FEEDBACK : explains
 PARTICIPATION ||--o| GRADEBOOK_ENTRY : summarizes
 ENROLLMENT ||--o{ CERTIFICATE : earns
```

## 16. Индексы
profiles(status); students(last_name,first_name); enrollments(student_id,status), (group_id,status); group_roles(user_id,group_id); course_roles(user_id,course_id); course_versions(course_id,version_number); course_runs(group_id,status); enrollment_courses(enrollment_id,status),(course_run_id); lesson_progress(enrollment_course_id,status); sessions(teacher_id,starts_at),(course_run_id,starts_at); attendance(enrollment_course_id); participations(enrollment_course_id); attempts(participation_id,status); submissions(attempt_id,version_number); results(submission_id,status); jobs(status,run_at); notifications(user_id,read_at); audit_logs(entity_type,entity_id,created_at). Не дублировать PK/UNIQUE индексы. Партиционирование только по фактической необходимости.

## 17. Целостность
UNIQUE номера ученика и зачисления; CHECK времени занятия, диапазона прогресса 0–100, неотрицательных баллов и max; partial unique index активной попытки; EXCLUDE расписания; composite FK принадлежности группе; triggers неизменяемости опубликованного контента и отправленных работ; transaction + row lock лимита попыток; trigger + revision workflow опубликованных оценок; UNIQUE + transaction защиты от повторной выдачи сертификатов. Межстрочные правила не выражать обычным CHECK.
Пример из исходной спецификации (не отдельная готовая миграция): academic.enrollments UNIQUE(id,group_id), delivery.course_runs UNIQUE(id,group_id); delivery.enrollment_courses содержит group_id uuid NOT NULL и FK(enrollment_id,group_id) → enrollments(id,group_id), FK(course_run_id,group_id) → course_runs(id,group_id), UNIQUE(enrollment_id,course_run_id), CHECK(access_until IS NULL OR access_from IS NULL OR access_until >= access_from). Включить RLS.

## 18. RLS
Auth → RBAC → Context → RLS → Business rules. Admin: управление по разрешениям; методист: назначенные курсы/группы; teacher: назначенные группы, работы и оценки своих учеников; student: собственный профиль, группы, доступные опубликованные курсы, свой прогресс/работы/опубликованные оценки/сертификаты, вопросы только в разрешённой попытке, нет прямого доступа к ключам ответов/черновикам/неопубликованным оценкам. Director: отдельные отчётные разрешения без автоматического доступа к работам. Аудит по специальному разрешению; jobs только системный доступ.
Функции: private.is_active_user(), has_global_permission(permission), has_group_permission(permission,group_id), has_course_permission(permission,course_id), is_own_enrollment(enrollment_id), can_access_course_run(course_run_id), can_grade_participation(participation_id), can_access_file(file_id). SECURITY DEFINER: закрытая схема, фиксированный search_path, контролируемые привилегии, тесты. Предложенная политика чтения:
```sql
create policy enrollment_read_policy on academic.enrollments
for select to authenticated using (
 (select private.is_active_user()) and (
 (select private.has_global_permission('enrollments.read_all'))
 or private.has_group_permission('enrollments.read',group_id)
 or private.is_own_enrollment(id)));
```
Это иллюстрация; Foundation выбрал закрытые схемы и RPC, необходимо согласовать модель, не открывать таблицы автоматически. Storage private buckets: course-materials, student-submissions, certificates, profile-avatars, private-documents, exports. Проверка учебного контекста и короткоживущие signed URLs.

## 19. Порядок миграций (целевой, не имена существующих файлов)
001 foundation; 002 identity; 003 academic/content; 004 delivery; 005 learning; 006 scheduling; 007 assessment; 008 grading; 009 certification; 010 automation; 011 security; 012 reporting/seed. Базовые запреты и RLS с создания таблиц, а не только на шаге 011. Циклические FK добавлять после создания зависимых таблиц. Существующий Foundation использует иной порядок (005 security_api); сохранить оригиналы и продолжить новыми миграциями.

## 20. Начальный SQL (исторический пример, не замена Foundation)
```sql
begin;
create schema if not exists identity;
create schema if not exists academic;
create schema if not exists content;
create schema if not exists delivery;
create schema if not exists learning;
create schema if not exists scheduling;
create schema if not exists assessment;
create schema if not exists grading;
create schema if not exists certification;
create schema if not exists automation;
create schema if not exists system;
create schema if not exists reporting;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
create or replace function private.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end;
$$;
revoke all on function private.set_updated_at() from public;
commit;
```
Дополнить привилегиями каждой схемы и настройкой Data API. Внутренние таблицы не публиковать автоматически.

## 21. Файлы
supabase/config.toml, migrations/ (timestamped SQL), tests/identity.test.sql, enrollment.test.sql, content_versioning.test.sql, assessment.test.sql, grading.test.sql, rls.test.sql, storage.test.sql, seed.sql; src/types/database.types.ts; docs/database/MASTER_SCHEMA_V2.md, ERD.md, DATA_DICTIONARY.md, RLS_POLICIES.md, INDEXES.md, MIGRATION_GUIDE.md. Это целевой перечень; сохранить существующую структуру handoff, не дублировать документы без нужды.

## 22. Обязательные тесты
Целостность: дубли зачислений, чужой запуск, прогресс несуществующего урока, отрицательная оценка, пересечения расписания. Безопасность: чужие оценки и группы, ключи ответов, заблокированный аккаунт, самоназначение admin, чужие файлы. Версии: запрет изменения опубликованного курса и сдачи, сохранение версии старой группы, ревизия опубликованной оценки. Процесс: лимит попыток, конкурентные активные попытки, запрет публикации непроверенной оценки, запрет завершения без обязательных условий, повтор фоновой задачи без дубля сертификата. Проверять автоматически, не отмечать пройденным без исполнения.

## 23. Масштаб
Расчётный пример: 2000 учеников × 6 курсов = 12000 enrollment_courses; × 40 уроков = 480000 lesson_progress; × 10 тестов = 120000 participations; × 2 попытки = 240000 attempts; × 20 вопросов = 4800000 answers; суммарно 5652000 записей этих категорий. Не прогноз фактической нагрузки. Медиа и документы в объектном хранилище; проверить реальные запросы под нагрузкой.

## 24. Реестр
63 таблицы: assessment 12, identity 8, academic 8, content 7, grading 7, delivery 4, learning 4, automation 4, system 4, scheduling 3, certification 2. reporting без таблиц. 12 доменных схем, не считая private/api/auth/storage. Будущие дополнительные таблицы не включены.

## 25. Открытые решения
Универсальные баллы+проценты; локализация; настраиваемый доступ после выпуска; все четыре формата обучения; приглашения администратора; версионирование программ после уточнения учебных планов; перевод — новое зачисление с сохранением истории; сроки хранения определить с центром; отдельные черновики тестов; базовый Assessment Engine, расширенные экзамены позднее. Уточнить связь преподавателей с группами, версии рубрик и completion rules, файловые связи, историю статусов, анонимизацию. Не считать предложенные значения утверждёнными.

## 26. План перехода
Исследование → архитектура → master schema → реализация БД → RLS/security → тестирование → backend → frontend. Исходная спецификация не содержала полного исполняемого SQL и не была проверена PostgreSQL. Foundation содержит 26 таблиц и пять оригинальных миграций, отдельный этап. Результаты последующего аудита rc1 фиксировать по фактическим протоколам. Не объявлять настоящую интеграцию Supabase проверенной на основании тестовой замены auth.uid().

## Дополнение для сверки с более поздними решениями (не часть первоначальных §§1–26)
Позднее предложен Identity/Auth/Security Engine: закрытая регистрация по приглашению, email+пароль, MFA привилегированных сотрудников, проверка AAL и статуса/контекста на каждой операции, управление сессиями, журнал входов и действий, security.auth_events/security_alerts/session_policies/known_devices (опционально), system.error_logs (опционально), Security Center. Сроки хранения и ограничения сессий — предварительные предложения. Auth/JWT/MFA/invite/revocation требуют интеграционного теста реального Supabase. Новые таблицы не включены в исходные 63. Сверить с rc1, зарегистрировать ADR и открытые вопросы, не расширять MVP автоматически.

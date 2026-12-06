# Master Schema §§1–26: покрытие и реестр 63 таблиц

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.

**S12: пользовательский консолидированный источник, а не SQL и не протокол принятия решений.** Наличие всех разделов проверено структурно; дословная идентичность утраченному интерактивному ответу не установлена и не требуется выдавать её за доказанный факт. Содержимое исходника сохранено без изменений.

Точный baseline — DATA_DICTIONARY.md и original001–005. Ни одна новая таблица этим обновлением не создавалась.

| Схема | Целевых | Есть в Foundation | Только дизайн |
|---|---:|---:|---:|
| identity | 8 | 8 | 0 |
| academic | 8 | 8 | 0 |
| content | 7 | 7 | 0 |
| delivery | 4 | 3 | 1 |
| learning | 4 | 0 | 4 |
| scheduling | 3 | 0 | 3 |
| assessment | 12 | 0 | 12 |
| grading | 7 | 0 | 7 |
| certification | 2 | 0 | 2 |
| automation | 4 | 0 | 4 |
| system | 4 | 0 | 4 |
| **Итого** | **63** | **26** | **37** |

Reporting — views, не дополнительная таблица; 12 доменных схем включают reporting. private/api/auth/storage и более поздние security extensions в эти 63 не входят. System.settings имеет text PK, identity text-key deviations реализованы в Foundation: общий UUID стандарт не разрешает автоматически переписать existing PK.

- [§1 Паспорт](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L5)
- [§2 Схемы](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L8)
- [§3 Стандарты](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L11)
- [§4 Identity](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L14)
- [§5 Academic](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L25)
- [§6 Content](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L35)
- [§7 Delivery](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L44)
- [§8 Learning](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L51)
- [§9 Scheduling](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L58)
- [§10 Assessment Engine](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L63)
- [§11 Grading Engine](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L89)
- [§12 Certification](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L105)
- [§13 Automation](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L111)
- [§14 System](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L122)
- [§15 Центральная ER-модель](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L128)
- [§16 Индексы](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L164)
- [§17 Целостность](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L167)
- [§18 RLS](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L171)
- [§19 Порядок миграций (целевой, не имена существующих файлов)](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L184)
- [§20 Начальный SQL (исторический пример, не замена Foundation)](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L187)
- [§21 Файлы](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L213)
- [§22 Обязательные тесты](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L216)
- [§23 Масштаб](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L219)
- [§24 Реестр](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L222)
- [§25 Открытые решения](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L225)
- [§26 План перехода](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L228)

## Реестр 63 сущностей с исходными определениями

Ниже — точная строка определения из S12, включая сокращения/неполные правила. Неуказанные defaults, check enums, FK targets и индексы не придумываются как готовый SQL. Перед migration требуется field-level contract; разрешённые расширения отмечаются P.

### identity.profiles

Источник: [§4, строки 15–15](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L15). Статус: EXISTS_ORIGINAL_FOUNDATION.

id uuid PK FK auth.users.id, first_name text, last_name text, middle_name text?, phone text?, avatar_file_id uuid? FK, locale text, timezone text, status text (invited/active/suspended/archived), last_login_at timestamptz?, created_at, updated_at. Пароли, токены и email входа в Auth.

### identity.roles

Источник: [§4, строки 16–16](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L16). Статус: EXISTS_ORIGINAL_FOUNDATION.

id uuid PK, code text unique, name text, description text?, is_system bool, is_active bool. Роли super_admin/admin/director/methodologist/teacher/student.

### identity.permissions

Источник: [§4, строки 17–17](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L17). Статус: EXISTS_ORIGINAL_FOUNDATION.

id uuid PK, code text unique, module text, description text. Примеры courses.publish, students.manage, grades.publish, attendance.mark.

### identity.role_permissions

Источник: [§4, строки 18–18](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L18). Статус: EXISTS_ORIGINAL_FOUNDATION.

role_id uuid FK, permission_id uuid FK; composite PK.

### identity.global_roles

Источник: [§4, строки 19–19](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L19). Статус: EXISTS_ORIGINAL_FOUNDATION.

user_id, role_id, assigned_by (uuid FK), assigned_at timestamptz, expires_at timestamptz?.

### identity.group_roles

Источник: [§4, строки 20–20](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L20). Статус: EXISTS_ORIGINAL_FOUNDATION.

аналогично + group_id uuid FK.

### identity.course_roles

Источник: [§4, строки 21–21](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L21). Статус: EXISTS_ORIGINAL_FOUNDATION.

аналогично + course_id uuid FK.

### identity.user_preferences

Источник: [§4, строки 22–22](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L22). Статус: EXISTS_ORIGINAL_FOUNDATION.

user_id uuid PK FK, theme, notification_preferences jsonb.

### academic.organizations

Источник: [§5, строки 26–26](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L26). Статус: EXISTS_ORIGINAL_FOUNDATION.

id uuid PK, name text, legal_name/registration_number/address/email/phone/website text?, logo_file_id uuid? FK, timezone/default_locale text. Одна организация.

### academic.branches

Источник: [§5, строки 27–27](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L27). Статус: EXISTS_ORIGINAL_FOUNDATION.

id uuid PK, organization_id uuid FK, name text, code text unique, address text?, timezone text, is_active boolean.

### academic.students

Источник: [§5, строки 28–28](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L28). Статус: EXISTS_ORIGINAL_FOUNDATION.

id uuid PK, profile_id uuid? FK unique, student_number text unique, first_name/last_name text, birth_date date?, contact_email/contact_phone text?, registration_date date, status text, external_id text? unique. Ученик возможен без аккаунта; административные имена синхронизируются контролируемым сервисом.

### academic.teachers

Источник: [§5, строки 29–29](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L29). Статус: EXISTS_ORIGINAL_FOUNDATION.

id uuid PK, profile_id uuid FK unique, employee_number text unique, specialization/qualification/biography text?, status text.

### academic.programs

Источник: [§5, строки 30–30](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L30). Статус: EXISTS_ORIGINAL_FOUNDATION.

id uuid PK, code text unique, title text, description/category text?, duration_hours numeric(8,2)?, qualification text?, status text (draft/active/archived), created_by uuid FK.

### academic.program_courses

Источник: [§5, строки 31–31](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L31). Статус: EXISTS_ORIGINAL_FOUNDATION.

id uuid PK, program_id/course_id uuid FK, position integer, is_required bool, required_hours numeric(8,2)?; unique(program_id,course_id), unique(program_id,position).

### academic.groups

Источник: [§5, строки 32–32](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L32). Статус: EXISTS_ORIGINAL_FOUNDATION.

id uuid PK, program_id uuid FK, branch_id uuid? FK, code text unique, name text, description text?, start_date date, end_date date?, capacity integer?, learning_mode text (classroom/online/self_paced/blended), status text (planned/recruiting/active/completed/cancelled/archived).

### academic.enrollments

Источник: [§5, строки 33–33](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L33). Статус: EXISTS_ORIGINAL_FOUNDATION.

id uuid PK, student_id/group_id uuid FK, status text (pending/active/suspended/completed/withdrawn/cancelled), enrolled_at timestamptz, started_at/completed_at/withdrawn_at timestamptz?, enrolled_by uuid FK, status_reason text?. unique(student_id,group_id). Повтор в другой группе — новое зачисление; повтор в той же группе требует расширения модели. Статус обучения относится к зачислению, не аккаунту.

### content.courses

Источник: [§6, строки 36–36](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L36). Статус: EXISTS_ORIGINAL_FOUNDATION.

id uuid PK, code text unique, title text, description text?, cover_file_id uuid? FK, status text, created_by uuid FK.

### content.course_versions

Источник: [§6, строки 37–37](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L37). Статус: EXISTS_ORIGINAL_FOUNDATION.

id uuid PK, course_id uuid FK, version_number integer, title text, description text?, duration_minutes integer?, status text (draft/published/retired), changelog text?, created_by uuid FK, published_by uuid? FK, published_at timestamptz?; unique(course_id,version_number). Опубликованное содержание неизменно.

### content.modules

Источник: [§6, строки 38–38](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L38). Статус: EXISTS_ORIGINAL_FOUNDATION.

id uuid PK, course_version_id uuid FK, title text, description text?, position integer, is_required bool.

### content.lessons

Источник: [§6, строки 39–39](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L39). Статус: EXISTS_ORIGINAL_FOUNDATION.

id uuid PK, code text unique, title text, created_by uuid FK, archived_at timestamptz?.

### content.lesson_versions

Источник: [§6, строки 40–40](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L40). Статус: EXISTS_ORIGINAL_FOUNDATION.

id uuid PK, lesson_id uuid FK, version_number integer, title text, summary text?, duration_minutes integer?, status text, created_by uuid FK, published_at timestamptz?; unique(lesson_id,version_number).

### content.module_lessons

Источник: [§6, строки 41–41](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L41). Статус: EXISTS_ORIGINAL_FOUNDATION.

id uuid PK, module_id/lesson_version_id uuid FK, position integer, is_required bool. Размещение конкретной версии урока, а не шаблона.

### content.lesson_blocks

Источник: [§6, строки 42–42](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L42). Статус: EXISTS_ORIGINAL_FOUNDATION.

id uuid PK, lesson_version_id uuid FK, block_type text, content jsonb, position integer, is_required bool. Типы rich_text/image/video/audio/document/presentation/link/callout/code/assessment/table/divider. Пример видео: schemaVersion=1, provider=external_video, assetId, title, durationSeconds=900, requiredWatchPercent=80. Критичные связи файлов и заданий предпочтительно FK, а не невалидируемые JSON ссылки.

### delivery.course_runs

Источник: [§7, строки 45–45](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L45). Статус: EXISTS_ORIGINAL_FOUNDATION.

id uuid PK, group_id/course_version_id uuid FK, title text, start_at/end_at timestamptz?, status text, position integer, access_mode text (open/sequential/scheduled).

### delivery.enrollment_courses

Источник: [§7, строки 46–46](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L46). Статус: EXISTS_ORIGINAL_FOUNDATION.

id uuid PK, enrollment_id/course_run_id uuid FK, status text (pending/active/suspended/completed/withdrawn), access_from/access_until/started_at/completed_at timestamptz?; unique(enrollment_id,course_run_id). Один group_id для enrollment и run через composite FK либо транзакционную проверку.

### delivery.run_modules

Источник: [§7, строки 47–47](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L47). Статус: EXISTS_ORIGINAL_FOUNDATION.

id uuid PK, course_run_id/module_id uuid FK, available_from/available_until timestamptz?, is_visible bool.

### delivery.run_assessments

Источник: [§7, строки 48–48](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L48). Статус: DESIGN_ONLY_NO_SQL.

id uuid PK, course_run_id/assessment_version_id uuid FK, module_lesson_id uuid? FK, available_from/due_at/closes_at timestamptz?, attempt_limit integer?, status text, is_required bool.

### learning.lesson_progress

Источник: [§8, строки 52–52](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L52). Статус: DESIGN_ONLY_NO_SQL.

id uuid PK, enrollment_course_id/module_lesson_id uuid FK, status text, started_at/completed_at/last_accessed_at timestamptz?, completion_percent numeric(5,2), time_spent_seconds bigint; unique(enrollment_course_id,module_lesson_id). Прогресс относится к размещению урока.

### learning.course_progress

Источник: [§8, строки 53–53](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L53). Статус: DESIGN_ONLY_NO_SQL.

enrollment_course_id uuid PK FK, total_required_lessons/completed_required_lessons integer, progress_percent numeric(5,2), status text, calculated_at timestamptz. Производный кэш, источник истины — уроки и результаты.

### learning.completion_rules

Источник: [§8, строки 54–54](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L54). Статус: DESIGN_ONLY_NO_SQL.

id uuid PK, module_lesson_id/course_version_id uuid? FK (ровно один контекст), rule_type text, config jsonb, is_required bool. manual/all_lessons_completed/quiz_passed/assignment_accepted/minimum_attendance/teacher_approval/video_watched.

### learning.completions

Источник: [§8, строки 55–55](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L55). Статус: DESIGN_ONLY_NO_SQL.

id uuid PK, enrollment_course_id/completion_rule_id uuid FK, status text, fulfilled_at timestamptz?, evidence jsonb?, evaluated_by uuid? FK; unique(enrollment_course_id,completion_rule_id).

### scheduling.rooms

Источник: [§9, строки 59–59](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L59). Статус: DESIGN_ONLY_NO_SQL.

id uuid PK, branch_id uuid FK, name text, capacity integer?, description text?, is_active bool.

### scheduling.sessions

Источник: [§9, строки 60–60](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L60). Статус: DESIGN_ONLY_NO_SQL.

id uuid PK, course_run_id uuid FK, module_lesson_id uuid? FK, teacher_id uuid FK, room_id uuid? FK, title text, description text?, starts_at/ends_at timestamptz, delivery_mode text, meeting_url text?, status text. ends_at > starts_at; запрет пересечений активных занятий преподавателя и аудитории.

### scheduling.attendance

Источник: [§9, строки 61–61](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L61). Статус: DESIGN_ONLY_NO_SQL.

id uuid PK, session_id/enrollment_course_id uuid FK, status text (present/absent/late/excused/not_marked), attended_minutes integer?, marked_by uuid FK, marked_at timestamptz, comment text?; unique(session_id,enrollment_course_id). Занятие и зачисление одного запуска.

### assessment.assessments

Источник: [§10.1, строки 64–65](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L64). Статус: DESIGN_ONLY_NO_SQL.

id uuid PK, code text UNIQUE, title text, assessment_type text (quiz/text/file_upload/practical/oral/project/programming), created_by uuid FK, archived_at timestamptz?.

### assessment.assessment_versions

Источник: [§10.2, строки 66–67](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L66). Статус: DESIGN_ONLY_NO_SQL.

id uuid PK, assessment_id uuid FK, version_number integer, title text, instructions jsonb, max_score numeric(10,4), passing_score numeric(10,4)?, time_limit_seconds integer?, attempt_limit integer, grading_policy text (best/last/first/average), result_visibility text, rubric_id uuid? FK, settings jsonb, status text, published_at timestamptz?. Проходной балл <= максимума, число попыток >0, время >0 если задано.

### assessment.questions

Источник: [§10.3, строки 68–69](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L68). Статус: DESIGN_ONLY_NO_SQL.

id uuid PK, code text UNIQUE, category text?, created_by uuid FK, archived_at timestamptz?.

### assessment.question_versions

Источник: [§10.4, строки 70–71](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L70). Статус: DESIGN_ONLY_NO_SQL.

id uuid PK, question_id uuid FK, version_number integer, question_type text, prompt jsonb, default_points numeric(10,4), config jsonb, status text.

### assessment.question_options

Источник: [§10.5, строки 72–73](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L72). Статус: DESIGN_ONLY_NO_SQL.

id uuid PK, question_version_id uuid FK, content jsonb, position integer. Нет признака правильности в данных, доступных ученику.

### assessment.answer_keys

Источник: [§10.6, строки 74–75](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L74). Статус: DESIGN_ONLY_NO_SQL.

question_version_id uuid PK FK, correct_answer jsonb, grading_config jsonb, explanation jsonb?. Правильные ответы отдельно от вопросов и вариантов; запрещён прямой доступ ученика через Data API даже при прямом запросе.

### assessment.assessment_questions

Источник: [§10.7, строки 76–77](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L76). Статус: DESIGN_ONLY_NO_SQL.

id uuid PK, assessment_version_id uuid FK, question_version_id uuid FK, position integer, points numeric(10,4), is_required boolean.

### assessment.participations

Источник: [§10.8, строки 78–79](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L78). Статус: DESIGN_ONLY_NO_SQL.

id uuid PK, run_assessment_id uuid FK, enrollment_course_id uuid FK, status text, individual_deadline timestamptz?, additional_attempts integer, extra_time_seconds integer. unique(run_assessment_id,enrollment_course_id). Индивидуальное время и пересдачи.

### assessment.attempts

Источник: [§10.9, строки 80–81](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L80). Статус: DESIGN_ONLY_NO_SQL.

id uuid PK, participation_id uuid FK, attempt_number integer, status text, started_at timestamptz, expires_at timestamptz?, submitted_at timestamptz?, question_order jsonb, answer_option_order jsonb. unique(participation_id,attempt_number). Только одна активная попытка на участие.

### assessment.submissions

Источник: [§10.10, строки 82–83](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L82). Статус: DESIGN_ONLY_NO_SQL.

id uuid PK, attempt_id uuid FK, version_number integer, submitted_by uuid FK, submitted_at timestamptz, content jsonb?, checksum text?, idempotency_key uuid UNIQUE. Отправленная работа после фиксации неизменяема.

### assessment.answers

Источник: [§10.11, строки 84–85](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L84). Статус: DESIGN_ONLY_NO_SQL.

id uuid PK, submission_id uuid FK, assessment_question_id uuid FK, answer jsonb, created_at timestamptz. unique(submission_id,assessment_question_id). Черновики автосохранения — отдельная будущая таблица attempt_drafts, не смешивать с неизменяемой сдачей.

### assessment.submission_files

Источник: [§10.12, строки 86–87](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L86). Статус: DESIGN_ONLY_NO_SQL.

submission_id uuid FK, file_id uuid FK, position integer. composite PK(submission_id,file_id). Расширенные экзамены (индивидуальные сессии, допуск, контроль) могут получить exam_configs позднее; базовые настройки в assessment_versions.settings.

### grading.rubrics

Источник: [§11.1, строки 90–91](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L90). Статус: DESIGN_ONLY_NO_SQL.

id uuid PK, title text, version_number integer, previous_version_id uuid? FK, description text?, max_score numeric(10,4), status text, created_by uuid FK.

### grading.rubric_criteria

Источник: [§11.2, строки 92–93](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L92). Статус: DESIGN_ONLY_NO_SQL.

id uuid PK, rubric_id uuid FK, title text, description text?, max_score numeric(10,4), scoring_levels jsonb, position integer.

### grading.results

Источник: [§11.3, строки 94–95](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L94). Статус: DESIGN_ONLY_NO_SQL.

id uuid PK, submission_id uuid FK, result_number integer, assessment_method text (automatic/manual/hybrid), score/max_score numeric(10,4), passed boolean?, status text (pending/grading/graded/published/superseded/invalidated), graded_by uuid? FK, graded_at/published_at timestamptz?.

### grading.feedback

Источник: [§11.4, строки 96–97](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L96). Статус: DESIGN_ONLY_NO_SQL.

id uuid PK, result_id uuid FK, author_id uuid? FK, feedback_type text, content jsonb, visibility text, created_at timestamptz.

### grading.rubric_scores

Источник: [§11.5, строки 98–99](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L98). Статус: DESIGN_ONLY_NO_SQL.

id uuid PK, result_id/criterion_id uuid FK, score numeric(10,4), comment text?; unique(result_id,criterion_id).

### grading.grade_revisions

Источник: [§11.6, строки 100–101](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L100). Статус: DESIGN_ONLY_NO_SQL.

id uuid PK, participation_id uuid FK, previous_result_id uuid? FK, new_result_id uuid FK, reason text, changed_by uuid FK, changed_at timestamptz.

### grading.gradebook_entries

Источник: [§11.7, строки 102–103](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L102). Статус: DESIGN_ONLY_NO_SQL.

id uuid PK, participation_id uuid FK UNIQUE, selected_result_id uuid? FK, final_score numeric(10,4)?, final_percent numeric(5,2)?, status text, calculated_at timestamptz. Итог по опубликованным результатам и правилу оценки. Среднее может учитывать веса; конкретные веса не утверждены.

### certification.certificate_templates

Источник: [§12.1, строки 106–107](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L106). Статус: DESIGN_ONLY_NO_SQL.

id uuid PK, title text, version_number integer, template_file_id uuid? FK, configuration jsonb, status text.

### certification.certificates

Источник: [§12.2, строки 108–109](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L108). Статус: DESIGN_ONLY_NO_SQL.

id uuid PK, enrollment_id/template_id uuid FK, certificate_number text UNIQUE, verification_token uuid UNIQUE, issued_at timestamptz, issued_by uuid? FK, recipient_snapshot/program_snapshot jsonb, pdf_file_id uuid? FK, status text, revoked_at timestamptz?, revocation_reason text?. Снимки неизменны после выдачи. QR ведёт на публичную проверку с минимальным раскрытием информации.

### automation.event_outbox

Источник: [§13.1, строки 112–113](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L112). Статус: DESIGN_ONLY_NO_SQL.

id uuid PK, event_type text, aggregate_type text, aggregate_id uuid, payload jsonb, occurred_at timestamptz, processed_at timestamptz?, attempts integer, last_error text?. Событие записывается атомарно с бизнес-операцией.

### automation.jobs

Источник: [§13.2, строки 114–115](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L114). Статус: DESIGN_ONLY_NO_SQL.

id uuid PK, job_type text, payload jsonb, status text, priority integer, run_at timestamptz, started_at/finished_at/lease_until timestamptz?, worker_id text?, attempts/max_attempts integer, deduplication_key text? UNIQUE, last_error text?.

### automation.notifications

Источник: [§13.3, строки 116–117](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L116). Статус: DESIGN_ONLY_NO_SQL.

id uuid PK, user_id uuid FK, notification_type/title/body text, metadata jsonb, read_at timestamptz?, created_at timestamptz.

### automation.notification_deliveries

Источник: [§13.4, строки 118–119](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L118). Статус: DESIGN_ONLY_NO_SQL.

id uuid PK, notification_id uuid FK, channel/status text, provider_message_id text?, sent_at timestamptz?, attempts integer, last_error text?.

### system.files

Источник: [§14, строки 123–123](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L123). Статус: DESIGN_ONLY_NO_SQL.

id uuid, bucket/storage_path/original_name/mime_type text, size_bytes bigint, checksum text?, uploaded_by uuid, scan_status text, created_at timestamptz; unique(bucket,storage_path).

### system.settings

Источник: [§14, строки 124–124](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L124). Статус: DESIGN_ONLY_NO_SQL.

key text PK, value jsonb, updated_by uuid?, updated_at timestamptz.

### system.audit_logs

Источник: [§14, строки 125–125](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L125). Статус: DESIGN_ONLY_NO_SQL.

id uuid, actor_id uuid?, action/entity_type text, entity_id uuid?, old_values/new_values jsonb?, request_id uuid?, created_at timestamptz. Защита от изменения обычными пользователями, включая прикладных администраторов; исключать пароли, токены, ключи ответов и лишние ПД.

### system.idempotency_keys

Источник: [§14, строки 126–126](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L126). Статус: DESIGN_ONLY_NO_SQL.

id uuid, actor_id uuid, operation/request_hash text, response jsonb?, created_at/expires_at timestamptz.

## Диаграммы и статусы

[ERD.mmd](ERD.mmd) — actual26-table FK graph из исполненного catalog. [MASTER_CENTRAL_ERD.mmd](MASTER_CENTRAL_ERD.mmd) — точная центральная logical slice S12§15, не все 63 физические relations. Полный список 63 и исходные fields — этот документ/JSON. Исторический TARGET_ERD — v0.9 P reference, не текущая спецификация Assessment/Grading.

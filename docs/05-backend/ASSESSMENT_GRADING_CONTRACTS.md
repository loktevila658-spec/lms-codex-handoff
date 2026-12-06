# Target Assessment / Grading после полного Master Schema

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.


**P, DESIGN_ONLY; ни одна операция здесь не реализована и не проверена runtime.** Это замена упрощённого rc1 target, а не изменение original SQL. Источник: S12 §§7.4,10–11,17–18,22,25.

## Сущности и границы

Assessment → immutable AssessmentVersion → RunAssessment (назначение run) → Participation (связь assignment и enrollment_course, индивидуальные overrides) → Attempt → immutable Submission → Result → publication/GradebookEntry; GradeRevision связывает previous/new Result в Participation. Файлы — submission_files, feedback — отдельные строки results, rubric scores — rubric criteria. Не вводить отдельную таблицу assessments.submissions с прямыми run_assessment_id/enrollment_course_id и изменяемым score/review status по старому rc1 черновику.

Принадлежность проверяется по всей цепи run_assessment.course_run ↔ enrollment_course.course_run, participation → attempt → submission → result. Тип задания не меняет эту цепь: text/file work использует Participation/Attempt, quiz позже добавляет assessment_questions/questions/options/answer_keys/answers. Programming runner вне MVP.

## Предлагаемое минимальное M2 поведение

Для обычной ручной работы — одна Participation на run_assessment+enrollment_course, разрешённая Attempt и одна финальная Submission в ней. Повтор той же команды с тем же ключом возвращает сохранённый результат. После сдачи content/files/checksum не меняются; новый допуск/пересдача — отдельная разрешённая Attempt. Это **P ограничение MVP**, не утверждение, что полная спецификация исключает несколько Submission.version_number. До поддержки нескольких версий — Q16; autosave-drafts не смешивать с официальной сдачей.

Сервер рассчитывает доступ, дедлайн и число попыток с individual_deadline/additional_attempts/extra_time_seconds; отрицательные overrides запрещаются P constraints. Создание попытки сериализуется по Participation; partial UNIQUE предикат использует утверждённые active statuses (Q15), а не выдуманный enum из ненаписанного SQL. Время и completion — серверные, browser timer не авторитет.

## Предлагаемый HTTP/service contract M2

Все writes требуют verified active actor, permission/scope, AAL где нужно, Idempotency-Key, CSRF/Origin при cookie flow; mutable commands имеют expectedRevision после row_version delta. Actor и maxScore не принимаются как доверенные значения клиента. Ниже проектные сигнатуры, не source RPC.

| Method / path | Input | Preconditions | Output / atomic effect |
|---|---|---|---|
| POST /run-assessments/{id}/participations | enrollmentCourseId | registrar/teacher scoped assignment, тот же run, unique membership | ParticipationDTO; допускается provisioning из enrollment command по отдельному правилу |
| POST /participations/{id}/attempts | idempotency header | self access, window/deadline, attempts remaining, no active attempt | AttemptDTO id/number/serverExpiresAt; lock+limit+unique |
| POST /attempts/{id}/submissions | content{schemaVersion,text?},fileIds[],checksum? | self ownership; разрешённая active attempt; файлы ready/own; body hash server-validated | 201 SubmissionDTO id/attemptId/versionNumber/submittedAt; immutable payload/files; attempt transition + audit/outbox в одной transaction |
| POST /submissions/{id}/results | score,feedback?,rubricScores? | teacher scoped; score в диапазоне версии; rubric criteria принадлежат rubric version | ResultDTO id/resultNumber/status; draft result+feedback, submission не меняется |
| POST /results/{id}/publish | expectedRevision | grades.publish scope, graded completeness, no answer-key disclosure | PublishedResultDTO; publication+gradebook selection+audit/outbox atomic |
| POST /participations/{id}/grade-revisions | previousResultId,newResultId,reason,expectedRevision | оба результата этой Participation, new result valid, обязательная причина | GradeRevisionDTO; previous result preserved/superseded, selection revised атомарно |
| GET /participations/{id}/results | cursor/limit | self или scoped teacher | Self только published и разрешённые feedback; raw answer_keys никогда не DTO |

Результат не хранит доверенный введённый max_score: он фиксируется из assigned assessment version. Result.score/max_score, rubric_scores и gradebook outputs не должны противоречить друг другу. Перед migration задать UNIQUE(submission_id,result_number), точные bounds/rounding и FK/context strategy; это P constraints, ещё не созданные в БД.

## Publication, пересчёт и история

Публикация оценки — отдельная операция, не изменение status официальной Submission. grade_revisions хранит participation_id,previous_result_id,new_result_id,reason,changed_by,changed_at из S12, а не заменяет Result колонками score/feedback. Сам факт появления нового Result не делает его видимым ученику.

first/last/best/average выбираются по зафиксированной grading_policy и только допустимым опубликованным результатам. Для average selected_result_id может быть null; final_score/percent — производные, нужна воспроизводимая фиксация использованных результатов/политики и rounding. Весов S12 не утверждает. Не подменять average последним Result; Q17 обязателен перед aggregate grading, до этого соответствующая опция disabled.

## Error/negative acceptance

409: active attempt conflict, attempt limit, revision/idempotency conflict; 422: invalid score/files/rubric; 403/404: denied/foreign context; deadline errors имеют stable domain code. Повтор доставки completion/grade event не меняет итог повторно.

Обязательные NOT_RUN тесты: две конкурентные attempts при одном допуске; foreign participation/attempt/submission/file/result; immutable submission UPDATE/DELETE/files replacement; draft grade invisibility; cross-participation grade revision; only published results in selection; replay публикации и gradebook пересчёта; keys не попадают в prompt/config DTO. Источник S12 не считается passing suite.

## Принятые в документе P defaults для последовательной реализации

Чтобы контракты не оставались двусмысленными, v1.0 задаёт **предлагаемые проектные значения**, которые будущая задача должна проверить/при необходимости изменить отдельным ADR, а не угадывать.

- Q15: Attempt.status ∈ in_progress/submitted/expired/cancelled; только in_progress активен. P partial UNIQUE(participation_id) WHERE status='in_progress', lock Participation при start/submit/expire; server time. Это ещё не source SQL и не выполненный CHECK.
- Q16: M2 разрешает одну official Submission с version_number=1 на Attempt; UNIQUE(attempt_id,version_number), повтор command возвращает snapshot, другая сдача в закрытую attempt→409. Множественные official versions/resubmission внутри attempt deferred, новая пересдача — новый разрешённый Attempt. Auto-save drafts отдельно и не входят в 63.
- Q17: M2 manual default grading_policy=best, ties — последняя допустимая опубликованная попытка по(server submitted_at,attempt_number,submission_id). First/last могут внедряться по story; average/weights disabled до спецификации aggregate evidence/rounding. Final percent рассчитывается сервером из score/max_score, отображение округляет, source numeric(10,4) не заменяется floating-point. При изменении policy — новая version/явный audit workflow.

Эти P defaults сужают MVP, не объявляют исторический источник изменённым или всю будущую Assessment функциональность реализованной. Review-before-migration обязателен как техническая задача, не новый автоматический approval flow.

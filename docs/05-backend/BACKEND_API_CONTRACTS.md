# Backend и API contracts

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.


P: application services используются Route Handlers/Server Actions, не зависят от UI. Authorization в service и DB API; input validation до транзакции. AuthService — provider adapter; PermissionService — общий predicate; EnrollmentService/PublishingService/LearningService — бизнес-команды; AuditService/outbox writer атомарны с ними. Серверный actor выводится из verified identity, не из body.

## Общий HTTP контракт

Base `/api/v1`; JSON UTF-8; даты RFC3339 UTC; uuid для идентификаторов. Авторизация — защищённая SSR cookie session установленного Supabase SSR SDK; exact cookie names и lifecycle определяются в B05. Все state-changing endpoints проверяют Origin и CSRF token (`X-CSRF-Token`), SameSite/HTTPS. Не кэшировать private ответы: Cache-Control private,no-store. При прямом bearer/RPC доступе эквивалентные проверки actor/AAL/scope обязательны.

Response success `{data: <DTO>, requestId: uuid}`; list `{data: [], page: {nextCursor: string|null}, requestId}`. Error `{error:{code:string,message:string,fields?:object},requestId}` без SQL/provider secret. Unknown foreign object обычно 404; 403 применяется к отсутствию permission на тип операции. 401 unauthenticated, 403 forbidden/MFA_REQUIRED/SESSION_EXPIRED, 404 NOT_FOUND, 409 CONFLICT/CAPACITY_REACHED/REVISION_CONFLICT/IDEMPOTENCY_CONFLICT, 422 VALIDATION_ERROR, 429 RATE_LIMITED с Retry-After, 503 DEPENDENCY_UNAVAILABLE. Request ID генерируется/валидируется сервером.

Для write команд `Idempotency-Key` (uuid, максимум 128 символов) связан с actor+operation+request_hash; одинаковый key/body возвращает прежний результат, другое body→409. TTL P 24h, с durable unique business constraints и после истечения. Параллельные повторы сериализуются. Revision в mutable command защищает от потери обновления. Cursor opaque, stable sort (created_at,id), limit default=25/max=100; фильтры allowlist, не произвольный SQL.

## Операции M1

| Метод / path | Input | Permission / условия | Output / события |
|---|---|---|---|
| GET /me | — | active verified profile; MFA gate metadata доступно до AAL2 | ProfileDTO id/displayName/workspaces/requiredAal/currentAal; без tokens |
| POST /invitations | email, studentId? | users.invite G + AAL2; no public signup | 202 InvitationDTO id/state/expiresAt; user.invited |
| POST /students | studentNumber, firstName, lastName | students.write G + AAL2; minimal PII | 201 StudentDTO id/studentNumber/status/revision; student.created |
| POST /enrollments | studentId, groupId | enrollments.create G + AAL2; M1 active student/group; BR03/04/08 | 201 EnrollmentDTO id/studentId/groupId/status/revision; student.enrolled |
| POST /course-versions/{id}/publish | expectedRevision | content.publish S + AAL2; validate full tree | PublishedVersionDTO id/status/publishedAt/revision; course.published |
| GET /my/course-runs | limit,cursor | student self; active enrollment and window | RunSummaryDTO id/title/courseVersionId/accessUntil/status; filtered |
| GET /course-runs/{runId}/lessons/{placementId} | — | self access OR staff scoped preview; exact placement chain | LessonDTO title/blocks/completion; no answer keys |
| POST /course-runs/{runId}/lessons/{placementId}/complete | enrollmentCourseId | self active; manual rule; locked/time guard | CompletionDTO status/completedAt/progressPercent; lesson.completed |

## Следующие операции M2

| Метод / path | Контракт и ограничение |
|---|---|
| POST /users/{id}/suspend | reason,expectedRevision; users.suspend+AAL2; не последнего admin; 200 status; user.suspended |
| POST /me/sessions/revoke | sessionId либо scope=all; self, recent verification; 202 state; проверить app denial независимо от provider |
| GET /security/events | from,to,userId?,outcome?,cursor; security.events.read; SecurityEventDTO с nullable ip, source, occurredAt, ingestedAt |
| POST /enrollments/{id}/withdraw | reason,expectedRevision; registrar; BR05; 200 status; student.withdrawn |
| POST /sessions | runId,teacherId,roomId?,startsAt,endsAt,mode; runs.manage; conflict teacher/room→409 |
| PUT /sessions/{id}/attendance/{enrollmentCourseId} | status,expectedRevision; attendance.mark scoped; same run |
| POST /participations/{id}/attempts | Self, allowed window/attempt limit, unique active; see ASSESSMENT_GRADING_CONTRACTS |
| POST /attempts/{id}/submissions | Immutable content/files, self ownership, Idempotency-Key;201 SubmissionDTO |
| POST /submissions/{id}/results | score/feedback/rubric; scoped teacher; new Result, submission unchanged |
| POST /results/{id}/publish | expectedRevision; grades.publish scope; publication+gradebook+audit/outbox atomic |
| POST /participations/{id}/grade-revisions | previousResultId,newResultId,reason; preserve both results, scoped teacher |
| POST /files/upload-ticket | resourceType/resourceId,name,mime,size; ownership/limits; 201 private ticket; file quarantined |
| POST /files/{id}/finalize | checksum; verify actual size/mime/scan; 202 pending scan; download denied before ready |
| POST /imports/students/dry-run | fileId, mapping; registrar; 202 job; no invitations |
| POST /imports/{id}/commit | sourceHash,expectedRevision,invite=false; registrar; 202 job; no silent row substitution |
| POST /exports | type, filters; reports.export appropriate scope; 202 job; expiring private result |

В M2 детализация схем и OpenAPI добавляется одновременно с соответствующей story, до реализации. Контракты выше — минимальные границы; не выдавать partial OpenAPI за полную спецификацию всех будущих модулей.

## RPC compatibility — уточнено

Все пять фактических сигнатур и расхождения с target HTTP описаны в [BASELINE_TARGET_CONTRACT.md](BASELINE_TARGET_CONTRACT.md). UUID/text PK, pending/suspended статусы и block types source сохраняются. HTTP API, idempotency, revision, pagination и BFF не реализованы. Оригинальный enroll_student возвращает только uuid без ec/audit/outbox; ниже описан требуемый target, а не существующий SQL.

## Пример enrollment

Request body: `{"studentId":"00000000-0000-4000-8000-000000000101","groupId":"00000000-0000-4000-8000-000000000201"}`. Сервер находит actor самостоятельно; блокирует group; проверяет capacity/status; создаёт active enrollment и active enrollment_courses только для разрешённых active runs с published version; пишет audit/outbox; commit. Ошибка любой привязки откатывает всё. Если legacy foundation не поддерживает provisioning в одной транзакции, это отдельная доработка, не UI workaround.

## Асинхронность и наблюдаемость

Invitation/import/export возвращают 202 + job/invitation id; состояние pending/running/succeeded/failed доступно только создателю или scoped operator. Correlation requestId связывает HTTP, DB audit и worker; retry не меняет actor. Logs структурированы, payload минимизирован; учебный текст в технические логи не попадает.

## Точные prerequisites v1.0-rc1

OpenAPI target приведён к baseline status values и block type rich_text/link/document. Поля revision/expectedRevision требуют отдельного row_version schema delta; их нельзя вычислить из отсутствующей колонки. Rich text M1 содержит plain structured text schemaVersion=1; произвольный HTML не разрешён. Document только после private storage. Поддержка остальных 9 исходных block types не включена автоматически. All auth/RPC failures map through server domain errors, not raw SQLSTATE display.


## S12 canonical domains

M1 OpenAPI остаётся DESIGN_ONLY и не реализует source RPC. M2 official submission теперь проходит через participation/attempt; новая схема контрактов в ASSESSMENT_GRADING_CONTRACTS.md имеет приоритет над прежними rc1 simplified proposal. Registry idempotency header mapping требует Q14; нельзя угадывать key column. Business outbox называется automation.event_outbox, retry/leases — automation.jobs. Payload/file metadata schema naming из S12 см. STORAGE_AUTOMATION.

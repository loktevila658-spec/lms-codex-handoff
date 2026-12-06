# RBAC, контексты и RLS

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.


Предлагаемая модель. `G` — весь центр по конкретному permission, `S` — только назначенные group/run/course, `O` — собственные данные, `—` — deny. Административная роль не означает автоматическое чтение учебных работ. Backend вычисляет union разрешённых прав; scoped право не повышается до global.

| Permission | Admin | Registrar | Methodologist | Teacher | Student | Security auditor |
|---|---|---|---|---|---|---|
| users.invite/suspend | G | — | — | — | — | — |
| roles.grant/revoke | G* | — | — | — | — | — |
| students.read/write | — | G | — | S read | O read | — |
| enrollments.create/withdraw | — | G | — | — | — | — |
| content.edit/publish | — | — | S | — | — | — |
| runs.manage | — | G | — | — | — | — |
| lessons.read | — | — | S preview | S | O available | — |
| progress.complete | — | — | — | — | O | — |
| attendance.mark | — | — | — | S | — | — |
| submissions.read/grade | — | — | — | S | O published results | — |
| grades.publish | — | — | — | S | — | — |
| security.events.read | G | — | — | — | O history | G |
| sessions.revoke | G | — | — | — | O | — |
| reports.export | — | G SIS | — | S academic | O results | G security |

*Grant/revoke привилегий требует AAL2, запрета собственного повышения, контроля последнего активного администратора; initial bootstrap — отдельная локальная процедура с аудитом. Security auditor имеет read-only роль, не security administrator.

## Единый predicate

Authenticated subject → active profile → non-revoked session + session policy → достаточный AAL для операции → permission → scope → resource context → lifecycle/time window. NULL auth.uid/неизвестный scope/истёкшая role всегда deny. Роль клиента, user_metadata и workspace switcher не источники доверия. Staff+student получает объединение scoped grants, но staff session policy применяется как более строгая.

## Политики по сущностям

| Сущность | SELECT | INSERT/UPDATE/DELETE |
|---|---|---|
| profiles/preferences | Self limited fields; staff через permission DTO | Self allowlist prefs; status/roles только command |
| students/enrollments | Registrar G; teacher назначенный run minimum fields; student self | Только commands с scope и BR |
| published content | Methodologist scope; teacher assigned run; active enrollment within window | Только draft editor; publish command; immutable tree |
| progress/submission | Student self и teacher assigned run | Self permitted command; teacher отдельная grading operation |
| answer keys | Только grading server | Только authoring command; learner deny |
| draft grades | Teacher assigned run | Grade/publish transaction |
| audit/security | Отдельный security permission; self sanitized subset | Ingestion/audit writer; no ordinary mutation |
| storage.objects | Через policy/короткий signed URL после resource check | Upload ticket, quarantine, finalize |

PostgreSQL RLS и grants — разные барьеры; нужны оба. API schema exposure также проверяется отдельно. `USING` ограничивает существующие строки, `WITH CHECK` новые значения/контекст; тестировать смену owner/group через UPDATE. Views и функции проверять на обход RLS. В Supabase service keys могут обходить RLS; не передавать их браузеру. [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security).

Для всех exposed functions: запрет EXECUTE PUBLIC по умолчанию, explicit allowlist; wrapper проверяет identity/status/AAL/scope, возвращает минимальный DTO. SECURITY DEFINER имеет отдельный review: owner privileges, fixed search_path, отсутствие dynamic SQL из input. [Database functions](https://supabase.com/docs/guides/database/functions).

Негативная матрица: anon; inactive; student A/B одной и разных групп; teacher own/foreign; expired role; AAL1 admin; revoked session; worker; service role не применяется как доказательство RLS. Для каждого CRUD/RPC тестировать read, insert, update, reparent, delete и отсутствие бокового раскрытия количества строк.

## Фактический RBAC/RLS baseline

Вышеприведённая матрица — предлагаемый granular target. В ZIP другой, более грубый permission registry: academic.read/manage, content.read/manage/publish, delivery.read/manage, identity.manage. Пять code-PK roles: super_admin/admin/director/teacher/methodologist; student определяется ownership. Admin получает все seeded permissions кроме identity.manage; super_admin — все. Для invite/suspend потребуется identity.manage либо отдельная явная permission migration, автоматических aliases users.invite/roles.grant нет.

Все 26 таблиц closed, RLS enabled, policies=0. В текущих RPC table-owner bypass ожидаем и компенсируется explicit checks. Auth active/scope/expiry подтвердились локально; MFA/session policy не реализованы. Actual permission rows — catalog.json; F02/F03/F09 и candidate owner impact — обязательны перед усилением. Ни UI matrix, ни BFF middleware не закрывают доступный authenticated RPC.

## S12 Assessment/Grading predicates

Для каждого доступа проверить полную цепь assignment.run = enrollment_course.run; participation→attempt→submission→result. Student читает только свои разрешённые attempts, own official submissions и published results/разрешённый feedback. Keys и grading_config не попадают в student prompt/config DTO. Teacher scope выводится из assigned group/run, не произвольного participationId. GradeRevision.previous/new Result оба этой Participation; rubric criterion принадлежит assigned rubric version. System jobs/outbox доступны только узкому worker. Эти predicates — target obligations, не существующие policies из source. Иллюстрация direct RLS в S12§18 не открывает schemas и не заменяет нынешнюю RPC-only границу.

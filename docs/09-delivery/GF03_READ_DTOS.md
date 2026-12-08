# GF03 — read-only DTO projections трёх baseline RPC

Дата:2026-12-08. Статус: **IMPLEMENTED; UNIT_TESTS_PASS**. GitHub CI учитывается отдельно по фактическому commit/run. Политика: [ADR-012](../02-architecture/adr/ADR-012.md). Цикл основан на [GF02](GF02_RPC_CONTRACTS.md); его draft PR ещё не merged, поэтому GF03 оформлен отдельной stacked-веткой с base=feat/gf02-rpc-contracts.

## Реализация

[read-dtos.ts](../../src/foundation/read-dtos.ts) принимает unknown **нормализованные полные DB rowsets**, проверяет их существующими GF02 guards и создаёт новые frozen DTO. Это не HTTP route/client, не Supabase SDK adapter и не PermissionService.

| Projection | Full actual input | Output |
|---|---|---|
| projectMyProfile | my_profile rows0..1: id,first_name,last_name,locale,timezone | MyProfileReadDto либо null |
| projectEnrollments | list_enrollments rows: id,student_id,first_name,last_name,status | readonly EnrollmentListItemDto[] |
| projectMyCourseRuns | my_course_runs rows: enrollment_course_id,course_run_id,title,course_version_id | readonly MyCourseRunListItemDto[] |

Имена snake_case становятся camelCase. Profile/enrollment displayName вычисляется из непустых first_name и last_name, соединённых одним пробелом; source поля сохраняются буквально, без trim/case folding/локализации, guessed middle name или fallback identity. Оба пустых имени дают пустой displayName. Это display projection из [baseline contract](../05-backend/BASELINE_TARGET_CONTRACT.md), не новая DB колонка и не синхронизация имён.

Course run DTO содержит только четыре source поля. Не добавляются неизвестные groupId/status/accessMode/isAccessible/revision; не создаётся полный target EnrollmentDTO/StudentDTO из неполной actual выборки. Никаких default revision=1, role/workspace из profile response или вывода access rights из имени/статуса. Входные enrollment statuses сохраняются без aliases/переходов.

## Граница данных

Результат — discriminated union `{ok:true,value}` либо `{ok:false,error:{code:'INVALID_READ_RPC_RESULT'}}`. `[]` для профиля даёт успешный null, для списков — успешный []. Это не HTTP401/403/404 и не доказательство существования/отсутствия аккаунта или разрешения. Raw null/undefined/SDK envelopes — ошибка формы, не допустимая пустая выборка. Ошибка не содержит входные данные, tokens, имена или provider exception.

Вначале снимается snapshot собственных enumerable data properties через descriptors; обход не использует source getters, property get traps, iterators, toJSON или coercion. Сохраняются все поля для последующей exact-shape проверки: неожиданные/sensitive columns не игнорируются и не попадают в DTO — весь результат отвергается. Row содержит только строки в этих трёх actual shapes; null/объекты не копируются как допустимые значения. После валидации проекция читает свою копию, не переобращается к исходному Proxy. Reflective traps могут выполняться и бросать исключения; такие ошибки превращаются в generic invalid. Это не sandbox для произвольного JS в одном процессе и не обещание защиты от всех Proxy side effects.

DTO objects, arrays и result wrappers frozen; input не замораживается и не изменяется. Subsequent mutation исходных rows/arrays не меняет готовый DTO. Строки остаются plain text: HTML rendering/escaping/XSS policy этот модуль не реализует. Нет row-limit/pagination policy сверх profile cardinality0..1 из GF02; source lists пока unpaged.

## Проверки и ограничения

[11 новых тестов](../../tests/foundation/read-dtos.test.ts): exact DTO fields/Unicode/empty names; empty vs invalid vs authorization semantics; все6enrollment statuses; порядок/IDs; отсутствие invented fields; whole-result failure вместо partial rows; sensitive-column rejection и отсутствие input в error; getters/toJSON/iterators; snapshot вместо Proxy get; detached/frozen outputs с сохранением input; malformed arrays, cycles, inherited rows и revoked proxies. Всего26unit tests с GF01/GF02 PASS на существующем Node24.15.0 без локальных dependency installs/server/БД.

Source typecheck выполняется существующим GitHub Actions/locked TypeScript5.9.3; результаты фиксируются фактическим CI run, не наличием workflow. Test files по-прежнему проверяются runtime node:test; tsc охватывает src. Original SQL/catalog читаются предыдущими tests как текст; SQL не исполняется.

NOT_RUN: HTTP/provider/auth/access checks, SQL/migrations/candidates, DB/Auth/JWT/MFA/session/RLS/security/G1, UI/production/deploy. Q14–Q17 OPEN. Не добавлены write commands/idempotency/revision semantics, credentials, provider executor, request mocking под видом real integration, новые grants или permissions. Источники/ADR/старое evidence неизменны. Следующий небольшой code cycle может задать provider-neutral read-port интерфейс для этих трёх RPC и обработку typed outcomes через in-memory fake tests, явно отделённые от реального integration gate. На hosting, HTTP, UI и SQL GF03 автоматически не переходит.

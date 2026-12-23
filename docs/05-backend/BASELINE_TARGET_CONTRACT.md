# Согласование DB / API / Backend / Frontend

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.


Этот документ имеет приоритет над предположениями v0.9 о фактических сигнатурах. Он **не объявляет HTTP API реализованным**.

## Точный DB API baseline

| RPC | Args | Returns | Authorization / errors |
|---|---|---|---|
| api.my_profile | none | table(id uuid,first_name text,last_name text,locale text,timezone text) | active own subject; иначе 0 rows |
| api.list_enrollments | p_group uuid | table(id uuid,student_id uuid,first_name text,last_name text,status text) | active + global academic.read / group academic.read / own student; foreign→0 rows; без pagination |
| api.my_course_runs | none | table(enrollment_course_id uuid,course_run_id uuid,title text,course_version_id uuid) | active profile/student/enrollment/ec/run + ec window; остальные gates отсутствуют |
| api.enroll_student | p_student uuid,p_group uuid | uuid | global academic.manage; group recruiting/active, active student, capacity lock; forbidden 42501, validation P0001, duplicate23505; нет provisioning/audit/key |
| api.publish_course | p_version uuid | void | global либо course content.publish; parent FOR UPDATE; missing/forbidden42501, not draft P0001 |

Все 5 SECURITY DEFINER с search_path=''; предоставлены authenticated. Нет lesson read/complete, invite, sessions, MFA или write SIS CRUD RPC. Пример старого чата list_enrollments() без args был неполным: нужен p_group.

## Согласованный target M1, пока P

| Frontend / HTTP DTO | DB/service mapping | Что требуется до реализации |
|---|---|---|
| displayName | first_name + last_name projection | Не добавлять display_name колонку ради UI |
| User role/workspaces | trusted global/group/course assignments; student ownership | Новый PermissionService; не из my_profile response и не из client metadata |
| StudentDTO.status | active,inactive,archived | Использовать actual enum; revision только после schema delta |
| EnrollmentDTO.status | pending,active,suspended,completed,withdrawn,cancelled | Target openapi обновлён; M1 создаёт active только в active group после F15 решения |
| expectedRevision / DTO revision | proposed row_version column, internal name отличается от DTO | Отдельная migration на изменяемых агрегатах, затем optimistic checks; существующего поля нет |
| Lesson block.type | rich_text/link/document | Текст/ссылка/файл — labels UI; text/file в БД не вставлять |
| rich_text content | schemaVersion=1,text:string | M1 plain structured text; HTML не исполнять; rich editor позже |
| link content | schemaVersion=1,url:https,title | URL scheme validation; сервер не fetch произвольные ссылки |
| document content | schemaVersion=1,fileId:uuid,title | Только после B13, authorized ready file id, не signed URL в JSON |
| Enrollment command | baseline RPC недостаточна | F04/F07/F13: atomic ec + audit/outbox + idempotency |
| Lesson view/complete | отсутствуют | Новые scoped RPC/service и learning tables после foundation gate |
| Publish response | source RPC void | Возвращать DTO read-back внутри согласованной транзакции/обновлённой RPC, с revision |
| Security Center/session actions | отсутствуют | Provider integration + security read model, не запрос auth.* из браузера |
| HTTP errors/pagination | baseline SQLSTATE/P0001 и unpaged rows | BFF stable domain errors, limit/cursor в DB запросе; нельзя fetch-all ради client pagination |

OpenAPI `openapi-m1.json`: DESIGN_ONLY, non-implemented target после перечисленных schema/service changes, не client generation для действующего baseline. Авторизация SSR cookie/CSRF потребует фактического SDK config. PostgREST не превращает source RPC автоматически в описанный HTTP BFF.

## Backend trust boundary

До закрытия F02/F03 нельзя считать BFF middleware достаточным: authenticated имеет EXECUTE на source api и может обойти Next.js. Либо все требуемые predicates реализуются внутри доступных RPC, либо меняются grants/исполнитель и вводится проверяемая server-only DB boundary. Не использовать service_role как обход недоделанной авторизации.

UI страницы/page map остаются target, ни одна не реализована. Published version read-only; retired screen/action не включать. AAL1 privileged user видит только MFA flow/self security, пока API/DB deny не реализован безопасность UI не готова. Account archived/suspended оба deny в baseline active_user.


## Полный source S12 получен

Full Master §§1–26 теперь доступен, baseline RPC signatures выше неизменны. Для новых сущностей current target следует MASTER_SCHEMA_RECONCILIATION + ASSESSMENT_GRADING_CONTRACTS. Direct Submission(run_assessment_id,enrollment_course_id) и mutable grade revision score model из rc1 не создавать. Outbox canonical automation.event_outbox; idempotency key semantics Q14 открыта. Actual schema/type генерация по пяти migrations остаётся отдельно от 63 target design.

## P v1.0 idempotency field contract

P v1.0: system.idempotency_keys получает отдельный request_key uuid и UNIQUE(actor_id,operation,request_key); id остаётся surrogate uuid. Ключ связан с request_hash; same key/different hash→409. TTL24h предварительный; business unique constraints сохраняют эффект после expiry. Это явная source extension, не existing DDL.

## GF02 — исполняемые actual data contracts,2026-12-08

[Модуль](../../src/foundation/rpc-contracts.ts) и [GF02](../09-delivery/GF02_RPC_CONTRACTS.md) реализуют typed shapes/guards пяти original RPC, без DB executor или HTTP routes. Полные baseline row projections, SQL-representable explicit null args и normalized JS void отделены от будущего HTTP/SDK wire adapter. Нет idempotency/revision fields, новые target сигнатуры не выдаются за actual. Runtime authorization/HTTP payloads/void normalization ещё не проверены; security findings/G1 и Q14–17 остаются OPEN.

## GF03 — DTO read projections,2026-12-08

[Read DTO module](../../src/foundation/read-dtos.ts) и [GF03](../09-delivery/GF03_READ_DTOS.md) переводят полные normalized results трёх actual read RPC в camelCase read-only DTO. DisplayName — проекция first/last, не новая колонка. Profile[]→null и list[]→[] не превращаются в HTTP/auth decisions; malformed/extra-field data возвращают generic validation failure без echo. Нет выдуманных revision/group/status/access полей. Код не исполняет RPC, не читает SDK envelopes и не закрывает security/G1.

## GF04 — read service,2026-12-08

[Read service](../../src/foundation/read-service.ts) и [контракт GF04](../09-delivery/GF04_READ_SERVICE.md) задают три read метода с exact argument snapshot, single source call и GF03 projection. Port получает normalized data от будущего trusted adapter; этот adapter и identity/authorization boundary не реализованы. Source rejection не содержит provider details; invalid rows не превращаются в empty success. Runtime gates остаются OPEN.

## GF05 — dormant hosted read adapter,2026-12-08

[HTTP port](../../src/foundation/supabase-read-port.ts) реализует GF04 read interface по [GF05](../09-delivery/GF05_SUPABASE_READ_ADAPTER.md): POST api RPC с user JWT и отдельным publishable key, complete bounded JSON rows. Credentials/identity verification получает будущая trusted Auth boundary; JWT syntax не является verification. Реальные RPC/wire compatibility пока NOT_RUN. Limit/unknown-count failure не подменяется полным списком; pagination отдельно.

# Последовательный backlog для Codex

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.

## Текущая стратегия — GitHub-first, 2026-12-06

[ADR-012](../02-architecture/adr/ADR-012.md): local Supabase/PostgreSQL/Docker больше не используются для LMS. Старые R02-a/b/c local descriptions ниже — исторические, не команды к возобновлению. Provider/security gates остаются OPEN и переносятся в отдельную будущую hosting task с новым разрешением.

| Task | Current status |
|---|---|
| CLEANUP-R02-a | [Отдельный cleanup report](R02_A_CLEANUP.md); historical runtime NOT_RUN не меняется |
| GF01 | IMPLEMENTED: [typed canonical codes/tests/CI](GF01_COMPATIBILITY.md); GitHub CI outcome фиксируется по реальному run |
| GF02 | IMPLEMENTED: [actual RPC typed contracts/guards](GF02_RPC_CONTRACTS.md);15unit PASS, CI outcome отдельно; no executor/provider |
| GF03 | IMPLEMENTED: [read-only DTO projections](GF03_READ_DTOS.md);26unit PASS, CI separately; stacked on GF02, no merge/provider |
| GF04 | IMPLEMENTED: [provider-neutral read service](GF04_READ_SERVICE.md);37unit PASS, CI separately; no provider/Auth adapter |
| GF05 | IMPLEMENTED: [Supabase read adapter](GF05_SUPABASE_READ_ADAPTER.md);48unit PASS, CI separately; RPC integration NOT_RUN |
| GH-PROVIDER | [Baseline installed/catalog PASS](GH_PROVIDER_INSTALL_RESULT.md); real Auth/JWT/MFA/session/G1 OPEN |
| AUTH01-a | [Provider login verified](AUTH01_ERROR_COMPATIBILITY.md):7cases+cleanup PASS, limited scope |

## Текущее состояние и следующий готовый цикл

Исходные 21 task ID B00–B20 сохранены; их детализация ниже используется после подготовительных R задач. Все letter-подзадачи выполняются отдельно, с reviewable diff и evidence. Приложение в этой ревизии не реализуется.

| Task | Статус после аудита |
|---|---|
| B00 | ZIP/originals preserved; S12 §§1–26 received+hashed+reconciled, source coverage closed |
| B01-a..e | STATIC_REVIEWED всех пяти SQL, findings recorded |
| B02 | Native audit lock preserved; CLI3.5.0/config acquired, provider startup BLOCKED; app toolchain не выбран |
| B03-a..f | Native clean installs/RLS/RPC/constraints/concurrency partly passed; full Supabase/JWT/upgrade incomplete |
| B04–B20 | NOT_STARTED, приложение не создавалось |

## Приоритетный backlog исправления фундамента

| Порядок | Маленькая задача | Зависимость | Проверяемый результат |
|---|---|---|---|
| R00-a | DONE: принять/hash S12 §§1–26 | Пользовательский source получен | source-manifest,26 chapters,63 unique names |
| R00-b | DONE_DOC: сопоставить S12 с 26 baseline/63 target | R00-a | Reconciliation, decision matrix, full M2 chain; acceptance решений отдельно |
| R01-a | REVIEWED / APPROVED_LIMITED_SCOPE: existing keys/statuses/block types; ADR-011 | Actual crosswalk | [Review ledger](../00-governance/R01_A_COMPATIBILITY_PROPOSAL.md); ADR-011 limited approval, SQL unchanged |
| R01-b | Решить curriculum snapshot/freeze | F06 | Один ADR, migration/backfill acceptance |
| R01-c | Решить recruiting activation/access after completion/upcoming metadata | F08/F15,Q04 | State/permission matrix без двусмысленности |
| R01-d | Выбрать idempotency registry key/constraint | Q14 / MD09 / F16 | Explicit id-as-key либо request_key+scoped unique; align HTTP |
| R01-e | Принять S12 Assessment chain и minimum manual scope | ADR-009 / F17 | Participation/Attempt/Submission/Result preserved; Q15–17 gated before M2 |
| R02-a | BLOCKED: low peak disk / Docker metadata read-only; provider runtime NOT_RUN | Source facts; owner execution authorization2026-12-06 | [Exact task и acceptance](R02_A_LOCAL_SUPABASE_TASK.md); [Execution report](R02_A_EXECUTION_REPORT.md); R02-b NOT_READY |
| R02-b | Применить originals на полном local Supabase | R02-a | 001–005 + smoke, exact catalog/HTTP schema exposure |
| R02-c | Real JWT own/foreign/expired/suspended matrix | R02-b | PostgREST allow/deny evidence, no shim as substitute |
| R03-a | Выбрать dedicated owner/grants model | R02-b | ADR + least privilege, auth usage, owner/RLS boundary |
| R03-b | Review/promote006 или оформить альтернативу | R01-a,R03-a | Empty publication tests + positive paths; original unchanged |
| R03-c | Review/promote007 для approved owner | R03-a | Default execute deny future api/private function; legitimate grants preserved |
| R04-a | Добавить AAL predicate к exposed privileged RPC | R02-c,R03-a | Real AAL1 deny/AAL2 allow и direct RPC bypass test |
| R04-b | Реализовать trusted session revocation gate | R04-a | Старый настоящий JWT после revoke не работает в DB/API |
| R04-c | Утвердить/test staff idle/absolute policy | R04-b,Q07 | Cross-device/clock/store failure и recovery tests |
| R05-a | Добавить system.audit_logs/idempotency + automation.event_outbox/jobs + minimal row_version отдельными подзадачами | R03/R04,R01-d | Transactional rollback, no secrets, real revision conflicts |
| R05-b | Минимальная invitation/provider provisioning saga | R05-a | Pending/sent/failed/reconcile; no duplicate identity |
| R06-a | Новый идемпотентный enrollment command с ec | R01-c,R05-a | Same key, last-place race, full rollback, published active runs only |
| R06-b | Обновить typed DB/HTTP contracts и close F10 mapping | R06-a | Generated types match schema, no missing revision assumptions |
| R07 | Подтвердить G1 и границы remaining findings | R02–R06 | Summary actual PASS/skip/remaining, никаких MFA/session claims без tests |

После R07 и отдельного старта приложения — последовательность B04/B05/B06 (использовать уже готовые R04/R05 модули, не дублировать) → B07/B08 → B09 → B10 → B11 → B12: вход/приглашение, зачисление, урок, completion. Полный consolidated S12 получен, source blocker закрыт. Выпуск документации 1.0 не означает, что все P приняты; full Supabase G1 и security gaps остаются независимыми gates.

## Сохранённая детализация B00–B20

Следующие описания — target работ. Фактический выполненный объём указан в таблице статусов выше; старые зависимости читать вместе с R prerequisites.

## B00 — Получить и зафиксировать источники

Зависимости: —.

Объём: Получить ZIP/полную Master Schema, проверить archive paths, сохранить original hashes.

Готово, когда: G0: inventory полный; missing не заменены реконструкцией.

Статус: DONE_SOURCE; S12 structural/domain reconciliation выполнен, source byte hashes сохранены.

## B01 — Статический аудит foundation

Зависимости: B00.

Объём: По одному файлу B01-a..e: 001 foundation; 002 identity; 003 academic/content; 004 delivery; 005 security/API.

Готово, когда: На каждый файл status/hash/findings с line evidence и mapping dictionary/RPC.

Ограничение: Read-only; не применять SQL.

## B02 — Воспроизводимое local окружение

Зависимости: B01.

Объём: B02-a выбрать/pin toolchain; B02-b local config и synthetic fixtures; B02-c review exposed schemas.

Готово, когда: TOOLCHAIN_LOCK, env names без secrets, disposable local Supabase доступен.

Ограничение: Требует отдельного будущего поручения на выполнение.

## B03 — Доказать foundation

Зависимости: B02.

Объём: B03-a clean install; b catalog/grants; c FK/immutability; d RLS/RPC; e concurrency; f upgrade.

Готово, когда: Все DB01–14 имеют evidence либо blocker; каждую правку отдельным follow-up.

Ограничение: Никаких следующих доменов при G1 fail.

## B04 — Invitation и профиль

Зависимости: B03, явный старт разработки.

Объём: B04-a invitation/outbox schema; b provider adapter+reconcile; c accept/link; d local invite UI.

Готово, когда: US01 и отсутствие self-signup, duplicate/linking tests.

Ограничение: Одна подзадача за цикл.

## B05 — Email/password и recovery

Зависимости: B04.

Объём: B05-a verified SSR identity; b login/logout; c callback allowlist; d recovery flow.

Готово, когда: US02, cookies/cache/CSRF checks; exact SDK config зафиксирован.

Ограничение: Не считать cookie доказательством identity.

## B06 — MFA, suspension и sessions

Зависимости: B05.

Объём: B06-a AAL2 gate; b suspend/live denial; c revoke+session guard; d recovery runbook.

Готово, когда: US03/04 на старом токене и direct RPC; Q07 решён перед privileged pilot.

Ограничение: Не обещать single-session provider revoke без проверки.

## B07 — Минимальный SIS student

Зависимости: B06.

Объём: B07-a create/read DTO; b student profile linking constraints; c list/card UI.

Готово, когда: US05; no PII in logs/foreign list.

Ограничение: CRUD ограничен необходимым сценарием.

## B08 — Атомарное зачисление

Зависимости: B07.

Объём: B08-a capacity+unique command; b provisioning run access; c idempotency; d enrollment UI.

Готово, когда: US06, last-place race и rollback; Q04 влияет на withdraw; M1 только active group/student, результат active; recruiting/activation отдельно, canonical pending status.

Ограничение: Не переносить capacity check только в UI.

## B09 — Минимальный published курс

Зависимости: B08.

Объём: B09-a block schema rich_text/link, document refs после B13; b draft validation; c publish freeze; d synthetic course/run seed.

Готово, когда: US07, descendants/reparent deny, immutable old version.

Ограничение: Полный builder позже.

## B10 — Авторизованный урок

Зависимости: B09.

Объём: B10-a read DTO+permission; b lesson route; c own/foreign/time-window tests.

Готово, когда: US08; ни draft ни foreign file не видны.

Ограничение: Файлы лишь после upload security B13; text-only M1 разрешён.

## B11 — Manual completion

Зависимости: B10.

Объём: B11-a progress migration; b idempotent complete; c derived progress; d learner interaction.

Готово, когда: US09; placement context, two retries, completion rules.

Ограничение: Не подменять attestation процентом.

## B12 — Приёмка M1

Зависимости: B11.

Объём: B12-a E2E сценарий; b bypass/stale-token suite; c mobile/keyboard; d report+handoff.

Готово, когда: G2 evidence, все US01–09 M1 критерии; unresolved scope явно.

Ограничение: Не переходить к M2 до review.

## B13 — Private files

Зависимости: B12.

Объём: B13-a ticket/quarantine; b scan/finalize; c authorized download; d orphan reconciliation.

Готово, когда: T07, no overwrite published, size/mime/hash and foreign access tests.

Ограничение: Scanner dependency/limits согласовать.

## B14 — Расписание и attendance

Зависимости: B13.

Объём: B14-a sessions/time constraints; b conflict concurrency; c attendance API; d teacher/calendar UI.

Готово, когда: US10, same-run check, timezone/DST and cancelled state.

Ограничение: По одному вертикальному изменению.

## B15 — Работы и ручные оценки

Зависимости: B14.

Объём: B15-a participation/attempt contract + one active attempt guard; b immutable text/file submission; c result/feedback + grade revision; d publication/gradebook + student/teacher UI. Каждая letter разбивается на один command+tests; Q15/Q16 до attempts/submissions, Q17 до aggregate grading.

Готово, когда: US11, draft hidden, reason required, revision conflict; Q05 для policy.

Ограничение: Timed exam и code runner исключены.

## B16 — Security read model/Center

Зависимости: B12.

Объём: B16-a verify auth source samples; b ingest/dedup; c filters/API; d UI+freshness.

Готово, когда: US12, missing IP/lag не подменены нулём; доступ ограничен.

Ограничение: Auth log availability зависит от environment.

## B17 — CSV dry-run/commit/export

Зависимости: B15.

Объём: B17-a safe parse+mapping; b dedup preview; c hash-guard commit; d export escaping+private artifacts.

Готово, когда: US13, no accidental invites, formula injection tests.

Ограничение: XLSX/PDF отдельные follow-up.

## B18 — Automation и retention

Зависимости: B16,B17.

Объём: B18-a leases/retry/dead-letter; b notification adapters; c retention dry-run; d operator UI.

Готово, когда: US14, rollback/outbox/replay tests; Q06 до actual retention.

Ограничение: Не удалять данные по несогласованному сроку.

## B19 — Нагрузка и безопасность M2

Зависимости: B18.

Объём: B19-a seeded 2000 accounts; b load profile; c security review; d fix blockers+retest.

Готово, когда: NFR targets измерены; limits/report/reviewed commit записаны.

Ограничение: Synthetic staging only.

## B20 — Recovery и pilot handoff

Зависимости: B19.

Объём: B20-a DB+objects backup; b isolated timed restore; c staff runbooks; d release checklist.

Готово, когда: G3/G4, RPO/RTO evidence, Q02/06/07/08 resolved.

Ограничение: Production требует отдельного запроса.


## Порядок новых M2 подзадач (после G2, не выполнять сейчас)

B15-a1 — field/FK/state contract Participation/Attempt и Q15; a2 — transactional start с limit/concurrent-active denial. B15-b1 — official Submission snapshot и Q16; b2 — file bindings/context и retry. B15-c1 — Result/feedback/rubric bounds; c2 — GradeRevision same-participation/reason. B15-d1 — publish/visibility; d2 — GradebookEntry selection с chosen grading_policy/Q17; d3 — learner/teacher UI. Все после соответствующих migrations/security tests, без code runner. Automation implementation по canonical source, а не historical system.outbox.

Current hosted baseline: [001–005 installed/catalog checks PASS](GH_PROVIDER_INSTALL_RESULT.md), API/Auth integration NOT_STARTED. G1/F11 остаются OPEN; прежние install NOT_APPROVED строки отражают исторические подготовительные циклы.

AUTH01-a2026-12-20: accounts A/B OBSERVED, [manual runner prepared](AUTH01_PROVIDER_LOGIN_TASK.md),52pure tests PASS. Protected credentials/manual dispatch pending; real provider login NOT_RUN. AUTH01-b и G1 ещё OPEN.

AUTH01-a actual2026-12-20: [PARTIAL/FAIL](AUTH01_LIVE_RESULT.md). A/B real login+identity PASS, cleanup PASS; negative wrong-password criterion failed/unknown cause, remaining negative cases NOT_RUN. Next: safe diagnostics and failure investigation before another live attempt; AUTH01-b/G1 blocked by incomplete Auth acceptance.

AUTH01-a final2026-12-20: [provider-login DONE](AUTH01_ERROR_COMPATIBILITY.md),7actual Auth cases и2local sign-outs PASS;56pure tests/typecheck PASS. Previous attempt01 FAIL retained; runner legacy-error compatibility corrected. Следующий отдельный этап AUTH01-b — минимальные synthetic LMS fixtures + restricted RPC exposure plan. Не выполнять автоматически; G1/MFA/session lifecycle/security/Q14–Q17 OPEN.

Identity & Security2026-12-24: [IMPLEMENTED_CI_VERIFIED / MODULE_PARTIAL](IDENTITY_SECURITY_RESULT.md),9provider/DB cases and63pure tests/typecheck PASS. SSR integration/audit ingestion/Q07/session policy remain; administrative cabinet NOT_READY. No hosted migration applied.

Session timeouts2026-12-24: [OWNER_APPROVED / IMPLEMENTED_CI_PASS](SESSION_TIMEOUT_RESULT.md),13integration/63pure tests/typecheck PASS. Scope только сроки; Q07 recovery/last-admin OPEN, SSR/audit/hosted acceptance pending, административный кабинет пока NOT_READY.

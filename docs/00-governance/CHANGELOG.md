# История комплекта

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.


## 1.0 — 2026-12-05

Все 101 пути rc1 сохранены. Получен supplied consolidated S12 §§1–26 + security appendix, original bytes/hash. Source coverage закрыта:63 unique target table names,26 actual subset,37 design-only, workload arithmetic checked. F01 CLOSED_SOURCE_RECEIVED. Дословная историческая идентичность/acceptance всех P не заявляются.

Сверены все разделы, добавлены полный source registry/decision matrix, canonical Assessment/Grading contracts и Automation/System naming. Устранена simplified rc1 схема official submissions/grades из current target. Добавлены Q14–17, F16/F17 и ADR-008/009/010 proposed. Обновлены docs/product/UI/security/backlog/AGENTS/CODEX_START; R00 source задачи закрыты, next R01/R02.

Original001–005/candidates/audit scripts/evidence не менялись; SQL заново не исполнялся. Runtime readiness/полная Supabase integration не повышены. Выпущена полная документация 1.0; утверждение всех P и production readiness не заявляются, приложение/production не создавались.

## 1.0-rc1 — 2026-12-05

Получен ZIP с 13 оригиналами; все 5 миграций static reviewed/locally executed PG17.12 с auth shim в двух owner models. Native ACL/RLS/FK/trigger/rollback/concurrency evidence,9 repeated gaps. Два candidate SQL отдельно проверены. Full source тогда отсутствовал — исторический blocker теперь закрыт S12.

## 0.9 — 2026-12-05

56-file documentation pack без ZIP; source excerpts truncated. Исторический ZIP и hash ledger сохранены. Ни один прежний путь не удалён, новая версия продолжает существующую работу.

## 2026-12-06 — R01-a limited approval / R02-a attempted

ADR-011 ACCEPTED в11явных пунктах; related ADR частично accepted, прочие P/Q остаются. R02-a BLOCKED после CLI/config/image acquisition: low peak disk и Docker metadata read-only, provider health NOT_RUN. [Report](../09-delivery/R02_A_EXECUTION_REPORT.md), evidence отдельно от rc1. Original SQL/security statuses не повышены, R02-b NOT_READY.

## 2026-12-08 — GF02 actual RPC contracts

Добавлены typed shapes/runtime data guards пяти original RPC и9unit tests (всего15сGF01). Source signatures/catalog/lines сверяются без SQL execution. Нет provider/HTTP adapter, automatic aliases/idempotency/revision semantics. [GF02](../09-delivery/GF02_RPC_CONTRACTS.md); unit/CI/code outcomes отдельно от G1/security findings.

## 2026-12-08 — GF03 read-only DTO projections

Добавлены три typed frozen DTO projections поверх GF02 guards;11новых unit tests (всего26). Input snapshot отделяет validation/projection от getters и последующих source mutations. Generic errors не отражают input, extra fields не пропускаются. [GF03](../09-delivery/GF03_READ_DTOS.md); zero provider/SQL/auth/HTTP execution, security findings/Q14–17 не закрыты.

## 2026-12-08 — GF04 read service

Provider-neutral port трёх baseline reads, аргументы→single call→DTO; frozen generic outcomes без provider details.11новых unit tests (37всего PASS), compile-only contract assertions в GitHub CI. Нет provider/HTTP/SQL/Auth/UI или новых решений владельца. Отдельный GF04_CHANGE_REGISTER; original manifests/sources/ADR/evidence неизменны.

## 2026-12-08 — GF05 Supabase read adapter / limited health

Dormant read-only HTTP adapter;11новых unit tests (48всего PASS), CI отдельно. Gateway/Auth health probe на адресе владельца:404REACHABLE/200PASS, GoTruev2.199.0. Нет SQL/RPC/table reads/Auth accounts или deployment; secrets не записаны. Hosted intake PREPARED, test-only confirmation PENDING; G1/security/Q14–17 OPEN. Отдельный GF05 register, immutable source/старое evidence сохранены.

## 2026-12-08 — GH-PROVIDER-a intake approval/access check

Владелец подтвердил isolated test-only target/read-only inventory. Dashboard redirects to Sign in; settings/catalog inventory BLOCKED_DASHBOARD_SIGN_IN/NOT_RUN. Отдельный evidence/register, без SQL/данных/users/deploy. GF05 evidence сохраняется как состояние до последующего owner approval.

## 2026-12-08 — GH-PROVIDER-a Dashboard inventory

Read-only inventory после входа completed with catalog limits; UI Auth2.199.0/PostgREST17.1/PG17.12.0.002, Ireland/Nano, API/defaults/network observations HP01–HP05 OPEN. Original001–005 hashes сверены, подготовлены NOT_RUN metadata SQL и proposed install plan. SQL/remote data/settings/Auth users не изменялись. Новое evidence/register отдельно; прежние blockers/evidence сохраняются как история.

## 2026-12-08 — GH-PROVIDER-b read-only catalog preflight

Owner approved metadata SQL, один BEGIN READ ONLY/ROLLBACK batch выполнен через Dashboard;1JSON row exported/decoded. RuntimePG17.12/readonly=on; postgres BYPASSRLS, default ACL/platform event hooks сохранены в новом evidence, helper definition/behavior не проверены. Original hashes/evidence/ADR/SQL unchanged; installation/settings/auth users NOT_RUN. Next conditional baseline plan proposed, no product/security approvals inferred.

## Hosted baseline installed — 2026-12-08

[Actual result](../09-delivery/GH_PROVIDER_INSTALL_RESULT.md): originals001–005 установлены после owner approval;26tables/RLS26of26/direct client table privileges0,13functions, reference seeds5/8/23. Auto exposure OFF, api не опубликована; no Auth users/local infrastructure. Attempt01 access blocker снят,001не повторялась. Catalog PASS limited scope; real PostgREST/Auth/JWT/MFA/session/security/G1 и Q14–17 OPEN; прежние NOT_APPROVED/BLOCKED записи — история.

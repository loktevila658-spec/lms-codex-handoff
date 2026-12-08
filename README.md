# LMS + SIS — Codex Handoff 1.0

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.


Продолжение всех 101 файла rc1 и исходных 56 файлов v0.9. **Полная консолидированная Master Schema §§1–26 получена и сопоставлена.** Блокер отсутствия разделов закрыт; SQL/runtime готовность от этого не повышается.

## Что входит

Оригинальный Foundation ZIP и все 13 файлов без изменений; пять SQL миграций, фактический словарь/ERD и протоколы локального PostgreSQL17.12 аудита; два отдельно проверенных кандидата исправлений; полный источник S12 и реестр 63 целевых таблиц; PRD/MVP/истории/бизнес-правила; master architecture/ADR; Identity/Auth/Security/RBAC; backend/API и frontend/UX; operations/tests/backlog/стартовые инструкции.

## Главное после сверки

- Все 26 существующих таблиц найдены среди 63 целевых; остальные 37 только спроектированы, SQL для них не создан.
- Будущий Assessment/Grading: Participation → Attempt → immutable Submission → Result → publication/gradebook/revision. Упрощённая прямая Submission→score модель rc1 заменена в target-документации.
- Canonical outbox — automation.event_outbox; jobs/notifications/deliveries — automation, файлы/audit/idempotency — system. Security/invitation extensions считаются отдельно от 63.
- Natural text role keys, source status codes, draft/published immutable content и RPC-only closed schemas сохраняются как фактический baseline; переход к UUID roles/retired/direct RLS policies не выполняется автоматически.

## С чего продолжить

1. [Статус передачи](docs/00-governance/HANDOFF_STATUS.md).
2. [Сверка всех 26 разделов и 63 таблиц](docs/03-database/MASTER_SCHEMA_RECONCILIATION.md).
3. [Матрица решений](docs/00-governance/MASTER_DECISION_MATRIX.md) и [реестр проблем](docs/03-database/FINDINGS.md).
4. [CODEX_START.md](CODEX_START.md), затем первая готовая R01/R02 подзадача [backlog](docs/09-delivery/BACKLOG.md).

**Это v1.0 полного документационного handoff с согласованным baseline/target mapping.** P решения и открытые вопросы явно помечены; версия не утверждает их принятия владельцем и не означает готовность приложения. Полный local Supabase/Auth/JWT/MFA/session gate не пройден. Приложение и production не создавались. Native PostgreSQL тесты с auth shim не считаются проверкой настоящего Auth.

[Реестр файлов](FILE_REGISTER.md), [проверка комплекта](PACK_VALIDATION.md), [SHA-256 manifest](MANIFEST.sha256). C/H/P/O/Q обозначают подтверждённое требование / историческое утверждение / предложение / наблюдение / вопрос.

## Текущее продолжение — GitHub-first

С2026-12-06 действуют [ADR-012](docs/02-architecture/adr/ADR-012.md) и запрет local server/Supabase/PostgreSQL/Docker для LMS. Исторический local R02-a не возобновлять. [Cleanup report](docs/09-delivery/R02_A_CLEANUP.md) сохраняет результаты очистки, исходные114пути/SQL/Master/evidence остаются внутри.

Первый код — [canonical codes](src/foundation/canonical-codes.ts) по accepted ADR-011: пять role scopes, восемь permissions, десять entity-specific status sets, двенадцать block types. Guards не предоставляют права и не реализуют переходы состояний. [GF01](docs/09-delivery/GF01_COMPATIBILITY.md) описывает границы и проверки.

Для независимых unit tests существующим Node24.15.0: `node --test tests/foundation/*.test.ts`. Это не сервер и не БД. GitHub Actions устанавливает locked TypeScript5.9.3 на runner, выполняет `npm run typecheck` и `npm test`; локальные dependency installs для этого цикла не требуются. Полный G1/Auth/JWT/MFA/session suite остаётся NOT_RUN. [Hosting handoff](docs/07-operations/HOSTING_HANDOFF.md) описывает сохранённые конфигурации и открытые hosting gates.

[GF02](docs/09-delivery/GF02_RPC_CONTRACTS.md) добавляет pure typed arguments/results и data guards пяти existing RPC. Полные row projections и normalized void не объявляются проверенным wire API;15unit tests читают source SQL как текст, не исполняют его. Local server/DB/Docker не нужны.

[GF03](docs/09-delivery/GF03_READ_DTOS.md) добавляет frozen read-only DTO-проекции profile/enrollments/course runs из полных GF02-normalized rowsets. Empty reads отделены от malformed data; лишние поля отклоняются без input echo. Всего26unit tests; HTTP/provider/authorization не реализованы и локальная инфраструктура не нужна.

[GF04](docs/09-delivery/GF04_READ_SERVICE.md) соединяет три read RPC и DTO через provider-neutral read port: проверка аргументов, generic source/data failures, без retry/cache или write calls.37unit tests; compile-only assertions выполняются GitHub CI. Настоящий provider/Auth остаётся отдельным открытым gate.

[GF05](docs/09-delivery/GF05_SUPABASE_READ_ADAPTER.md) добавляет dormant Supabase read adapter: fixed RPC whitelist, api schema, distinct publishable/user-token headers, no redirects/cache, bounded complete JSON results.48unit PASS; настоящий Auth health200/GoTruev2.199.0 отдельно от NOT_RUN RPC/SQL/security. [Hosted intake](docs/09-delivery/GH_PROVIDER_INTAKE.md) получил owner confirmation test-only target/read-only scope; Dashboard inventory выполнен: PostgreSQL17.12.0.002/PostgREST17.1/Auth2.199.0. [Следующий план](docs/09-delivery/GH_PROVIDER_BASELINE_PLAN.md) подготовлен; [metadata SQL preflight](docs/09-delivery/GH_PROVIDER_CATALOG_RESULT.md) разрешён и выполнен READ ONLY, runtimePG17.12. Settings/install пока NOT_APPROVED и не выполнялись.

## Hosted baseline installed — 2026-12-08

[Actual result](docs/09-delivery/GH_PROVIDER_INSTALL_RESULT.md): originals001–005 установлены после owner approval;26tables/RLS26of26/direct client table privileges0,13functions, reference seeds5/8/23. Auto exposure OFF, api не опубликована; no Auth users/local infrastructure. Attempt01 access blocker снят,001не повторялась. Catalog PASS limited scope; real PostgREST/Auth/JWT/MFA/session/security/G1 и Q14–17 OPEN; прежние NOT_APPROVED/BLOCKED записи — история.

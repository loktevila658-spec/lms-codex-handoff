# Статус передачи v1.0

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.


## Полнота документационного комплекта

Получены original Foundation ZIP и supplied consolidated Master Schema §§1–26 + security appendix. S12 `LMS_MASTER_SCHEMA_V2_consolidated.md`: 31516 bytes, 232 строк, SHA-256 `2564995aa22a8715d77658c1b3f92f09aec99bf72072f464e882f4ea1d12b6b2`. Все 26 разделов и 63 уникальных target table names сверены;26 existing tables входят в 63, остальные 37 design-only. Прежний source blocker F01 закрыт. Повторно присылать Master/ZIP не требуется.

S12 прямо обозначен как консолидированное воспроизведение, не дословный экспорт интерактивного диалога. Используем его как предоставленный пользователем design source, не выдавая историческую идентичность или принятие всех P за установленный факт.

## Что означает версия 1.0

**Завершённый документационный handoff с согласованным baseline/target mapping, открытыми вопросами и задачами исправления.** Все существовавшие 101 пути rc1 и 56 путей v0.9 сохранены. Actual SQL/dictionary/ERD/evidence отделены от full target, illustrative SQL и future contracts; существенные расхождения имеют записи MD/ADR/findings. Этого достаточно для передачи Codex и последовательной проверки/разработки, начиная с фундамента.

Это не акт пользовательского утверждения всех проектных предложений и не версия готового приложения. ADR proposed и P defaults остаются явно помеченными. Product decisions по curriculum/access/retention/advanced assessment вносятся до соответствующих tasks, а не скрываются в code. Они не мешают выпустить полный документационный комплект с таким backlog.

## Технические gates остаются открытыми

Native PG17.12 с auth shim — только подтверждённый rc1 scope. Полный local Supabase Auth/PostgREST/real JWT/MFA/session/invitation suite не выполнен; F02/F03/F04/F06/F07/F08/F11/F13/F15 и связанные milestones остаются. Candidate006/007 отдельно, не promoted. Никакой SQL статус не повышен из-за получения документа.

В этом обновлении SQL/candidates/harness не менялись; runtime не повторялся. Выполнены структурная source reconciliation и проверки контрактов/упаковки. Приложение и production не создавались.

Следующий этап Codex: R01 review принятых в документе P defaults/совместимости и R02 настоящий local Supabase audit. Потом маленькие задачи security/provisioning/enrollment/урока. Старт приложения отдельным будущим поручением; production не разрешён.

## R01-a: документальный цикл 2026-12-06

[Compatibility proposal](R01_A_COMPATIBILITY_PROPOSAL.md) подготовлен: PREPARED / PROPOSED, NOT_APPROVED; owner decisions и ADR acceptance не добавлены. R01-d/Q14 и R01-e/Q15–17 остаются открытыми. [R02-a задача](../09-delivery/R02_A_LOCAL_SUPABASE_TASK.md) только TASK_PREPARED / EXECUTION_NOT_STARTED. SQL/security статусы и rc1 evidence неизменны; окружение, SQL, Auth API и приложение не запускались. Отдельный [реестр цикла](R01_A_CYCLE_REGISTER.json) учитывает diff, исходные manifests/FILE_REGISTER остаются baseline.

## Текущее утверждение и старт R02-a — 2026-12-06

R01-a REVIEWED / OWNER_APPROVED_LIMITED_ARCHITECTURAL_SCOPE; точные границы — [ADR-011](../02-architecture/adr/ADR-011.md). Existing grants/security/runtime не утверждены. Q14–Q17 OPEN. R02-a разрешён владельцем к фактическому выполнению; итог будет отдельным execution report, не переименованием rc1 evidence. Предыдущий раздел описывает завершённый документальный цикл и его историческое состояние до approval.

## R02-a outcome — 2026-12-06

**BLOCKED**: CLI/config/official artifact acquisition частично выполнены; peak disk исчерпан, Docker metadata удаления read-only. Provider stack/health NOT_RUN. [Фактический report](../09-delivery/R02_A_EXECUTION_REPORT.md), [summary](../../audit/r02a-results/2026-12-06/summary.json). Scoped stop выполнен, task containers/volumes отсутствуют, порты свободны; PG imported-image cleanup и durable network deletion требуют восстановления Docker. R02-b [подготовлен](../09-delivery/R02_B_HANDOFF.md), NOT_READY / NOT_STARTED. Q14–17 OPEN; SQL/security findings и G1/F11 не закрыты.

## Текущая стратегия2026-12-06 — GitHub-first

Владелец отменил local server/Supabase/PostgreSQL/Docker для LMS и разрешил создание нового private GitHub repository в продолжение текущего проекта. [ADR-012](../02-architecture/adr/ADR-012.md). [Cleanup](../09-delivery/R02_A_CLEANUP.md) отдельно от сохранённой R02-a истории; [GF01](../09-delivery/GF01_COMPATIBILITY.md) — pure canonical code contracts, не runtime grants/Auth. Q14–Q17 и G1/security findings OPEN; local R02-a/b/c не возобновлять.

## GF02 — actual RPC data contracts,2026-12-08

[GF02](../09-delivery/GF02_RPC_CONTRACTS.md): typed args/results и pure guards пяти existing RPC;15unit PASS, GitHub CI проверяется отдельно. SQL/catalog только прочитаны, private helpers не добавлены в api registry. Нет HTTP/DB/Auth executor, idempotency/revision или новых grants. Void описан как normalized JS acknowledgement, raw provider body не измерен. Q14–17 и security/provider/G1 gates OPEN; local infrastructure не запускалась.

## GF03 — read DTO projections,2026-12-08

[GF03](../09-delivery/GF03_READ_DTOS.md): frozen camelCase DTOs трёх baseline read RPC с validation/snapshot boundary;26unit tests PASS, exact CI run отдельно. GF02 draft остаётся unmerged, новая ветка stacked на нём. Empty profile/list не интерпретируются как auth/HTTP status; новые access/revision поля не придуманы. Local server/DB/Docker, provider/SQL/Auth/UI/production не запускались; Q14–17 и security/G1 OPEN.

## GF04 — read service,2026-12-08

[GF04](../09-delivery/GF04_READ_SERVICE.md): provider-neutral typed read port и DTO orchestration;37unit PASS, CI отдельно. Нет действующего backend adapter/HTTP/Auth. Ветка stacked на GF03; merges не выполнялись. Hosting требует отдельного выбора/разрешения; Q14–17 и security/G1 OPEN, local infrastructure NOT_RUN.

## GF05 — dormant HTTP adapter и limited provider health,2026-12-08

[GF05](../09-delivery/GF05_SUPABASE_READ_ADAPTER.md):48unit PASS, CI отдельно; read-only RPC adapter без фактических RPC calls. Переданный endpoint отвечает Auth health200/GoTruev2.199.0; gateway404 REACHABLE. Это не SQL/Auth/JWT/MFA/session/RLS/G1 PASS. Подтверждение isolated test target для [hosted intake](../09-delivery/GH_PROVIDER_INTAKE.md) PENDING; ключи/точный origin в public repo не записаны. Q14–17 OPEN; SQL/remote data изменений не было.

## GH-PROVIDER-a — подтверждение test target / read-only intake,2026-12-08

После GF05 владелец подтвердил отдельный тестовый LMS без рабочих данных и разрешил read-only settings/structure inventory. [Intake](../09-delivery/GH_PROVIDER_INTAKE.md) BLOCKED_DASHBOARD_SIGN_IN: Dashboard показывает страницу входа. Settings/catalog/DB/PostgREST versions/exposed schemas NOT_RUN. SQL/migrations/users/deploy не разрешены этим подтверждением и не выполнялись; Q14–17/G1/security OPEN. [Новый результат](../../audit/gh-provider/2026-12-08/intake-summary.json) сохраняется отдельно от GF05/предыдущего evidence.

## GH-PROVIDER-a — Dashboard inventory после входа,2026-12-08

Login blocker снят, [read-only inventory](../../audit/gh-provider/2026-12-08/dashboard-intake/summary.json) COMPLETED_WITH_CATALOG_LIMITS. Наблюдены provisioned Auth2.199.0/PostgREST17.1/Postgres17.12.0.002, Ireland/Nano, no displayed migrations, public empty, no visible LMS schemas; существует exposed public.rls_auto_enable. API exposes public/graphql_public, auto table privileges ON, max rows1000; direct DB SSL enforcement OFF/IP restrictions absent. Settings не менялись. [Предложение следующего preflight/install](../09-delivery/GH_PROVIDER_BASELINE_PLAN.md) PREPARED/NOT_APPROVED; owners/ACL/event triggers/sql runtime NOT_RUN. HP01–HP05 и прежние F/Q14–17/G1 OPEN, original hashes/evidence сохранены.

## GH-PROVIDER-b — real metadata SQL preflight,2026-12-08

После отдельного owner continuation выполнен [read-only catalog preflight](../09-delivery/GH_PROVIDER_CATALOG_RESULT.md): runtimePG17.12/transaction_read_only=on/executor postgres. В8catalog schemas six LMS schemas отсутствуют; public/LMS relations0; helper public.rls_auto_enable owner postgres/SECURITY DEFINER/PUBLIC execute,7event triggers включая ensure_rls,24default ACL entries. Postgres BYPASSRLS подтверждён; schema filter исключил pgbouncer. Metadata result PASS limited scope, не SQL/security/G1 PASS. [New evidence](../../audit/gh-provider/2026-12-08/catalog-preflight/summary.json), старые результаты сохранены. Source migrations/settings/roles/Auth users не менялись; next precheck/conditional install plan PROPOSED/NOT_APPROVED, Q14–17/F/G1 OPEN.

## Hosted baseline installed — 2026-12-08

[Actual result](../09-delivery/GH_PROVIDER_INSTALL_RESULT.md): originals001–005 установлены после owner approval;26tables/RLS26of26/direct client table privileges0,13functions, reference seeds5/8/23. Auto exposure OFF, api не опубликована; no Auth users/local infrastructure. Attempt01 access blocker снят,001не повторялась. Catalog PASS limited scope; real PostgREST/Auth/JWT/MFA/session/security/G1 и Q14–17 OPEN; прежние NOT_APPROVED/BLOCKED записи — история.

## AUTH01-a preparation — 2026-12-12

[Следующая concrete task](../09-delivery/AUTH01_PROVIDER_LOGIN_TASK.md):2synthetic provider accounts без LMS roles/fixtures/API exposure, real password login+server identity verification и negative Auth cases. PREPARED/AWAITING_ACCOUNT_CREATION_APPROVAL; accounts/secrets/runner не создавались, все runtime NOT_RUN. Historical install evidence preserved; hosted target today not rechecked, G1/F/Q14–17 OPEN.

## AUTH01-a continuation — 2026-12-20

[Task](../09-delivery/AUTH01_PROVIDER_LOGIN_TASK.md): owner-created synthetic A/B наблюдены в Dashboard, UID различаются. Dormant manual runner подготовлен,52pure tests PASS; secrets/manual execution pending. Real login/identity/negative/cleanup NOT_RUN. Никаких новых users/LMS fixtures/API exposure; G1/F/Q14–Q17 OPEN.

## AUTH01-a actual runtime —2026-12-20

[Result](../09-delivery/AUTH01_LIVE_RESULT.md): оба password login и server identity с pinned UID PASS200; newly issued sessions sign-out local PASS204/204. Общий PARTIAL/FAIL: WRONG_PASSWORD criterion failed, cause unknown; missing/malformed bearer NOT_RUN. Repeated live attempts не выполнялись.53pure tests/typecheck GitHub PASS; G1/F/Q14–Q17 OPEN. AUTH01-b не начат.

## AUTH01-a provider-login verified —2026-12-20

[Final result](../09-delivery/AUTH01_ERROR_COMPATIBILITY.md): документированный legacy envelope раньше ошибочно отклонялся runner; normalization и safe diagnostics исправлены. Attempt02 exact316d3dc:7Auth cases PASS (A/B login+identity200, wrong password400/invalid_credentials, missing bearer401/no_authorization, malformed bearer403/bad_jwt), cleanup204/204.56pure tests/typecheck CI PASS. Предыдущий FAIL/evidence сохранены. AUTH_PROVIDER_LOGIN_PASS_LIMITED_SCOPE; MFA/session lifecycle/LMS RPC/RLS own-foreign/G1 NOT_RUN, F/security/Q14–Q17 OPEN. AUTH01-b не начат.

## Identity & Security2026-12-24
[Execution](../09-delivery/IDENTITY_SECURITY_RESULT.md):9real ephemeral GitHub provider/DB cases PASS,63pure tests/typecheck PASS; TOTP/AAL, ownership/scopes, suspension/old JWT revoke and limited audit. Hosted changes NOT_RUN; mounted SSR pages/provider failure log ingestion/Q07/session policies incomplete. G1/F/security/Q14–17 remain OPEN. Administrative cabinet NOT_READY.

## Сроки сессий2026-12-24
[Result](../09-delivery/SESSION_TIMEOUT_RESULT.md): owner confirmed staff12h/30min/learner30d/24h. Additive SQL enforced;13real-provider/DB scenarios and63pure tests/typecheck PASS in GitHub. Hosted NOT_RUN, SSR/audit/Q07/G1 remain open.

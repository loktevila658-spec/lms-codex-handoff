# GH-PROVIDER-b — actual read-only catalog preflight

Дата:2026-12-08. Статус: **METADATA_PREFLIGHT_PASS_WITH_BEHAVIOR_LIMITS**. Владелец ответил «продолжай» на конкретный запрос разрешения prepared read-only SQL. Это не approval original migrations, новых grants/owners/settings или SQL из Master.

## Реальное исполнение

Один Run в SQL Editor подтверждённого test project, Primary database/Run as postgres. Восемь утверждённых SELECT projections/filters/orderings из [prepared query](../../audit/gh-provider/2026-12-08/dashboard-intake/catalog-preflight.NOT_RUN.sql) объединены в одну JSON строку, чтобы результаты не потерялись в UI. [Executed payload](../../audit/gh-provider/2026-12-08/catalog-preflight/executed.sql): BEGIN READ ONLY, local timeouts10s/2s, metadata SELECT, ROLLBACK. Editor copy-back совпал с payload до Run,2999chars;1successful result row, экспортирован штатным Download CSV и декодирован без добавления/удаления полей. Snippet Save не использован; platform execution history возможна.

[Catalog](../../audit/gh-provider/2026-12-08/catalog-preflight/catalog.json), [capture/hash](../../audit/gh-provider/2026-12-08/catalog-preflight/capture.json), [summary](../../audit/gh-provider/2026-12-08/catalog-preflight/summary.json). Raw CSV из Downloads не изменялся; canonical JSON сохраняет все8sections. Предыдущее NOT_RUN evidence не переименовывается в PASS: точное выполненное представление сохранено отдельно.

| Проверка | Наблюдение / предел |
|---|---|
| Runtime | PostgreSQL17.12; session/executor postgres; transaction_read_only=on |
| Source/UI version | Provisioned UI17.12.0.002, runtime17.12 — разные форматы, не mismatch |
| Application namespace | identity/academic/content/delivery/private/api отсутствуют в catalog selection |
| Relations |0в public/LMS schemas для r/p/v/m/f/S; system/auth rows не читались |
| Schemas |8returned; UI9включает pgbouncer, исключённый NOT LIKE pg_% (underscore wildcard). Это предел исходного запроса, не пропажа schema |
| Functions in scope |1: public.rls_auto_enable(), owner postgres, SECURITY DEFINER, search_path=pg_catalog |
| Function ACL | `=X/postgres` плюс явные anon/authenticated/service_role execute; фактическое исполнение hook/helper не тестировалось |
| postgres | NOSUPERUSER, BYPASSRLS, LOGIN, CREATEDB, CREATEROLE |
| Other selected roles | anon/authenticated no LOGIN/no BYPASSRLS; authenticator LOGIN/NOINHERIT/no BYPASSRLS; service_role BYPASSRLS; supabase_admin SUPERUSER/BYPASSRLS |
| Default ACL |24explicit entries. Postgres public/storage defaults grant anon/authenticated/service_role table/sequence/function privileges; аналогичных explicit rows для будущих six LMS schemas нет |
| Event triggers |7enabled-in-origin metadata rows, включая ensure_rls на ddl_command_end для CREATE TABLE/CREATE TABLE AS/SELECT INTO, owner postgres → public.rls_auto_enable |
| Extensions | pg_stat_statements1.11, pgcrypto1.3, plpgsql1.0, supabase_vault0.3.2, uuid-ossp1.1 |

## Выводы для compatibility, не новые owner decisions

Пустой grantee `=X` означает PUBLIC EXECUTE ([PostgreSQL17 privileges](https://www.postgresql.org/docs/17/ddl-priv.html)). Не выдаём существующую helper за обычный client-callable RPC: event-trigger signature/body и реальный вызов не проверены; exposure/ACL сами по себе не доказывают exploit. Не вызывать и не удалять platform function.

У postgres BYPASSRLS, поэтому RLS сам по себе не ограничивает его доступ; обычный owner bypass — дополнительный отдельный механизм. Это основание сохранять R03-a/SECURITY DEFINER authorization review OPEN, не утверждение runtime безопасности ([row security](https://www.postgresql.org/docs/17/ddl-rowsecurity.html)). service_role не использовать для обхода read/Auth gates. Role memberships и effective inherited matrix отдельно NOT_RUN.

Schema-specific default ACL применяются к указанным схемам и дополняют global defaults; отсутствие явного global default ACL не означает «запретить всё». Стандартный PUBLIC EXECUTE новых функций не исправлен этим наблюдением, F09 остаётся OPEN ([ALTER DEFAULT PRIVILEGES](https://www.postgresql.org/docs/17/sql-alterdefaultprivileges.html)). Не переносить public/storage grants на future internal schemas как доказанный факт. Source001 закрывает schema usage,005 отзывает direct table/function grants, но это пока только source contract, не hosted test.

## Обновление наблюдений HP

| ID | После этой проверки |
|---|---|
| HP01 | NO_LMS_OBJECTS_IN_QUERIED_SCOPE_OBSERVED; existing helper сохранена; полная БД не объявляется пустой |
| HP02 | DEFAULT_ACL_METADATA_OBSERVED / SETTINGS_REVIEW_OPEN; auto table exposure ON ранее observed; настройка не изменена |
| HP03 | OPEN; SSL/network settings не менялись, direct connection не выполнялся |
| HP04 | OWNER_ROLE_ACL_EVENT_METADATA_OBSERVED; helper definition/hook behavior NOT_RUN; dedicated owner решение OPEN |
| HP05 | OPEN; actual adapter wire compatibility на PostgREST17.1 не проверена |

## Следующая конкретная задача — P, NOT_APPROVED

[Baseline plan](GH_PROVIDER_BASELINE_PLAN.md) теперь опирается на actual metadata. Предложение отдельного owner approval: (1) read-only review existing helper definition и effective auth.users REFERENCES/Auth.uid/schema-create prerequisites; (2) выключить только Automatically expose new tables в test Data API; (3) при совместимом hook и выполненных prerequisites выполнить originals001→005 без изменений под postgres исключительно для baseline audit, по пяти зафиксированным hash; (4) post-install metadata/RLS/ACL catalog check. Keep current exposed schemas, api не публиковать, users не создавать. При несовместимом hook/отсутствии privileges/ошибке SQL — STOP, не менять grants/trigger/role и не продолжать автоматически.

[Prepared next precheck](../../audit/gh-provider/2026-12-08/catalog-preflight/installation-precheck.PROPOSED.sql) НЕ запускался: он включает function body, исключённый из разрешённой проверки выше. Установка пяти file transactions не общая atomic transaction; previous commits при partial failure сохраняются, no reset/drop/retry committed file. Default owner postgres только proposed для disposable baseline reproduction, не accepted production/dedicated owner ADR.

NOT_RUN: все write/settings/role/exposure изменения, helper body/behavior, migrations/seed/structure.sql/candidates/auth shim, Auth accounts/JWT/MFA/session/RLS/G1 и live adapter/table RPC, UI/prod/deploy/local servers. Q14–Q17/существующие F/G1 OPEN. Нет новых code tests и SQL security PASS: завершена только описанная metadata проверка; CI отдельно по точному commit.

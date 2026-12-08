# GF02 — typed contracts пяти actual RPC

Дата:2026-12-08. Статус: **IMPLEMENTED; UNIT_TESTS_PASS**. CI учитывается отдельно по фактическому GitHub run/commit. Политика: [ADR-012](../02-architecture/adr/ADR-012.md), без local server/БД/Docker. Продолжение GF01, не реализация HTTP API или application authorization.

## Реализованный объём

[RPC module](../../src/foundation/rpc-contracts.ts) описывает все пять существующих `api` функций из [original005](../../sources/legacy-foundation/original/lms-db-v2/supabase/migrations/20261205000500_security_api.sql) и сохранённого [native catalog](../../audit/evidence/baseline-nonsuper-owner/catalog.json). Source line refs проверяются тестом; каталог только читается, runtime не повторяется.

| SQL function | Arguments (все ключи обязательны) | Normalized data result | Source line |
|---|---|---|---|
| api.my_profile | {} | [] либо [id,first_name,last_name,locale,timezone row] | 21 |
| api.list_enrollments | p_group:Uuid или null | массив id,student_id,first_name,last_name,status rows | 24 |
| api.my_course_runs | {} | массив enrollment_course_id,course_run_id,title,course_version_id rows | 27 |
| api.enroll_student | p_student,p_group:Uuid или null | Uuid | 30 |
| api.publish_course | p_version:Uuid или null | void; нормализованный JS acknowledgement undefined | 41 |

UUID guard принимает стандартные дефисы/hex, upper/lowercase и nil без придуманного ограничения на UUID version. Это ограниченный normalized-data формат, не parser всех принимаемых PostgreSQL spelling (braces/no-hyphens отклоняются). [PostgreSQL17 UUID reference](https://www.postgresql.org/docs/17/datatype-uuid.html) описывает более широкий ввод и стандартный вывод.

В original005 нет STRICT и defaults аргументов. [PostgreSQL CREATE FUNCTION](https://www.postgresql.org/docs/17/sql-createfunction.html) определяет default CALLED ON NULL INPUT. Поэтому explicit null в DB arguments представим; отсутствие ключа не становится default. Это **не разрешение бизнес-операции с null**: источник может вернуть пустую выборку либо ошибку. Будущий HTTP command validator может иметь отдельные preconditions, без изменения этого actual contract.

Row guards требуют полный baseline projection, точные own enumerable data properties, UUID IDs, non-null text и actual enrollment statuses. Empty text не запрещён искусственно: source требует NOT NULL, не непустоту. Profile cardinality0..1 следует из id/auth.uid selection и PK; list/read rows могут быть пустыми и не превращаются этим модулем в403. Лишние result columns не игнорируются; SDK envelopes/partial projections требуют отдельного adapter.

`isRpcResult('publish_course', undefined)` проверяет **нормализованный JS void**, а не wire body PostgREST/Supabase SDK. null/DTO/revision не подставляются автоматически. Actual HTTP status/body, headers и SDK normalization для void — **NOT_RUN**, будут проверены только в отдельно разрешённом hosted integration cycle. [PostgREST RPC reference](https://docs.postgrest.org/en/stable/references/api/functions.html) использован для сверки names/arguments; документация не заменяет измерения конкретного provider config/version.

## Проверки и границы

[Новые тесты](../../tests/foundation/rpc-contracts.test.ts): SQL/catalog signatures и line refs; exact/missing/extra arguments; explicit null/default/STRICT; UUID invalid/coercible spellings; empty/full/extra-column rowsets; entity-specific status; UUID/void distinction; unknown/private/prototype names; inherited properties, getters, symbols, sparse arrays и revoked proxies. Getter не выполняется для получения данных, exception из reflective proxy trap не выходит из guard. Guards не заменяют trusted data boundary и не обещают защиту от произвольного JS в одном процессе.

Локально выполнено15unit tests (6GF01+9GF02) существующим Node24.15.0, без npm install/server/DB/network calls из тестируемого модуля. Strict source typecheck выполняется существующим GitHub Actions/locked TypeScript5.9.3; результаты CI фиксируются по реальному run, не по наличию workflow. Test files, как в GF01, проверяются исполнением node:test; tsc охватывает src.

Не добавлены: HTTP routes/client, DB executor, grants/permission aliases, Error→HTTP mapping, retries/idempotency/revision, enrollment provisioning, SQL/migrations/Auth/session/MFA, UI. Q14–Q17 OPEN. F02/F03/F04/F07/F11/F13/F15 и остальные findings остаются со своими прежними статусами. Security/G1 и provider integration **NOT_RUN**, новые unit tests не повышают SQL/security статусы.

Следующий независимый code cycle может реализовать read-only DTO projections для этих read results с явным typed boundary и tests. HTTP/provider adapter, бизнес-команды и product-sensitive semantics требуют своих prerequisites; к ним GF02 автоматически не переходит.

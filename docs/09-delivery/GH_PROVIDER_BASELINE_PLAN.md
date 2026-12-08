# GH-PROVIDER-b — hosted baseline preflight / proposed installation

Дата:2026-12-08. Статус: **PREFLIGHT_PREPARED / READ_ONLY_SQL_NOT_APPROVED / INSTALL_BLOCKED_UNTIL_PREFLIGHT_REVIEW**. Это предложение, не принятое owner/grants решение. Подтверждён только read-only Dashboard intake в отдельном test-only project; SQL/DDL/API settings changes не выполнялись.

## Наблюдаемый target

[Dashboard evidence](../../audit/gh-provider/2026-12-08/dashboard-intake/summary.json): exact project сопоставлен с переданным URL, account Owner в UI, main branch, Healthy, Ireland/eu-west-1, Nano. Не подключён GitHub repository, нет displayed migration history/backups/branches/read replicas. У инфраструктуры есть Upgrade to Pro limitation; subscription/billing не читались, тариф из Nano не выводится как доказанный billing факт.

UI service versions: Postgres17.12.0.002, PostgREST17.1, Auth2.199.0. Это provisioned UI labels, не SELECT version/runtime digest. Прежние native/shim результаты не переносятся. Девять видимых system/public schemas; LMS identity/academic/content/delivery/private/api не показаны. Public tables/views отсутствуют, но public.rls_auto_enable уже существует и опубликована: project не объявляется абсолютно пустым, system objects не удалять.

## Следующее конкретное разрешение — только read-only SQL preflight

[Подготовленный SQL](../../audit/gh-provider/2026-12-08/dashboard-intake/catalog-preflight.NOT_RUN.sql), сейчас NOT_RUN, выполняется один раз в SQL Editor **того же подтверждённого тестового project**. Scope: BEGIN READ ONLY, local timeouts10s/2s, SELECT metadata runtime/role/schemas/tables/functions/owners/ACL/default ACL/event triggers/extensions, ROLLBACK. Auth user records/ученики/значения таблиц/секреты/function bodies не читаются. Перед Run сопоставить project ref с подтверждённым URL; UI execution role зафиксировать, не менять ownership/grants. В этом цикле SQL только написан, не запущен.

Acceptance preflight: runtime/executor и catalog metadata фактически наблюдены; все six LMS schemas отсутствуют либо STOP_INSTALL при неожиданном existing LMS. Выявлены effective default grants и event hooks (особенно связанные с public.rls_auto_enable). Результат — отдельное новое evidence с фильтрацией идентификаторов/секретов перед public repo; не полный raw dashboard export. При permissions error/timeout — зафиксировать blocker, ROLLBACK/не продолжать DDL. Не повышать privileges автоматически. Одобрение этого SELECT preflight не разрешает installation, настройки API или создание Auth users.

## Подготовленная последовательность установки после review preflight — P, NOT_APPROVED

1. Подтвердить migration executor. **P для baseline reproduction:** штатная Dashboard SQL role postgres на disposable test target, только если роль/privileges подтверждены preflight и владелец отдельно принимает использование privileged owner для audit. SECURITY DEFINER source005:9–51 исполняется с правами migration owner и обходит owner RLS; UI account Owner не доказывает эту DB модель. Dedicated least-privilege owner — отдельная R03-a задача/ADR; не выдумывать grants и не менять owner/FORCE RLS/candidates автоматически. При выборе иной роли подготовить scoped auth/schema privileges и review отдельно.
2. Рассмотреть отдельную settings patch **до DDL**: выключить automatic exposure/default table grants, чтобы новые таблицы не получали неявных client privileges. Точное воздействие UI PostgREST17.1 и platform event triggers подтвердить по preflight/официальной документации. Это изменение security settings требует отдельного approval; сейчас значение ON сохранено. Source001 закрывает шесть схем, source005 отзывает table privileges/включает RLS, но неизвестные platform hooks/ACL нельзя считать автоматически совместимыми.
3. До завершения baseline/catalog проверки **не добавлять api в exposed schemas**. Existing public/graphql_public и public.rls_auto_enable пока не менять. Future api-only exposure с сохранением нужных platform services — отдельный конкретный settings review/approval после установки и проверки grants; автоматически открывать все five RPC нельзя. Source005 выдаёт authenticated execute и двум write RPC без AAL/session gates (F02/F03).
4. Выполнить неизменные source files001→005 строго по [hash mapping](../../audit/gh-provider/2026-12-08/dashboard-intake/source-mapping.json) и таблице ниже, после отдельного install approval. Возможный канал — Dashboard SQL Editor с одним полным source file за запуск, validated hash/content перед каждой вставкой; не копировать в active migrations, не редактировать source. CI execution/credentials/GitHub integration по этому предложению не настраиваются. Publishable key не служит migration credential. Dashboard SQL Editor не означает automatic Supabase CLI migration-history registration; фиксировать exact source hashes/порядок/результаты отдельно и не писать записи в provider history вручную без решения.
5. Каждый original уже содержит свой BEGIN/COMMIT. Пять запусков **не общая атомарная транзакция**. Stop-on-first-error, транзакция неуспешного файла должна быть отменена; предыдущие commits остаются. Не оборачивать все originals в фиктивный outer transaction, не повторять committed CREATE statements: baseline non-idempotent. При partial install — STOP, отдельный recovery/continuation plan по наблюдаемому состоянию; никаких DROP/reset/new-project provisioning без нового разрешения.
6. После установки выполнить отдельно одобренный metadata/catalog/structural smoke:26tables/162columns/130constraints/55indexes/7application triggers/13functions (8private/5api),6LMS schemas, RLS26/26, no direct policies, FORCE RLS off; actual owner/grants/default ACL/Auth.uid/FK сверить. Числа — исторические baseline expectations, **не provider PASS**; platform objects/extra hooks считать отдельно. Original structure.sql только после review его scope; seed.sql/audit fixtures/real users не включены автоматически.
7. Отдельно спланировать true JWT own/foreign/expired/suspended/AAL/PostgREST direct-bypass matrix и session checks. GF05 adapter tested against reference PostgREST16 docs, target17.1: actual response count/header/error compatibility NOT_RUN. Max rows1000 наблюдён; incomplete list должен отказать, не молча потерять студентов. Unit tests/health не закрывают G1/F11.

## Source mapping — сверено с immutable legacy-manifest

| Order | Original source | SHA256 |
|---|---|---|
| 1 | [20261205000100_foundation.sql](../../sources/legacy-foundation/original/lms-db-v2/supabase/migrations/20261205000100_foundation.sql) | `75bdbbb4653d185beee95cbe54952761276c3df61422497155111855ff95fbd9` |
| 2 | [20261205000200_identity.sql](../../sources/legacy-foundation/original/lms-db-v2/supabase/migrations/20261205000200_identity.sql) | `19eeac4282ede13a51731f372d42ced90d86ac3952f61783f484f5aca7315125` |
| 3 | [20261205000300_academic_content.sql](../../sources/legacy-foundation/original/lms-db-v2/supabase/migrations/20261205000300_academic_content.sql) | `7725ccd9361bdc5b060b8f7e439aafab0adf28bd110426326a27404daf7d6c47` |
| 4 | [20261205000400_delivery.sql](../../sources/legacy-foundation/original/lms-db-v2/supabase/migrations/20261205000400_delivery.sql) | `6f14fd48f4639880b46e830198a301930ebb65f956f2ababb8201604b116dd10` |
| 5 | [20261205000500_security_api.sql](../../sources/legacy-foundation/original/lms-db-v2/supabase/migrations/20261205000500_security_api.sql) | `fa9c5dc649e5e16d3c99e47b9dab13154fe0bf6fb06fc4b789563636ee6f4a85` |

Source line evidence: foundation001:1–14 — six schemas/closed usage; identity002:3 — true auth.users FK; security005:3–7 — table RLS/revoke;005:9–51 — definer/permissions/execute;005:52 — file COMMIT. Все five file transactions проверены чтением текста, не SQL execution.

## Открытые вопросы и запреты

HP01–HP05 из нового evidence OPEN; existing F02/F03/F04/F06/F07/F08/F09/F11/F13/F15 и Q14–Q17 не закрыты. Direct DB SSL enforcement OFF/IP restrictions absent наблюдались, HTTPS probe был с verified TLS; отдельный network/SSL policy review до direct DB connections. Не менять сеть/SSL автоматически и не отключать protections для совместимости.

Не применять006/007/auth shim/§§18/20, не создавать63tables, не исполнять audit/run_audit.py/run_candidates.py или historical local commands, не включать service_role/client table access, не создавать accounts/production/локальные сервисы/UI/deploy. Контейнерные digests у managed hosted services пока UNKNOWN и не реконструируются из старого local image lock.

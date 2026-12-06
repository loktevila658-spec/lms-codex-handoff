# Аудит всех пяти исходных SQL

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.

## Итог статической и локальной проверки

Оригиналы 001–005 прочитаны целиком и выполняются в двух свежих PostgreSQL 17.12 базах. Проверены реальные PostgreSQL FK/CHECK/UNIQUE, triggers, RLS/grants, SECURITY DEFINER и транзакционные rollback/concurrency cases. **Статус: STATIC_REVIEWED + EXECUTED_LOCAL_PG17_AUTH_SHIM; не полный INTEGRATION_PASSED Supabase.**

| Миграция | SHA-256 | Статус / наблюдение |
|---|---|---|
| 20261205000100_foundation.sql | `75bdbbb4653d185beee95cbe54952761276c3df61422497155111855ff95fbd9` | Executed both owners; source unchanged |
| 20261205000200_identity.sql | `19eeac4282ede13a51731f372d42ced90d86ac3952f61783f484f5aca7315125` | Executed both owners; source unchanged |
| 20261205000300_academic_content.sql | `7725ccd9361bdc5b060b8f7e439aafab0adf28bd110426326a27404daf7d6c47` | Executed both owners; source unchanged |
| 20261205000400_delivery.sql | `6f14fd48f4639880b46e830198a301930ebb65f956f2ababb8201604b116dd10` | Executed both owners; source unchanged |
| 20261205000500_security_api.sql | `fa9c5dc649e5e16d3c99e47b9dab13154fe0bf6fb06fc4b789563636ee6f4a85` | Executed both owners; source unchanged |

## Что подтверждено каталогом

26 tables, 162 columns, 130 constraints, 55 indexes (включая PK/UNIQUE), 7 application triggers, 13 functions (8 private, 5 api), 6 schemas, 5 seeded roles и 23 role-permission rows. RLS включена на 26/26, FORCE RLS выключена, direct policies=0. Это ожидаемая модель закрытых таблиц и definer RPC, а не забытые пользовательские row policies.

Каталог и полные function definitions: audit/evidence/baseline-nonsuper-owner/catalog.json. Источник roles: super_admin/admin/director global, teacher group, methodologist course. Student authorization выведена из enrollment ownership.

## По каждой миграции

001: BEGIN/COMMIT; создаёт шесть схем, закрывает USAGE, authenticated получает только api; touch trigger helper с search_path=''. Не задаёт future default ACL. Повторный запуск в той же БД не idempotent — нормальная одноразовая миграция, не finding.

002: profile FK к auth.users ON DELETE RESTRICT; natural text PK ролей/permissions; composite FK(role_code,scope) гарантирует scope назначения. PK делает user_id/role_code NOT NULL, хотя отдельное NOT NULL не написано. expires_at проверяется в permission helpers. user_preferences JSON object CHECK. Нет invite/MFA/audit/session provisioning.

003: singleton CHECK обеспечивает **не более одной** organization, не наличие хотя бы одной. Есть unique student/profile/student_number; group capacity>0 и end_date>=start_date; enrollment unique student/group и composite id/group. Positions допускают 0. Published rows/descendants блокируются триггерами с parent FOR UPDATE; cross-version reparent запрещён. Непустота lessons/modules и payload schema не обеспечены (F05). Большинство FK используют default NO ACTION; не называть их explicit RESTRICT или CASCADE.

004: composite FK enrollment_courses и run_modules предотвращают cross-group/cross-version. Run context immutable; requires published version и membership курса в текущей программе. Mutable program_courses ломает будущие updates уже существующего run (F06). CHECK periods разрешает равные границы и NULL; статусные transitions не реализованы полностью.

005: активность actor, global/group/course scope и expiry проверяются внутри SQL, fixed search_path у всех definer. Direct authenticated/anon/public table privileges revoked, helper EXECUTE закрыт. Пять api RPC выданы authenticated. Все вызовы исполняются как trusted table owner, который обходит обычный owner RLS; это сознательная ответственность RPC predicates. Не включать FORCE RLS без проектирования owner/policies. Проверены роли без SUPERUSER/BYPASSRLS — owner bypass всё равно действует. Public future execute и security gaps в FINDINGS.

## Подтверждённые положительные результаты

Anon mutation deny; authenticated без claims видит 0 own profile; direct internal SELECT deny; даже при временном тестовом SELECT grant RLS отдаёт 0. Student A не видит enrollments B; teacher ограничен своей группой; expired role не работает; methodologist не публикует чужой course. Suspension со старым synthetic subject закрывает run list и сохраняет историю. Expired ec window deny. Cross-group и cross-version FK отвергаются. Published update/delete/reparent отвергаются. Ошибка дочернего FK откатывает родительский INSERT. На последнее место две соединённые транзакции дают один успех. Concurrent draft child edit → publication сериализуется, последующая правка запрещена.

## Границы

Тесты не проверяют криптографическую подлинность JWT: auth.uid — тестовая SQL-функция. В тесте AAL1 subject намеренно задаётся доверенным harness; результат доказывает отсутствие AAL predicate в RPC, не возможность подделать настоящий токен. Нет actual PostgREST schema config, provider MFA/sessions/invites и rate limits. Upgrade на ранее развёрнутую БД, crash recovery, workload EXPLAIN/load и независимый security review не выполнены. Связанные gates остаются открытыми.

Оригинальный structure.sql содержит ограниченный structural smoke, не полную integration suite. Статусы и обнаруженные пробелы не скрыты: см. FINDINGS.md и TEST_EXECUTION.md.

# Hosted baseline install — attempt01,2026-12-08

Статус: **PARTIAL / BLOCKED_DASHBOARD_ACCESS**. Owner explicit «да разрешаю продолжай» на concrete [план](GH_PROVIDER_BASELINE_PLAN.md): helper/prerequisites read-only review, Automatically expose new tables OFF, unchanged originals001→005 под postgres исключительно для baseline audit, no api publication/Auth users. Approval не утверждает безопасность existing grants/production owner/G1 или P product decisions.

## Реально выполнено

1. Все five source files сверены с immutable mapping SHA256, оригиналы не редактировались и не копировались в active migrations.
2. Prepared [precheck](../../audit/gh-provider/2026-12-08/catalog-preflight/installation-precheck.PROPOSED.sql) выполнен once в READ ONLY/ROLLBACK. UI result: postgres/readonly=on; CREATE schema/auth USAGE/auth.users REFERENCES/auth.uid EXECUTE все true. Copy-back exact input. [Новый result](../../audit/hosted-install/2026-12-08/attempt-01/precheck.json) транскрибирован из Copy as JSON, не выдан за raw export: CSV wait истёк/reset session, скачанного precheck CSV нет.
3. Helper definition прочитана: public.rls_auto_enable() RETURNS event_trigger, SECURITY DEFINER, search_path=pg_catalog. Только schema public попадает в dynamic ALTER ENABLE RLS; GRANT/owner/FORCE RLS изменений в definition нет. LMS schemas не в enforced list. Helper/trigger не менялись и не вызывались вручную.
4. Data API Automatically expose new tables переключён ON→OFF, Save нажат и стал disabled. Другие settings не редактировались, api в exposure не добавлялась. Persistence после повторного входа ещё не проверена из-за потери доступа.
5. Source001 pasted/copy-back SHA256 match, one Run, **Success. No rows returned**. File содержит собственный COMMIT. Six closed schemas + private.touch созданы по observed successful execution; повторный catalog check пока недоступен.
6. Source002 pasted/copy-back SHA256 match, one Run показал предупреждение о создании таблиц без RLS. Панель предлагает Run without RLS / Run and enable RLS. Последний вариант не выбирался, поскольку добавляет SQL к оригиналу; RLS предусмотрена в original005, internal schema usage уже закрыта original001. Попытка нажать Run without RLS завершилась stale-node error, затем текущая страница стала organization projects. **Фактическое выполнение/COMMIT002 не подтверждено.** Не повторяли Run и не утверждаем ни applied, ни rolled back.
7. Project card при возврате показала **You do not have access to this project**. После одного обычного reload и повторного card click отказ повторился. Причина UNKNOWN; аккаунт/owner/permissions не меняли, обходов и иных credentials не использовали.003–005 не запускались. Не выполняли reset/drop/rollback committed001 и не повторяли источники вслепую.

[Application ledger](../../audit/hosted-install/2026-12-08/attempt-01/migration-application.json), [summary](../../audit/hosted-install/2026-12-08/attempt-01/summary.json). Existing sources/ADRs/архивы/старые evidence сохранены; current cycle register отдельно.

| Original | Runtime status |
|---|---|
|001foundation | APPLIED_UI_SUCCESS, post-catalog pending |
|002identity | RUN_REQUESTED_UI_CONFIRMATION_SHOWN / EXECUTION_UNCONFIRMED |
|003academic/content | NOT_RUN |
|004delivery | NOT_RUN |
|005security/api | NOT_RUN |

## Безопасное продолжение после восстановления доступа

Существующее install approval сохраняется; повторного разрешения на те же five files/settings не требуется. Нужен обычный вход/доступ владельца к тому же test project, не расширение grants/создание ключей. Сначала recheck auto-exposure OFF и [read-only actual state check](../../audit/hosted-install/2026-12-08/attempt-01/resume-state-check.NOT_RUN.sql). Exact mapping — [source hashes](../../audit/gh-provider/2026-12-08/dashboard-intake/source-mapping.json).

Не повторять001: она non-idempotent и уже COMMIT по UI success. Определить002 по six identity tables/profiles_touch и затем при существовании reference tables проверить only canonical role/permission seed (5/8/23; no profile/Auth rows). Если002 отсутствует — выполнить её once из оригинала; если already committed — не повторять; unexpected partial/manual state — STOP и review. Пока не определено actual state,003 не выполнять. Дальше003→004→005 с hash/copy-back/one Run/result на каждый, stop-on-first SQL error. Не соглашаться на автоматическую модификацию SQL панелью. Каждый file transaction отдельный; при failure предыдущие commits остаются, reset/drop не разрешены.

После всех пяти — approved metadata/catalog/ACL/RLS/structural check,26tables expectations отдельно от platform objects. API остаётся unexposed, Auth accounts не создавать. Body review не доказывает runtime RLS/G1. Source005 direct write RPC AAL/session gaps/F09 остаются; никаких candidates006/007/shim/seed/fixtures/§§18/20. TLS/network/roles/plan/GitHub integration не менять.

## Проверки и ограничения

PASS limited: precheck4effective privilege booleans, helper static review, source hashes5/5, editor copied source hashes001/002,001UI success. Auto-exposure saved OFF по UI; durability после повторного входа NOT_RUN. Post-install catalog/26tables/full baseline install **BLOCKED/NOT_RUN**, не PASS.

NOT_RUN:002completion unknown;003–005, structural smoke/catalog/RLS/constraints/grants on installed baseline, настоящие Auth/JWT/MFA/session/PostgREST/G1/security, API publication/Auth users, UI/prod/deploy/local server/DB/Docker. Code/tests/dependencies unchanged; local tests not rerun, CI status отдельно по реальному commit. Q14–Q17/существующие findings/G1 OPEN. Этот blocker технический доступ, не продуктовые Q.

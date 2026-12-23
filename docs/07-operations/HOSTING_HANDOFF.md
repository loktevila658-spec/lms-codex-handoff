# Hosting handoff после отказа от local infrastructure

Текущая политика: [ADR-012](../02-architecture/adr/ADR-012.md). На Mac для LMS не устанавливать и не запускать Supabase CLI/PostgreSQL/Docker/server stack. GitHub Actions для GF01 выполняет только pure code tests/typecheck.

Сохранены original001–005 и SQL structure/tests в sources/legacy-foundation/original, Master Schema, [historical toolchain](TOOLCHAIN_LOCK.md), полный R02-a audit/evidence и [config.toml](../../supabase/config.toml). Последний — **исторический local fixture**, не production-ready config: localhost/ports/project_id/R02A env names нельзя копировать в hosting без отдельного review. Сгенерированные local-only keys/.env/cache/CLI удалены, значения не переносились. Для future hosted tests создать новые test-only secrets в окружении провайдера/CI; management/service-role секреты не публиковать в repo или client bundles.

Будущее отдельное hosting поручение должно выбрать provider/account/region и disposable test target, зафиксировать DB/Auth/PostgREST versions, approved migration owner/grants, secret names/rotation и read/write boundaries. До реального deployment определить baseline source hash mapping, применение только originals по согласованному порядку, без candidates promotion или SQL snippets§§18/20. audit/auth-shim.sql не применяется к Supabase.

Критерии будущего provider gate не смягчены: clean install/catalog/grants/RLS/RPC, настоящий synthetic Auth/JWT own/foreign/expired/suspended/AAL matrix, MFA/session/revocation проверки и expected gaps отдельным evidence. Production/реальные ПДн/remote reset/deploy требуют отдельного поручения; текущий GitHub repository creation не разрешает hosting provisioning.

## Наблюдение2026-12-08

Пользователь передал hosted endpoint/publishable key: limited HTTPS gateway/Auth health probe выполнен, Auth200/GoTruev2.199.0. Ключи и конкретный origin в repository не записаны. Это не DB/Auth security gate и не разрешение на migrations. [GH-PROVIDER-a intake](../09-delivery/GH_PROVIDER_INTAKE.md) PREPARED: ждёт подтверждения отдельного test-only project без рабочих данных; дальше read-only inventory и отдельно reviewable install plan. [GF05](../09-delivery/GF05_SUPABASE_READ_ADAPTER.md) transport tests не подключаются к provider.

Последующее owner confirmation2026-12-08: test-only target без рабочих данных подтверждён, read-only inventory разрешён. Dashboard требует ручного входа; [intake](../09-delivery/GH_PROVIDER_INTAKE.md) BLOCKED_DASHBOARD_SIGN_IN, schema settings/catalog ещё не прочитаны. Это supersedes PENDING confirmation выше, не approval SQL/migrations.

## Возобновлённый intake2026-12-08

После входа owner-confirmed test project просмотрен через Dashboard: [новые observations](../../audit/gh-provider/2026-12-08/dashboard-intake/summary.json). Login blocker снят, версия PG17.12.0.002/PostgREST17.1/Auth2.199.0; полные owner/ACL/hooks остаются UNKNOWN. Public empty не означает отсутствие всех platform objects: public.rls_auto_enable уже опубликована. Никаких settings/SQL изменений. [Конкретный план](../09-delivery/GH_PROVIDER_BASELINE_PLAN.md) разделяет отдельное разрешение read-only SQL preflight и дальнейший NOT_APPROVED baseline install/settings review. Старые BLOCKED/PENDING записи выше — сохранённая история.

## Разрешённый metadata preflight2026-12-08

[Actual catalog](../09-delivery/GH_PROVIDER_CATALOG_RESULT.md) получен одним READ ONLY SQL batch/ROLLBACK: runtime17.12, postgres NOSUPERUSER/BYPASSRLS; no app relations; platform helper/default ACL/event hooks наблюдены, но helper body/behavior не читались. [План](../09-delivery/GH_PROVIDER_BASELINE_PLAN.md) обновлён фактическими зависимостями; next helper/prerequisite read-only review + отключение auto table exposure + conditional001–005 install только PROPOSED, отдельное approval. Settings/roles/SQL migrations не менялись, no prod/local infrastructure.

## Hosted baseline installed — 2026-12-08

[Actual result](../09-delivery/GH_PROVIDER_INSTALL_RESULT.md): originals001–005 установлены после owner approval;26tables/RLS26of26/direct client table privileges0,13functions, reference seeds5/8/23. Auto exposure OFF, api не опубликована; no Auth users/local infrastructure. Attempt01 access blocker снят,001не повторялась. Catalog PASS limited scope; real PostgREST/Auth/JWT/MFA/session/security/G1 и Q14–17 OPEN; прежние NOT_APPROVED/BLOCKED записи — история.

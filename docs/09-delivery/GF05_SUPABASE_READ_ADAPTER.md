# GF05 — dormant Supabase read adapter и ограниченный health probe

Дата:2026-12-08. Статус: IMPLEMENTED / UNIT_TESTS_PASS. CI фиксируется отдельно по commit/run. Base=feat/gf04-read-service, draft PR3 не merged. Политика [ADR-012](../02-architecture/adr/ADR-012.md) сохраняется: local server/DB/Docker не запускаются.

## Реализация

[Supabase read port](../../src/foundation/supabase-read-port.ts) реализует GF04 port через явно переданный native-compatible fetch. Конструктор не делает запросов. Допускаются только три baseline read RPC: my_profile, list_enrollments, my_course_runs; runtime whitelist блокирует write/path names даже при обходе TypeScript. Аргументы копируются через descriptors, затем проверяются GF02 до JSON serialization; source getters/toJSON не вызываются.

Factory получает origin hosted Supabase, publishable key и пользовательский access token. Credentials не загружаются автоматически, не хранятся в глобальном state, не логируются и не записываются модулем. Использовать отдельный adapter на trusted user request; token refresh/identity verification — будущая Auth boundary. Проверка compact JWT syntax не проверяет подпись, role, issuer, expiry или владельца. Эта фабрика не препятствует trusted caller передать чужой/privileged JWT и не является security boundary; service_role/admin credentials в LMS read path запрещены.

Первая реализация ограничена HTTPS origin `<20 lowercase letters/digits>.supabase.co`, без path/query/fragment/userinfo/custom domains. Legacy anon JWT как API key не поддержан: нужен новый publishable key; версии/компоненты незаметно не заменены. Origin должен быть отдельно подтверждён как isolated test project, не берётся из пользовательского HTTP input. Строгий origin shape не доказывает ownership или принадлежность LMS.

Запрос: POST `/rest/v1/rpc/<fixed-name>`, Content-Profile=api, Content-Type/Accept=application/json, publishable в apikey, user JWT отдельно в Authorization. redirect=error, credentials=omit, cache=no-store, referrerPolicy=no-referrer; AbortSignal.timeout15000ms для native fetch/response body. Injected fetch считается trusted и должен соблюдать signal; unit tests проверяют наличие сигнала и обработку timeout rejection, не реальное сетевое время.

Принимается HTTP200, JSON UTF-8 array; max1MiB decompressed streamed body с проверкой declared length и фактического размера. Это ограничение транспорта, не утверждённый новый product row/page policy. Partial/redirect/error response, invalid MIME/JSON/UTF8/envelope и oversized body отвергаются. Запрашивается Prefer=count=exact, Content-Range должен подтверждать полный unpaged result: `*/0` либо `0-(N-1)/N`, совпадающий с array length. Capped/unknown-count lists не выдаются за полные. Большой список пока fail-closed; pagination требует отдельного контракта, exact count имеет стоимость. Actual hosted header compatibility для этих RPC ещё NOT_RUN.

Ошибки транспорта не несут URL/body/key/cause и становятся GF04 READ_SOURCE_FAILED, без retry или HTTP401/403 inference. Успешный rowset передаётся существующим GF03 projections; malformed row shape остаётся INVALID_READ_RPC_RESULT. Response body при отказе best-effort cancelled; никакого silent empty fallback.

## Официальные основания

- [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys): publishable key отдельно от user JWT; secret/service_role не использовать для обычного user read.
- [PostgREST schema selection](https://docs.postgrest.org/en/stable/references/api/schemas.html): Content-Profile для POST.
- [RPC arguments](https://docs.postgrest.org/en/stable/references/api/functions.html): JSON argument object; table-valued RPC поддерживают counts.
- [Exact counts/ranges](https://docs.postgrest.org/en/stable/references/api/pagination_count.html): Content-Range и Prefer=count=exact.
- [Auth health/version](https://supabase.com/kb/troubleshooting/how-do-i-check-gotrueapi-version-of-a-supabase-project-lQAnOR): технический `/auth/v1/health` с publishable key.

Документация PostgREST16 — основание реализации, не измеренная версия hosted PostgREST. Версии hosted DB/PostgREST/gateway и image digests не определены.

## Фактические проверки

[11 новых unit tests](../../tests/foundation/supabase-read-port.test.ts), всего48PASS на existing Node24.15.0. Только injected in-memory HTTP Responses; native fetch не вызывается этими tests. Проверяются exact requests/headers/args, runtime read whitelist, credential/config snapshots, frozen port, stream bounds/cancellation, malformed wire data, generic errors, counts и end-to-end pure service→port→DTO. TypeScript5.9.3 выполняется в GitHub CI; local dependency installs/typecheck NOT_RUN.

Пользователь прислал hosted URL и publishable key. Отдельный Python HTTPS probe выполнил ровно GET origin/ и GET `/auth/v1/health`, с default certificate/hostname verification, timeout15s, redirects disabled. Gateway ответил404 (REACHABLE; корневой route не ожидается), Auth health200PASS, name=GoTrue/version=v2.199.0. Ключ не сохранён; точный origin остаётся в локальном отчёте вне public repo. Эти probes не использовали новый JS adapter и не проверяли read RPC/authenticated user, аутентификацию JWT или migration state.

[Summary](../../audit/gf05/2026-12-08/summary.json), [TAP](../../audit/gf05/2026-12-08/unit-tests.tap), [реестр](../00-governance/GF05_CHANGE_REGISTER.json). Protected original/source/SQL/Master/ADR/старые evidence неизменны. Q14–Q17/G1/security findings OPEN.

NOT_RUN: SQL/DB/catalog/migrations/candidates, PostgREST RPC или table reads, настоящие JWT/login/MFA/session/RLS/security checks, user/account creation, provisioning/deploy/production/UI, local infrastructure. Publishable key не даёт разрешения изменять схему и не заменяет credential для migrations. Подтверждение isolated test ownership/отсутствия рабочих данных ещё PENDING; следующий [hosted intake](GH_PROVIDER_INTAKE.md) не исполняется автоматически.

# R02-a — изолированный local Supabase: подготовленная задача

Дата: 2026-12-06. **EXECUTION_ATTEMPTED / BLOCKED**. Владелец явно разрешил R02-a 2026-12-06 в текущем чате. Ниже сохранена подготовленная спецификация; фактическое исполнение отражается отдельным отчётом. R02-b (original SQL install) и R02-c (real synthetic JWT authorization matrix) — последующие отдельные задачи.

## Цель и предварительные условия

В существующем корне `lms-codex-handoff-v1.0/` подготовить и проверить disposable local Supabase stack без приложения и удалённого проекта. Получить точный version/config lock и доказать изоляцию и health provider stack; не объявлять G1 или Auth/MFA/session security PASS.

До исполнения: отдельное поручение R02-a; доступный macOS arm64 container runtime и свободные ресурсы; read-only inventory версий/портов/чужих контейнеров; baseline hashes оригиналов; отсутствие linked remote ref и production env в workspace запуска. Не использовать Supabase login/link, management token, remote DB URL. При конфликте портов выбрать иной полный набор и записать его, не останавливать чужие сервисы. Ресурсы определить по выбранной версии CLI и доступной памяти/диску перед pull/start; не переносить лимит512MiB native одиночного PostgreSQL на весь Supabase.

Открытые Q14–17, Q03/Q13 и F02/F03 не блокируют независимую проверку provider stack. Они блокируют соответствующие dependent migrations/commands. Роли migration owner/grants остаются R03-a: R02-a фиксирует фактических provider owners, не меняет модель владельцев прикладных объектов.

## Версии и способ фиксации

| Компонент | Предлагаемый вход для R02-a | Обязательный проверяемый результат |
|---|---|---|
| Supabase CLI | P pin **3.5.0**, darwin_arm64 standalone artifact; не latest и не prerelease | Проверить release checksum, сохранить SHA256 бинарника, точную version и способ установки в task-local directory |
| Container runtime | Docker Desktop/Engine с поддержкой host arm64; baseline ранее 4.92.0/29.8.0, текущая установка НЕ проверялась | Записать фактические client/server/Desktop versions и architecture; совместимость проверить выбранным CLI, не выдавать старую запись за новый inventory |
| Supabase PostgreSQL | P `db.major_version=17`, обычный PostgreSQL storage engine | До запуска зафиксировать точный bundled image tag+digest для CLI3.5.0; после health — actual server version. Native postgres:17-alpine17.12 НЕ substitute |
| Auth / PostgREST / gateway и остальные включённые сервисы | Согласованный набор, поставляемый **тем же CLI3.5.0**, без ручной подмены отдельных latest images | До start разрешить полный набор образов в exact tag+immutable digest/architecture lock; после start записать running image IDs и доступные version endpoints/logs |
| App/SDK | Не требуются | Next.js/React/TypeScript не устанавливаются; HTTP smoke возможен системным HTTP client |

CLI3.5.0 существует: [официальный release](https://github.com/supabase/cli/releases/tag/v3.5.0), published 2026-12-01; read-only release metadata просмотрена при подготовке. Бинарник не скачан, не установлен и не запущен. В комплекте нет lock версии Auth/PostgREST/Supabase DB: их точные patch versions/digests являются обязательным результатом R02-a, **пока UNRESOLVED / NOT_VERIFIED**. До их записи task не может считаться выполненной. При несовместимости CLI/PG17 оформить blocker и новую обоснованную pin proposal; не переключать версии незаметно.

## Config contract (проектный, не созданный config.toml)

Значения ниже — P для будущего `supabase/config.toml`. Ключи и defaults проверить по pinned CLI template/schema, а не копировать целиком из меняющейся web-документации. Config генерировать без перезаписи существующих каталогов; активный `supabase/migrations/` оставить с README и без SQL.

| Настройка | Предлагаемое значение / условие |
|---|---|
| project_id | `lms-r02a-local-20261206`; уникальные network/container/volume names, только task-owned resources |
| API / DB / shadow ports | 55421 / 55422 / 55420; проверить свободность; все реально published endpoints только loopback127.0.0.1/::1. Номер порта сам по себе не доказывает loopback binding |
| Studio / mail capture | 55423 / 55424 при включении; loopback. Никакого внешнего SMTP, SMS или отправки приглашений |
| api.enabled / db.major_version | true / 17; pooler выключен; seed выключен; пустой migration SQL set |
| api.schemas | Намеренно указать прикладную `api`; не добавлять identity/academic/content/delivery/private/auth. До R02-b схема api может ещё отсутствовать; отметить expected state, не создавать её отдельным SQL ради health |
| Effective Data API exposure | Снять фактический итоговый list, ACL/default schemas и HTTP exposure; `api.schemas` нельзя считать доказательством отсутствия public/storage. Provider-required schemas отдельно от прикладных. Если отсутствие api мешает старту, зафиксировать blocker/отложить application exposure check до R02-b, не применять SQL в R02-a |
| api.extra_search_path / max_rows | Минимальный provider-supported path; без private/domain schemas; max_rows=1000 как transport cap, не обещание pagination |
| auth.enabled | true: настоящий provider Auth, без auth-shim.sql |
| auth.site_url / redirect allowlist | `http://127.0.0.1:3000`; exact local callback `http://127.0.0.1:3000/auth/callback`; приложение не запускается, wildcard/remote redirects не добавлять |
| auth signup / email / providers | Public signup выключен, anonymous signup выключен; email/password включён; external OAuth/phone выключены; будущие synthetic users только trusted local Auth Admin API в R02-c, не сейчас |
| JWT / MFA / sessions | P JWT expiry3600s для test; MFA TOTP enrollment/verify включить поддерживаемыми pinned keys для будущей матрицы. Это не AAL2 enforcement, не утверждение idle/absolute policy и не реализация revocation |
| Secrets | Только сгенерированные local-only keys в ignored файлах; в evidence только имена переменных и redacted values. Никогда не сохранять JWT, passwords, refresh/service-role keys в docs/logs |
| Optional services | Явно записать enabled/disabled список; остановить лишь свои ненужные сервисы. Realtime/edge/analytics не нужны application smoke; выбранные выключения не должны ломать provider dependencies |

Официальная [CLI configuration](https://supabase.com/docs/guides/local-development/cli/config) описывает project/config keys; effective exposure и сетевые bindings надо измерить на pin. [CLI setup](https://supabase.com/docs/guides/local-development/cli/getting-started) описывает local stack lifecycle. Эти ссылки просмотрены read-only 2026-12-06; live docs могут описывать иную версию. Никогда не выполнять приведённый в web-документации remote version query против удалённой БД.

## Порядок будущего исполнения и результаты

1. Сверить scope и hashes; сделать read-only host inventory без вывода environment secrets. Выделить локальный task-owned namespace, полный port/resource budget. Проверить, что CLI не связан с hosted project.
2. Скачать только pinned CLI artifact, проверить checksum, разрешить bundled service image set и записать exact digests; создать config по pinned schema. Проверить secret exclusions, отсутствие SQL/seed и auth shim. Сохранить sanitized config и его SHA256.
3. До start обеспечить loopback-only publication поддерживаемым механизмом выбранной версии/runtime. Если это невозможно доказать, остановиться с blocker. После отдельного разрешения на R02-a запустить только собственный пустой provider stack; проверить health DB/Auth/REST/gateway, фактические owners/versions/image IDs/port bindings. Никаких synthetic users, sign-in или Auth Admin calls в R02-a; R02-c отдельно.
4. Сохранить sanitized health/status/ports/service inventory в **новом** каталоге результатов R02-a; не перезаписывать rc1 audit/evidence. Снять состояние до/после и доказать, что чужие containers/networks/volumes не менялись. Остановить собственный stack после health; данные удалять только в его namespace по явно указанной disposable policy, без global prune.
5. Обновить TOOLCHAIN_LOCK и task-specific execution report только фактическими данными. Handoff R02-b должен указать local DB endpoint, source hashes001–005, planned apply order и auth provider boundary. В R02-b originals читать по исходным путям, не копировать в active migrations; invocation/hash mapping и owner review отдельно. Candidates006/007 остаются excluded. R02-c создаст synthetic identities настоящим Auth Admin API и выполнит JWT matrix отдельно.

## Критерии приёмки R02-a

- Exact CLI artifact SHA/version и immutable service image lock полностью заполнены; PG major17 соответствует config и факту; версии Auth/PostgREST зафиксированы, rerun не зависит от latest.
- Sanitized config существует, hash записан, keys проверены pinned schema; fresh local-only namespace без linked remote; seed/migration SQL не исполнялся. Наличие provider auth/storage objects не выдаётся за 26 Foundation tables.
- Provider health зафиксирован; все host bindings loopback-only, ports conflict-free; isolation inventory before/after, task-owned cleanup и неприкосновенность чужих ресурсов доказаны. Неуспешный health = FAIL/BLOCKED с точной причиной.
- Effective API schema exposure/defaults измерены или явно отмечены NOT_RUN/BLOCKED до R02-b. Никакой claim «private tables безопасны» по одному списку config.
- Нет auth shim, original/candidate promotion, remote connection/reset/push/merge/deploy, приложения и реальных ПДн; secrets redacted.
- Summary разделяет health PASS, expected gaps, FAIL, BLOCKED и NOT_RUN. R02-a не закрывает F11/G1: original install/catalog/RPC проверки — R02-b; JWT own/foreign/expired/suspended/AAL1 и MFA/session/revocation — R02-c/R04 и последующие соответствующие tasks.

Историческое состояние при подготовке: **план готов; execution acceptance NOT_RUN**. Текущий статус см. execution report R02-a. [R01-a proposal](../00-governance/R01_A_COMPATIBILITY_PROPOSAL.md) и [реестр цикла](../00-governance/R01_A_CYCLE_REGISTER.json) не утверждают продуктовые P или исправление security gaps.

## Фактическая попытка2026-12-06

[Execution report](R02_A_EXECUTION_REPORT.md): CLI/config/acquisition выполнены частично, затем peak-disk/Docker metadata blocker. Provider start/health NOT_RUN; R02-b NOT_READY. Сначала восстановить resources/Docker и завершить R02-a, не повторять параллельный pull+archive import при малом месте.

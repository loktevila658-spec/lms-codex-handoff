# R02-a — фактический отчёт: BLOCKED

Дата:2026-12-06. **R02-a BLOCKED; provider stack не запущен; R02-b NOT_READY / NOT_STARTED.** R01-a утверждён в ограниченном scope [ADR-011](../02-architecture/adr/ADR-011.md); Q14–Q17 и прочие нерешённые продуктовые вопросы OPEN. Они не были блокером R02-a.

## Причина остановки

На Mac было6062080000bytes свободного места (около5.6GiB). Этого оказалось недостаточно для пикового расхода при одновременном штатном pull и Docker archive import/распаковке PostgreSQL. Был учтён compressed размер, но недооценены unpacked image и временные данные Docker — ошибка планирования этого цикла. При обнаружении230MiB все наши acquisition/lifecycle процессы остановлены; минимум затем составил120MiB. Контейнеры provider не создавались и `supabase start` не выполнялся.

Удаление собственного PostgreSQL image вернуло:

```text
write /var/lib/desktop-containerd/daemon/io.containerd.metadata.v1.bolt/meta.db: read-only file system
```

Удаление собственной сети также вернуло read-only `local-kv.db`. Это фактические ошибки Docker metadata writes; причина/восстановление файловой системы Docker отдельно ещё не проверены. Docker Desktop не перезапускался, global prune/reset и чужие ресурсы не использовались для освобождения места.

После удаления только новых task-owned blobs/chunks/source/download caches свободно **557056000bytes** (около531MiB на момент замера). Места всё ещё мало. Импортированный PostgreSQL image2,475,177,782bytes остался: его удалить не удалось. Current inventory больше не показывает task network, но из-за ошибки metadata durable cleanup после перезапуска не подтверждён.

## Что фактически установлено

Mac macOS27.0.1 build26A434, arm64,16GiB RAM/10CPU. Уже установленный Docker Desktop4.92.0(240144), Engine/client29.8.0; VM10CPU/8319504384bytes RAM. Python использован из существующей установки. Docker настройки и чужие контейнеры не менялись.

Установлен и оставлен standalone CLI **3.5.0** по пути `/Users/ilia/Documents/Codex/2026-12-06/lms-codex-handoff-v1-0-lms/work/r02a/tools/supabase`. Официальный archive SHA256 `cb2a3640d496c20ad376b4a7bae709c228ef22d95bd6860c9c250f0dd35ba282` совпал с checksums.txt; binary SHA256 `124d96159873a5f64d060cee3bb0bce054af513e0ef568a37fe717b1a6ec7232`. Первая version-проба с default home получила PermissionDenied на ~/.supabase; task-local SUPABASE_HOME решил проблему, повтор `--version` exit0/3.5.0. Системный PATH/home не переписывались. Next.js/Node/app SDK не устанавливались.

Источники установки: [официальный release3.5.0](https://github.com/supabase/cli/releases/tag/v3.5.0), [checksums.txt](https://github.com/supabase/cli/releases/download/v3.5.0/checksums.txt). GitHub API403 rate limit обойдён прямыми официальными assets. Чтение source tag3.5.0 подтвердило bundled service versions; другой CLI/PG/native/slim не подставлялся.

## Артефакты компонентов, не runtime versions

| Component | Image/version | Official index digest | Local image ID / проверка |
|---|---|---|---|
| postgres | supabase/postgres:17.12.0.006 | `sha256:1fe65f6411963e7aee04b9bbf4dbec784879cf179e447ca54b040454bb01e6a7` | `sha256:063dba0e78edfbabff960a9cf941b3116fe2247d649ed8d3cfdcff5895907749`; IMPORTED_OFFICIAL_LAYERS_DIFFIDS_MATCH_BUT_DESCRIPTOR_ID_CHECK_FAILED_NOT_RUNTIME_VERIFIED |
| auth | supabase/gotrue:v2.199.0 | `sha256:85c8323c05854ba911a8b2968c513e7e1b4cf7ebf75a30124ae923e7127cf01f` | `sha256:85c8323c05854ba911a8b2968c513e7e1b4cf7ebf75a30124ae923e7127cf01f`; CACHED_OFFICIAL_INDEX_DIGEST_VERIFIED |
| postgrest | postgrest/postgrest:v16.6 | `sha256:5ce030c153500fe90ba157da4da8ba99ab51d3bc7b95e071bd0b544b67a632f7` | `sha256:5ce030c153500fe90ba157da4da8ba99ab51d3bc7b95e071bd0b544b67a632f7`; CACHED_OFFICIAL_INDEX_DIGEST_VERIFIED |
| gateway | library/kong:2.8.1 | `sha256:1b53405d8680a09d6f44494b7990bf7da2ea43f84a258c59717d4539abf09f6d` | `sha256:1b53405d8680a09d6f44494b7990bf7da2ea43f84a258c59717d4539abf09f6d`; CACHED_OFFICIAL_INDEX_DIGEST_VERIFIED |

Полные arm64 manifest/config digests, размеры слоёв и архитектура — [registry lock](../../audit/r02a-results/2026-12-06/image-registry-lock.json); installed facts — [images after](../../audit/r02a-results/2026-12-06/installed-images-after.json). Auth2.199.0, PostgREST16.6 и Kong2.8.1 приняты как cached official images. PostgreSQL17.12.0.006 импортирован из official blobs; compressed SHA и uncompressed diff_ids совпали. Однако Docker archive import создал другой descriptor ID, и helper assertion ожидания source/config/index ID завершился FAIL. Это не обнаруженный rootfs hash mismatch, но образ не продвинут в verified runtime lock. Его версия внутри запущенного контейнера не проверялась. Повторный запуск должен предпочитать штатный pull по official digest после восстановления места/Docker.

## Config, команды и проверенная граница

Создан действующий [supabase/config.toml](../../supabase/config.toml) в существующем проекте: project_id=lms-r02a-local-20261206, API55421/DB55422/shadow55420. `init` сначала создал JSONC; pinned CLI `config convert --to toml` преобразовал его; `config validate --resolve-env` exit0. Public signup/anonymous отключены, email включён, TOTP flags включены для будущих тестов; это config, не доказанный Auth/MFA runtime. Studio/SMTP/storage/realtime/edge/analytics/pooler выключены. Migrations/seed выключены, active SQL files нет. Локальные JWT/API ключи сгенерированы в ignored mode0600 `supabase/.env`; значения не включены в отчёт.

CLI запускался через task-local wrapper с allowlist environment, отдельным SUPABASE_HOME, telemetry opt-out и explicit docker.io registry; management token/remote DB env не наследовались. Docker context desktop-linux использует local Unix socket; remote project-ref отсутствует. Отдельная internal bridge network с default bind127.0.0.1 была создана и inspected. [Docker bridge reference](https://docs.docker.com/engine/network/drivers/bridge/) использован для выбора опции; actual provider bindings/egress/HTTP health **NOT_RUN**, поскольку контейнеры не стартовали.

Существенные фактические команды:

```text
sw_vers; uname -m; sysctl -n hw.memsize hw.ncpu; df -h .
docker version / info / system df / ps -a / network ls / volume ls / context inspect
supabase --version
supabase init
supabase config validate
supabase config convert --to toml
supabase config validate --resolve-env
docker pull --platform linux/arm64 <official image@index-digest>
docker tag <same official digest image> <bundled tag>
docker network create --driver bridge --internal --opt com.docker.network.bridge.host_binding_ipv4=127.0.0.1 --label lms.task=R02-a --label lms.project=lms-r02a-local-20261206 lms-r02a-local-20261206
python3 work/r02a/range_pg.py
docker load (streamed verified official archive)
docker image inspect / network inspect
supabase stop --project-id lms-r02a-local-20261206 --no-backup --network-id lms-r02a-local-20261206
docker image rm supabase/postgres:17.12.0.006  [failed read-only]
docker network rm lms-r02a-local-20261206     [failed read-only]
```

Exact flags/exit codes, повторные inspect polls и дополнительные операции — [command inventory](../../audit/r02a-results/2026-12-06/command-inventory.json), [structured command log](../../audit/r02a-results/2026-12-06/commands.jsonl). Несколько acquisition клиентов были подписаны на один pull для диагностики; redundant host downloader PostgREST остановлен, когда штатный pull завершился. Эти дополнительные загрузки учтены как фактор пикового места, не замаскированы под успешную установку provider.

## PASS / FAIL / BLOCKED / NOT_RUN

| Проверка | Статус | Факт |
|---|---|---|
| Mac/Docker inventory | PASS | macOS27.0.1 arm64,16GiB/10CPU; Docker Desktop4.92.0(240144), Engine/client29.8.0; VM10CPU/8319504384bytes RAM |
| Ports before/after | PASS | 55420–55424 free before and after; no provider listeners started |
| CLI release checksum/install | PASS | CLI3.5.0 official archive SHA256 match; standalone binary retained in task-local tools/; --version exit0 using isolated SUPABASE_HOME |
| Config validation | PASS | supabase init; generated JSONC converted to config.toml by pinned CLI; validate --resolve-env exit0; migrations/seed disabled |
| Local-only prestart boundary | PASS | Docker Unix context; no remote project ref; allowlist env, telemetry opt-out; internal task network with loopback default bind inspected before any provider start |
| Auth/PostgREST/Kong images | PASS | Official Docker Hub index digests cached and arm64 selected; no containers started |
| PostgreSQL compressed layers / diff_ids | PASS | Official compressed SHA256s verified; imported image RootFS diff_ids matched supplied official config |
| PostgreSQL import descriptor identity check | FAIL | docker load exit0; subsequent helper assertion expected source/config/index identity but Docker archive import produced another descriptor. Content diff_ids matched; runtime lock not promoted |
| Peak disk budget | FAIL | Initial free6062080000bytes insufficient for concurrent ordinary pull plus Docker archive import/decompression. Detected230MiB, minimum observed120MiB. Planning compressed size underestimated peak footprint |
| Complete verified four-image runtime lock | BLOCKED | Only three images accepted by official registry digest; PostgreSQL imported image not promoted |
| Provider stack PostgreSQL/Auth/PostgREST/Kong startup | NOT_RUN | Lifecycle stopped while waiting for verified images; no supabase start invocation occurred |
| Provider health / HTTP availability / real port bindings | NOT_RUN | No provider containers ran; no DB/Auth/REST/gateway health requests executed |
| Task acquisition shutdown | PASS | Only task-owned acquisition/lifecycle processes terminated; redundant diagnostic client stopped; no unrelated process targeted |
| Scoped supabase stop | PASS | stop --project-id lms-r02a-local-20261206 --no-backup --network-id lms-r02a-local-20261206 exit0; no provider containers had been created |
| Foreign Docker inventory comparison | PASS | Same containers/networks/volumes IDs and unchanged state/mounts/network metadata for existing two stopped containers |
| Task downloaded source/blob scratch cleanup | PASS | Removed only new downloads/source copies/compressed blobs/range chunks, retained installed verified CLI and config |
| Imported PostgreSQL image deletion | BLOCKED | Docker write meta.db: read-only file system; imported2.475GB image remains |
| Task network deletion persistence | BLOCKED | Docker network removal returned read-only local-kv.db. Current network inventory omits task network; durable deletion across daemon restart not confirmed |
| Protected baseline bytes | PASS | 46 payloads unchanged including sources/original SQL/candidates/archives/old audit evidence/MANIFEST/FILE_REGISTER/R01 register |
| R02-b readiness | BLOCKED | R02-a provider health not executed; do not apply original SQL or advance |

[Полный машинный summary](../../audit/r02a-results/2026-12-06/summary.json). Before/after inventory сравнение PASS означает только неизменность наблюдаемых чужих IDs/state/mounts/network metadata, не побайтовый аудит всех чужих volume contents и не доказательство здоровья Docker storage. В текущем inventory нет task containers/volumes/network, порты55420–55424 свободны. Durable network removal и imported-image cleanup остаются BLOCKED; [ошибки и disk snapshot](../../audit/r02a-results/2026-12-06/disk-after-cleanup.json) сохранены. Scoped stop exit0, global Docker restart/reset не выполнялись.

Protected baseline: 46 payloads checked, changed0. Sources/original SQL/candidates/archives/старые audit/evidence/MANIFEST/FILE_REGISTER/исторический R01 register не переписаны. Новый execution evidence отдельно в audit/r02a-results/2026-12-06. SQL/security статусы не повышены.

## Конкретное восстановление и передача

1. Освободить место на Mac до **не менее15GiB свободно** как консервативный новый operational budget для следующей попытки; это предлагаемая величина по наблюдавшемуся пику, не официальное минимальное требование Supabase. Сейчас недостаточно даже для безопасного продолжения import. Чужие Docker volumes/images не удалять автоматически; выбрать принадлежащие пользователю файлы отдельно.
2. После освобождения места восстановить работоспособность Docker metadata writes. Проверить Docker Desktop disk/storage diagnostics; если read-only сохраняется, согласовать и выполнить перезапуск Desktop как отдельное действие над общим daemon. В этом цикле перезапуск не выполнялся. Не использовать factory reset/global prune.
3. Проверить и удалить только оставшийся task-imported `supabase/postgres:17.12.0.006`/ID063dba0e78ed… и возможную вернувшуюся собственную network lms-r02a-local-20261206. До удаления убедиться, что объекты не используются чужими контейнерами. Проверить before/after foreign inventory; ошибки cleanup не считать успехом.
4. Продолжить **R02-a**, не R02-b: один штатный pull PostgreSQL по зафиксированному official index digest, без параллельного Docker archive import; заранее измерить uncompressed size и временной запас. Повторить все четыре local image locks, fresh config validation, loopback/internal network, provider start, PostgreSQL/Auth/PostgREST admin readiness/gateway health и actual bindings. Затем scoped stop/cleanup.
5. Только после выполненного R02-a подготовить принятие R02-b отдельным поручением. [Handoff R02-b](R02_B_HANDOFF.md) сейчас **BLOCKED / NOT_READY**, содержит exact original hashes и будущую приёмку, не разрешает SQL apply.

Q14–Q17 остаются OPEN; блокер этого прогона — ресурсы/metadata, не продуктовые решения. F02/F03/F04/F06/F07/F08/F11/F13/F15/G1 остаются OPEN. Provider health не выполнен, реальные JWT/MFA/session/RLS/security checks и приложение не запускались. Цикл завершён на реальном блокере; автоматического перехода к R02-b/UI нет. [Отдельный change register](../00-governance/R02_A_CHANGE_REGISTER.json) учитывает текущий diff.

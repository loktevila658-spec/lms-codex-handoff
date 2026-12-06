# Безопасная очистка R02-a — выполнена

Дата:2026-12-06. Статус: **PASS — CONFIRMED TASK-OWNED RESOURCES REMOVED**. Local Supabase/PostgreSQL/Docker для LMS больше не используются; [ADR-012](../02-architecture/adr/ADR-012.md). Docker Desktop сохранён.

## Инвентаризация и принадлежность

Использованы сохранённые R02-a installed-image records, CLI binary SHA, before/after resource snapshots и exact paths из выполненных скриптов. Перед удалением каждого image подтверждены exact ID, отсутствие контейнеров-потребителей и отсутствие неизвестных tag/digest aliases. Неопознанные image/layer/cache resources не удалялись. Initial inventory этой очистки:2контейнера,3сети,244volumes,48image IDs. Все163пути текущего проекта hashed до изменений;114original paths сохранены.

| Удалённый компонент | Подтверждение / размер |
|---|---|
| Supabase CLI3.5.0 | task-only work/r02a/tools/supabase; SHA сверена;116955280bytes |
| CLI state | work/r02a/state;2files/8192bytes |
| Generated config backup | work/r02a/config.generated.jsonc.bak;1789bytes; действующий config.toml сохранён |
| Local-only credentials | supabase/.env;220bytes; ключи не копировались в hosting/repository |
| CLI temp | supabase/.temp;1file/6bytes |
| PostgreSQL17.12.0.006 imported image | sha256:063dba0e78edfbabff960a9cf941b3116fe2247d649ed8d3cfdcff5895907749;2475177782logical bytes |
| Auth2.199.0 | sha256:85c8323c05854ba911a8b2968c513e7e1b4cf7ebf75a30124ae923e7127cf01f;92185417logical bytes |
| PostgREST16.6 | sha256:5ce030c153500fe90ba157da4da8ba99ab51d3bc7b95e071bd0b544b67a632f7;40989580logical bytes |
| Kong2.8.1 | sha256:1b53405d8680a09d6f44494b7990bf7da2ea43f84a258c59717d4539abf09f6d;212298163logical bytes |
| Task network | lms-r02a-local-20261206; собственный label и отсутствие attached containers подтверждены |

Downloads/source-unpack/blob/range directories инфраструктуры уже отсутствовали после предыдущего аварийного cleanup — повторного удаления чужих каталогов не было. R02-a никогда не дошёл до provider container/volume creation; соответствующие resources не найдены. Диагностические .py и все audit/evidence/results сохранены как история, это не установленный runtime. Конфигурация [config.toml](../../supabase/config.toml) сохранена побайтно; [hosting handoff](../07-operations/HOSTING_HANDOFF.md) объясняет, почему local fixture нельзя выдавать за production config.

## Read-only и разрешённый restart

Первая bounded попытка удаления четырёх owned IDs снова получила metadata read-only. Владелец отдельно разрешил обычный Docker Desktop restart. Выполнен `docker desktop restart --detach`, затем проверены daemon availability и отсутствие работающих контейнеров. Никаких factory reset, global prune, Docker uninstall, filesystem repair, privileged helper containers, manual Docker.raw или macOS system cleanup не было.

После restart выполнен `docker image rm` только с известными refs четырёх images, без force. stdout подтвердил Untagged/Deleted. Некоторые rm commands exit1 из-за повторной digest-ссылки, которая уже была удалена первым ref: stderr No such image. Именно поэтому success подтверждён повторным inspect каждого exact image ID, а не exit code. Собственная network удалена отдельной командой с exit0. Write metadata восстановилась после обычного restart; дополнительные обходы read-only не применялись.

## До/после и свободное место

- До очистки: **552960000bytes**, около527MiB свободно.
- После удаления files/restart/images и очередного замера: **2031616000bytes**, около1.89GiB свободно.
- Наблюдаемый net прирост: **1478656000bytes**, около1.38GiB.
- Удалённые ordinary files суммарно116965487logical bytes; четыре Docker images суммарно2820650942logical bytes. Эти суммы не равны физическому освобождению: слои могут быть shared, Docker reclamation асинхронна, background filesystem activity продолжается. Используем измеренный net delta, не сумму размеров images.

[Машинное сравнение](../../audit/cleanup-r02a/2026-12-06/comparison.json): exact four image IDs removed, unknown images removed0. Все остальные наблюдавшиеся image IDs сохранены. IDs и metadata/state/mounts обоих чужих stopped containers совпадают. Volumes244/244 сохранены. Host/none networks сохранены; стандартный bridge recreated получил новый ID при разрешённом daemon restart. Это отдельно отражено, поэтому не утверждается, что абсолютно все network IDs неизменны. Чужих пользовательских network/container/volume операций не выполнялось.

## Что сохранено и что NOT_RUN

Все114original paths существуют; оригинальный ZIP/Ready ZIP/Foundation ZIP hashes записаны в [preservation check](../../audit/cleanup-r02a/2026-12-06/preservation-check.json). Source SQL, Master, архивы, approved ADR-011 и historical audit/test results не удалялись и не переписывались. Исходные MANIFEST.sha256 и FILE_REGISTER.md остаются baseline. Из текущего проекта удалены только generated .env/.temp, которых не было в114originals. Git-репозиториев до этой очистки в рабочем корне не было; никакие существующие Git directories не удалялись.

NOT_RUN: LMS server, local PostgreSQL/Supabase/Auth, containers/provider stack, SQL migrations/seed, real Auth/JWT/MFA/session, production/deploy. Cleanup не закрывает G1/F11 и другие security findings. Старые R02-a результаты сохранены; он не превращён в runtime PASS. Последующие изменения кода следуют GitHub-first; [GF01](GF01_COMPATIBILITY.md) не запускает local server infrastructure.

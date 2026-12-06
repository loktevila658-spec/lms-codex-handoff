# Фактические локальные проверки и пределы

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.


Дата: 2026-12-05. Запускал основной агент, не независимый security reviewer.

| Прогон | Модель владельца | Записей с setup | PASS | OBSERVED_GAP | Unexpected failures |
|---|---|---:|---:|---:|---:|
| baseline-postgres-owner | postgres superuser | 64 | 55 | 9 | 0 |
| baseline-nonsuper-owner | lms_audit_owner NOSUPERUSER NOBYPASSRLS, table owner | 65 | 56 | 9 | 0 |
| candidates-nonsuper-owner | Отдельная fresh DB, original 001–005 + candidates 006/007 | 24 | 24 | 0 | 0 |

Числа включают setup/migrations/fixtures/restore шаги. Два baseline-прогона повторяют набор, поэтому их нельзя суммировать как независимое покрытие. OBSERVED_GAP означает **воспроизведённое отсутствие target-защиты/функции**, а не PASS безопасности. Кандидаты проверены отдельно и не меняют статус original findings на resolved.

## Воспроизведение

Предварительно: Docker и Python3, этот существующий репозиторий. Команды создают только named disposable container и синтетические БД; не требуют remote URL и не принимают production DSN. PostgreSQL image pin берётся из TOOLCHAIN_LOCK.md. В shell из корня:

```sh
docker run --name lms-handoff-audit-replay --network none --memory 512m --cpus 1 --tmpfs /var/lib/postgresql/data:rw,size=384m -e POSTGRES_PASSWORD=synthetic-audit-only -d postgres@sha256:f9cf3e1f0066f0eb0c48707d864f0ac5941e9ff454a072077d97a4d278d07d73
docker exec lms-handoff-audit-replay pg_isready -U postgres
python3 audit/run_audit.py --container lms-handoff-audit-replay --migration-owner postgres --output work/replay-postgres
python3 audit/run_audit.py --container lms-handoff-audit-replay --migration-owner lms_audit_owner --output work/replay-nonsuper
python3 audit/run_candidates.py --container lms-handoff-audit-replay --output work/replay-candidates
```

Если pg_isready ещё не готов — дождаться ready перед Python. Scripts проверяют network=none, отсутствие host ports и префикс имени, создают новые audit DB. SQL-fixtures/auth shim — только для этого контейнера, **никогда не накатывать auth-shim.sql на настоящий Supabase**. После сохранения evidence остановить/удалить только собственный replay контейнер: `docker rm -f lms-handoff-audit-replay`. Он хранит данные на tmpfs. Docker daemon может оставаться запущенным.

## Доказательства

audit/evidence содержит per-check SQL, stdout, stderr/SQLSTATE, exit status, timing, hashes source migrations, full catalog и run.log. Pipeline exit=0 означает «ожидаемые исходы воспроизведены», в том числе OBSERVED_GAP; не означает «система готова». Результат publication/child race покрывает один порядок edit→publish плюс post-publish deny; не объявляется исчерпывающей модельной проверкой всех интерливингов.

## Не выполнено

Supabase CLI stack, Auth Admin invitations/SMTP, real JWT signature validation, PostgREST exposed schema/grants по HTTP, MFA enrollment/recovery, refresh/single/global session revoke, rate limits, Storage, app build/E2E, upgrade с работающим приложением, load/EXPLAIN на 2000 учеников, crash/recovery. Никаких обещаний production readiness из этих тестов. Реальный session revoke и MFA gate обязаны проверяться отдельно с действительными provider токенами.

## v1.0 — без повторного SQL прогона

Получен и структурно проверен S12:26 последовательных разделов,63 уникальные таблицы,26 baseline subset,37 design-only, корректная арифметика workload. Выполнены source/contract/package checks. Source migrations, candidate SQL, audit fixtures/runners и сохранённые execution results не менялись; повторный runtime запуск без изменения SQL не проводился. Новые Assessment/Grading/invariants остаются NOT_RUN. Это сохраняет границу actual evidence, а не повышает её из-за полноты документов.

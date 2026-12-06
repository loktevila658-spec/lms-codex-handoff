# Воспроизводимые SQL проверки, не приложение

Версия комплекта: 1.0-rc1 · 2026-12-05 · Статус: ревизия выполнена в указанном объёме; окончательное согласование заблокировано.


run_audit.py — baseline 001–005; run_candidates.py — отдельная fresh DB с candidate 006/007. Python standard library, Docker psql. auth-shim.sql — исключительно native test fixture; fixtures.sql содержит только synthetic entities.

Полный протокол: ../docs/08-quality/TEST_EXECUTION.md. Pin image и версии: ../docs/07-operations/TOOLCHAIN_LOCK.md. Source originals не менялись, wrapper проверяет изоляцию named container, ни один script не принимает remote DSN.

Evidence сохраняет actual SQL/stdout/stderr/status. OBSERVED_GAP — воспроизведённая проблема target, не security PASS. Оригинальный source structure.sql — smoke, не полная acceptance suite. Native claim injection не проверяет JWT signature/Auth service/MFA. Нельзя устанавливать audit/auth-shim.sql в Supabase проект.

Собственный audit container удалён после сохранения результатов; другие контейнеры не менялись. Docker daemon оставлен запущенным. Всё приложение, Storage и production остаются вне этого этапа.

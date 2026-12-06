# План после выполнения original Foundation

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.


## Что уже сделано

ZIP получен/hashed; 13 файлов изучены; 001–005 статически рассмотрены и выполнены в двух свежих PostgreSQL17.12 DB с auth shim; source smoke и seed/repeat пройдены; catalog/grants/constraints/trigger/RLS/concurrency evidence сохранено. Исходные SQL не изменены. Это частично закрывает B00–B03, но не полный Supabase G1.

## Следующий порядок

1. R00 intake/reconciliation выполнен для S12 §§1–26. Следом R01: принять canonical statuses/roles/field contracts, curriculum и idempotency policy; не начинать 63 migrations сразу.
2. Pin реальный Supabase CLI/DB/Auth/PostgREST в существующем репозитории и сформировать local config без production keys. Не expose internal schemas; api exposure и grants проверить по HTTP.
3. Прогнать original 001–005 на local Supabase и real synthetic Auth users/JWT, включая anon/foreign/scoped/expired/suspended/AAL1. Missing provider features не подменять shim PASS.
4. Выбрать dedicated migration/function owner и минимальные grants к auth.uid/auth.jwt. Не включать FORCE RLS автоматически: current RPC owner model требует пересмотра.
5. Review candidate 006 (непустая publication) и 007 (future default EXECUTE). Они LOCAL_PG17_AUTH_SHIM_TESTED, не promoted. 007 запрещает shared superowner и влияет на все будущие функции dedicated owner в БД; проверить влияние. При approved promotion добавить forward migrations, не редактировать source001–005.
6. Реализовать F02/F03 в доступной DB API boundary и тестировать действительными provider токенами. Middleware-only не допускается.
7. До сквозного сценария: audit/outbox, invitation saga/provisioning, row_version schema delta, atomic enrollment/ec + idempotency, lesson read/completion. Каждая отдельным маленьким изменением по backlog.
8. Затем M2 Scheduling→submissions/grades→storage/import/automation, с полными domain specs до migration. §§11–26 теперь получены: использовать MASTER_SCHEMA_RECONCILIATION и current domain contracts, не исторические simplified definitions.

## Для каждой будущей миграции

ID/task/finding, dependencies, owner/grants, forward DDL, data preflight, lock impact, expected duration, backfill, app compatibility, verification/evidence, recovery. Expand/backfill/validate/switch/contract разделены. Applied shared migration не переписывать. При отсутствии deployed environment допускается чистая установка, но историю оригиналов всё равно сохранять.

`supabase db reset` только verified disposable local, без linked/remote flags. Ни такой reset, ни remote migrations здесь не выполнялись; локальный native PostgreSQL harness использовал свои named databases. После достаточного G1 evidence active supabase/migrations заполняется проверенными copies+follow-ups с source hash map. Эта операция требует дальнейшей задачи, не выполняется упаковщиком.


## Порядок полных target-доменов

После M1/явного app-start: Learning→Scheduling→минимальный manual Assessment/Grading through Participation/Attempt/Submission/Result→private files/automation по зависимостям. system.files metadata требуется до submission_files; grading.rubrics FK можно добавить после grading core, если Assessment создан раньше. EventOutbox/jobs из automation, audit/idempotency из system. Номера S12§19 — target roadmap, не существующие timestamp names. Рубрики/quiz/сертификаты/reporting расширять только по отдельной story. source initial SQL не исполнялся.

# Master architecture

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.


P: модульный монолит; один Next.js app, одна PostgreSQL БД, отдельный асинхронный worker логически в том же репозитории. Один центр, явные домены, без микросервисов. Версии библиотек определяются на B02 с lockfile, не угадываются по чату.

```mermaid
flowchart LR
  U[Browser responsive] --> N[Next.js BFF / server services]
  U --> A[Supabase Auth]
  N --> A
  N --> API[Allowlisted DB API]
  API --> D[(PostgreSQL domains)]
  N --> ST[Private Storage]
  D --> O[Transactional outbox]
  O --> W[Worker]
  W --> M[SMTP / external integrations]
  A --> I[Auth event ingestion]
  I --> SEC[(Security read model)]
```

Trust boundaries: browser недоверен; BFF проверяет вход/форму, БД повторяет права и инварианты; worker имеет узкую техническую роль. Supabase service role только в ограниченном адаптере Admin Auth/storage worker, не универсальный канал бизнес-запросов.

## Доступ к данным

Доменные схемы identity, academic, content, delivery, learning, scheduling, assessment, grading, certification, system, security закрыты от browser Data API. Public не используется как склад таблиц. Exposed schema api — только после аудита grants/functions; private helper functions никогда не expose.

Предлагается BFF-only для прикладных операций. Если JWT authenticated имеет EXECUTE RPC, endpoint потенциально доступен и в обход BFF; поэтому все обязательные проверки (suspended, scope, AAL, revocation) повторяются в DB API. Если ограничение нельзя безопасно обеспечить там, RPC не выдаётся authenticated, вызывается узкой серверной ролью с доверенным контекстом, с отдельным ADR и тестом против подделки actor. Не использовать generic service role вместо этой работы.

SECURITY INVOKER — default. Для закрытых таблиц возможны строго ограниченные SECURITY DEFINER wrappers с владельцем без BYPASSRLS/лишних прав, фиксированным search_path, qualified именами, собственным authorization. FORCE RLS не защищает от superuser/BYPASSRLS. Нельзя считать непубликацию схем единственным барьером.

## Согласованность

Один бизнес-command = транзакция: validation → row lock/revision → write → audit → outbox. Worker не меняет учебный результат при отправке email. Внешние Auth Admin операции не атомарны с PostgreSQL: saga invitation pending→sent/failed, reconciliation по корреляции; не обещать distributed transaction.

Содержание отделено от delivery. Опубликованные версии заморожены. Run ссылается на version, enrollment_course соединяет student enrollment с run. Learning progress относится к placement, а не только lesson_id. Все cross-domain связи защищаются БД и негативными тестами.

## Предлагаемая будущая структура

`src/app` маршруты и Server Components; `src/modules/<domain>/{application,domain,infrastructure}`; `src/shared` UI и validation; `supabase/migrations`; `tests/{db,integration,e2e,security,load}`. Сейчас этих исходников нет: это документация о будущей реализации.

Изменения published, схем и permission semantics требуют ADR и миграционного плана. Внешние сервисы (SMTP/video/error tracking) — заменяемые адаптеры, без учебных данных в сторонней телеметрии по умолчанию.

## Подтверждённый baseline после ZIP audit

Original Foundation намеренно использует пять SECURITY DEFINER RPC с trusted table owner, RLS enabled и без direct row policies. Это работает в локальных тестах и с non-super/BYPASSRLS=false владельцем таблиц. Нельзя заменить owner или включить FORCE RLS механически: требуется ownership/grants/policies review. Целевое усиление через narrow owner остаётся P.

Baseline не содержит application audit/outbox, Auth lifecycle/provider adapters, lesson API или Learning. Его фактические границы и дельты: docs/05-backend/BASELINE_TARGET_CONTRACT.md. Проверенный PostgreSQL major17 не доказательство совместимости с конкретным Supabase deployment; complete local integration остаётся gate.

## Полный target из S12

Источник §§1–26 получен;63 target table names сверены,26 существуют,37 design-only. Canonical event dispatcher использует automation.event_outbox и automation.jobs, system содержит audit/files/settings/idempotency. Official Assessment chain проходит Participation→Attempt→immutable Submission→Result; details в ASSESSMENT_GRADING_CONTRACTS. Исторический v0.9 target больше не определяет новые Assessment/Grading/Automation таблицы.

Граф создания FK: assessment_versions.rubric_id зависит от grading.rubrics; submission_files/content/certificates зависят от system.files. Добавлять FK после создания зависимых таблиц либо сначала минимальные безопасные metadata cores с отдельным task. Исторический порядок §19 не переименовывает existing005 security_api; RLS/grants с создания каждой новой таблицы, не откладывать до поздней security migration. Никакого SQL из §§18/20 не применялось.

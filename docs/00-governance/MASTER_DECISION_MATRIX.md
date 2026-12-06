# Матрица согласования полного источника с Foundation и rc1

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.

Матрица фиксирует все существенные направления после S12. **Предоставление файла не является принятием всех предложений или разрешением реализации приложения.** Reconciled означает согласованный текстовый mapping, не выполненную миграцию и не acceptance владельцем.

| ID | Источник | Расхождение | Эффективное направление | Статус |
|---|---|---|---|---|
| MD01 | §§3–4 | UUID roles/permissions, student role; baseline: Natural text code PK, student access через ownership | Сохранить действующий PK/ownership; UUID переход только отдельным breaking ADR | ACCEPTED_LIMITED_COMPATIBILITY: ADR-011; new capabilities OPEN |
| MD02 | §§3,5,17 | FK RESTRICT, универсальные timestamps/row_version; baseline: Большинство NO ACTION; timestamps частичные; row_version нет | Не выдавать target за SQL. Новые поля/constraints — отдельные миграции и contracts | OPEN before affected migration |
| MD03 | §§5,25 | Версионирование программ после уточнения плана; baseline: program_courses mutable; F06 воспроизведён | Выбрать curriculum snapshot либо freeze referenced composition; выполнить preflight/backfill | OPEN Q13 / F06 |
| MD04 | §§5,7 | Canonical pending/active/suspended и periods; baseline: Source RPC recruiting→active, без enrollment_courses | Согласовать activation и seats; исправить atomic enrollment/ec + idempotency | OPEN F04/F07/F15 |
| MD05 | §6 | course_versions retired, content immutable; baseline: Source published row целиком immutable, retired не разрешён | Не добавлять UI retire до отдельной lifecycle migration/ADR | OPEN; deferred beyond M1 |
| MD06 | §§7,10–11 | Participation→Attempt→Submission→Result; baseline: В Foundation этих таблиц нет; rc1 P был упрощён | Проект M2 использует полную цепь S12, без прямой Submission→score модели | P_TARGET_RECONCILED; implementation not started |
| MD07 | §§13–14 | automation.event_outbox/jobs/notifications/deliveries; system.audit_logs/files; baseline: В Foundation отсутствуют; исторический P system.outbox | Canonical target — automation.event_outbox. Retry leases в jobs, не в выдуманном system.outbox | P_TARGET_RECONCILED; not deployed |
| MD08 | §14 | files.storage_path/size_bytes/checksum/uploaded_by/scan_status; baseline: Исторический P object_key/byte_size/owner/state | DTO aliases допустимы; schema naming как S12. Scan enums/hash algorithm — P отдельно | OPEN field contract before B13 |
| MD09 | §14 и HTTP contract | idempotency_keys содержит id,actor_id,operation,request_hash,response,expires_at; baseline: HTTP обещает key scoped actor+operation; отдельного request_key в S12 нет | P default: отдельный request_key uuid+UNIQUE(actor_id,operation,request_key); source extension явно описана, review перед migration | P_DEFAULT_SELECTED; review before migration |
| MD10 | §18 | Иллюстративные direct RLS policies и helper names; baseline: Закрытые схемы, пять definer RPC, другие helper names | Сохранить closed RPC boundary как baseline; SQL example не применять автоматически | P_COMPATIBILITY_DIRECTION; owner/AAL/session gate open |
| MD11 | §§19–21 | 005 learning...011 security, новые folders/types/tests; baseline: Existing005 security_api; active migrations пока пусты в handoff | Исторические номера — roadmap. Не переименовывать originals или копировать §20 как migration | RECONCILED_AS_PLANNING_ONLY |
| MD12 | §25 и security appendix | Открытые retention/access/recovery/versions/exams/security extensions; baseline: Отдельные Q и Identity spec уже P | Сохранить вопросы; appendix не добавляет функции и таблицы автоматически в MVP/63 | OPEN relevant milestone |
| MD13 | §§10.9–11.7 | Одна активная attempt, immutable submissions, first/last/best/average; baseline: Statuses/пересдачи/версии submissions/aggregate evidence не полностью определены | Зафиксировать attempt state predicate, submission-version semantics и evidence расчёта gradebook до соответствующего M2 тикета | P_DEFAULTS_SELECTED; advanced average deferred |

## Разбор всех 26 разделов

| Разделы | Результат сверки |
|---|---|
| 1–2 | C scope сохранён.63 target =26 baseline+37 design,12 domain schemas включая reporting |
| 3–4 | Общий UUID/RESTRICT/timestamps стандарт не совпадает с реализацией; text role PK — явное Foundation deviation |
| 5–7 | Academic8+Content7+Delivery3=18 baseline; Delivery.run_assessments — design. Curriculum/activation/lifecycle решения остаются |
| 8–9 | Learning4+Scheduling3 уже были частично известны; теперь сверены с полным источником. SQL нет |
| 10 | Все 12 Assessment names/fields получены, включая participations/attempts/immutable submissions/answers/files |
| 11–14 | Получены Grading7, Certification2, Automation4,System4. Устранены упрощённые rc1 схемы из текущего target |
| 15 | Центральная ER-модель S12 сохранена. Фактический ERD26 не подменён целевой диаграммой |
| 16–17 | Индексы и invariants — план; нельзя дублировать PK/UNIQUE или объявлять EXCLUDE/attempt locks уже созданными |
| 18 | Policy/helper SQL — иллюстрации; direct schema grants не включать из-за их наличия в документе |
| 19–21 | Порядок/initial SQL/file list — целевой roadmap. Он не переименовывает existing migrations и не создаёт недостающие tests/src types |
| 22 | Acceptance tests включены в стратегию; PASS только по rc1 execution evidence, остальные NOT_RUN |
| 23 | Арифметика примера проверена:12000+480000+120000+240000+4800000=5652000; это не нагрузочный замер |
| 24 | 63 уникальные таблицы и domain sums подтверждены; reporting views/security extras отдельно |
| 25–26 | Открытые решения сохранены. Security идёт с каждой новой таблицей/command, не откладывается до поздней migration |

Точное определение каждой сущности: MASTER_SCHEMA_RECONCILIATION. Принятых ADR не добавлено; ADR-008/009/010 proposed. Отдельные вопросы не запрещают независимый local Supabase audit, но запрещают молчаливое кодирование спорной семантики.

## P defaults документационного релиза 1.0

MD09: рекомендуем отдельный request_key uuid+UNIQUE(actor_id,operation,request_key), surrogate id сохранить; HTTP body hash/409/replay semantics не меняются. MD13: M2 active attempt predicate=status in_progress; одна official Submission.version1/Attempt; manual best grading, average/weights deferred. Полные P defaults в ASSESSMENT_GRADING_CONTRACTS. Это делает target contracts однозначными для следующей review task, сохраняя различие C/P и не меняя source/SQL. Curriculum/retention/access decisions сохраняются как milestone-specific gates, а не повод требовать повторной передачи source.

## R01-a review packet — 2026-12-06

[Построчный compatibility ledger](R01_A_COMPATIBILITY_PROPOSAL.md): MD01/MD04/MD05/MD10 рассмотрены документально; статус PREPARED_PROPOSAL, не owner-approved. Он различает совпадающие full-target codes и расхождения UUID/student/granular permissions/retired. MD09/Q14 и MD06/MD13/Q15–17 остаются prerequisites R01-d/e; P_DEFAULT_SELECTED означает выбор в проектном документе, не принятие владельцем. Новых accepted ADR/SQL/security PASS нет.

## Утверждение владельца 2026-12-06

R01-a REVIEWED / OWNER_APPROVED_LIMITED_ARCHITECTURAL_SCOPE: точные 11 пунктов [ADR-011](../02-architecture/adr/ADR-011.md). MD01 text PK/ownership/scope и existing permission keys приняты; MD10 RPC/deny-by-default приняты без утверждения owner/grants/BFF/AAL/session механизмов. MD04 existing status codes сохранены, activation/access не решены; MD05 published immutability сохранена, retired не добавлен. Все12 block types сохранены. MD09/Q14, MD06/MD13/Q15–17 остаются OPEN. Security findings/runtime статусы не повышены. Независимый R02-a явно разрешён к исполнению.

# Реестр проблем после получения S12

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.

Реестр включает runtime observations, недостающие target-функции, ограничения проверки и открытые решения. F01 закрыт новым источником; остальные результаты rc1 не повышены до PASS. F16/F17 — документарные вопросы полного target, не новые выполненные SQL-тесты. F16 получил явный P field contract; F17 mapping восстановлен, реализации нет.

| ID | Приоритет | Категория | Суть | Статус |
|---|---|---|---|---|
| F01 | INFO | SOURCE_GAP_CLOSED | Полное консолидированное описание §§1–26 получено | CLOSED_SOURCE_RECEIVED_S12 |
| F02 | HIGH before privileged use | TARGET_SECURITY_GAP | В RPC нет AAL/MFA gate | OPEN |
| F03 | HIGH before session controls | TARGET_SECURITY_GAP | Отзыв/idle/absolute session policy не реализованы | OPEN |
| F04 | HIGH for M1 | FUNCTIONAL_GAP | Зачисление не выдаёт enrollment_courses | OPEN |
| F05 | MEDIUM | VALIDATION_GAP_AGAINST_P_TARGET | Публикуется пустое содержание | CANDIDATE_LOCAL_TESTED_NOT_PROMOTED |
| F06 | MEDIUM | REPRODUCED_INTEGRITY_DRIFT | Изменяемая программа ломает update существующего run | OPEN |
| F07 | MEDIUM | CONTRACT_GAP | Зачисление не идемпотентно, ошибки не соответствуют HTTP target | OPEN |
| F08 | MEDIUM pending access decision | TARGET_ACCESS_GAP | Нет gates run dates/group state/sequential/scheduled | OPEN |
| F09 | MEDIUM preventive | FUTURE_PRIVILEGE_RISK | Новые функции получают PUBLIC EXECUTE по умолчанию | CANDIDATE_LOCAL_TESTED_NOT_PROMOTED |
| F10 | HIGH for coherent handoff | SPECIFICATION_DRIFT | v0.9 target не равен фактической схеме | DOCUMENTED; PRODUCT_DECISIONS_OPEN |
| F11 | BLOCKER for G1 | VERIFICATION_LIMIT | Полный Supabase integration не выполнен | OPEN |
| F12 | MEDIUM workload dependent | PERFORMANCE_REVIEW | Покрытие FK и permission lookup индексами требует планов | OPEN |
| F13 | HIGH for M1 | MISSING_IDENTITY_AUDIT_MODULE | Invitations/provisioning/audit/outbox отсутствуют | OPEN |
| F14 | MEDIUM | LIFECYCLE_CONSTRAINT_GAP | CHECK не обеспечивает полные переходы состояний | OPEN |
| F15 | MEDIUM | PROVISIONING_POLICY_DRIFT | Recruiting group получает active enrollment | OPEN |
| F16 | MEDIUM before idempotent commands | TARGET_FIELD_CONTRACT_GAP | S12 не фиксирует ключ scoped idempotency registry | RESOLVED_AS_P_FIELD_CONTRACT_NOT_IMPLEMENTED |
| F17 | MEDIUM before M2 | TARGET_RECONCILIATION | Упрощённая Assessment/Grading модель rc1 заменена полным S12 target | DOCUMENTATION_RECONCILED_REVIEW_PENDING |

## F01 — Полное консолидированное описание §§1–26 получено

Статус: CLOSED_SOURCE_RECEIVED_S12.

Источник: [docs/MASTER_SCHEMA_V2.md:1](../../sources/legacy-foundation/original/lms-db-v2/docs/MASTER_SCHEMA_V2.md#L1); область 1–14.

Наблюдение: Исторический blocker rc1 закрыт S12: все 26 разделов и 63 target table names доступны. Это consolidated reproduction, не дословный conversation export и не подтверждение принятия всех решений.

Доказательство: `sources/master-schema/source-manifest.json; master-target-tables.json`.

Действие: Не требовать повторной передачи Master. Работать по reconciliation/decision matrix; formal product acceptance и полный Supabase gate остаются отдельными.

Закрывающий источник: [S12](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md), SHA-256 `2564995aa22a8715d77658c1b3f92f09aec99bf72072f464e882f4ea1d12b6b2`. Старый source_path в строке выше — историческое основание rc1, не отсутствие S12 сейчас.

## F02 — В RPC нет AAL/MFA gate

Статус: OPEN.

Источник: [supabase/migrations/20261205000500_security_api.sql:9](../../sources/legacy-foundation/original/lms-db-v2/supabase/migrations/20261205000500_security_api.sql#L9); область 9–50.

Наблюдение: active_user проверяет только active profile; synthetic AAL1 admin успешно вызывает enroll_student. Это не подделка настоящего JWT и не обход Supabase authentication, а отсутствие требуемой прикладной AAL проверки.

Доказательство: `GAP-AAL1-PRIVILEGED-WRITE`.

Действие: Единый AAL predicate в доступных DB API и BFF; direct RPC AAL1 deny; provider MFA integration отдельно.

## F03 — Отзыв/idle/absolute session policy не реализованы

Статус: OPEN.

Источник: [supabase/migrations/20261205000500_security_api.sql:9](../../sources/legacy-foundation/original/lms-db-v2/supabase/migrations/20261205000500_security_api.sql#L9); область 9–19.

Наблюдение: Проверяется auth.uid и profile.status, но нет session_id/revocation/idle/AAL. Suspension работает при следующем SQL вызове; это не доказывает provider logout/revocation.

Доказательство: `STATIC: active_user/global/group/course predicates`.

Действие: Специфицировать доверенную session policy и enforce без обхода через RPC; тест с настоящим provider JWT.

## F04 — Зачисление не выдаёт enrollment_courses

Статус: OPEN.

Источник: [supabase/migrations/20261205000500_security_api.sql:30](../../sources/legacy-foundation/original/lms-db-v2/supabase/migrations/20261205000500_security_api.sql#L30); область 30–40.

Наблюдение: RPC создаёт только academic.enrollments, возвращает uuid. Доступ к run приходится создавать отдельно доверенным SQL; сквозной сценарий без доработки не готов.

Доказательство: `GAP-NO-ENROLLMENT-COURSE-PROVISION`.

Действие: Транзакционная выдача enrollment_courses по согласованному правилу active runs; audit/outbox в той же транзакции.

## F05 — Публикуется пустое содержание

Статус: CANDIDATE_LOCAL_TESTED_NOT_PROMOTED.

Источник: [supabase/migrations/20261205000300_academic_content.sql:55](../../sources/legacy-foundation/original/lms-db-v2/supabase/migrations/20261205000300_academic_content.sql#L55); область 55–68.

Наблюдение: Проверяется наличие module и отсутствие draft lesson references. Course с пустым module и lesson без blocks публикуются. Полная payload validation тоже отсутствует.

Доказательство: `GAP-EMPTY-COURSE-PUBLISH; GAP-EMPTY-LESSON-PUBLISH`.

Действие: Кандидат 006 запрещает empty modules/lessons для будущих публикаций. P-правило требует review; JSON schema/file refs отдельной задачей.

## F06 — Изменяемая программа ломает update существующего run

Статус: OPEN.

Источник: [supabase/migrations/20261205000400_delivery.sql:14](../../sources/legacy-foundation/original/lms-db-v2/supabase/migrations/20261205000400_delivery.sql#L14); область 14–16.

Наблюдение: После удаления program_courses соответствующего курса несвязанный UPDATE title существующего run отклоняется Course not in program. Изменяемый учебный план не является snapshot. Риск уже упомянут original Master Schema.

Доказательство: `GAP-EXISTING-RUN-UPDATE-BROKEN`.

Действие: Выбрать snapshot учебного плана или запрет менять referenced состав; не просто удалять guard. Миграция и backfill отдельны.

## F07 — Зачисление не идемпотентно, ошибки не соответствуют HTTP target

Статус: OPEN.

Источник: [supabase/migrations/20261205000500_security_api.sql:30](../../sources/legacy-foundation/original/lms-db-v2/supabase/migrations/20261205000500_security_api.sql#L30); область 30–47.

Наблюдение: Повтор enroll даёт 23505; при full group может дать P0001 раньше duplicate. Нет request key, expectedRevision; publish возвращает void.

Доказательство: `GAP-NONIDEMPOTENT-ENROLL`.

Действие: Согласованный command/result/idempotency контракт, stable domain errors и BFF mapping. Не маскировать повтор как новую запись.

## F08 — Нет gates run dates/group state/sequential/scheduled

Статус: OPEN.

Источник: [supabase/migrations/20261205000500_security_api.sql:27](../../sources/legacy-foundation/original/lms-db-v2/supabase/migrations/20261205000500_security_api.sql#L27); область 27–28.

Наблюдение: my_course_runs фильтрует active student/enrollment/ec/run и ec access window, но не start_at/end_at, group.status/access_mode/run_modules. Будущий run и run archived group остаются в списке. Lesson contents API вообще нет: раскрытие lesson этим тестом не доказано.

Доказательство: `GAP-FUTURE-RUN-LISTED; GAP-ARCHIVED-GROUP-LISTED`.

Действие: Решить, можно ли показывать upcoming metadata; отдельно enforce lesson gates, availability и group lifecycle.

## F09 — Новые функции получают PUBLIC EXECUTE по умолчанию

Статус: CANDIDATE_LOCAL_TESTED_NOT_PROMOTED.

Источник: [supabase/migrations/20261205000500_security_api.sql:49](../../sources/legacy-foundation/original/lms-db-v2/supabase/migrations/20261205000500_security_api.sql#L49); область 49–50.

Наблюдение: Revoke защищает текущие функции. Default ACL не меняется: новая api function получает execute для authenticated через PUBLIC. Наличие текущей утечки private tables не обнаружено.

Доказательство: `GAP-FUTURE-DEFAULT-EXECUTE`.

Действие: Кандидат 007, только для выделенного migration owner; global default revoke затрагивает все будущие функции этого owner в БД. Existing grants сохранить.

## F10 — v0.9 target не равен фактической схеме

Статус: DOCUMENTED; PRODUCT_DECISIONS_OPEN.

Источник: [docs/MASTER_SCHEMA_V2.md:7](../../sources/legacy-foundation/original/lms-db-v2/docs/MASTER_SCHEMA_V2.md#L7); область 7–12.

Наблюдение: Natural role/permission PK, пять ролей без student, pending/suspended статусы, positions >=0, immutable published без retired, иные block types и RPC signatures.

Доказательство: `catalog.json + BASELINE_TARGET_CONTRACT.md`.

Действие: Фактический словарь authoritative для baseline; DTO mapping отдельно, не выполнять automatic rename/drop. Восстановлены crosswalk и contracts.

## F11 — Полный Supabase integration не выполнен

Статус: OPEN.

Источник: [README.md:7](../../sources/legacy-foundation/original/lms-db-v2/README.md#L7); область 7–15.

Наблюдение: Тесты на PostgreSQL 17.12 с auth shim не проверяют Auth service, PostgREST schema exposure/JWT validation/config, SMTP и storage. Оригинальный config.toml в ZIP отсутствует.

Доказательство: `audit/evidence/*/summary.json`.

Действие: Создать local config в существующем репозитории после pin CLI; выполнить реальный JWT/PostgREST/Auth suite. Production не использовать.

## F12 — Покрытие FK и permission lookup индексами требует планов

Статус: OPEN.

Источник: [supabase/migrations/20261205000300_academic_content.sql:2](../../sources/legacy-foundation/original/lms-db-v2/supabase/migrations/20261205000300_academic_content.sql#L2); область 2–52.

Наблюдение: Каталог содержит 55 индексов, из них только два явных non-constraint. Не все lookup/FK имеют нужный leading prefix; например enrollment lookup по student_id не покрыт enrollments(student_id,group_id)? он покрыт UNIQUE, поэтому этот индекс не требуется дублировать.

Доказательство: `catalog indexes/constraints; без нагрузочных замеров`.

Действие: Снять EXPLAIN под реальной ролью на synthetic target dataset; индексировать только доказанные lookup, например проверки FK course_id в program_courses/ссылок lesson_version.

## F13 — Invitations/provisioning/audit/outbox отсутствуют

Статус: OPEN.

Источник: [README.md:15](../../sources/legacy-foundation/original/lms-db-v2/README.md#L15); область 15–15.

Наблюдение: Нет invitation/provisioning RPC, auth ingest, business audit/outbox/storage. Нет SQL auth hooks или реализованного Security Center. Два existing profile API не заменяют эти модули.

Доказательство: `catalog tables/functions; original README`.

Действие: Выделить small tasks по Identity spec; provider invitation saga, transactional audit/outbox, security read model с provenance.

## F14 — CHECK не обеспечивает полные переходы состояний

Статус: OPEN.

Источник: [supabase/migrations/20261205000300_academic_content.sql:18](../../sources/legacy-foundation/original/lms-db-v2/supabase/migrations/20261205000300_academic_content.sql#L18); область 18–21.

Наблюдение: Enum/check не проверяет все переходы, chronology started/completed/withdrawn или статус группы при ручной записи. Capacity защищена RPC lock, но будущие reactivation/transfer commands тоже должны соблюдать её.

Доказательство: `SQL static + last-place PASS`.

Действие: Отдельные state commands с revision/locks/аудитом; определить seats pending/active/suspended. Не предоставлять универсальный PATCH статуса.

## F15 — Recruiting group получает active enrollment

Статус: OPEN.

Источник: [supabase/migrations/20261205000500_security_api.sql:34](../../sources/legacy-foundation/original/lms-db-v2/supabase/migrations/20261205000500_security_api.sql#L34); область 34–38.

Наблюдение: RPC принимает recruiting и active group, в обоих случаях создаёт active enrollment. v0.9 предлагала enrolled до активации и active group для M1.

Доказательство: `STATIC exact source lines`.

Действие: Решение продукта: canonical pending/active по baseline, отдельная активация; до решения M1 ограничить active groups в целевой DB command, не только UI.

## F16 — S12 не фиксирует ключ scoped idempotency registry

Статус: RESOLVED_AS_P_FIELD_CONTRACT_NOT_IMPLEMENTED.

Источник: [sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md:126](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L126); область 126–126.

Наблюдение: S12 system.idempotency_keys перечисляет id/actor_id/operation/request_hash/response/time, но не определяет, является ли id клиентским ключом или нужен отдельный request_key+UNIQUE. HTTP target обещает actor+operation+key scope.

Доказательство: `S12 §14 + BACKEND_API_CONTRACTS`.

Действие: Q14 / MD09: принять explicit mapping и constraint; не угадывать поле при SQL migration.

## F17 — Упрощённая Assessment/Grading модель rc1 заменена полным S12 target

Статус: DOCUMENTATION_RECONCILED_REVIEW_PENDING.

Источник: [sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md:78](../../sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md#L78); область 78–103.

Наблюдение: S12 вводит Participation/Attempt/immutable Submission/Result и связующую GradeRevision. В старом P target rc1 Submission имела прямые assignment/enrollment references и score-подобную grade revision. Приложения/SQL этих сущностей нет.

Доказательство: `ASSESSMENT_GRADING_CONTRACTS.md; master-target-tables.json`.

Действие: Новые M2 contracts используют полную цепь; Q15–17 до миграции, ADR-009 proposed. Старую схему не генерировать.


## P v1.0 решение F16

P v1.0: system.idempotency_keys получает отдельный request_key uuid и UNIQUE(actor_id,operation,request_key); id остаётся surrogate uuid. Ключ связан с request_hash; same key/different hash→409. TTL24h предварительный; business unique constraints сохраняют эффект после expiry. Это явная source extension, не existing DDL.

# Тестовая стратегия и release gates

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.


## Статус

Приложение не запускалось. SQL 001–005 и structural smoke выполнены локально с auth shim в двух моделях владельца; source/candidate evidence в TEST_EXECUTION.md. Tests ниже — полная будущая стратегия, не утверждение, что вся она пройдена. G1 complete Supabase integration остаётся открыт.

## Набор данных

Синтетические example.invalid emails, 2 группы, 2 курса с draft/published (retired только после отдельного будущего решения), 2 runs разных групп, student A/B, teacher own/foreign, registrar, admin AAL1/AAL2, auditor, suspended/expired roles. Отдельные placeholders UUID. Никаких реальных учеников или production dump. Для performance — 2000 students, несколько enrollments/runs, масштаб прогресса/аудита фиксируется в report, не только user count.

| Уровень | Что проверяем | Связь / инструмент P |
|---|---|---|
| Static | Schema order, grants, search_path, FK, immutable triggers, source hashes | DB01–14, ручная ревизия + catalog queries |
| DB | Constraints, lifecycle, RLS под реальными roles, malformed context, history preservation | pgTAP/SQL, BR01–20 |
| Concurrency | Last place, repeated completion, publish vs edit, duplicate submit, import retry | Two DB connections, BR04/06/10 |
| Unit | Permission predicates, state transitions, completion rules, validation и time windows | Vitest; без тестов зеркалящих тривиальный код |
| Integration | Real local Auth+PostgREST+DB+Storage, token refresh/status, outbox | US01–14; mocks не заменяют provider checks |
| Contract | OpenAPI request/response, no extra PII/answer keys, error shapes | openapi-m1.json + runtime validator |
| E2E | Invite/login/enroll/lesson/complete; staff MFA, suspend, teacher grade | Playwright desktop+mobile |
| Security | IDOR, RPC bypass, stale JWT, XSS/CSRF, upload, sensitive logs | T01–15, manual+targeted tools |
| Accessibility | Keyboard, focus, errors, 200% zoom, text contrast | axe + ручная проверка |
| Load | 200 concurrent / 2000 accounts, 30 min P | k6 сценарии: 70% lesson/read,20% lists,10% writes; thresholds PRD |
| Recovery | DB+objects, Auth/config, outbox replay protection | Runbook + timed evidence |

## M1 сквозной протокол

1. В local sandbox администратор с AAL2 приглашает синтетический email; письмо попадает только в local catcher.
2. Пользователь принимает invite и входит; student profile связан корректно, других учеников нет в выдаче.
3. Регистратор создаёт enrollment в группе с published course run; операции и audit/outbox согласованы.
4. Ученик открывает собственный placement, читает lesson DTO и завершает manual lesson. Повтор возвращает прежний результат.
5. Другой ученик, чужой teacher и anon повторяют API/RPC/file paths: доступ закрыт. Direct RPC не обходит BFF policy.
6. Suspend первого пользователя: старый JWT получает отказ со следующего запроса; его enrollment/progress сохраняются.
7. Две независимые конкурентные транзакции на последнее место дают один success; при ошибке дочерней записи полный rollback.

## Gates

G0 source-ready: ZIP hashes+inventory, полный входной материал либо документированное ограничение, подтверждённое владельцем. G1 foundation: clean install + upgrade + constraints/RLS/RPC/concurrency без blocker; exact toolchain/evidence. G2 M1: шаги выше + mobile/keyboards + no secret leak. G3 M2: US01–14, upload scan, jobs, attendance/grades, retention. G4 pilot: resolved Q02/06/07/08, load/security review, backup+restore drill, ответственные. G5 production требует отдельного запроса владельца после всех предыдущих.

Evidence: task ID, commit SHA, tested environment/toolchain, fixture version, command, exit code, test log, failure reproduction, scope/known limitations. Нельзя ставить PASS по одному скриншоту или написанному SQL. Любой skip и причина явно в report. «Архив цел» не означает «БД безопасна».

## S12§22 coverage и масштаб §23

| Требование полного источника | Состояние evidence |
|---|---|
| Дубли enrollment / cross-group run | Native UNIQUE/FK и race подтверждены rc1; HTTP idempotency отдельно gap |
| Прогресс чужого/несуществующего урока | NOT_RUN: Learning отсутствует |
| Отрицательные оценки / пересечение teacher-room | NOT_RUN: Grading/Scheduling отсутствуют |
| Чужие группы, expired roles, suspended profile | Native role/RPC tests PASS с synthetic claims; real provider/JWT gate NOT_RUN |
| Keys/чужие оценки/файлы | NOT_RUN для отсутствующих модулей; не считать отсутствие таблиц успешным тестом |
| Самоназначение admin | Direct internal write surface закрыт; будущая role-grant mutation suite NOT_RUN |
| Published content immutable | Native guards/child mutation/concurrency cases подтверждены; immutable official Submission NOT_RUN |
| Сохранение старой course version | Static source guard immutable context; полного running-app regression NOT_RUN |
| Лимиты/concurrent active attempt | NOT_RUN; Q15 + locked participation/partial unique |
| Grade publication/revision/gradebook | NOT_RUN; Result/GradeRevision chain и Q17 before implementation |
| Завершение без обязательной аттестации | NOT_RUN: Completion rules ещё не реализованы |
| Повтор background job без дубля certificate | NOT_RUN: Automation/Certification ещё не реализованы |

S12 пример рассчитан верно:12000 enrollment_courses +480000 lesson_progress +120000 participations +240000 attempts +4800000 answers =5652000 записей этих категорий. Это план профиля для полного assessment-stage, не фактическая нагрузка и не общий row count БД. M1/M2 тестировать на реализованных сущностях; нет причины создавать все 63 таблицы ради нагрузки. После quiz-stage включить large answers dataset, source-compatible indexes и EXPLAIN под реальными access roles. Ни один новый runtime PASS не добавлен при чтении S12.

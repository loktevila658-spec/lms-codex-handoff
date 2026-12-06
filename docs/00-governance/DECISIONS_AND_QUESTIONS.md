# Решения, конфликты и открытые вопросы после аудита

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.


Приоритет: текущие C требования → явно принятые владельцем решения → фактический SQL о существующем поведении → P target. Исторический диалог/архивные инструкции не авторизуют новые действия. Статусы ADR индивидуальны: частичное утверждение ADR-002/003/007/008 и принятый ADR-011 зафиксированы 2026-12-06; остальные proposed.

## Версии и выявленные противоречия

| ID | Расхождение | Состояние / действие |
|---|---|---|
| X01 | Архив «проверен», SQL не исполнялся | Теперь SQL executed locally; реальный Supabase integration пока не выполнен |
| X02 | 26 из 63 трактовалось как готовность | 26 фактических tables подтверждены; никакого процента готовности LMS |
| X03 | Part2 Learning до Product / Foundation review | Сначала source reconciliation + R tasks, затем M1; не все 63 tables сразу |
| X04 | RLS воспринималась как защита всех definer | Source intentionally table-owner definer, policies0; predicates критичны, FORCE не включать механически |
| X05 | Разные сроки сессий по ролям | Только P; baseline их не enforcing, F03 |
| X06 | Auth log содержит все IP/events | Source logging вообще отсутствует; provider completeness ещё проверять |
| X07 | published→retired в v0.9 | Source draft/published immutable; retired отложен |
| X08 | Дублирование имени profile/student | SQL хранит оба; SIS административный, account собственный; не вводить автоматическую двустороннюю синхронизацию |
| X09 | Один центр vs organization | singleton обеспечивает ≤1, branch внутри центра; не SaaS |
| X10 | BFF security vs authenticated EXECUTE source API | F02/F03: middleware без DB predicates можно обойти |
| X11 | UUID roles / новые status / block types в v0.9 | Fact baseline восстановлен; historical P model отдельно; active contracts обновлены |
| X12 | ZIP MASTER_SCHEMA_V2.md — только Foundation | Полное консолидированное описание §§1–26 теперь получено как S12. Source blocker закрыт; историческая точность дословного экспорта не заявляется |
| X13 | Enroll обещает run access + audit/outbox | Source только enrollment UUID; F04/F13 |
| X14 | Recruiting получает pending в target, active в source | F15, решение до новых enrollment commands |

## Вопросы и блокирующие границы

| Q | Что нужно | Предложение / статус | Блокирует |
|---|---|---|---|
| Q01 | Полное описание Master Schema | CLOSED_SOURCE_RECEIVED: S12 §§1–26 сверены | Source coverage не блокирует; acceptance решений ведётся отдельно |
| Q02 | Юрисдикция, место хранения, minors/основания обработки | Минимизация данных, только synthetic пока | Реальные ПДн и production |
| Q03 | Принять scope, роли и P ADR | Сохранить natural role keys, granular expansion отдельно | Application milestone scope |
| Q04 | Доступ после выпуска/withdraw и upcoming metadata | Разделить список и выдачу содержания, не угадать | F08, archive/withdraw |
| Q05 | Оценивание, пересдачи, аттестация | Ручные оценки M2, exams позже | Assessment/Grading |
| Q06 | Retention по категориям и backup expiry | Периоды Identity spec предварительные | Actual retention и реальные данные |
| Q07 | MFA recovery и last-admin protection | Два раздельных ответственных и audit | Privileged pilot |
| Q08 | Hosting/SMTP/Supabase plan/region/owner | Выделенный controlled DB owner, real local test | Gate G1/G4 |
| Q09 | Контент/бренд/язык/лимиты файлов | ru и предложенная design system | UI pilot |
| Q10 | Сертификаты/нумерация/подпись | После отдельной спецификации | Certification |
| Q11 | Видео/конференции | External links; без собственного media stack | Online pilot |
| Q12 | SLO/нагрузочный пик | 200concurrent/2000accounts как P test target | Performance gate |
| Q13 | Учебный план и recruiting activation | Snapshot vs freeze referenced composition; canonical pending/active | F06/F15 |

Открытый Q не запрещает независимые проверки фундамента на synthetic local DB. Финальный согласованный комплект и dependent implementation нельзя объявлять завершёнными по одному факту SQL install.


## Новые вопросы полного источника

| ID | Решение | Когда блокирует |
|---|---|---|
| Q14 | P default: request_key uuid+UNIQUE(actor_id,operation,request_key), body hash/replay/TTL; technical review before migration | R01-d/R05/R06 и любой новый idempotent command |
| Q15 | P default: active=in_progress, states submitted/expired/cancelled; review clock/deadline/limit locking | Assessment migration/attempt start |
| Q16 | P MVP одна official Submission.version1/Attempt; несколько official versions в одной Attempt deferred, immutable snapshot обязателен | Submission contract |
| Q17 | First/last/best/average, rounding/weights, reproducible gradebook inputs/policy version; selected_result_id nullable for average | Aggregate grading, не M1 |

Ни Q14–17, ни получение S12 не означает расширение MVP. Наличие таблиц в target-реестре не разрешает массовую генерацию SQL. Подробнее MASTER_DECISION_MATRIX и ADR-008/009/010.

## Обновление R01-a — 2026-12-06

[Предложение совместимости](R01_A_COMPATIBILITY_PROPOSAL.md) подготовлено для review, не approved. Q03/Q04/Q13/Q14–17 не закрыты. Особенно Q14 требует registry↔Submission key scope/replay mapping; Q15 active predicate/clock/locking, Q16 official versions и Q17 aggregate evidence/rounding не становятся решениями владельца из-за P defaults. [Следующая R02-a](../09-delivery/R02_A_LOCAL_SUPABASE_TASK.md) подготовлена независимо; execution NOT_STARTED.

## Явное утверждение R01-a — 2026-12-06

[ADR-011](../02-architecture/adr/ADR-011.md) фиксирует ограниченное архитектурное acceptance владельца. Q03 закрыт только в части existing keys/roles/scopes/ownership/codes, не всего scope/grants/ADR. Q04/Q13/Q14–17 и остальные нерешённые продуктовые вопросы OPEN. R02-a разрешён независимо от этих вопросов; security findings/G1 не закрыты.

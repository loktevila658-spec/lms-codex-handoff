# Продолжение Codex после получения §§1–26

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.


Откройте **этот существующий репозиторий** с корневым AGENTS.md. Все исходные материалы уже внутри, включая оригинальный ZIP и consolidated Master §§1–26. Не нужно создавать новый LMS проект или повторно искать полный текст. Source gap закрыт; решения и полный Supabase gate остаются открытыми.

## Точный первый промпт

```text
Продолжаем существующий LMS Codex Handoff1.0. Не создавай новый проект, приложение или production.
Прочитай AGENTS.md, README, HANDOFF_STATUS/SOURCE_REGISTER/MASTER_DECISION_MATRIX,
docs/03-database/MASTER_SCHEMA_RECONCILIATION.md,FINDINGS.md,SQL_AUDIT.md,DATA_DICTIONARY.md,
BASELINE_TARGET_CONTRACT и ASSESSMENT_GRADING_CONTRACTS, BACKLOG и summaries audit/evidence.
Original ZIP и полный consolidated S12 уже получены; R00 source intake/reconciliation выполнен.
Не требуй эти файлы заново. Не изменяй originals или сохранённые test results.
Выполни одну R01-a подзадачу: подготовь reviewable canonical compatibility decision по actual text role keys,
status codes/block types и full target, явно отличая P направления от принятых владельцем решений.
Зафиксируй зависимости R01-d idempotency key semantics и R01-e Participation/Attempt/Submission/Result;
не принимай спорные product решения молча. Затем подготовь точную R02-a local Supabase задачу.
Не создавай 63 таблицы, не применяй SQL snippets§§18/20, не переносись к UI/SIS/Learning.
Native auth-shim PASS не считать provider JWT/MFA/session PASS. Не применять audit/auth-shim.sql к Supabase.
Результат: малый document/decision diff, actual vs target mapping, remaining blockers и первая ready local task.
```

## Отдельный local Supabase этап

```text
Разрешаю R02-a/b/c в изолированном локальном окружении этого репозитория, без приложения и production.
Pin CLI/DB/Auth/PostgREST и local config; используй source originals001–005, не initial SQL из Master.
Создай synthetic users через настоящий Auth Admin API, profiles/roles доверенным provisioning.
Проверь PostgREST RPC с real synthetic JWT: anon, own/foreign student/teacher, expired role,
suspended user и privileged AAL1. Сохрани ожидаемые gaps отдельно от security PASS.
Сверь catalog/grants с native evidence. Не используй auth shim и не применяй candidates до owner review.
Не объявляй G1 завершённым при открытых AAL/session/enrollment findings. Отдай evidence и следующую R task.
```

## После соответствующих решений/gates — отдельный старт приложения

```text
Разрешаю локальный старт приложения после подтверждённого G1 в этом существующем репозитории.
Прочитай AGENTS, принятые ADR, actual schema/types и BACKLOG. Выполни только первую готовую letter-подзадачу
из B04/B05 с учётом уже выполненных R04/R05; не дублируй готовый security/provisioning код.
Последовательность: invitation/login/MFA→SIS enrollment→authorized lesson→completion.
M2 Assessment не упрощать: Participation→Attempt→immutable Submission→Result; automation naming из S12.
Одна задача за цикл; no production/real PII/remote migrations/push/merge/deploy.
Результат: reviewable diff, actual tests, contracts/status updates и следующая готовая задача.
```

Промпты не запускают ничего автоматически. Полная Master Schema не отменяет Q/ADR review; current repository — источник подготовки, не готовое приложение. Не вставляйте все этапы в один запрос.

# DevOps, резервирование и восстановление

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.


Ни одно окружение здесь не развёрнуто. Всё ниже P для будущего этапа.

## Окружения и версии

Local: изолированный Supabase/Docker, Next.js, mail catcher, синтетические fixtures. Staging: отдельный проект, отдельные secrets/buckets/SMTP sandbox, доступ ограничен. Production: только отдельным поручением и после gates; не используется для проверки SQL. Данные production не копировать в staging/local.

B02 фиксирует Node LTS точной версии, package manager, Next.js/React/TypeScript/Supabase JS/SSR, CLI, PostgreSQL и Docker images/digests в TOOLCHAIN_LOCK.md; не включать неподтверждённые «последние» версии. Lockfile обязателен. Обновления security — отдельные задачи с проверкой совместимости.

Secrets: отдельные по окружениям; publishable URL/key отделены от Admin Auth/service credentials; client bundle scan на server secrets; .env не коммитить; .env.example только имена. CI роли минимальны, protected environment gates; production credentials отсутствуют в обычном PR workflow.

## CI/CD pipeline P

PR: docs/link checks → dependency/license/secret scan → lint/typecheck → unit → local Supabase clean install → DB/RLS/concurrency → integration/contracts → production build → critical E2E/accessibility. Changed migration включает schema diff и grants snapshot. Dependency tooling не устанавливать из произвольного скрипта. Cache не сохраняет secrets/PII.

Merge не означает deploy production. Staging delivery отдельна от релиза; smoke tests проверяют auth callback/SMTP/security/status и migration compatibility. Production release (в будущем): backup evidence, forward migration, health check, compatible app deploy, smoke, monitoring, rollout decision. Rollback app возможен только при backwards-compatible schema; destructive DB rollback не предполагается автоматически.

Host P: Vercel либо VPS выбирается Q08; проверить connection pooling, serverless runtime limits, worker scheduling, регион и сетевой доступ к БД. Постоянный worker нельзя молча запускать в ephemeral request handler.

## Мониторинг и incident response

Метрики: API latency/error ratio, authorization denials, DB connections/locks, storage failure, outbox age, login failures, ingestion lag, backup age. Logs с requestId, no raw auth tokens/body. Alert P: outbox age>10min, backup age>26h, sustained API 5xx>1%/5min; пороги после baseline. Владелец и канал инцидентов назначаются до staging pilot, автоматически сообщения в чужие сервисы сейчас не отправляются.

Инцидент: зафиксировать время и impact → ограничить доступ/остановить affected jobs → сохранить redacted evidence → отозвать/ротировать скомпрометированные credentials → восстановить → проверить инварианты → postmortem и corrective tasks. Breach/legal notification определяется применимой юрисдикцией, не выдумывается в этом документе.

## Backup policy P

Цель пилота RPO≤24h/RTO≤8h; это не измеренный результат. Ежедневный encrypted DB backup, ежедневная копия private objects с manifest/hash, versioned configuration/migrations, отдельная процедура Auth/config/secrets восстановления. Retention P daily 14d + weekly 8w, требует Q06 и бюджета. Ключи шифрования доступны recovery operator отдельно от копии, проверен доступ второго ответственного.

Supabase database backups не включают bytes объектов Storage; backup metadata не восстанавливает файлы. PITR и автоматические backup возможности зависят от продукта/плана; подтвердить перед выбором. [Supabase backups](https://supabase.com/docs/guides/platform/backups).

## Recovery runbook

1. Выбрать согласованный recovery point DB+objects, записать его время/версии и предполагаемую потерю.
2. Создать изолированное окружение, отключить исходящие письма/webhooks/jobs. Восстановление сначала туда, не поверх production.
3. Восстановить совместимые DB schemas, extensions и provider/Auth данные по поддерживаемому runbook выбранного hosting; не считать SQL dump достаточным для всех managed settings.
4. Восстановить object bytes и keys; сверить manifest, file links, counts и hashes. Настроить allowlisted callbacks и секреты отдельно.
5. Проверить orphan records, enrollments/run contexts, grade history, auth active/suspended, no secret exposure, signed downloads, queue dedup. Не переслать старую outbox всем ученикам.
6. Измерить RTO от объявления восстановления до доступного validated service; RPO от последней подтверждённой записи до recovery point. Зафиксировать неудачные шаги.
7. Переключение/production restore требует отдельного решения владельца инцидента и плана обратного переключения. После него reconcile недоставленные операции.

Drill ежемесячно на synthetic dataset и перед первым запуском с реальными данными; успех требует воспроизводимого отчёта, а не наличия backup-файла. Restore drill в этой работе не проводился.

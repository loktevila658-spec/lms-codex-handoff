# Storage / Automation: канонический target полного Master

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.


**P / не реализовано.** Источник S12 §§13–14,18. В native SQL Foundation нет ни этих таблиц, ни Storage policies.

## Files и private Storage

Canonical metadata `system.files`: id,bucket,storage_path,original_name,mime_type,size_bytes,checksum,uploaded_by,scan_status,created_at; UNIQUE(bucket,storage_path). Object key — immutable random storage_path без ФИО/email. `object_key`, `byte_size`, `owner_profile_id`, `state` из старого target не считаются существующими колонками: допустимы только явно описанные DTO aliases/расширения.

P workflow: authorize resource → short-lived upload ticket → private quarantine → finalize проверяет реальные size/mime/hash → scan → разрешённая выдача. Конкретный scan_status enum и алгоритм checksum ещё field-contract decision MD08. Например pending/clean/infected/error — **предложение**, не готовый SQL CHECK. Готовность файла не вычислять по одному успешному browser upload.

Private buckets из источника: course-materials,student-submissions,certificates,profile-avatars,private-documents,exports. Они не созданы. P limits:20MiB/file,5files/submission; allowlist PDF/JPEG/PNG/TXT, review Q09. Недоверенные HTML/SVG/executables не исполняются. Content-Disposition attachment и проверка actual content type; remote video — ссылка на согласованного провайдера, не собственный медиахостинг.

Download: active actor + scope/ownership + учебный контекст + scan/retention. P signed URL TTL60s либо per-request authorized stream для чувствительных exports. Signed URL может жить после suspend до expiry; уже скачанная копия не отзывается. В blocks и submissions сохранять file_id, не signed URL. Published asset bytes/path не подменять; новую версию — новым object/row. Storage policies проверяются отдельно от доменных RLS.

У attachments полные FK/context: submission_files.submission_id→immutable assessment.submissions; file_id→system.files. Lesson/certificate/avatar bindings требуют source-compatible FK/placement strategy, не невалидируемые JSON-only ссылки. GC проверяет ссылки и retention, backup хранит object bytes отдельно от DB metadata.

## Outbox, jobs и доставка

Canonical `automation.event_outbox`: event_type,aggregate_type,aggregate_id,payload,occurred_at,processed_at,attempts,last_error. Его вставка атомарна с business change/audit. Схемы `system.outbox` в canonical target нет.

`automation.jobs` содержит run_at,lease_until,worker_id,status,priority,attempts,max_attempts,deduplication_key и ошибки. P dispatcher в короткой transaction материализует jobs из event_outbox, ставит dedup по event id+job type и только затем processed_at. Processed означает «передано в jobs», а не «письмо точно доставлено». Event-version/replay metadata, если нужны, добавляются явной P delta; не выдумывать существующий lease в event_outbox.

Worker: bounded claim с row locks/SKIP LOCKED, lease и backoff+jitter; P max8attempts и visible failed/dead-letter. Exactly-once delivery не обещается: at-least-once + idempotent effect. Jobs pending→processing→completed; retry выставляет новый run_at/pending; exhausted→failed. Это target state machine, требуется SQL/tests.

`automation.notifications` — пользовательское сообщение, `notification_deliveries` — channel/provider status. Retry SMTP не меняет grade/enrollment. Local только mail catcher и synthetic recipients. Scheduler allowlist типов, без SQL/скриптов из UI. Время UTC+явная business IANA timezone; DST/replay тестируются.

Метрики:outbox age, jobs pending age, lease expirations,retries,failed,provider delivery state,auth ingestion lag. Payload/logs минимизируются; пароли, JWT,answer keys и body ученических работ не попадают в них. Retention/expiry по Q06, не удалять по неутверждённым срокам.

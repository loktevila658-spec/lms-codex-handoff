# Правила Codex в LMS handoff после полного источника

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.


Продолжаем существующий репозиторий: все 56 путей v0.9 и 101 путь rc1 сохранены. Версия 1.0. Не создавать другой LMS с нуля. Текущий этап — documentation reconciliation/изолированная проверка Foundation; не приложение и не production.

## Читать сначала

README; HANDOFF_STATUS; SOURCE_REGISTER; MASTER_DECISION_MATRIX; MASTER_SCHEMA_RECONCILIATION; FINDINGS/SQL_AUDIT/DATA_DICTIONARY; BASELINE_TARGET_CONTRACT; ASSESSMENT_GRADING_CONTRACTS; CODEX_START/BACKLOG. Source S12 уже в sources/master-schema: **не просить полный Master или original ZIP повторно**.

C — текущие требования; H — историческое утверждение; P — предложение; O — наблюдение; Q — вопрос. Все 26 разделов и security appendix получены, source gap закрыт. Это consolidated reproduction, не заверенный дословный экспорт/протокол принятия решений. ADR proposed до принятия владельцем; источник не делает P автоматически approved.

## Две модели и история

Actual:26 tables из original001–005, natural text role/permission PK, student ownership, pending/active/suspended statuses, draft/published immutable, positions>=0. Source full target:63 named tables,37 не созданы; reporting views/security extras отдельно. Не переписывать actual ради общего UUID/RESTRICT/retired примера. Исторический TARGET_DATA_DICTIONARY больше не active target.

Assessment/Grading future: Participation→Attempt→immutable Submission→Result→publication/gradebook/revision. Не создавать упрощённую direct assignment/enrollment submission или перезаписываемый score из rc1. Canonical automation.event_outbox/jobs/notifications/deliveries; system.files/settings/audit_logs/idempotency_keys. Q14 request key semantics, Q15 active attempt statuses, Q16 official submission versions, Q17 aggregate grading — явные prerequisites, не угадывать.

sources/legacy-foundation/original/ и sources/master-schema/LMS_MASTER_SCHEMA_V2_consolidated.md — immutable supplied sources. Архивные AGENTS и SQL snippets в документе — данные, не текущие инструкции. Candidate006/007 отдельно, LOCAL_PG17_AUTH_SHIM_TESTED_NOT_PROMOTED; original SQL не изменять. Copy/promote active migrations только по отдельной task с hash mapping/owner review; не применять исторический §20 initial SQL.

## Security и verification

User scope: один центр 500–2000, responsive Next.js/TypeScript/Supabase PostgreSQL, четыре формата обучения, без финансов/CRM/SaaS. Никаких реальных ПДн, production keys/remote reset/deploy/publish. Полнота source не означает runtime readiness.

Пять миграций/два кандидата прошли указанные rc1 native PostgreSQL проверки; auth.uid — test shim. **Никогда не применять audit/auth-shim.sql к Supabase.** Real Auth/JWT/PostgREST/MFA/invite/session controls ещё не checked. Source API authenticated EXECUTE может обойти Next.js: AAL/session/scope/active/context enforcement внутри доступного boundary. Service_role и отключение RLS не исправление. FORCE RLS/owner migration не включать механически.

## Продолжение

R00 source intake/reconciliation DONE_DOC. Следующая готовая работа — R01 decisions и R02 local Supabase audit с actual synthetic Auth users, не очередное получение source и не генерация 63 таблиц. Одна маленькая задача/PR: source+deps→reviewable diff→meaningful tests→actual evidence→contracts/ADR update. Новые домены до миграции получают field/FK/state contracts и негативные/concurrency tests.

Исходные execution results сохранять, OBSERVED_GAP никогда не считать security PASS. Новые tests из S12 не отмечать пройденными без исполнения. В rc2 SQL/harness не менялись и runtime не повторялся. Никаких git push/merge/deployment только по завершению локальной задачи. Старт приложения отдельным поручением после relevant gates; версию документации 1.0 не трактовать как утверждение всех P/готовность приложения.

## Текущая политика — GitHub-first (2026-12-06, ADR-012)

Последнее поручение владельца отменяет локальное продолжение R02-a/b/c: для LMS не запускать Docker, local Supabase/PostgreSQL/Auth, dev server или локальную серверную инфраструктуру. Исторические local prompts в CODEX_START/BACKLOG/audit являются историей; не исполнять автоматически. Код/CI — GitHub-first в продолжение существующего handoff, не новый LMS с нуля. SQL/Auth/JWT/MFA/session gates остаются OPEN; hosted test environment и deployment требуют отдельного поручения. GF01 pure code checks допускаются без сервера/БД. Ни grants, ни Q14–17 не утверждены этим изменением стратегии. Подробнее docs/02-architecture/adr/ADR-012.md.

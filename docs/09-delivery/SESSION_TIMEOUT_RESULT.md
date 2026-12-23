# Сроки сессий —2026-12-24
Статус: OWNER_APPROVED / IMPLEMENTED / CI_PASS_LIMITED_SCOPE.

Утверждение владельца «Подтверждаю эти сроки»: staff absolute12h/idle30min; learner absolute30d/idle24h. [ADR-004](../02-architecture/adr/ADR-004.md) принят только в этой части. Q07 recovery/last-admin этим не закрыт.

Additive [SQL change](../../database/changes/202612240001_session_timeouts.sql) не изменяет originals или предыдущее security change. Absolute start берётся из auth.sessions.created_at, activity хранится в закрытой private.session_activity. Клиент не передаёт время. Bootstrap не сбрасывает возраст сессии, refresh не используется как новое начало. Неизвестный/отсутствующий profile получает deny без activity FK error.

Все existing RPC продолжают проверять private.live_session через active_user. Server security_context блокирует activity row, повторно проверяет доступ/срок после lock и обновляет timestamp только при разрешённом запросе. Обновления коалесцируются1min, что может завершать доступ до1min раньше idle threshold. Direct RPC сам activity не продлевает: protected BFF обязан вызывать DB verifier для каждого запроса.

[CI51453752024](https://github.com/loktevila658-spec/lms-codex-handoff/actions/runs/51453752024), exact447c13cb438c673a623ae823814286cc4ecfb738:13integration cases PASS,63pure tests/typecheck PASS. [Evidence](../../audit/identity-security/2026-12-24/session-timeouts/summary.json).

Новые проверки: обе absolute/idle границы ровно на expiry и за1microsecond до неё (DB predicate с заданным временем); реальные JWT и private activity fixtures подтверждают staff31min/learner25h deny; concurrent staff requests не обновляют expired activity. Unprofiled provider user получает allowed=false. MFA/ownership/scopes/suspend/revoke/audit regression PASS. Auth internal tables не менялись; абсолютное истечение не имитировалось правкой auth.sessions и не ожидалось30реальных дней.

NOT_RUN: hosted применение, mounted SSR routes, outage/clock rollback suite, MFA recovery и provider failed-login ingestion. Общий Identity & Security остаётся PARTIAL, G1 не закрывается. Administrative cabinet всё ещё требует завершения SSR/audit и Q07. Изменения сохранены в GitHub без merge/deploy и без Mac server infrastructure.

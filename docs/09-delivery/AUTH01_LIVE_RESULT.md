# AUTH01-a: частичный фактический результат2026-12-20

Это история attempt01. Последний статус: [attempt02 PASS в provider-login scope](AUTH01_ERROR_COMPATIBILITY.md#actual-verification).

[Manual run](https://github.com/loktevila658-spec/lms-codex-handoff/actions/runs/50553524644), exact runner257336068888c2b661b8ce78c35da5d76338f083. Общий результат **FAIL / PARTIAL**, не AUTH_PROVIDER_LOGIN_PASS. [Sanitized report](../../audit/auth01/2026-12-20/live-attempt-01/provider-report.json), [summary](../../audit/auth01/2026-12-20/live-attempt-01/summary.json).

| Проверка | Actual |
| --- | --- |
| Вход A / server GET user с pinned UID | PASS200/200 |
| Вход B / server GET user с pinned UID | PASS200/200 |
| Один неверный пароль A | FAIL: runner criterion не выполнен, причина не классифицирована |
| GET user без bearer / malformed bearer | NOT_RUN: остановлено после ошибки |
| Sign-out newly issued A/B sessions scope=local | PASS204/204 |

Raw HTTP status/body для ошибочного случая не записаны. Возможны ошибка transport/parser, несовпадение ожидаемой формы отказа или provider behaviour; доказательств для выбора причины нет. Это не доказательство принятия неверного пароля или security finding. Повторов не выполняли. Следующий ограниченный шаг — безопасная диагностика с HTTP status и allowlisted error codes без raw responses; новый live attempt отдельно после разбора, не автоматически.

Владелец разрешил одинаковый пароль только для этих synthetic тестовых identities. AUTH01_A_PASSWORD/B_PASSWORD записаны в GitHub secrets; пароль в документацию/логи/файлы не записывался. Supabase passwords не менялись. Оба реальных успешных входа подтверждают соответствие предоставленного пароля существующим accounts.

53pure tests и typecheck PASS в [push CI](https://github.com/loktevila658-spec/lms-codex-handoff/actions/runs/50553518360) / [PR CI](https://github.com/loktevila658-spec/lms-codex-handoff/actions/runs/50553522473). Mock suite не покрыла фактическую причину negative-case failure; автоматический PASS по этим тестам недопустим.

Accounts сохранены. Sign-out204 не доказывает немедленную недействительность access JWT. MFA/refresh/session expiry/LMS RPC/RLS own-foreign/G1 NOT_RUN, F/security findings и Q14–Q17 OPEN. SQL/grants/exposure/settings/local infrastructure/production/UI/deploy/merges не изменялись. AUTH01-b не начат.

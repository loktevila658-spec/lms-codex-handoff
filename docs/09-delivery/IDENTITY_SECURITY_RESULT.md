# Identity & Security —2026-12-24
Статус: IMPLEMENTED_CI_VERIFIED / MODULE_PARTIAL. [Actual evidence](../../audit/identity-security/2026-12-24/summary.json), [GitHub execution](https://github.com/loktevila658-spec/lms-codex-handoff/actions/runs/51452220981), exact a03deecbb2f27080b7ce25ec3678253595143fdd.

Предыдущие [7 проверок входа и2sign-out](AUTH01_ERROR_COMPATIBILITY.md) сохранены. Новая проверка использует отдельный ephemeral Supabase только в GitHub, оригинальные001–005 читает без изменения/копирования в active migrations; candidates006/007/shim не использует. Hosted target и Mac infrastructure не изменялись.

| Проверка | Actual |
|---|---|
| TOTP enroll/challenge/verify через новый adapter | PASS, реальный provider |
| Super-admin/admin/director AAL1 deny / AAL2 allow context | PASS |
| Teacher group own/foreign, expired grant с сохранением ownership | PASS |
| Methodologist own publish / foreign deny | PASS |
| Student own/foreign enrollment rows | PASS |
| Suspended profile, уже выданный JWT | PASS deny |
| Explicit session revoke, тот же JWT после revoke | PASS deny |
| Audit access_denied и отсутствие client table grants | PASS |
| Server page/API guard: anonymous cookies, AAL1 staff, revoked context, failures, no-store | UNIT PASS, страницы ещё не смонтированы |
| Regression/typecheck |63tests PASS / TypeScript PASS |

Код: server security boundary + DB verifier, bounded MFA adapter, additive SQL change с live auth.sessions lookup, per-session/per-user revocation markers, AAL2 для active staff, suspend через existing identity.manage (только seeded super_admin). Natural text keys/5roles/8permissions/ownership/scopes сохранены. Audit append защищён отсутствием client table privileges. Не выдавать admin новую identity.manage автоматически. Recovery/self-suspension/admin suspension запрещены до Q07: command консервативно не блокирует ни одного admin/super_admin. Это временное ограничение, не утверждение policy владельцем.

В ходе фактического запуска устранены CI configuration/startup и лимит provider QR response. Enrollment имеет отдельный8MiB bound (SVG JSON), остальные MFA responses64KiB. Oversize/invalid input/network failures тестируются; секреты/QR/JWT/пароли в evidence не сохраняются. CLI3.5.0 проверен официальным SHA256; image ID PostgreSQL записан в summary. Auth image digest отдельно не собран. Project stop вызывается trap; его успешность отдельно не проверена, runner disposable.

**Не завершено:** полноценные Next.js routes/cookies/CSRF/recovery flow, утверждение idle/absolute policy и MFA recovery/last-admin Q07, ingestion и полнота provider failed-login logs, полный CRUD/target-domain matrix, hosted применение и повторная проверка. Поэтому G1 и прежние security findings не закрыты. Код guard не выдаётся за существующий защищённый кабинет.

Следующий необходимый шаг — закончить SSR integration и audit ingestion, согласовать Q07/session policy и проверить полный lifecycle. Административный кабинет/управление центром пока NOT_READY; его начинать после этих зависимостей. Этот отчёт фиксирует исполнение, не новый цикл проектирования.

## Утверждённые сроки сессий
[Session policy result](SESSION_TIMEOUT_RESULT.md): owner approved12h/30min staff and30d/24h learner; implemented/CI verified13cases+63tests. Прежняя пометка approved-session-policy outstanding — история. Q07 recovery/last-admin, SSR/audit integration и hosted acceptance остаются незавершёнными.

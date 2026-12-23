# Identity / Auth / Security specification

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.


Функциональные решения здесь P на основе S06, кроме явно утверждённых ниже сроков сессий. Supabase Auth управляет паролями, токенами и MFA. Собственная LMS управляет profile.status, scoped permissions и учебным доступом. `auth.users`, `auth.sessions`, `auth.audit_log_entries` — инфраструктура провайдера; не изменять напрямую и не выдавать браузеру.

## 1. Приглашения и provisioning

Открытая регистрация выключена в Auth config; скрыть кнопку недостаточно. Администратор AAL2 вызывает invite command с email, optional studentId и минимальной ролью. Нельзя принять произвольный roleId/redirect URL из непроверенного запроса. Для уже существующего аккаунта не создавать дубль и не привязывать по одному только введённому email.

Создать invitation pending и outbox, затем ограниченный Auth Admin adapter отправляет provider invitation; результат sent/failed и provider id сохраняются. Повторы дедуплицируются; неопределённый ответ провайдера сначала reconcile, потом retry. Принятие сверяет trusted provider identity и invitation subject; связывает student/profile уникальной транзакцией. Ссылка single-use, TTL и resend policy задаются после проверки поддерживаемого Auth API; P желаемый TTL 24h. Отзыв приглашения должен блокировать прикладное принятие даже если provider link жив.

Импорт CSV создаёт SIS записи отдельно от аккаунтов; dry-run без писем. Приглашения — явная отдельная пачка с лимитом и preview.

## 2. Вход и восстановление

MVP: единая email/password страница без выбора роли. Magic link/OTP/OAuth/SSO отложены. После входа: authenticated identity → active profile → MFA requirement → workspace. Protected pages и API выполняют независимую серверную проверку; наличие cookie не доказательство сессии. Использовать текущий SSR client и verified claims/user согласно установленной версии SDK; не доверять непроверенному getSession на сервере. Auth callback/redirect allowlist; PKCE/OTP flow уточнить по фактическому provider invitation типу.

Recovery: одинаковый ответ для существующего и неизвестного email; throttling, безопасный redirect, уведомление об изменении; после смены пароля — политика revocation и повторный вход. Recovery не должен автоматически снимать MFA. Не хранить password reset token в прикладном audit или URL analytics. [Supabase SSR](https://supabase.com/docs/guides/auth/server-side/creating-a-client?queryGroups=framework&framework=nextjs).

## 3. MFA

P: TOTP обязательно для admin, registrar, methodologist и teacher с доступом к данным; student — опционально. AAL1 привилегированному пользователю разрешает только настройку/challenge/recovery/logout, прикладные административные операции требуют AAL2. Проверка AAL повторяется в DB API, если он доступен authenticated. Секрет TOTP/QR не логируется и не сохраняется в собственных таблицах. Сброс MFA — подтверждённая ручная процедура, аудит и уведомление; нельзя обещать recovery codes, не проверив поддержку провайдера. [Supabase MFA](https://supabase.com/docs/guides/auth/auth-mfa).

## 4. Сессии, отзыв и блокировка

JWT access token и refresh token имеют разный срок жизни. Отзыв refresh session не гарантирует мгновенную недействительность уже выданного JWT. Встроенные ограничения времени сессии зависят от конфигурации/плана; role-specific сроки не считать готовой опцией. [Supabase sessions](https://supabase.com/docs/guides/auth/sessions).

| Политика | Student P | Staff P | Enforcement |
|---|---|---|---|
| Access JWT TTL | Общая настройка проекта, целевой 1h | Та же | Provider config, проверить фактическую |
| Absolute application session (owner approved2026-12-24) | 30d | 12h | Trusted session created time + серверный gate |
| Idle timeout (owner approved2026-12-24) | 24h | 30min | Server activity store, не client timestamp |
| MFA | По выбору | Required AAL2 | API/DB predicate |
| Несколько устройств | Да | Да | Session registry |

Смешанные роли получают строгую staff policy. last_seen обновлять ограниченно (P не чаще 1/min), параллельность не должна оживить просроченную сессию. Idle clock — серверное время. Если DB RPC доступен в обход BFF, session guard должен применяться и там, либо доступ закрыт до решения ADR-002.

«Выйти на этом устройстве» — provider signOut + local credentials cleanup + app revocation. «На всех устройствах» — supported provider global signOut и прикладной revoke-all marker с trusted session identity. Отдельная сессия — собственный denylist session_id и поддерживаемый provider механизм, а не неподтверждённый generic SDK method. Исчезновение refresh не равно немедленному отзыву JWT.

Suspend: profile.status=suspended + audit; revoke sessions асинхронно, но уже следующий прикладной запрос обязан отказать по live status. Disable/withdraw enrollment не блокирует сам аккаунт, закрывает соответствующий учебный контекст. Для недоступности status/revocation store — fail closed на защищённых операциях.

## 5. Журналы входов и Security Center

Auth logs провайдера служат источником auth-событий; отдельный security.auth_events — минимизированная read model для LMS. Источник, source_event_id, occurred_at и ingested_at сохраняются; replay идемпотентен. Не полагаться на browser sign-in callback для полного аудита: клиент может его не отправить. Сбор через поддерживаемый server/log ingestion адаптер, способ и полнота проверяются на B16.

Provider audit доступен в auth.audit_log_entries и внешних logs, но IP для некоторых событий может быть пустым/недоступным. Неудачные попытки и IP требуют проверки фактического источника; не выдумывать subject/user id для неизвестного email. [Supabase Auth Audit Logs](https://supabase.com/docs/guides/auth/audit-logs).

Канонические прикладные event codes: auth.login, auth.login_failed, auth.logout, auth.password_changed, auth.mfa_enrolled, auth.mfa_reset, user.invited, user.suspended, user.role_changed, security.access_denied, security.session_revoked. Map provider event→canonical event документировать после получения реальных synthetic samples. Не дублировать событие при refresh как новый login. Business audit: student.enrolled/withdrawn, course.published, lesson.completed, attendance.updated, grade.updated/published, report.exported.

Security Center: временной диапазон+timezone, outcome/user/event filters, cursor pagination, источник и freshness, карточка account, безопасная история, suspend/revoke при отдельных правах. Счётчики вычисляются по доступной read model с указанием окна и задержки. «Активные сессии» только если есть надёжный источник и понятное определение; иначе показать «неизвестно», не число 0. Геолокация/known devices — после MVP, IP/UA не являются доказательством личности.

## 6. Приватность и эксплуатация

Не логировать пароль, JWT, refresh, reset/invite token, cookie, secret/service key, TOTP secret и полный submission body. IP брать только из доверенной proxy chain, не произвольного X-Forwarded-For. В логах failed login — hashed/pseudonymous correlation вместо сырого email по возможности.

| Категория | Retention P, до Q02/Q06 |
|---|---|
| Technical errors | 30 дней |
| Auth history | 180 дней |
| Security alerts | 12 месяцев |
| Business administrative audit | 1 год |
| Grades/certificates | По утверждённым правилам учебной документации; пока не определено |

Retention удаляет/анонимизирует по job с журналом, учитывает backup expiration и legal hold после определения требований. Эти сроки не заявление о соответствии законодательству. Для local tests только example.invalid emails и искусственные имена/идентификаторы. Secret storage — environment manager, .env исключён из Git; publishable key не служит авторизацией.

## Статус реализации после получения Foundation

Разделы 1–6 выше — target specification. Ни invitations, ни provider provisioning/MFA/session management/auth log ingestion/Security Center в ZIP не реализованы. `private.active_user()` проверяет active profile; suspended/archived закрывает доступ. Role expiry и context работают в локальном SQL тесте. Отсутствие session/AAL predicates доказано source review; synthetic AAL1 write succeeds, но реальные provider login/MFA/revocation не тестировались. Фактические baseline RPC и новый порядок разработки — BASELINE_TARGET_CONTRACT/FINDINGS/BACKLOG. No auth.* internal writes from application; auth-shim.sql существует исключительно в audit harness и запрещён для Supabase deployment.

## Статус полного источника

S12 содержит §§1–26 и отдельный поздний Identity/Auth/Security appendix. Он подтверждает полноту описанного target, но не прохождение Auth integration и не принятие всех session/retention proposals. security.auth_events/security_alerts/session_policies и optional known_devices/error_logs — расширения вне 63, как и P invitation/session_revocation store. Не создавать дополнительные таблицы по одному факту их упоминания; каждому нужен контракт/permission/retention и тест. Native audit с auth shim остаётся отдельным ограниченным evidence.

## Ограниченное утверждение сроков2026-12-24
Владелец ответил «Подтверждаю эти сроки»: staff absolute12h/idle30min, learner absolute30d/idle24h. Это утверждение только сроков, не всех P этой спецификации. Q07 MFA recovery/last-admin остаётся OPEN. Additive implementation: database/changes/202612240001_session_timeouts.sql. Hosted deployment пока NOT_RUN. Activity clock — DB clock_timestamp; absolute start — auth.sessions.created_at, refresh/first visit не сбрасывают начало. Server security_context сериализует touches по session row; denied/AAL1 privileged context не продлевает protected activity, expired session не оживает. Touch coalescing1min может завершать доступ до1min раньше idle threshold. Direct RPC обязан пройти live time predicate, но только security_context обновляет activity: BFF verifier должен вызываться на каждом protected request.

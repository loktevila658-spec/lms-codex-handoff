# AUTH01-a — реальный вход, без публикации LMS API

Дата:2026-12-12. Статус на2026-12-20: AUTH_PROVIDER_LOGIN_PASS_LIMITED_SCOPE.

Baseline [установлен](GH_PROVIDER_INSTALL_RESULT.md), последний reviewed commit0eac686. Состояние hosted target сегодня не перепроверялось; исторический catalog PASS не является текущим Auth/security PASS. Предыдущее разрешение явно исключало Auth users и API publication. Новый continuation разрешает подготовку следующего этапа, не трактуется как молчаливое снятие этих ограничений.

## Конкретный предлагаемый объём

1. Повторно сопоставить exact owner-confirmed isolated test project и проверить Auth settings только для чтения. При другом project/account/неожиданных данных STOP. Не менять signup/email confirmation/MFA/session/SMTP или платный план ради теста.
2. Создать ровно две synthetic email/password identities A/B через штатный Auth Admin/Dashboard Create user, без invite/reset/confirmation email отправки. Адреса — уникальные тестовые в зарезервированном домене .invalid; совместимость этого формата проверить до записи, при отказе не заменять реальными адресами автоматически. Подтверждение адресов только для этих synthetic identities через штатную admin опцию, если она явно доступна. Не отключать email verification глобально. При неизбежной рассылке STOP.
3. Пароли вводит владелец вручную в Supabase, не через чат. Передать отдельным ручным шагом только test credentials в masked GitHub Actions secrets для будущего одноразового runner: AUTH01_A_PASSWORD/AUTH01_B_PASSWORD и AUTH01_PUBLISHABLE_KEY. Тестовые адреса зафиксированы в runner; AUTH01_PROJECT_URL — GitHub Actions variable. Канал подготовлен, наличие secrets пока не проверено. До dispatch runner/workflow должны быть отдельно подготовлены и проверены; авто-trigger на push/PR запрещён. Никаких management/service_role/DB-password secrets для user login runner. Не читать существующие локальные .env/браузерные cookies/token storage.
4. Реальные тесты после подготовки runner и защищённого канала: успешный password sign-in A/B; returned access token проверяется настоящим GET /auth/v1/user; UID равен UID созданной identity, A и B различны. Publishable key в apikey, user JWT отдельно в Authorization; декодированный JWT без server verification не доказывает identity.
5. Негативные проверки: одна попытка неверного пароля A должна отказать без выдачи сессии; /user без bearer и с malformed bearer должен отказать. При CAPTCHA/rate limit/lockout STOP, без циклических retries. В логах только case ID/status/pass-fail; не password/token/refresh-token/raw response/email. Ошибки сети не считать ожидаемым auth-deny.
6. Зафиксировать observed versions/config, exact runner commit, количества успешных/отказанных запросов, отсутствие credential echo. Выполнить штатный sign-out созданных test sessions в пределах задачи, если поддерживается выбранным проверенным клиентом; не утверждать немедленный отзыв уже выданного JWT. Не удалять accounts автоматически, не трогать чужие сессии. Удаление permanent Auth users — отдельное подтверждение при действии.

## Приёмка и пределы

AUTH_PROVIDER_LOGIN_PASS только при реальном входе и server-side identity check обеих test identities, ожидаемых отказах, safe evidence и подтверждённом завершении созданных sessions либо явном cleanup blocker. Настройка/создание accounts сами по себе не PASS. Отдельно указывать написанные/запущенные проверки. На текущем шаге все runtime cases NOT_RUN.

Не создавать identity.profiles/student/enrollments/global_roles, не добавлять student RBAC роль, не выдавать никаких staff grants. Не выполнять LMS RPC, SQL миграции, candidates006/007/shim/seed/fixtures, не открывать api/public tables и не менять RLS/FORCE RLS/owners. Existing users/real learners/production/локальная инфраструктура/UI/deploy не входят.

Это проверка provider identity, не own/foreign access к учебным данным и не G1/MFA/session security. F02/F03/F11 и Q14–Q17 OPEN. AUTH01-b отдельно должен подготовить минимальные synthetic LMS fixtures и ограниченный RPC exposure plan: просто открыть api сейчас опасно, поскольку source005 выдаёт authenticated execute и двум write RPC без AAL/session gates. Нельзя объявить безопасным API по результатам login.

## Основания

[Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys), [JWT/server user verification](https://supabase.com/docs/guides/auth/jwts), [sessions](https://supabase.com/docs/guides/auth/sessions). Ключ приложения не заменяет пользовательскую identity; sign-out/refresh-session state не равен немедленной недействительности access JWT. Документация проверена2026-12-12; фактические версии/поведение target проверяются исполнением отдельно.

## Actual approval/form inspection2026-12-12

Owner ответил «да» на concrete2synthetic accounts/password login scope. Exact project доступен; Create new user form имеет Auto confirm ON и явное no-confirmation-email notice. Только synthetic A email введён, пароль/Submit не вводились. [Evidence](../../audit/auth01/2026-12-12/attempt-01/summary.json) отдельно от preparation. Список пустых строк и estimated10counter противоречат друг другу; после Refresh actual count UNKNOWN. При provider rejection .invalid/неожиданных реальных данных STOP. Требуется manual password creation через takeover; secrets в чат не запрашиваются. Реальные login/identity/security tests NOT_RUN.

## Продолжение2026-12-20 — accounts observed / dormant runner

Владелец сообщил о создании обеих записей. В Dashboard подтверждены два ожидаемых synthetic адреса A/B и разные UID. Пароли не читались; исходный estimated counter не используется как доказательство общего числа users. Новые accounts не создавались.

[Runner](../../scripts/auth01/provider-login.mjs) закрепляет SHA256 точного origin и UID обеих наблюдённых identities в [pins](../../scripts/auth01/target-pins.json). Только HTTPS exact target, publishable key, два непустых test password secrets (владелец отдельно разрешил одинаковый пароль для A/B2026-12-20); privileged keys не принимаются. Пароли/ответы/tokens не печатаются, tokens существуют только в памяти. Redirects запрещены; timeout15s, JSON≤64KiB, повторов нет. Sign-out scope=local только для сессий, полученных этим запуском; это не доказательство немедленного отзыва JWT. При частичном/некорректном ответе выдача неизвестной сессии не исключена; такую ошибку нельзя считать успешным cleanup.

[Workflow](../../.github/workflows/verify.yml) запускает Auth job только через workflow_dispatch с exact reviewed SHA; push/PR выполняют лишь pure checks. Нужны secrets AUTH01_A_PASSWORD, AUTH01_B_PASSWORD, AUTH01_PUBLISHABLE_KEY и variable AUTH01_PROJECT_URL. Никаких service_role/management keys. До настройки secrets real Auth NOT_RUN. GitHub может требовать наличие workflow_dispatch на default branch; при отказе фиксировать blocker, не merge автоматически.

Локально выполнены52pure tests, включая4новых сценария runner: успешный flow с cleanup, отказ при чужом UID, сетевые/HTTP/cleanup ошибки без утечки, отказ при неверной конфигурации. Это mock transport, не provider PASS. [Evidence](../../audit/auth01/2026-12-20/summary.json). MFA/session lifecycle/LMS RPC/RLS own-foreign/G1/Q14–Q17 OPEN. Следующий шаг: protected secrets, один manual run, фактический отчёт; AUTH01-b не начинать автоматически.

## Actual live attempt2026-12-20

[Latest result](AUTH01_LIVE_RESULT.md): A/B login и server identity PASS, cleanup204/204; WRONG_PASSWORD criterion FAIL с неклассифицированной причиной, missing/malformed bearer NOT_RUN. Общего Auth PASS нет. Secrets настроены по явному поручению владельца; повторов после ошибки нет. Предыдущие NOT_RUN/pending entries сохраняют историю этапов.

## Resolved negative-case blocker2026-12-20

[Исправление и повторное исполнение](AUTH01_ERROR_COMPATIBILITY.md):7real Auth cases и cleanup обеих новых сессий PASS. Provider LEGACY error envelopes подтверждены; runner corrected, первая попытка/evidence сохранены. AUTH01-a DONE в provider-login scope; MFA/session lifecycle/LMS own-foreign/G1 не закрыты. AUTH01-b не начат.

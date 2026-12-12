# AUTH01-a — реальный вход, без публикации LMS API

Дата:2026-12-12. Статус: OWNER_APPROVED / AWAITING_MANUAL_PASSWORD_ENTRY / AUTH_TESTS_NOT_RUN.

Baseline [установлен](GH_PROVIDER_INSTALL_RESULT.md), последний reviewed commit0eac686. Состояние hosted target сегодня не перепроверялось; исторический catalog PASS не является текущим Auth/security PASS. Предыдущее разрешение явно исключало Auth users и API publication. Новый continuation разрешает подготовку следующего этапа, не трактуется как молчаливое снятие этих ограничений.

## Конкретный предлагаемый объём

1. Повторно сопоставить exact owner-confirmed isolated test project и проверить Auth settings только для чтения. При другом project/account/неожиданных данных STOP. Не менять signup/email confirmation/MFA/session/SMTP или платный план ради теста.
2. Создать ровно две synthetic email/password identities A/B через штатный Auth Admin/Dashboard Create user, без invite/reset/confirmation email отправки. Адреса — уникальные тестовые в зарезервированном домене .invalid; совместимость этого формата проверить до записи, при отказе не заменять реальными адресами автоматически. Подтверждение адресов только для этих synthetic identities через штатную admin опцию, если она явно доступна. Не отключать email verification глобально. При неизбежной рассылке STOP.
3. Пароли вводит владелец вручную в Supabase, не через чат. Передать отдельным ручным шагом только test credentials в masked GitHub Actions secrets для будущего одноразового runner: AUTH01_A_EMAIL/AUTH01_A_PASSWORD/AUTH01_B_EMAIL/AUTH01_B_PASSWORD. Это proposed execution channel, пока не настроен. До dispatch runner/workflow должны быть отдельно подготовлены и проверены; авто-trigger на push/PR запрещён. Никаких management/service_role/DB-password secrets для user login runner. Не читать существующие локальные .env/браузерные cookies/token storage.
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

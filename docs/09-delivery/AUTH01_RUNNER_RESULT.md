# AUTH01 runner —2026-12-20

Обе созданные владельцем synthetic записи наблюдены в Dashboard; UID различаются. Пароли не читались. [Task](AUTH01_PROVIDER_LOGIN_TASK.md) и [new CI evidence](../../audit/auth01/2026-12-20/runner-ci/summary.json).

52pure tests PASS, GitHub typecheck/tests PASS на dbe04f4: [push](https://github.com/loktevila658-spec/lms-codex-handoff/actions/runs/50552755982), [PR](https://github.com/loktevila658-spec/lms-codex-handoff/actions/runs/50552759929). Это mock tests, не provider Auth PASS.

[Manual guard test](https://github.com/loktevila658-spec/lms-codex-handoff/actions/runs/50552777688) специально передал неверный SHA: workflow завершился failure на guard, Auth step SKIPPED. Таким образом manual dispatch доступен без merge, guard отказал до обращения к Auth. Повторный запуск с настоящими credentials пока NOT_RUN.

AUTH01_PROJECT_URL настроен как variable; ранее предоставленный publishable key сохранён как AUTH01_PUBLISHABLE_KEY secret. Management/service_role/password базы не используются. Остались AUTH01_A_PASSWORD и AUTH01_B_PASSWORD: владелец вводит соответствующие существующим тестовым accounts пароли только в GitHub Actions secrets. Не менять пароли/создавать users повторно; не отправлять их в чат.

После ручной настройки: подтвердить только наличие имён secrets, dispatch exact reviewed SHA, записать7actual cases и cleanup каждой новой сессии. При любой ошибке STOP без retries/расширения доступа. No automatic AUTH01-b, merges, UI or deployment. G1/F/Q14–Q17 OPEN.

## Credential setup2026-12-20

Владелец явно разрешил сохранить предоставленный одинаковый test password в AUTH01_A_PASSWORD и AUTH01_B_PASSWORD. Оба GitHub secrets записаны без вывода значений; пароли в Supabase не менялись. Runner больше не требует различия паролей; independent pinned UID check обеих identities сохранён.53pure tests PASS, включая shared-password flow. [New evidence](../../audit/auth01/2026-12-20/credential-setup/summary.json); прежние NOT_RUN/pending entries — история. Real execution следующий отдельный manual run с reviewed SHA.

## Latest status2026-12-20

[Error-envelope fix and attempt02](AUTH01_ERROR_COMPATIBILITY.md) завершили7real Auth cases + cleanup PASS;56pure tests/typecheck PASS. Ранее описанные pending/NOT_RUN entries — история. Provider-login scope DONE; G1/MFA/session lifecycle/LMS access и Q14–Q17 остаются OPEN.

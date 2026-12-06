# LMS Database Implementation v2.0 — Foundation 0.1

Первая итерация: Identity, Academic, Content, Delivery. Не полная LMS. PostgreSQL/Supabase. Миграции подготовлены, но не выполнены: в среде создания нет PostgreSQL/Supabase CLI. Не применять в production.

## Локальный запуск
1. Создать новый репозиторий и установить Supabase CLI и Docker. В пустом репозитории выполнить `supabase init`, затем перенести migrations, tests и seed.sql из этого комплекта (не перезаписывать рабочую конфигурацию).
2. В созданном `supabase/config.toml` в `[api]` добавить `api` в `schemas`. Не добавлять identity, academic, content, delivery, private. Проверить права public и иных приложений отдельно.
3. `supabase start`, затем `supabase db reset` (удаляет локальные данные; только локальная среда).
4. Выполнить `supabase status` и подключиться к локальной БД с помощью psql. Запустить `psql "$LOCAL_DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/structure.sql`.
5. Создать тестовых пользователей через Auth Admin API; доверенным SQL создать profiles и назначить global_roles. Не давать браузеру service role key. Проверить сценарии из docs/SECURITY.md.
6. Генерировать типы: `supabase gen types typescript --local --schema api > database.types.ts`.

Миграции рассчитаны на чистый Supabase проект. API использует SECURITY DEFINER с явными проверками; владелец функций должен быть доверенным владельцем таблиц. RLS закрывает прямой доступ, а RPC осуществляют контекстную авторизацию. Не включать FORCE RLS без переработки модели исполнителя.

Не реализованы: CRUD администрирования, provisioning, выдача enrollment_courses, публикация уроков через RPC, выдача контента, sequential/scheduled gates, Learning, Scheduling, Assessment, Grading, Storage, Audit, Automation, Certification. Статусы и правила переходов пока частичные. Не подключать реальные данные.

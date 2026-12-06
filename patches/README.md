# Кандидаты исправлений, отдельно от original

Версия комплекта: 1.0-rc1 · 2026-12-05 · Статус: ревизия выполнена в указанном объёме; окончательное согласование заблокировано.


Оригинальные пять миграций не изменялись. candidates/006 и 007 — P, LOCAL_PG17_AUTH_SHIM_TESTED, **NOT_PROMOTED**. Числа в именах — кандидаты дальнейшего порядка после source 005; окончательные имена назначаются при promotion, не накладывать поверх неизвестных новых миграций.

006 (F05): не позволяет будущую публикацию course с empty module или lesson без blocks. Сохраняет старые guards/locks и existing grants. Правило «каждый модуль непустой» — P для согласования; полный block JSON/file validation не добавлен. Уже опубликованные пустые версии не меняет: inventory и controlled replacement version обязательны, если такие данные существуют.

007 (F09): исключает PUBLIC EXECUTE для будущих функций **текущего выделенного owner во всей этой БД**; схема-specific REVOKE сама по себе не снимает глобальный default grant. Поэтому кандидат запрещает запуск от postgres/supabase_admin/superuser/BYPASSRLS. Нужен dedicated owner, owner/grants migration plan и review влияния на другие схемы. Существующие API grants остаются. [PostgreSQL ALTER DEFAULT PRIVILEGES](https://www.postgresql.org/docs/17/sql-alterdefaultprivileges.html).

В свежей локальной базе с non-super owner кандидаты выполнялись отдельно от baseline. 24 записи прогона с setup, все PASS; evidence в audit/evidence/candidates-nonsuper-owner. Это не закрывает F02/F03/F04/F06/F07/F08/F11/F13 и не разрешает production.

Перед promotion: принять P semantics, выбрать owner, проверить local Supabase и generated type compatibility, прогнать регрессии/RLS/RPC/locks, сделать forward migration без изменения source 001–005. Возврат к прежнему поведению — отдельный reviewed forward change, не редактирование originals.

# Master Schema v2.0 — foundation

Один учебный центр, 500–2000 учеников; Next.js + Supabase. Нет финансов и SaaS. Доменные схемы закрыты; API через отдельную схему api. SQL является источником истины для типов, ограничений и значений по умолчанию.

| Schema | Tables | Responsibility |
|---|---|---|
| identity | profiles, roles, permissions, role_permissions, global_roles, group_roles, course_roles, user_preferences | учетные записи и контекстные роли |
| academic | organizations, branches, students, teachers, programs, groups, enrollments, program_courses | реестры и учебные группы |
| content | courses, course_versions, modules, lessons, lesson_versions, module_lessons, lesson_blocks | версии и размещение учебных ресурсов |
| delivery | course_runs, enrollment_courses, run_modules | запуски и доступ |

26 таблиц. Отклонения от предыдущей концепции: роли и разрешения имеют естественный текстовый PK; student определяется принадлежностью зачисления; published неизменяем, архивирование версии отложено; run_assessments будет создан вместе с Assessment. Неизменяемость файлов пока не обеспечена: файловый модуль отсутствует. Программы еще не версионируются; изменения состава программы могут мешать изменению существующего запуска. Нужно закрепить учебный план в следующей итерации. Не реализованы переходы всех статусов, ограничения периодов группы, управление переводами, контроль доступа к каждому уроку, RLS по строкам для прямого Data API. Все бизнес-операции должны проходить через проверенные RPC.

Следующий этап: Learning + Scheduling, затем Assessment/Grading, потом Storage/Automation/Certification. Для каждого этапа добавлять ограничения и негативные тесты до подключения интерфейса.

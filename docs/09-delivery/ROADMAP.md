# Roadmap с условиями перехода

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.


Сроки и бюджет не оценены: исходные SQL отсутствуют, команда и инфраструктура неизвестны. План основан на gate, а не процентах готовности.

| Milestone | Задачи | Reviewable результат | Gate |
|---|---|---|---|
| M0 Проверенный фундамент | B00–B03 | Оригиналы, hash map, SQL audit с реальными findings, toolchain и passing local DB evidence | G0/G1 |
| M1 Вертикальный сценарий | B04–B12 | Invitation→login/MFA→student→enrollment→run→lesson→completion, audit, negative security | G2 |
| M2 Учебный MVP | B13–B20 | SIS CRUD, content authoring, расписание/attendance, assignments/grades, import, jobs, Security Center | G3 |
| Pilot readiness | B20 + вопросы | Synthetic staging, load, restore drill, security review, инструкции персоналу | G4 |
| Production | Не запрошен | Отдельный release план после явного поручения | G5 |
| Expansion | Новые stories | Quiz/exams, rubrics, appeals, certificates, XLSX/PDF и advanced reports | Новые ADR/контракты |

Не начинать следующий модуль ради полноты «63 таблиц». При security/integrity blocker остановить зависимые изменения, оставить независимую документацию/исправления. После каждого milestone обновить scope, риски, данные и стоимость эксплуатации.

## Обновление после ревизии

M0 теперь частично выполнен: получены originals и есть native PG evidence. Граница G1 остаётся: full Supabase/JWT + security fixes и decisions. Новая последовательность R00–R07 в BACKLOG уточняет dependencies и устраняет предположения о готовом auth/enrollment API. Полный source теперь получен; документационный выпуск1.0 не означает, что все P уже приняты; приложение и production по-прежнему отдельные этапы.

## v1.0 source milestone

R00 source intake/reconciliation закрыты предоставленным consolidated S12. Следующий milestone не «запросить файл», а R01 decisions + R02 actual local Supabase audit. M1 scope неизменен; M2 использует полную Assessment/Grading chain. Полный каталог 63 не устанавливает дедлайн создания всех таблиц. Acceptance ADR/полный Supabase/security gates остаются до технического допуска dependent implementation.

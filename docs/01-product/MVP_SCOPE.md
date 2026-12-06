# Границы MVP

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.


Предлагаемый scope, требует Q03. Не следует трактовать прежние схемы как обещание включить всё в первый релиз.

| Этап | Включено | Условие выхода |
|---|---|---|
| M0 foundation | Импорт оригиналов, аудит и локальная проверка пяти миграций | B00–B03 |
| M1 вертикальный сценарий | Invite/email password/MFA staff, профиль, одна группа, published course/run, enrollment, урок, completion, аудит | B04–B12; негативные тесты |
| M2 полноценный MVP | CRUD SIS, роли по контексту, builder «текст/ссылка/документ» (rich_text/link/document), расписание, attendance, text/file assignment, ручная оценка/публикация, CSV dry-run, уведомления, Security Center, архив результатов | B13–B20 |
| После MVP | Quiz bank, timed exams, рубрики, пересдачи, сертификаты, PDF, XLSX, расширенные отчёты, SSO | Отдельные stories и ADR |

Для classroom предусмотрены помещение и посещаемость; online — внешняя meeting URL и урок; self_paced — необязательные календарные занятия и асинхронный run; blended сочетает их. Самостоятельное обучение всё равно получает учебный контекст group/run, группа может быть индивидуальной. Self enrollment не включён.

Не входит: платежи, CRM воронки, tenant billing, marketplace, native mobile, собственный видеохостинг/конференции, автоматический запуск ученического кода, AI-прокторинг, социальная сеть. Anubis/Submitty не являются основанием добавлять code runner в MVP.

Минимальные prerequisites разработки: исходники получены и прослеживаемы; B03 прошёл либо foundation исправлен с доказательствами; C требования неизменны; P решения обозначены, блокирующие вопросы решены перед соответствующими функциями.

## Полный source не увеличивает объём MVP

63 таблицы — целевой каталог, не обязательный объём первой итерации. M1 остаётся invitation/login/MFA→enrollment/run→lesson→manual completion. M2 text/file assignment использует Participation→Attempt→immutable Submission→Result; quiz bank/exams, rubric/aggregate grading и certificates могут внедряться позже с их source constraints. Если нужна ещё более простая модель, это отдельное принятое отклонение ADR, а не молчаливое сокращение цепи. Full security appendix отдельно от 63.

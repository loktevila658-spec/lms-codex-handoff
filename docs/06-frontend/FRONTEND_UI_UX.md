# Frontend, UX и карта страниц

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.


P: Next.js App Router, TypeScript strict; серверные компоненты для read/auth границ, client components для форм/интерактивности. Номер Next.js/React и механизм proxy/middleware выбираются по установленной версии на B02. Ни layouts, ни middleware не заменяют service authorization. API response DTO типизированы, hidden permissions UI только удобство. Формы валидируются на клиенте для UX и повторно на сервере.

## Page map

| Route / семейство | Роль | Основные действия | Этап |
|---|---|---|---|
| /login | anonymous | email/password, recovery | M1 |
| /auth/callback, /invite/accept, /password/reset | provider flow | принять invite/reset, безопасный redirect | M1 |
| /mfa/setup, /mfa/challenge | authenticated gated | enrol TOTP / verify | M1 |
| /app | active user | workspace chooser если >1; ближайший урок/занятие | M1 |
| /app/profile, /app/security | self | профиль, MFA, own history, logout/revoke | M1/M2 |
| /admin/users, /admin/users/[id] | admin | invitation, suspend, roles, permissions summary | M1/M2 |
| /sis/students, /sis/students/[id] | registrar | поиск, карточка, зачисления | M1/M2 |
| /sis/teachers, /sis/programs | registrar | справочники и связи | M2 |
| /sis/groups, /sis/groups/[id] | registrar | roster, capacity, runs, enroll/withdraw | M1/M2 |
| /author/courses, /author/courses/[id]/versions/[versionId] | methodologist scope | draft editor, validation, publish/clone | M1/M2 |
| /learn, /learn/runs/[runId] | student | доступные курсы и outline | M1 |
| /learn/runs/[runId]/lessons/[placementId] | student | blocks, navigation, completion | M1 |
| /learn/participations/[participationId], /learn/results | student | submit и published grades | M2 |
| /teach/groups/[id], /teach/sessions/[id] | teacher scope | roster minimum PII, attendance | M2 |
| /teach/review/[submissionId], /teach/gradebook/[runId] | teacher scope | feedback, revision, publication | M2 |
| /calendar | own/scoped | calendar, timezone, external meeting | M2 |
| /admin/security | security permission | event filters, account security actions | M2 |
| /sis/imports, /sis/exports | registrar | dry-run, commit, job state | M2 |
| /archive | own/scoped | завершённые результаты, retention limits | M2 |
| /certificates, /exams | future | только после отдельной спецификации | После MVP |

## Основные экраны

Вход: нейтральное название центра, email, password show/hide, recover; одна основная кнопка, uniform failure. Invite expired — понятное состояние и действие «Обратиться к администратору»; не раскрывать account email постороннему.

Регистратор: список учеников с поиском/пагинацией, карточка с вкладками «Данные», «Зачисления», «История». Форма зачисления показывает group/program/learning mode/места, но окончательное решение принимает сервер. Capacity conflict сохраняет введённые поля и предлагает обновить список.

Ученик: «Продолжить обучение» и outline конкретного run. Урок — title, breadcrumb, content, status и «Завершить урок» для manual type. Следующий placement не определяется случайным lesson_id. Locked lesson объясняет причину и доступное действие, без скрытого содержимого.

Методист: версии отделены от постоянного course. Draft имеет save state и revision conflict UI; preview явным образом отмечен. Publish dialog показывает версию и последствия freeze. Published редактор read-only, действие «Создать новую версию».

Teacher: расписание, roster в назначенном run; посещаемость с устойчивыми status labels; grading показывает только нужную работу. Оценка draft явно отличается от published; изменение опубликованной требует причину.

Security Center: таблица событий со source/freshness, время в выбранной зоне, outcome text+icon, nullable IP. Никаких демонстрационных KPI без данных. Ошибка ingestion отличается от нулевых событий.

## Общие UX состояния

Loading skeleton/aria-busy; empty объясняет отсутствие и следующий шаг; forbidden не раскрывает чужой объект; error содержит безопасный requestId и retry; stale data показывает timestamp. Формы сохраняют ввод при 422/409; не повторяют автоматически неидемпотентную запись. Success объявляется aria-live. Suspend/publish/revoke имеют review dialog; повторных навязчивых подтверждений обычного чтения нет.

Keyboard focus возвращается в исходную кнопку после dialog, ошибки связаны с input, permission-denied route имеет доступный выход. Мобильная navigation сохраняет роли и контекст. Никаких показов SQL/миграций/технических ролей в учебном интерфейсе.

## UI mapping после SQL ревизии

Все страницы остаются проектом. Baseline profile содержит first_name/last_name; displayName вычисляет сервер. Enrollment status использует pending/active/suspended/completed/withdrawn/cancelled, не enrolled. В course version нет retired; доступное действие для published — read-only/clone. UI labels «Текст», «Ссылка», «Файл» сопоставляются rich_text/link/document, не text/file. Payload schema M1 в обновлённом OpenAPI; document disabled до private Storage. Revision fields нельзя показывать/использовать как существующие, пока schema delta не выполнена. Статусы loading/error/missing auth logs должны честно обозначать отсутствие модуля; не генерировать fake Security Center counts.

## Learner/teacher flow полного S12

Learner assignment route привязан к своей Participation и показывает допуск/дедлайн/попытки, официальную неизменяемую сдачу и только опубликованные Results. Draft autosave не отображается как официально отправленная работа. После сдачи read-only snapshot; пересдача доступна только при новом разрешённом Attempt (Q15/Q16). Teacher review route submissionId сохраняется, но grading создаёт Result. Revision опубликованной оценки показывает previous/new Result и обязательную reason, не редактирует файл/текст ученика. Average/weights UI disabled до Q17; нельзя показывать последний Result под видом среднего. Security Center остаётся отдельной не реализованной областью.

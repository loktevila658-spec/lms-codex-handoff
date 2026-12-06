# Бизнес-правила и переходы состояний

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.


Все правила BR ниже — P на основе доступного диалога, до согласования Q03–05. Таблица определяет целевое поведение, не наличие SQL.

| ID | Правило | Где обеспечить / проверить |
|---|---|---|
| BR01 | Один центр; филиалы внутри центра | Ограничение БД; B03 |
| BR02 | student может существовать без profile; account не равен enrollment | FK nullable/unique; US05 |
| BR03 | Один enrollment на student+group; повторное обучение — другая группа | UNIQUE и идемпотентная команда; US06 |
| BR04 | Вместимость проверяется при зачислении под блокировкой group; pending/active/suspended занимают место в baseline | Транзакция, конкурирующий тест на последнее место |
| BR05 | Отмена/отчисление сохраняет историю, закрывает учебный доступ | Состояние и authorization; US04/06 |
| BR06 | published version и её дерево/блоки/файловые ссылки неизменяемы | Триггеры всех дочерних сущностей; US07 |
| BR07 | run фиксирует конкретную published version; upgrade существующего run запрещён | FK и immutable binding после старта |
| BR08 | enrollment_course и run принадлежат одной group | Composite FK либо доказанный эквивалент; тест direct SQL |
| BR09 | module_lesson относится к версии этого run | Цепь FK+проверка контекста при каждом действии |
| BR10 | Completion = enrollment_course+placement; повтор запроса не удваивает прогресс | UNIQUE; US09 |
| BR11 | Процент уроков не равен успешной аттестации | progress — производная; completion — набор правил |
| BR12 | Staff права ограничены scope и expires_at; заблокированный actor не имеет прикладных прав | permission function и API; US04 |
| BR13 | Запрет повышения собственной роли и просмотра answer_keys учеником | Серверная авторизация; security suite |
| BR14 | Attendance только для участника того же run; ends_at>starts_at; нет пересечения room/teacher активных занятий | DB constraints/locking; US10 |
| BR15 | Ученик видит только опубликованные оценки; правка требует reason и истории | Grade transaction+audit; US11 |
| BR16 | Время попытки/дедлайн проверяются сервером, late policy фиксируется при назначении | После MVP; не доверять часам браузера |
| BR17 | Приглашение не выдаёт доступа к учебным данным без enrollment/roles | Invite + независимое назначение; US01/08 |
| BR18 | Аудит записи атомарен с бизнес-изменением; доставка email асинхронна | DB audit+outbox; US14 |
| BR19 | Published file нельзя подменить новым содержимым по тому же ключу | Immutable object key; storage suite |
| BR20 | Закрытый run или истёкшее access_until не выдаёт новые уроки | Сервер и RPC; граница времени [from, until) |

## Состояния

Account: invited → active → suspended; восстановление suspended→active только администратором с аудитом. Auth identity и прикладной profile.status проверяются независимо. Удаление Auth user не должно каскадно уничтожать SIS и оценки.
Enrollment: в target M1 команда enroll допускает active student и active group и создаёт active enrollment + active enrollment_course для active runs. Source RPC создаёт только active enrollment и принимает также recruiting (F04/F15). P lifecycle использует существующие SQL codes: pending→active, active→suspended/completed/withdrawn, pending→cancelled; reactivation suspended→active требует capacity lock. Restore/withdraw — отдельные commands с reason/revision, не универсальный PATCH.

Course version: draft → published. В baseline retired отсутствует, published полностью immutable. Retirement — отдельный будущий ADR/миграция, не доступное UI-действие. Исправление содержания — новая версия.
Run: planned → active → completed; planned/active → cancelled. completed доступ к результатам определяется Q04. Переход имеет ожидаемую revision, actor и audit.
Lesson progress: not_started → in_progress → completed; MVP завершение вручную учеником для разрешённого типа manual. Нельзя выдавать «просмотр видео» за доказанное освоение.
Assignment: draft → published; submission draft → submitted → reviewed; grade draft → published. Исправление опубликованной оценки создаёт ревизию, сохраняет предыдущую.

Все переходы требуют полномочий, проверки текущего состояния и optimistic concurrency (revision). Конфликт возвращает 409. Пропущенные переходы не разрешены по умолчанию.

## Уточнение после ревизии Foundation

Все BR — target, а не утверждение о реализованном SQL. Фактический status enrollment: pending,active,suspended,completed,withdrawn,cancelled; enrollment_course: pending,active,suspended,completed,withdrawn. В source RPC recruiting тоже получает active, а ec не создаётся. Поэтому прежнее «M1 создаёт всё атомарно» — требование к исправлению F04/F15, не существующий результат. Source account status включает archived: он также deny. Positions допускают 0; published→retired не поддерживается. BR14 Scheduling и BR15 Grades — будущие домены. See BASELINE_TARGET_CONTRACT и FINDINGS.

## Уточнение полного S12 (target, не SQL)

Official submission проходит через Participation и Attempt, неизменяема после фиксации вместе с file bindings/checksum. Result/feedback/rubric_scores отдельны; публикация делает допустимый Result видимым и пересчитывает GradebookEntry. Изменение опубликованной оценки — новый Result и GradeRevision(previous_result,new_result,reason), а не правка Submission. Active attempt uniqueness/limit/deadline — transactional locks+approved partial predicate (Q15). Semantics нескольких official submission versions (Q16) и aggregate gradebook (Q17) не угадываются.

BR18 outbox canonical automation.event_outbox, worker leases/status/retry находятся automation.jobs. Source63 не включают поздние invitation/security extensions. Получение S12 не расширяет MVP автоматически и не означает принятия всех описанных статусов/конфигураций.

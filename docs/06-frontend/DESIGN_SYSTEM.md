# Предлагаемая design system

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.


P, бренд не согласован (Q09). Визуальный характер: спокойный образовательный инструмент, плотные рабочие таблицы и читаемые уроки. Отдельный marketing landing не входит. Не копировать скриншоты/стили upstream проектов.

| Токен | Значение P |
|---|---|
| font | system-ui, sans-serif; русская кириллица; не зависеть от внешнего font CDN |
| text | #172027; muted #52616D; inverse #FFFFFF |
| surface/background | #FFFFFF / #F5F7F9 |
| primary | #175CD3; hover #124AA8; on-primary #FFFFFF |
| border | #C3CDD7; focus #175CD3 с видимым offset |
| success/warning/error | #14633D / #7A4B00 / #B42318; рядом текст/иконка |
| spacing | 4,8,12,16,24,32,48 px |
| radius | 6px inputs/buttons, 10px panels; не всё в cards |
| type | body 16/24, small 14/20, h1 28/36, h2 22/30; lesson text до 72ch |
| control size | ≥44px primary touch targets; compact rows допускают доступные target wrappers |
| layout | desktop sidebar 240px; content max 1440px; lesson text 760px |

Компоненты: AppShell, WorkspaceSwitcher, Breadcrumbs, PageHeader, Button (primary/secondary/destructive), Field/Select/DateTime with timezone, DataTable with pagination, Tabs, Badge, Alert, Dialog, Toast, EmptyState, FileUpload, LessonBlock, Progress, AuditTimeline. Каждый имеет keyboard/focus/disabled/loading/error/read-only состояния. Disabled не должен быть единственным объяснением отсутствия разрешения.

Responsive: 360–767 single column/drawer, 768–1023 condensed nav, ≥1024 sidebar. Таблицы roster/gradebook с локальным horizontal scroll, pinned identity column если нужно; не уменьшать текст до нечитаемого. На mobile самое важное действие рядом с контекстом.

Цель WCAG 2.2 AA: contrast normal text ≥4.5:1, large ≥3:1, UI controls ≥3:1; проверить реальные пары и состояния, не считать палитру сертифицированной. Visible focus, logical headings, skip link, labels/autocomplete, aria live status, no color-only meaning. Test 200% zoom, keyboard-only, reduced motion; анимации только короткие feedback и без блокировки работы. Video transcripts/captions — требование к учебному контенту, внешняя ссылка сама по себе его не выполняет.

Dark mode, bespoke fonts и сложная motion system после MVP. Сначала согласовать один lesson и один SIS экран на 360/768/1440, затем распространять компоненты. Не создавать приложение на основании этого документа в текущем этапе.

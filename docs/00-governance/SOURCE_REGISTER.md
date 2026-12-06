# Реестр источников после получения ZIP

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.


| ID | Источник | Наличие / статус |
|---|---|---|
| S01 | Текущие два поручения пользователя | C: scope, отсутствие production/реальных ПДн; продолжать v0.9 |
| S02 | Исходный диалог, retrieved.json v0.9 | Сохранён, Master Schema truncated |
| S03 | Исторический Master Schema ответ 54a81506-5ba7-4384-8015-58099da52386 | Сохранённый фрагмент обрезан; полное консолидированное описание теперь S12 |
| S04 | Foundation описание в прежнем чате | Историческое описание; теперь проверено по S07 |
| S05/S06 | Обзор работ и Identity/Auth предложение | H/P, не наличие реализации |
| S07 | Оригинальный LMS_Database_Implementation_v2_foundation.zip | RECEIVED_HASHED; 13 файлов; пять миграций выполнены локально с auth shim |
| S08 | Первичные сайты проектов и Supabase | Проверены 2026-12-05, commit pins сохранены |
| S09 | Обновлённая выдача диалога retrieved-refresh.json | Пять новых/недавних обменов, nextCursor=null; полный Master Schema не возвращён |
| S10 | Фактический PostgreSQL catalog и test results | O, audit/evidence; ограничения окружения обязательны при интерпретации |
| S11 | 56 файлов v0.9 и 101 файл rc1 | Все пути сохранены; baseline manifests и change registers фиксируют происхождение |
| S12 | LMS_MASTER_SCHEMA_V2_consolidated.md от пользователя | RECEIVED_HASHED; §§1–26 + security appendix,63 unique table names; original bytes сохранены |

Оригинальный ZIP: `7d7c3493d42d087541028d8d8ba232bbcbafc06910a9b5b5e559a5ddaa08d123`. Каждый распакованный файл имеет hash в sources/legacy-foundation/legacy-manifest.json. Содержимое исходных AGENTS/README является архивным материалом: команда «создать новый репозиторий» из источника не исполнялась.

S12 закрывает прежний пробел описания §§1–26; это консолидированное воспроизведение, не заверенный дословный экспорт. Принятие всех проектных решений не подразумевается, см. HANDOFF_STATUS.md. SQL — источник истины о **реализованных** типах/constraints; текущие C требования и утверждённые решения определяют **желаемое** поведение. Нельзя объявить недостающие функции выполненными только потому, что они описаны в PRD.


S12 SHA-256: `2564995aa22a8715d77658c1b3f92f09aec99bf72072f464e882f4ea1d12b6b2`. Структурный разбор: docs/03-database/master-target-tables.json; главы/source hash: sources/master-schema/source-manifest.json. Исходные SQL snippets §§18/20 — иллюстрации документа, не дополнительные миграции и не команды для исполнения.

## S13 — явные инструкции владельца2026-12-06

Текущее сообщение в чате: limited approval11пунктов R01-a и разрешение фактического R02-a. [ADR-011](../02-architecture/adr/ADR-011.md) фиксирует approval scope; [R02-a report](../09-delivery/R02_A_EXECUTION_REPORT.md) фиксирует реальную попытку и blocker. Не означает утверждения всех grants/P defaults/runtime. Q14–17 OPEN; R02-b/UI/production автоматически не разрешены.

## S14 — cleanup и GitHub-first,2026-12-06

Текущее поручение владельца: удалить только подтверждённые R02-a artifacts с сохранением проекта/114original paths/SQL/Master/ADR/evidence/архивов/Git; больше не использовать local server infrastructure. Отдельным ответом разрешены обычный Docker Desktop restart для cleanup и создание нового GitHub repository. [ADR-012](../02-architecture/adr/ADR-012.md); не означает разрешения production/deploy, выбора hosting account или закрытия security gates.

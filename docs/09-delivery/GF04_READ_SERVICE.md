# GF04 — provider-neutral baseline read service

Дата:2026-12-08. Статус: IMPLEMENTED / UNIT_TESTS_PASS. CI — отдельно по фактическому commit/run. Основан на [GF03](GF03_READ_DTOS.md), stacked branch base=feat/gf03-read-dtos; предыдущие draft PR не merged.

## Реализация

[read-service.ts](../../src/foundation/read-service.ts) соединяет GF02 arguments и GF03 projections через ReadRpcPort.call. Port разрешает только my_profile, list_enrollments, my_course_runs; normalized rows возвращаются как unknown и проверяются до выдачи DTO. Это интерфейс будущего trusted request-scoped adapter, не реализация SDK/HTTP/Auth. Владение identity, authorization и нормализация provider response должны быть отдельно реализованы и проверены на hosted test environment. Read-only TypeScript API не является runtime permission boundary и не доказывает безопасность предоставленного adapter.

| Method | Source call | Success |
|---|---|---|
| getMyProfile() | my_profile, {} | MyProfileReadDto либо null |
| listEnrollments(unknown) | list_enrollments, {p_group:Uuid\|null} | readonly EnrollmentListItemDto[] |
| getMyCourseRuns() | my_course_runs, {} | readonly MyCourseRunListItemDto[] |

listEnrollments делает detached frozen snapshot собственного enumerable data p_group до GF02 validation. Getters/extra actor/idempotency/revision/missing argument отклоняются до вызова port. NULL остаётся SQL-representable согласно actual GF02; это не подтверждение разрешённого business access. Reflection traps могут выполняться; arbitrary JS этим модулем не изолируется.

## Outcomes и ограничения

- INVALID_READ_RPC_ARGUMENTS: неправильный аргумент, source не вызывается.
- READ_SOURCE_FAILED: source бросил исключение или Promise rejected, без внутренних деталей. Promise resolution может читать then; top-level revoked Proxy отвергает Promise ещё до projection и попадает сюда.
- INVALID_READ_RPC_RESULT: source успешно вернул неподходящую normalized форму (включая SDK envelope, extra sensitive columns, вложенный revoked Proxy).
- ok:true: проверенный GF03 DTO; пустой profile→null, списки→[]. Это не auth/HTTP status.

Один вызов port на допустимое чтение; retry/cache/fallback отсутствуют. DTO/results/service frozen; входные данные не изменяются. Port method вызывается с его receiver. Нет write calls, idempotency semantics, sessions, shared identity cache, credentials, реальных пользователей или учебного контента.

## Проверки

[11 новых unit tests](../../tests/foundation/read-service.test.ts) используют только явно обозначенный in-memory fake. Всего37unit PASS на Node24.15.0. [Compile-only assertions](../../tests/types/read-service.ts) проверяют невозможность write RPC через typed read port, несовпадающие/недостающие аргументы и readonly service/DTO; tsconfig теперь включает tests/types. Они исполняются tsc в GitHub Actions, не выдаются за local typecheck. Runtime tests по-прежнему запускаются node:test и не включены в tsc.

[Evidence](../../audit/gf04/2026-12-08/summary.json), [TAP](../../audit/gf04/2026-12-08/unit-tests.tap), [реестр](../00-governance/GF04_CHANGE_REGISTER.json). Original SQL/114 baseline paths, sources, manifests, ADR и прошлые evidence сохраняются; SQL читается существующими tests как текст.

NOT_RUN: настоящий provider/HTTP/DB/Auth/JWT/MFA/session/RLS/security/G1, SQL/migrations/candidates, UI/deploy/production; local server infrastructure не запускалась. Q14–Q17 OPEN. Это независимый foundation cycle, не завершение B04–B12.

## Следующий этап

Нужен выбор и отдельное разрешение isolated hosted test environment по [hosting handoff](../07-operations/HOSTING_HANDOFF.md), затем фактические provider/security gates. В GitHub repository сейчас нет Actions secret/variable names; это само по себе не доказывает отсутствие внешнего backend. GF04 его не подключает и не создаёт. До проверок нельзя заявлять работающий вход/курс/доступ или начинать обход этих gates через фиктивный backend. Подготовка владельцем курса не задаёт автоматически формат импорта: его согласовать отдельно до добавления контента.

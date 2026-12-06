# GF01 — canonical Foundation contracts

Дата:2026-12-06. Код реализует только явно принятый compatibility scope ADR-011 в существующем проекте. Development policy: [ADR-012](../02-architecture/adr/ADR-012.md).

[src/foundation/canonical-codes.ts](../../src/foundation/canonical-codes.ts) содержит замороженные canonical registries и точные guards без coercion/aliases:5role/scope pairs,8permission keys,12block types и10status sets. Student не становится RBAC role; retired и historical text/file/enrolled aliases не принимаются. Статусы сохраняют принадлежность сущности: cancelled enrollment допустим, cancelled enrollment_course нет. Неизвестные/prototype keys и объектные значения отвергаются без вызова toString. Результат roleMatchesScope — только проверка пары code/scope, не авторизация пользователя.

[Тесты](../../tests/foundation/canonical-codes.test.ts) читают неизменённые original002–004 как текст и сравнивают весь role seed, permission seed и CHECK sets. SQL не исполняется. Дополнительно проверяются ошибочный scope, proposed permission aliases, retired/enrolled/text/file, неизвестные/prototype values и невозможность изменить frozen registries. Никаких grants, state transitions, JWT, БД или provider mocks, которые выдавались бы за реальный Auth, не добавлено.

Node24.15.0 исполняет erasable TypeScript для unit tests. Это runtime syntax stripping, не TypeScript typecheck. CI [verify.yml](../../.github/workflows/verify.yml) запускает locked TypeScript5.9.3 `tsc --noEmit` только для src; тестовые файлы проверяются исполнением node:test. Actions закреплены commit SHA, job permissions contents:read; services/DB/containers/deploy отсутствуют. Package lock сохраняет integrity compiler package, production dependencies нет.

Локально выполнены шесть unit checks; окончательный статус GitHub CI и commit фиксируются отдельным итогом цикла. Это не PASS G1/security: F02/F03/F11 и другие findings остаются OPEN, Q14–Q17 OPEN. Следующая небольшая независимая работа может добавить typed contracts пяти actual RPC и negative validation без DB вызовов; provider integration на hosting — отдельный этап. UI/миграции/production не запускались.

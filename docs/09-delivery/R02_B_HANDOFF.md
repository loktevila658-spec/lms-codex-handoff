# R02-b — подготовленный handoff, NOT_READY

Дата2026-12-06. **BLOCKED_BY_R02_A / EXECUTION_NOT_STARTED**. [R02-a report](R02_A_EXECUTION_REPORT.md): provider stack не запускался из-за disk/metadata blocker. Сначала восстановить место/Docker и завершить R02-a; текущие config и три cached verified images не являются завершённым provider gate. Нужен отдельный запрос владельца на R02-b. Q14–Q17 OPEN и не были причиной остановки provider.

После успешно повторённого R02-a: fresh disposable local Supabase3.5.0/PG17.12.0.006 с exact runtime/image locks, loopback/internal network, источники неизменны. Повторно сверить порты/resources и hash/config; isolated CLI home/env. Preflight/review provider application migration executor/owners до SQL apply; full dedicated owner/grants решение R03-a отдельно. Не связывать remote project.

Future R02-b scope: original001→005 install по source paths с exact invocation/hash mapping и structural smoke; не копировать originals в active migrations. Source base: sources/legacy-foundation/original/lms-db-v2/supabase/migrations/.

| Original | SHA256 |
|---|---|
| 20261205000100_foundation.sql | `75bdbbb4653d185beee95cbe54952761276c3df61422497155111855ff95fbd9` |
| 20261205000200_identity.sql | `19eeac4282ede13a51731f372d42ced90d86ac3952f61783f484f5aca7315125` |
| 20261205000300_academic_content.sql | `7725ccd9361bdc5b060b8f7e439aafab0adf28bd110426326a27404daf7d6c47` |
| 20261205000400_delivery.sql | `6f14fd48f4639880b46e830198a301930ebb65f956f2ababb8201604b116dd10` |
| 20261205000500_security_api.sql | `fa9c5dc649e5e16d3c99e47b9dab13154fe0bf6fb06fc4b789563636ee6f4a85` |

Приёмка будущей R02-b: успешный clean install001–005, actual26-table catalog/functions/constraints/grants/owners/RLS; exact Data API exposure после создания api; сравнение с native rc1 без переноса PASS; настоящий provider auth.uid сохранён; candidates006/007 и shim excluded. Никакого SQL §§18/20. Synthetic identities/real JWT matrix относятся R02-c; MFA/session/revocation — соответствующим последующим tasks. Новое evidence отдельно от audit/evidence; безопасный scoped stop. UI/production/deploy не входят.

Текущий API schema contract api.schemas=[api] ещё не проверен runtime; отсутствие api до originals явно проверить в повторе R02-a/R02-b и записать expected state, не создавать SQL вне scope ради прохождения health. Настоящая readiness отсутствует; не обходить это использованием native PostgreSQL/shim.

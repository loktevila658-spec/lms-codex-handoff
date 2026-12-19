# AUTH01: исправление разбора ошибок Auth —2026-12-20

Статус: OFFLINE_REPRODUCED / FIX_PREPARED / NEW_LIVE_NOT_RUN. Владелец поручил разобрать частичный [результат](AUTH01_LIVE_RESULT.md). Старые evidence не изменены.

Причина ошибки теста: запросы runner не задают X-Supabase-Api-Version. В Auth v2.199.0 [apiversions.go:7–28](https://github.com/supabase/auth/blob/v2.199.0/internal/api/apiversions.go#L7) выбирает initial version при отсутствии заголовка; [errors.go:151–203](https://github.com/supabase/auth/blob/v2.199.0/internal/api/errors.go#L151) сериализует legacy HTTPError. Его [поля:47–54](https://github.com/supabase/auth/blob/v2.199.0/internal/api/apierrors/apierrors.go#L47): code — HTTP number, error_code — semantic string; versioned envelope использует строковый code. Старый runner проверял только строковый code и узкий OAuth fallback, поэтому корректный legacy отказ не проходил. Mock ранее моделировал только versioned форму.

Это подтверждённый воспроизводимый дефект нашего runner. Точный body первой неудачной попытки не сохранён, поэтому восстановить её причину с абсолютной уверенностью нельзя. Отдельный live run должен подтвердить фактическую форму provider ответа; старый FAIL не переписывается в PASS.

Исправление: нормализация LEGACY/VERSIONED и прежнего узкого OAUTH fallback; числовой legacy code обязан совпадать с HTTP status, конфликтующие envelopes отклоняются. Wrong-password PASS по-прежнему требует400/invalid_credentials/no access token; bearer denial —401или403 и ожидаемый error code. Никакой смены API version/Auth settings/passwords/grants. Сеть/429/CAPTCHA/5xx/неожиданный ответ не превращаются в PASS, retries отсутствуют.

Диагностика хранит только HTTP status, фиксированный stage/format и allowlisted errorCode; неизвестная строка заменяется UNRECOGNIZED. Raw messages/body/tokens/credentials не логируются.

56pure tests PASS: legacy regression для всех3отказов, прежний versioned flow, mixed/mismatched envelopes, narrow OAuth, unknown-code redaction, malformed JSON,429stop без retries, cleanup обеих новых сессий. [Evidence с source hashes](../../audit/auth01/2026-12-20/error-envelope-fix/summary.json). CI и actual run фиксируются отдельно. Никаких LMS SQL/RPC/UI/local servers/merges; G1/F/Q14–Q17 OPEN.

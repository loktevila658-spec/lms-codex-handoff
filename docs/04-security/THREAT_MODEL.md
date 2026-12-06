# Threat model и остаточные риски

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.


Область: browser, Next.js, Auth, PostgREST/RPC, PostgreSQL, private Storage, worker, SMTP, CI и backups. Активы: identity/session, SIS, работы/оценки, content versions, audit, credentials. Злоумышленники: anon, ученик с валидной сессией, staff вне scope, скомпрометированный аккаунт/worker, malicious uploaded file. Внутреннему admin не выдаётся безусловное доверие.

| ID | Угроза / путь | Контроль P | Проверка | Остаточный риск |
|---|---|---|---|---|
| T01 | IDOR через foreign enrollment/run/file ID | Object authorization + FK context | Student A/B URL и RPC suite | Ошибка нового endpoint |
| T02 | Privilege escalation metadata/JWT/stale role | Trusted DB assignments, expiry, live active check | Поддельные input claims/role revoke | Компрометация privileged account |
| T03 | Stolen session token | MFA staff, app revocation, short provider access TTL, CSP | Old token после suspend/revoke | JWT вне LMS до TTL, если provider endpoint не gated |
| T04 | SECURITY DEFINER bypass/search_path hijack | Narrow owner, explicit grants, qualified names | Catalog + malicious temp/schema test | DB owner компрометация |
| T05 | XSS в lesson/submission/filename | Structured allowlisted blocks, sanitize HTML, CSP, no unsafe embeds | Stored XSS payload tests | Browser/third party dependency |
| T06 | CSRF/session fixation/open redirect | SameSite secure cookies, Origin+CSRF mutation checks, allowlisted redirects | Cross-origin POST/callback suite | Ошибка proxy/config |
| T07 | Upload malware/path traversal | Random immutable keys, size/mime limits, quarantine/scan | Polyglot/HTML/SVG/double extension tests | Scanner false negative |
| T08 | Credential stuffing/account enumeration | Provider+edge throttling, uniform errors, MFA, alerts | Synthetic burst tests | Distributed attack; CAPTCHA по измерению |
| T09 | Capacity/attempt/completion race | Locks, uniqueness, idempotency, revision | Two-session concurrent tests | Deadlock/timeout retry |
| T10 | Audit tampering/PII leak | Append-only ordinary roles, redaction, restricted export | Mutation deny, secret scan | DB admin может менять БД; внешний immutable sink позже |
| T11 | Job replay/forged webhook | Authenticated ingest, event id dedup, lease, request validation | Duplicate/out-of-order/retry suite | Provider data delay/loss |
| T12 | Backup loss/exfiltration | Separate encrypted DB+object backups, least access, restore drill | Isolated recovery and access audit | Misconfigured retention/key loss |
| T13 | Supply-chain/AI unsafe change | Locked dependencies, review migrations, secret scan, no blind upstream code | CI security/dependency/license review | Newly discovered vulnerability |
| T14 | Export formula injection / oversharing | Permission-filtered server export, spreadsheet neutralization | =,+,-,@ payload suite | Ошибки downstream viewers |
| T15 | RCE от ученического кода | Code runner исключён из MVP | Нет runtime execution endpoints | После MVP отдельная isolated architecture |

Release blocker: T01–T09 с воспроизводимым обходом доступа/целостности. Остальные severity уточняет security reviewer по фактическому воздействию. Rate limits не обещают полный DDoS protection. Security Center не SIEM и не гарантия обнаружения всех атак. Юрисдикция и политика несовершеннолетних Q02 обязательны до реальных данных.

## Дополнение source S12 — NOT_RUN threats до M2

Проверять обход scope через participation→attempt→submission/result, конкурентные активные попытки/лимиты, mutation официального submission/file snapshot, раскрытие answer_keys через вложенный JSON/config/explanation, cross-participation grade revision и повтор background event с изменением gradebook/certificate. Source constraints задают target защиту; отсутствие этих таблиц в Foundation не считается успешным security тестом. Certification public verification получает минимальный отдельный DTO, не доступ к raw student/recipient_snapshot.

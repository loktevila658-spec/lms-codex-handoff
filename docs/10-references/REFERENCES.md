# Источники и лицензии

Версия комплекта: 1.0 · 2026-12-05 · Полный документационный handoff; actual SQL, P решения и технические gates разделены.

Первичные источники просмотрены 2026-12-05; branch/commit дополнительно получены через GitHub API. Дата проверки не гарантирует неизменность ветки. Commit pins в sources/reference-versions.json фиксируют snapshot для будущего воспроизведения. Это продуктовые референсы, не база скопированной реализации. Полного code/security audit upstream не проводилось.

| Проект | Лицензия корня | Источник |
|---|---|---|
| ILIAS | GPL v3 (GitHub: GPL-3.0) | [Repository](https://github.com/ILIAS-eLearning/ILIAS), [LICENSE snapshot](https://github.com/ILIAS-eLearning/ILIAS/blob/c346da9176fc2bcee633dc20911a5926a4b4d330/LICENSE) |
| SENSEI | GPLv2 or later по readme.txt; GitHub: GPL-2.0 | [Repository](https://github.com/Automattic/sensei), [LICENSE snapshot](https://github.com/Automattic/sensei/blob/fd6e7911d1ca07d7b807fe2f0d0c8f322a396e21/LICENSE) |
| ARTEMIS | MIT | [Repository](https://github.com/ls1intum/Artemis), [LICENSE snapshot](https://github.com/ls1intum/Artemis/blob/84a4241346be1f4de2a43c2305b015f0d86ed087/LICENSE) |
| SUBMITTY | BSD-3-Clause; сторонние компоненты имеют отдельные лицензии | [Repository](https://github.com/Submitty/Submitty), [LICENSE snapshot](https://github.com/Submitty/Submitty/blob/a3a983ddfcc3f301d3e2791e39ab07596de8ed4d/LICENSE.md) |
| ANUBIS | MIT; внешние библиотеки отдельно | [Repository](https://github.com/AnubisLMS/Anubis), [LICENSE snapshot](https://github.com/AnubisLMS/Anubis/blob/7924fe7179d6496d5072c8194cfb395c47cb6125/LICENSE) |

## Правила заимствования

В этом релизе upstream implementation не включён. Для будущего reuse вести THIRD_PARTY_NOTICES с repo/commit/file/license/copyright/modifications. Для GPL-составляющих требуется отдельная проверка условий производной работы и распространения; не объявлять их автоматически совместимыми с закрытым кодом. MIT/BSD также сохраняют notices и не отменяют лицензии зависимостей, assets/логотипов и trademark restrictions. Лицензия нашего будущего приложения ещё не выбрана; ссылки не навязывают лицензию всему проекту.

## Инфраструктурные первичные источники

| Факт / предел | Источник |
|---|---|
| RLS, policies и service role caveats | [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) |
| Invoker/definer, search_path, execute privileges | [Supabase functions](https://supabase.com/docs/guides/database/functions) |
| SSR identity and cookie handling | [Supabase SSR Next.js](https://supabase.com/docs/guides/auth/server-side/creating-a-client?queryGroups=framework&framework=nextjs) |
| JWT/refresh, ограничения сессий | [Supabase sessions](https://supabase.com/docs/guides/auth/sessions) |
| MFA и AAL | [Supabase MFA](https://supabase.com/docs/guides/auth/auth-mfa) |
| Provider auth audit и неполные IP | [Supabase Auth Audit Logs](https://supabase.com/docs/guides/auth/audit-logs) |
| Backup DB не включает object bytes | [Supabase backups](https://supabase.com/docs/guides/platform/backups) |

Эти docs — живые страницы без зафиксированного product version; дата проверки 2026-12-05. Перед B02/B05 повторно сверить установленный SDK/CLI и тариф. Описанные role-specific session gates, Security Center и outbox — собственные P решения, не готовые функции из Supabase docs. Пример API/storage policy не выдаётся за tested code.

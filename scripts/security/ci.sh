#!/usr/bin/env bash
set -euo pipefail
test "${GITHUB_ACTIONS:-}" = true
test "$(uname -s)" = Linux
task_dir=$(mktemp -d)
trap '"$task_dir/supabase" stop --workdir "$task_dir/project" --no-backup >/dev/null 2>&1 || true' EXIT
curl -fsSL --retry 2 https://github.com/supabase/cli/releases/download/v3.5.0/supabase_3.5.0_linux_amd64.tar.gz -o "$task_dir/cli.tar.gz"
printf '%s  %s\n' bde26c74b368a8f564e931fd2094c1549405ed62e047e42238eb8e38a9fa869c "$task_dir/cli.tar.gz" | sha256sum --check
tar -xzf "$task_dir/cli.tar.gz" -C "$task_dir" supabase
mkdir "$task_dir/project"
"$task_dir/supabase" init --workdir "$task_dir/project" >/dev/null
python3 - "$task_dir/project/supabase/config.toml" <<'PY'
from pathlib import Path
import sys
p=Path(sys.argv[1]);s=p.read_text().replace('project_id = "project"','project_id = "lms-security-ci"').replace('schemas = ["public", "graphql_public"]','schemas = ["api"]').replace('enroll_enabled = false','enroll_enabled = true').replace('verify_enabled = false','verify_enabled = true')
p.write_text(s)
PY
"$task_dir/supabase" start --workdir "$task_dir/project" --exclude studio,imgproxy,storage-api,realtime,edge-runtime,logflare,vector,supavisor > "$task_dir/start.log" 2>&1 || { tail -n 25 "$task_dir/start.log" | sed -E 's/(eyJ|sb_secret_|sb_publishable_)[A-Za-z0-9._-]+/[REDACTED]/g'; exit 1; }
"$task_dir/supabase" status --workdir "$task_dir/project" --output json > "$task_dir/status.json"
export SECURITY_CI_STATUS="$task_dir/status.json"
export SECURITY_CI_CONTAINER=supabase_db_lms-security-ci
for original in sources/legacy-foundation/original/lms-db-v2/supabase/migrations/*.sql; do
 docker exec -i "$SECURITY_CI_CONTAINER" psql -U postgres -d postgres -v ON_ERROR_STOP=1 < "$original" > /dev/null
done
docker exec -i "$SECURITY_CI_CONTAINER" psql -U postgres -d postgres -v ON_ERROR_STOP=1 < database/changes/202612200001_identity_security.sql > /dev/null
docker exec "$SECURITY_CI_CONTAINER" psql -U postgres -d postgres -c "notify pgrst, 'reload schema'" >/dev/null
node scripts/security/integration.mjs
docker inspect "$SECURITY_CI_CONTAINER" --format '{{.Config.Image}} {{.Image}}'

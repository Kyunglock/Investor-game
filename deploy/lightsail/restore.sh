#!/usr/bin/env bash
# 덤프로 DB를 통째로 바꾼다. 서버를 멈추고, DB를 비우고, 덤프를 넣고, 서버를 다시 켠다.
# 맥에서 옮겨 올 때(README 6·7단계) 쓴다. 지금 DB는 먼저 백업해 둔다.
#   sudo /opt/investor-game/bin/restore.sh <덤프 파일(pg_dump -Fc)>
# 화면에 찍는 말은 영어다: 브라우저 SSH 터미널에 한글 글꼴이 없어 네모로 보인다 (decisions.md 746번).
set -euo pipefail
BASE=/opt/investor-game
DUMP=${1:?덤프 파일을 준다}
DC=(docker compose -f "$BASE/db/compose.yaml" --project-directory "$BASE/db")

# pgvector를 걷어내기 전(decisions.md 743번)의 덤프는 이 서버의 일반 Postgres에 들어가지 않는다.
if "${DC[@]}" exec -T postgres pg_restore -l < "$DUMP" | grep -qiE 'EXTENSION .*vector'; then
  echo "this dump has the pgvector extension. deploy the version without pgvector (#1139) to the Mac first, then dump again." >&2
  exit 1
fi

"$BASE/bin/backup.sh" "before-restore-$(date +%Y%m%d-%H%M%S)" || echo "(no DB to back up yet)"
systemctl stop investor-game || true
"${DC[@]}" exec -T postgres psql -U investor -d postgres -v ON_ERROR_STOP=1 \
  -c "DROP DATABASE IF EXISTS investor WITH (FORCE)" -c "CREATE DATABASE investor OWNER investor"
"${DC[@]}" exec -T postgres pg_restore -U investor -d investor --no-owner --no-acl --exit-on-error < "$DUMP"
echo "restored. tables: $("${DC[@]}" exec -T postgres psql -U investor -d investor -tAc "select count(*) from pg_tables where schemaname='public'")"
if [ -e "$BASE/current/backend.jar" ]; then systemctl start investor-game; echo "server restarted."; fi

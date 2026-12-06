#!/usr/bin/env bash
# 덤프로 DB를 통째로 바꾼다. 서버를 멈추고, DB를 비우고, 덤프를 넣고, 서버를 다시 켠다.
# 맥에서 옮겨 올 때(README 6·7단계) 쓴다. 지금 DB는 먼저 백업해 둔다.
#   sudo /opt/investor-game/bin/restore.sh <덤프 파일(pg_dump -Fc)>
set -euo pipefail
BASE=/opt/investor-game
DUMP=${1:?덤프 파일을 준다}
DC=(docker compose -f "$BASE/db/compose.yaml" --project-directory "$BASE/db")

# pgvector를 걷어내기 전(decisions.md 743번)의 덤프는 이 서버의 일반 Postgres에 들어가지 않는다.
if "${DC[@]}" exec -T postgres pg_restore -l < "$DUMP" | grep -qiE 'EXTENSION .*vector'; then
  echo "이 덤프에 pgvector 확장이 있다. pgvector를 지운 버전(#1139)을 맥에 먼저 배포한 뒤 다시 덤프한다." >&2
  exit 1
fi

"$BASE/bin/backup.sh" "before-restore-$(date +%Y%m%d-%H%M%S)" || echo "(백업할 DB가 아직 없다)"
systemctl stop investor-game || true
"${DC[@]}" exec -T postgres psql -U investor -d postgres -v ON_ERROR_STOP=1 \
  -c "DROP DATABASE IF EXISTS investor WITH (FORCE)" -c "CREATE DATABASE investor OWNER investor"
"${DC[@]}" exec -T postgres pg_restore -U investor -d investor --no-owner --no-acl --exit-on-error < "$DUMP"
echo "넣었다. 표 수: $("${DC[@]}" exec -T postgres psql -U investor -d investor -tAc "select count(*) from pg_tables where schemaname='public'")"
if [ -e "$BASE/current/backend.jar" ]; then systemctl start investor-game; echo "서버를 다시 켰다."; fi

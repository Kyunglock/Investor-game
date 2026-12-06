#!/usr/bin/env bash
# DB를 덤프해 /opt/investor-game/backups에 남긴다. 14일이 지난 덤프는 지운다.
#   sudo /opt/investor-game/bin/backup.sh [이름]
# 화면에 찍는 말은 영어다: 브라우저 SSH 터미널에 한글 글꼴이 없어 네모로 보인다 (decisions.md 746번).
set -euo pipefail
BASE=/opt/investor-game
NAME=${1:-daily-$(date +%Y%m%d-%H%M)}
OUT="$BASE/backups/$NAME.dump"
docker compose -f "$BASE/db/compose.yaml" --project-directory "$BASE/db" exec -T postgres \
  pg_dump -U investor -d investor -Fc > "$OUT.tmp"
mv "$OUT.tmp" "$OUT"
find "$BASE/backups" -name '*.dump' -mtime +14 -delete
echo "backup: $OUT ($(du -h "$OUT" | cut -f1))"

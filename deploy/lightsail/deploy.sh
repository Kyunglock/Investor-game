#!/usr/bin/env bash
# 배포 계정(deploy)이 sudo로 부른다. GitHub Actions가 /home/deploy/release.tar.gz를 올린 뒤다.
# 묶음: backend.jar, web/(웹 화면), web/app/(앱 화면).
# 절차: 묶음 검사 → DB 백업 → 새 릴리스로 바꿈 → 서버 재시작 → 상태 확인, 실패하면 이전 릴리스로 되돌림 → nginx 확인.
# 마이그레이션은 되돌리지 못한다: 되돌린 뒤에도 문제면 배포 직전 백업(backups/pre-deploy-*.dump)을 restore.sh로 넣는다.
set -euo pipefail
BASE=/opt/investor-game
TARBALL=/home/deploy/release.tar.gz
ID=$(date +%Y%m%d-%H%M%S)
REL="$BASE/releases/$ID"

[ -f "$TARBALL" ] || { echo "묶음이 없다: $TARBALL" >&2; exit 1; }
mkdir -p "$REL"
tar -xzf "$TARBALL" -C "$REL" --no-same-owner --no-same-permissions
rm -f "$TARBALL"
for f in backend.jar web/index.html web/app/index.html; do
  [ -f "$REL/$f" ] || { echo "묶음에 $f가 없다" >&2; rm -rf "$REL"; exit 1; }
done
chmod -R a+rX "$REL"

if systemctl is-active --quiet investor-game; then
  "$BASE/bin/backup.sh" "pre-deploy-$ID"
fi

PREV=$(readlink -f "$BASE/current" 2>/dev/null || true)
switch_to() { ln -sfn "$1" "$BASE/current.next" && mv -T "$BASE/current.next" "$BASE/current"; }
healthy() {
  for _ in $(seq 60); do
    if curl -fsS http://127.0.0.1:8080/actuator/health 2>/dev/null | grep -q '"UP"'; then return 0; fi
    sleep 2
  done
  return 1
}

switch_to "$REL"
systemctl restart investor-game
if ! healthy; then
  echo "새 서버가 2분 안에 뜨지 않았다. 로그:" >&2
  journalctl -u investor-game -n 60 --no-pager >&2 || true
  if [ -n "$PREV" ] && [ -d "$PREV" ]; then
    echo "이전 릴리스로 되돌린다: $PREV" >&2
    switch_to "$PREV"
    systemctl restart investor-game
    healthy && echo "이전 릴리스가 떴다." >&2 || echo "이전 릴리스도 뜨지 않았다. 직접 봐야 한다." >&2
  fi
  exit 1
fi

nginx -t && systemctl reload nginx
curl -fsS -o /dev/null http://127.0.0.1/ -H "Host: localhost" || { echo "nginx가 웹 화면을 주지 않는다" >&2; exit 1; }

# 릴리스는 최근 5개만 남긴다.
ls -1dt "$BASE"/releases/*/ | tail -n +6 | xargs -r rm -rf
echo "배포 끝: $ID"

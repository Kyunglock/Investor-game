#!/usr/bin/env bash
# nginx 사이트 설정을 저장소의 nginx.conf로 (다시) 깐다. setup.sh가 부르고, nginx.conf를 고친 뒤에도 돌린다.
# 쓰기: sudo bash nginx-apply.sh <도메인...>
# - HTTPS 인증서가 없으면 임시 자체 서명 인증서를 만든다(Cloudflare Origin 인증서로 바꾸는 법은 README 7단계).
# - Cloudflare 주소 대역을 받아 진짜 접속 IP를 보게 한다(cloudflare-realip.sh).
set -euo pipefail
[[ $EUID -eq 0 ]] || { echo "run with sudo" >&2; exit 1; }
[[ $# -ge 1 ]] || { echo "usage: sudo bash nginx-apply.sh <domain...>" >&2; exit 1; }
HERE=$(cd "$(dirname "$0")" && pwd)
BASE=/opt/investor-game
DOMAINS="$*"

SSL=/etc/ssl/investor-game
if [[ ! -f $SSL/origin.pem ]]; then
  install -d -m 700 "$SSL"
  openssl req -x509 -nodes -newkey rsa:2048 -days 3650 -subj "/CN=$1" \
    -keyout "$SSL/origin.key" -out "$SSL/origin.pem" 2>/dev/null
  chmod 600 "$SSL/origin.key"
  echo "   temporary self-signed cert created ($SSL)"
fi

install -m 755 "$HERE/cloudflare-realip.sh" "$BASE/bin/"
sed "s/__DOMAINS__/$DOMAINS/" "$HERE/nginx.conf" > /etc/nginx/sites-available/investor-game
ln -sfn /etc/nginx/sites-available/investor-game /etc/nginx/sites-enabled/investor-game
rm -f /etc/nginx/sites-enabled/default
"$BASE/bin/cloudflare-realip.sh" || echo "   WARN: Cloudflare ranges not fetched. run later: sudo $BASE/bin/cloudflare-realip.sh"
nginx -t && systemctl reload nginx
echo "nginx OK"

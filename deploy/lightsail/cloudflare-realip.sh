#!/usr/bin/env bash
# Cloudflare 뒤에서 nginx가 진짜 접속 IP를 보게 한다 (decisions.md 748번).
# Cloudflare가 프록시하면 nginx의 $remote_addr가 Cloudflare 서버 주소가 되어, IP마다 거는 요청 제한(nginx.conf)이
# 여러 사용자를 한 IP로 묶어 429로 막는다. Cloudflare 주소 대역에서 온 요청만 CF-Connecting-IP를 믿는다.
# 대역은 Cloudflare가 공개한 목록을 받아 쓰고, 매주 다시 받는다(cron). 받기에 실패하면 전에 쓰던 설정을 그대로 둔다.
set -euo pipefail

OUT=/etc/nginx/conf.d/cloudflare-realip.conf
TMP=$(mktemp)
trap 'rm -f "$TMP"' EXIT

{
  echo "# cloudflare-realip.sh가 만든 파일. 손으로 고치지 않는다. $(date '+%F %T')"
  for v in 4 6; do
    curl -fsS --max-time 20 "https://www.cloudflare.com/ips-v$v" | while read -r cidr; do
      [[ -z "$cidr" ]] && continue
      [[ "$cidr" =~ ^[0-9a-fA-F:.]+/[0-9]+$ ]] || { echo "bad range: $cidr" >&2; exit 1; }
      echo "set_real_ip_from $cidr;"
    done
  done
  echo "real_ip_header CF-Connecting-IP;"
} > "$TMP"

[[ $(grep -c '^set_real_ip_from' "$TMP") -ge 10 ]] || { echo "too few ranges, keeping old config" >&2; exit 1; }

if [[ -f "$OUT" ]] && diff -q <(grep -v '^#' "$OUT") <(grep -v '^#' "$TMP") >/dev/null; then
  echo "unchanged"
else
  [[ -f "$OUT" ]] && cp "$OUT" "$OUT.bak"
  install -m 644 "$TMP" "$OUT"
  if nginx -t 2>/dev/null; then
    systemctl reload nginx
    echo "updated: $(grep -c '^set_real_ip_from' "$OUT") ranges"
  else
    echo "nginx -t failed, restoring old config" >&2
    if [[ -f "$OUT.bak" ]]; then mv "$OUT.bak" "$OUT"; else rm -f "$OUT"; fi
    exit 1
  fi
fi

# 매주 월요일 04:40에 다시 받는다.
SELF=$(readlink -f "$0")
echo "40 4 * * 1 root $SELF >> /var/log/investor-cloudflare.log 2>&1" > /etc/cron.d/investor-cloudflare

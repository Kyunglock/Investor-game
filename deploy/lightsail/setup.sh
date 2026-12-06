#!/usr/bin/env bash
# Lightsail 서버를 처음 한 번 꾸민다 (Ubuntu 24.04 LTS). 여러 번 돌려도 된다.
#
#   sudo bash setup.sh <배포 공개키 파일> <도메인> [도메인 ...]
#   예: sudo bash setup.sh ~/lightsail-deploy.pub game.kwaklabs.com
#
# 하는 일: 스왑 2GB, 시간대, Java 21·nginx·certbot·Docker 설치, 자동 보안 업데이트, Postgres 17 컨테이너,
# 서버 서비스(systemd), nginx 사이트, 배포 계정(deploy)과 그 계정이 부를 수 있는 배포 스크립트, 매일 DB 백업.
# 화면에 찍는 말은 영어다: 브라우저 SSH 터미널에 한글 글꼴이 없어 네모로 보인다 (decisions.md 746번).
set -euo pipefail

if [ "$(id -u)" -ne 0 ]; then echo "run with sudo" >&2; exit 1; fi
if [ $# -lt 2 ]; then sed -n 3,5p "$0" >&2; exit 1; fi
PUBKEY_FILE=$1; shift
DOMAINS="$*"
HERE=$(cd "$(dirname "$0")" && pwd)
BASE=/opt/investor-game
[ -s "$PUBKEY_FILE" ] || { echo "public key file not found: $PUBKEY_FILE" >&2; exit 1; }

echo "== timezone, swap"
timedatectl set-timezone Asia/Seoul
if [ ! -f /swapfile ]; then
  fallocate -l 2G /swapfile && chmod 600 /swapfile && mkswap /swapfile && swapon /swapfile
  echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi

echo "== packages"
export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get install -y -q openjdk-21-jre-headless nginx certbot python3-certbot-nginx docker.io docker-compose-v2 curl unattended-upgrades
# 보안 업데이트를 매일 저절로 깐다 (decisions.md 745번).
cat > /etc/apt/apt.conf.d/20auto-upgrades <<'APT'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
APT
systemctl enable --now docker

echo "== users, folders"
id investor >/dev/null 2>&1 || useradd --system --home-dir "$BASE" --shell /usr/sbin/nologin investor
id deploy >/dev/null 2>&1 || useradd --create-home --shell /bin/bash deploy
install -d -m 700 -o deploy -g deploy /home/deploy/.ssh
install -m 600 -o deploy -g deploy "$PUBKEY_FILE" /home/deploy/.ssh/authorized_keys
install -d -m 755 "$BASE" "$BASE/releases" "$BASE/bin" "$BASE/db"
install -d -m 700 "$BASE/backups"
install -m 755 "$HERE/deploy.sh" "$HERE/backup.sh" "$HERE/restore.sh" "$BASE/bin/"

echo "== DB (Postgres 17)"
install -m 644 "$HERE/compose.yaml" "$BASE/db/compose.yaml"
if [ ! -f "$BASE/db/.env" ]; then
  umask 077
  echo "DB_PASSWORD=$(openssl rand -hex 24)" > "$BASE/db/.env"
  umask 022
fi
DB_PASSWORD=$(sed -n 's/^DB_PASSWORD=//p' "$BASE/db/.env")
docker compose -f "$BASE/db/compose.yaml" --project-directory "$BASE/db" up -d --wait

echo "== server env (/etc/investor-game/env)"
install -d -m 755 /etc/investor-game
if [ ! -f /etc/investor-game/env ]; then
  sed "s/__DB_PASSWORD__/$DB_PASSWORD/" "$HERE/env.example" > /etc/investor-game/env
  chmod 600 /etc/investor-game/env
  echo "   created. add ADMIN_TOKEN, SANDBOX_CODE etc. from the Mac: sudo nano /etc/investor-game/env"
fi

echo "== server service"
install -m 644 "$HERE/investor-game.service" /etc/systemd/system/investor-game.service
systemctl daemon-reload
systemctl enable investor-game   # 첫 배포가 jar를 놓은 뒤 켜진다

echo "== nginx"
sed "s/__DOMAINS__/$DOMAINS/" "$HERE/nginx.conf" > /etc/nginx/sites-available/investor-game
ln -sfn /etc/nginx/sites-available/investor-game /etc/nginx/sites-enabled/investor-game
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx

echo "== deploy user may run only the deploy script as root"
echo "deploy ALL=(root) NOPASSWD: $BASE/bin/deploy.sh" > /etc/sudoers.d/investor-deploy
chmod 440 /etc/sudoers.d/investor-deploy
visudo -cf /etc/sudoers.d/investor-deploy

echo "== daily DB backup at 04:10 (kept 14 days)"
echo "10 4 * * * root $BASE/bin/backup.sh >> /var/log/investor-backup.log 2>&1" > /etc/cron.d/investor-backup

echo
echo "DONE. next: README step 4 (server env)."

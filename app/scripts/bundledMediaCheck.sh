#!/usr/bin/env bash
# 테스트판 APK 가 서버 대신 쓸 그림이 APK 에 다 들었는지 본다 (decisions.md 765번).
#
#   bash scripts/bundledMediaCheck.sh <APK> <웹 배포용 빌드(dist) 폴더>
#
# 테스트판 APK 는 운영 웹의 /app/?test=1 을 띄우고(699번), 그림·글꼴·소리는 서버가 주는 것과 이름(내용 해시)이 같은 파일이 APK 에 있을 때만
# 그것을 쓴다(BundledMediaClient). 웹에 배포되는 화면의 그림이 APK 에 없거나 이름이 다르면 조용히 전부 서버에서 받게 되므로 여기서 막는다.
set -euo pipefail

apk="$1"
web="$2"
media='\.(png|webp|jpe?g|gif|avif|svg|woff2?|ttf|otf|ogg|mp3|wav)$'
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

(unzip -Z1 "$apk" 'assets/public/assets/*' 2>/dev/null || true) | sed 's#.*/##' | LC_ALL=C sort > "$tmp/apk.txt"
(ls "$web/assets" | grep -Ei "$media" || true) | LC_ALL=C sort > "$tmp/web.txt"

total="$(wc -l < "$tmp/web.txt" | tr -d ' ')"
if [ "$total" -eq 0 ]; then
  echo "웹 빌드($web/assets)에 그림이 없다: 빌드가 되지 않았거나 폴더가 틀렸다." >&2
  exit 1
fi

LC_ALL=C comm -23 "$tmp/web.txt" "$tmp/apk.txt" > "$tmp/missing.txt"
missing="$(wc -l < "$tmp/missing.txt" | tr -d ' ')"
if [ "$missing" -gt 0 ]; then
  echo "웹의 그림·글꼴·소리 $total개 가운데 $missing개가 APK 에 없다(서버에서 받게 된다). 앞의 몇 개:" >&2
  head -10 "$tmp/missing.txt" >&2
  exit 1
fi
echo "웹의 그림·글꼴·소리 $total개가 모두 APK 에 들어 있다."

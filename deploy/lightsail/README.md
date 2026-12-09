# 운영을 맥에서 AWS Lightsail로 옮기기

지금 운영은 집의 맥(self-hosted runner + `~/srv/investor-game/deploy.sh`)이다. 이 폴더는 그것을 **Lightsail 시드니 리전 서버 한 대**로 옮기는 데 필요한 것이다 (decisions.md 745번).

```
브라우저·앱 ──HTTPS──▶ nginx ─┬─ /            웹 화면   (/opt/investor-game/current/web)
                              ├─ /app/        앱 화면   (브라우저용. 앱은 화면을 담고 /api/ 만 부른다)
                              └─ /api/  ──▶ Spring Boot (127.0.0.1:8080, systemd)
                                                └──▶ Postgres 17 (Docker, 127.0.0.1:5432)
집 맥 러너(빌드) ──scp + ssh──▶ deploy 계정 ──sudo──▶ deploy.sh
```

| 파일 | 내용 |
|---|---|
| `setup.sh` | 서버를 처음 꾸민다(한 번). 스왑·Java 21·nginx·Docker·Postgres·서비스·배포 계정·매일 백업 |
| `deploy.sh` | 배포. 백업 → 새 릴리스로 교체 → 재시작 → 상태 확인, 실패하면 이전 릴리스로 되돌림 |
| `backup.sh` | DB 덤프(`/opt/investor-game/backups`, 14일 보관). 매일 04:10에 돈다 |
| `restore.sh` | 덤프로 DB를 통째로 바꾼다. 맥에서 옮겨 올 때 쓴다 |
| `compose.yaml` | Postgres 17 컨테이너 |
| `investor-game.service` | 서버 서비스(systemd). 힙 768MB |
| `nginx.conf` | 정적 파일 + `/api/` 프록시, 80·443 |
| `nginx-apply.sh` | `nginx.conf`를 서버에 (다시) 깐다. 인증서가 없으면 임시 인증서를 만든다 |
| `cloudflare-realip.sh` | Cloudflare 주소 대역을 받아 진짜 접속 IP를 보게 한다. 매주 돈다 |
| `env.example` | 서버 환경 변수 틀(`/etc/investor-game/env`) |
| `.github/workflows/deploy-lightsail.yml` | 집 맥의 러너에서 빌드해 서버로 보낸다 |

비밀값(DB 비밀번호, 관리자 토큰, SSH 키)은 저장소에 없다. 서버의 `/etc/investor-game/env`와 GitHub의 저장소 시크릿에만 있다.

---

## 0. 먼저: pgvector를 지운 버전을 맥에 배포한다

새 서버는 확장 없는 일반 Postgres다. [#1139](https://github.com/Kyunglock/Investor-game/pull/1139)(pgvector 걷어내기)가 머지되고 **맥 운영에 배포된 뒤**에 뜬 덤프만 들어간다. `restore.sh`가 확장이 남은 덤프를 막는다.

## 1. Lightsail 인스턴스 만들기 (AWS 콘솔)

0. **이 계정은 시드니(ap-southeast-2)에서만 리소스를 만들 수 있다**(새 계정의 프로젝트 방식). 서울로 가려면 AWS 고급 기능을 켜야 하는데, 켜면 **넘으면 멈추는 월 지출 한도($20)가 지워진다**. 한도를 지키려고 시드니를 쓴다(decisions.md 745번). 계정 업그레이드 때 프로젝트 `Console Dot Dream`에 월 $20 한도(넘으면 일시 중지)와 "새 리소스 시작 중단"을 걸었다: 서버는 이 프로젝트에 만든다
1. Lightsail → **Create instance**
   - 리전: **Sydney (ap-southeast-2)**, 가용 영역 A
   - 플랫폼 Linux/Unix, 블루프린트 **OS Only → Ubuntu 24.04 LTS**
   - 플랜: **2GB 메모리**(듀얼 스택, 월 $12, 트래픽 1.5TB: 시드니는 다른 리전보다 적다). 1GB는 JVM과 Postgres를 같이 올리기에 빠듯하다
   - 이름: `investor-game`
2. **Networking → Attach static IP**(고정 IP). 이 IP를 아래에서 `<IP>`라 쓴다
3. **Networking → IPv4/IPv6 Firewall**: SSH(22), HTTP(80), HTTPS(443)만 연다
4. **Snapshots → Automatic snapshots** 켜기(매일, 7개 보관). 서버째로 되돌릴 수 있는 백업이다
5. 콘솔의 **Account → SSH keys**에서 기본 키(`.pem`)를 받아 둔다. 아래 `ubuntu@<IP>` 접속에 쓴다

## 2·3. 서버 꾸미기 (브라우저 SSH)

인스턴스 화면 **연결 → SSH를 사용하여 연결**로 브라우저 터미널을 연다(키 파일이 필요 없다). 붙여 넣기는 Ctrl+Shift+V.

```bash
ssh-keygen -t ed25519 -N "" -C github-deploy -f ~/lightsail-deploy
```

```bash
git clone --depth 1 https://github.com/Kyunglock/Investor-game.git
```

저장소가 비공개면 `git clone`이 막힌다: 그때는 내 컴퓨터에서 `deploy/lightsail` 폴더를 받아 서버로 올린다(브라우저 SSH 창의 톱니 → 파일 업로드).

```bash
sudo bash Investor-game/deploy/lightsail/setup.sh ~/lightsail-deploy.pub game.kwaklabs.com
```

마지막에 "끝."이 나오면 된 것이다(브라우저 터미널에 한글 글꼴이 없어 한글은 네모로 보인다). `~/lightsail-deploy`(개인키)는 5단계에서 GitHub에 넣고 지운다.

## 4. 서버 환경 변수 옮기기

```bash
sudo nano /etc/investor-game/env
```

`DB_PASSWORD`는 setup.sh가 채웠다. **맥 운영 서버에서 쓰던 값**(`ADMIN_TOKEN`, `SANDBOX_CODE`, `ADS_SSV_REQUIRED`, `API_CORS_ORIGINS`, `SESSION_COOKIE_SAME_SITE`)을 그대로 옮긴다. `SANDBOX_CODE=`처럼 **빈 값으로 두면 테스트판이 꺼진다**: 쓰지 않을 줄은 `#`으로 막는다.

## 5. GitHub 설정

저장소 **Settings → Secrets and variables → Actions**에 넣는다. Environment는 쓰지 않는다: 무료 플랜의 비공개 저장소에서는 Environment를 못 쓴다(decisions.md 746번).

| 탭 | 이름 | 값 |
|---|---|---|
| Secrets | `LIGHTSAIL_SSH_KEY` | 배포 개인키 전체(서버에서 `cat ~/lightsail-deploy`) |
| Secrets | `LIGHTSAIL_KNOWN_HOSTS` | 서버에서 `echo "<IP> $(cut -d' ' -f1,2 /etc/ssh/ssh_host_ed25519_key.pub)"`의 한 줄 |
| Variables | `LIGHTSAIL_HOST` | `<IP>` |

넣은 뒤 서버의 개인키는 지운다(`rm ~/lightsail-deploy`). 배포 작업(`deploy-lightsail.yml`)은 집 맥의 self-hosted runner(`investor-prod`)에서 빌드해 보낸다.

## 6. 리허설 (운영은 그대로 맥에서 돈다)

1. 맥에서 덤프를 떠서 서버로 보낸다. 맥의 Postgres 접속 정보에 맞춘다:
   ```bash
   pg_dump -Fc --no-owner --no-acl -h localhost -U investor -d investor -f investor.dump
   ```
   ```bash
   scp -i LightsailDefaultKey.pem investor.dump ubuntu@<IP>:~
   ```
2. 서버에서 넣는다:
   ```bash
   sudo /opt/investor-game/bin/restore.sh ~/investor.dump
   ```
3. GitHub **Actions → Deploy (Lightsail) → Run workflow**(main). 끝나면 서버가 뜬 것이다
4. 확인(내 컴퓨터):
   ```bash
   curl -s --resolve game.kwaklabs.com:80:<IP> -H "X-Admin-Token: <ADMIN_TOKEN>" http://game.kwaklabs.com/api/admin/plays | head -c 300
   ```
   맥에서 옮긴 플레이 기록이 보이면 nginx → 서버 → DB가 이어지고 데이터도 들어간 것이다. 브라우저로 게임까지 해 보는 것은 전환 뒤에 한다(세션 쿠키가 `Secure`라 HTTPS 주소가 필요하다).

## 7. 전환 (점검 시간 10~20분)

`game.kwaklabs.com`은 Cloudflare가 프록시한다(주황 구름). 사용자는 Cloudflare에 붙고 Cloudflare가 이 서버에 붙으므로, DNS를 바꾸면 거의 바로 넘어가고 TTL을 낮출 필요가 없다.

1. **서버의 nginx를 Cloudflare용으로 맞춘다**(한 번). 443을 열고(임시 자체 서명 인증서), Cloudflare 뒤의 진짜 접속 IP를 보게 한다:
   ```bash
   cd ~/Investor-game && git pull && sudo bash deploy/lightsail/nginx-apply.sh game.kwaklabs.com
   ```
2. **Cloudflare Origin 인증서**: Cloudflare 대시보드 → kwaklabs.com → **SSL/TLS → Origin Server → Create Certificate**(기본값: RSA, `*.kwaklabs.com`·`kwaklabs.com`, 15년). 나온 두 덩어리를 서버에 넣는다:
   ```bash
   sudo nano /etc/ssl/investor-game/origin.pem   # Origin Certificate를 통째로 (기존 내용은 지운다)
   sudo nano /etc/ssl/investor-game/origin.key   # Private key를 통째로
   sudo nginx -t && sudo systemctl reload nginx
   ```
   SSL/TLS 모드(Flexible·Full·Full strict)는 바꾸지 않는다: 영역 전체에 걸리는 설정이라 kwaklabs.com의 다른 주소에 영향이 간다. 이 서버는 80과 443(Cloudflare가 믿는 인증서)을 모두 내므로 어느 모드여도 뜬다.
3. 미리 확인(내 컴퓨터, DNS를 바꾸기 전): `curl -sk --resolve game.kwaklabs.com:443:<IP> https://game.kwaklabs.com/app/ | head -c 100`
4. 맥 운영 서버의 백엔드를 멈춘다(새 기록이 쌓이지 않게): `cd ~/srv/investor-game && docker compose stop backend`
5. 맥에서 마지막 덤프 → 서버로 보내 `restore.sh` (6단계 1·2와 같다)
6. Cloudflare **DNS → Records**에서 `game`을 고친다: A 레코드 `<IP>`, 프록시(주황 구름) 켠 채로. 지금 CNAME(예: `….cfargotunnel.com`, Cloudflare Tunnel)이면 지우고 A 레코드를 새로 만든다. AAAA가 있으면 지운다
7. 확인: `https://game.kwaklabs.com/`, `/app/?test=1`(테스트판), 안드로이드 본 앱에서 이어 하기(쿠키·CORS)
8. 저장소 **Settings → Variables → Actions**에 `DEPLOY_TARGET` = `lightsail`. 맥 배포가 멈춘다. Lightsail 배포는 머지해도 자동으로 돌지 않는다: 플레이스토어 앱을 낼 때 등 배포할 때를 정해 Actions → **Deploy (Lightsail)** → **Run workflow**로 돌린다(decisions.md 747번)
9. 맥의 나머지를 멈춘다: `cd ~/srv/investor-game && docker compose stop`(지우지 않는다. 며칠은 되돌릴 수 있게 둔다)
10. AdMob SSV 콜백 주소·카카오 등 외부 서비스는 도메인이 같으므로 바꿀 것이 없다

**되돌리기**: Cloudflare DNS의 `game`을 원래대로 돌리고 맥에서 `docker compose start`.

## 요금 폭탄 막기 (꼭 한다)

Lightsail은 월 정액이지만 포함 트래픽(2GB 플랜 3TB)을 넘긴 **나가는 트래픽**은 따로 받는다. 그리고 계정이 털리면 다른 서비스로 큰 요금이 나올 수 있다.

1. **AWS 로그인에 MFA**(2단계 인증)를 켠다. 액세스 키는 만들지 않는다(이 구성은 쓰지 않는다)
2. **Billing → Budgets → Create budget**: 월 비용 예산 $20, 80%·100%에서 메일
3. Lightsail 인스턴스 **Metrics → Network out → Add alarm**: 5분 동안 1GB가 넘으면 메일(평소보다 훨씬 높은 값)
4. 서버 쪽은 setup.sh가 해 둔다: 열린 포트 22·80·443, SSH는 키로만, nginx가 IP마다 요청 수 제한(넘으면 429), 보안 업데이트 자동 설치
5. **Cloudflare가 앞에 있다**: 화면 파일·그림을 Cloudflare가 대신 내보내 서버 트래픽이 거의 나가지 않고, DDoS를 먼저 받아 낸다. nginx는 `cloudflare-realip.sh`가 매주 받는 Cloudflare 주소 대역에서 온 요청만 `CF-Connecting-IP`를 믿어, 요청 제한이 사용자마다 걸린다(decisions.md 748번)

## CI를 집 맥에서 돌리기 (저장소를 비공개로 돌리기 전에)

공개 저장소의 GitHub Actions는 무료지만, 비공개는 무료 플랜이 **월 2,000분**이다. CI는 한 번에 30~36분(작업 넷의 합)이고 하루 수십 번 돌아 이틀이면 바닥난다. 그래서 CI를 집 맥의 self-hosted runner에서 돌린다(decisions.md 746번). `ci.yml`은 저장소 변수 `CI_RUNNER`가 `mac`이면 맥 러너로, 없으면 GitHub 러너로 간다.

1. **운영을 Lightsail로 옮긴 뒤에** 한다(7단계 끝). 맥이 운영 서버(8080)를 띄우고 있으면 E2E가 같은 포트를 써서 겹친다
2. 맥에 **Docker**(Docker Desktop 또는 colima)가 켜져 있어야 한다. 서버 테스트와 E2E가 Testcontainers로 Postgres를 띄운다
3. 맥에 러너를 더 등록한다: 저장소 **Settings → Actions → Runners → New self-hosted runner**(macOS)의 안내대로 받고, `config.sh`에서 라벨을 준다. 폴더를 나눠 여러 개 둘 수 있다
   - 러너 A: 라벨 `investor-ci,investor-e2e` (E2E는 포트를 쓰므로 이 라벨은 **한 러너에만**)
   - 러너 B(선택): 라벨 `investor-ci` (서버·웹·앱 검사가 나란히 돌아 빨라진다)
   - 기존 `investor-prod` 러너는 배포용으로 그대로 둔다
   - 각 러너를 `./svc.sh install && ./svc.sh start`로 서비스로 띄워 재부팅해도 돌게 한다
4. 저장소 **Settings → Secrets and variables → Actions → Variables**에 `CI_RUNNER` = `mac`
5. PR 하나로 CI가 맥에서 초록인지 본 뒤 저장소를 비공개로 돌린다
6. Android 워크플로(`android.yml`)는 Android SDK가 필요해 GitHub 러너에 남는다. `app/`·`frontend/src/`를 고친 PR마다 돌아 시간을 쓴다: 모자라면 PR 트리거를 빼고 손으로만 돌린다

## 8. 정리 (며칠 뒤)

- 맥 운영 서버를 끈다. 맥의 self-hosted runner는 **지우지 않는다**: CI와 Lightsail 배포가 맥에서 돈다. 맥의 마지막 덤프는 보관한다
- `.github/workflows/deploy.yml`(맥 배포)을 지우는 PR

---

## 운영 중에 쓰는 것

```bash
sudo journalctl -u investor-game -f                 # 서버 로그
sudo systemctl restart investor-game                # 서버 재시작
sudo /opt/investor-game/bin/backup.sh               # 지금 백업
ls -lt /opt/investor-game/backups                   # 백업 목록
ls -lt /opt/investor-game/releases                  # 릴리스 목록 (최근 5개)
```

**배포를 되돌리기**: `deploy.sh`는 새 서버가 2분 안에 뜨지 않으면 이전 릴리스로 저절로 되돌린다. 뜨긴 했는데 문제가 있으면 Actions에서 이전 커밋으로 다시 배포하거나(Run workflow의 브랜치·태그), 서버에서 이전 릴리스로 링크를 바꾼다:

```bash
sudo ln -sfn /opt/investor-game/releases/<이전 ID> /opt/investor-game/current && sudo systemctl restart investor-game
```

마이그레이션은 되돌리지 못한다. DB까지 되돌려야 하면 배포 직전 백업을 넣는다: `sudo /opt/investor-game/bin/restore.sh /opt/investor-game/backups/pre-deploy-<ID>.dump`.

**백업이 서버 밖에도 있어야 한다면**: 지금은 서버 안의 덤프(14일)와 Lightsail 자동 스냅샷(7일)이다. 서버 밖(S3 등)에 덤프를 두는 것은 아직 하지 않았다.

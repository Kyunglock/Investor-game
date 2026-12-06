# 운영을 맥에서 AWS Lightsail로 옮기기

지금 운영은 집의 맥(self-hosted runner + `~/srv/investor-game/deploy.sh`)이다. 이 폴더는 그것을 **Lightsail 서울 리전 서버 한 대**로 옮기는 데 필요한 것이다 (decisions.md 745번).

```
브라우저·앱 ──HTTPS──▶ nginx ─┬─ /            웹 화면   (/opt/investor-game/current/web)
                              ├─ /app/        앱 화면   (테스트판 APK가 /app/?test=1을 띄운다)
                              └─ /api/  ──▶ Spring Boot (127.0.0.1:8080, systemd)
                                                └──▶ Postgres 17 (Docker, 127.0.0.1:5432)
GitHub Actions(빌드) ──scp + ssh──▶ deploy 계정 ──sudo──▶ deploy.sh
```

| 파일 | 내용 |
|---|---|
| `setup.sh` | 서버를 처음 꾸민다(한 번). 스왑·Java 21·nginx·certbot·Docker·Postgres·서비스·배포 계정·매일 백업 |
| `deploy.sh` | 배포. 백업 → 새 릴리스로 교체 → 재시작 → 상태 확인, 실패하면 이전 릴리스로 되돌림 |
| `backup.sh` | DB 덤프(`/opt/investor-game/backups`, 14일 보관). 매일 04:10에 돈다 |
| `restore.sh` | 덤프로 DB를 통째로 바꾼다. 맥에서 옮겨 올 때 쓴다 |
| `compose.yaml` | Postgres 17 컨테이너 |
| `investor-game.service` | 서버 서비스(systemd). 힙 768MB |
| `nginx.conf` | 정적 파일 + `/api/` 프록시 |
| `env.example` | 서버 환경 변수 틀(`/etc/investor-game/env`) |
| `.github/workflows/deploy-lightsail.yml` | GitHub에서 빌드해 서버로 보낸다 |

비밀값(DB 비밀번호, 관리자 토큰, SSH 키)은 저장소에 없다. 서버의 `/etc/investor-game/env`와 GitHub의 Environment 시크릿에만 있다.

---

## 0. 먼저: pgvector를 지운 버전을 맥에 배포한다

새 서버는 확장 없는 일반 Postgres다. [#1139](https://github.com/Kyunglock/Investor-game/pull/1139)(pgvector 걷어내기)가 머지되고 **맥 운영에 배포된 뒤**에 뜬 덤프만 들어간다. `restore.sh`가 확장이 남은 덤프를 막는다.

## 1. Lightsail 인스턴스 만들기 (AWS 콘솔)

0. **새 계정은 리전이 하나(예: 시드니)로 묶여 있을 수 있다.** 인스턴스 생성 화면에 "사용자 계정으로는 ○○ 리전에서만 리소스를 생성할 수 있습니다"가 보이면 https://settings.aws.com → **Projects → Actions → Explore advanced features**로 고급 기능을 켠다(되돌릴 수 없다, 지출 한도가 없어진다: 아래 "요금 폭탄 막기"를 꼭 한다). 켠 뒤에도 서울이 막혀 있으면 조직의 리전 제한 정책(SCP의 `RegionFloor`)에 `ap-northeast-2`를 더한다
1. Lightsail → **Create instance**
   - 리전: **Seoul (ap-northeast-2)**
   - 플랫폼 Linux/Unix, 블루프린트 **OS Only → Ubuntu 24.04 LTS**
   - 플랜: **2GB 메모리**(듀얼 스택, 월 약 $12). 1GB는 JVM과 Postgres를 같이 올리기에 빠듯하다
   - 이름: `investor-game`
2. **Networking → Attach static IP**(고정 IP). 이 IP를 아래에서 `<IP>`라 쓴다
3. **Networking → IPv4/IPv6 Firewall**: SSH(22), HTTP(80), HTTPS(443)만 연다
4. **Snapshots → Automatic snapshots** 켜기(매일, 7개 보관). 서버째로 되돌릴 수 있는 백업이다
5. 콘솔의 **Account → SSH keys**에서 기본 키(`.pem`)를 받아 둔다. 아래 `ubuntu@<IP>` 접속에 쓴다

## 2. 배포 키 만들기 (내 컴퓨터)

GitHub Actions가 서버에 들어갈 때 쓰는 키다. 이 키로는 배포 스크립트만 root로 부를 수 있다.

```bash
ssh-keygen -t ed25519 -N "" -C github-deploy -f lightsail-deploy
```

`lightsail-deploy`(개인키)와 `lightsail-deploy.pub`(공개키)가 생긴다.

## 3. 서버 꾸미기

```bash
scp -i LightsailDefaultKey.pem -r deploy/lightsail lightsail-deploy.pub ubuntu@<IP>:~
```

```bash
ssh -i LightsailDefaultKey.pem ubuntu@<IP>
```

서버에서(리허설용 주소를 따로 쓰려면 도메인을 둘 다 적는다, 6단계):

```bash
sudo bash ~/lightsail/setup.sh ~/lightsail-deploy.pub game.kwaklabs.com
```

## 4. 서버 환경 변수 옮기기

```bash
sudo nano /etc/investor-game/env
```

`DB_PASSWORD`는 setup.sh가 채웠다. **맥 운영 서버에서 쓰던 값**(`ADMIN_TOKEN`, `SANDBOX_CODE`, `ADS_SSV_REQUIRED`, `API_CORS_ORIGINS`, `SESSION_COOKIE_SAME_SITE`)을 그대로 옮긴다. `SANDBOX_CODE=`처럼 **빈 값으로 두면 테스트판이 꺼진다**: 쓰지 않을 줄은 `#`으로 막는다.

## 5. GitHub 설정

저장소 **Settings → Environments → New environment** `lightsail`:

| 종류 | 이름 | 값 |
|---|---|---|
| Secret | `LIGHTSAIL_SSH_KEY` | `lightsail-deploy` 파일 내용(개인키 전체) |
| Secret | `LIGHTSAIL_KNOWN_HOSTS` | 내 컴퓨터에서 `ssh-keyscan -t ed25519 <IP>`의 출력 한 줄 |
| Variable | `LIGHTSAIL_HOST` | `<IP>` |

원하면 **Required reviewers**에 자신을 넣어 배포 전에 승인 버튼을 누르게 한다(맥의 `production`과 같게). 개인키 파일은 넣은 뒤 지운다.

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
   맥에서 옮긴 플레이 기록이 보이면 nginx → 서버 → DB가 이어지고 데이터도 들어간 것이다. 세션 쿠키가 `Secure`라 **브라우저로 게임까지 해 보려면 HTTPS가 있어야 한다**. 그러려면 리허설용 하위 도메인(예: `new.kwaklabs.com`)을 `<IP>`로 걸고, 3단계에서 그 이름도 같이 적은 뒤 `sudo certbot --nginx -d new.kwaklabs.com`으로 인증서를 받아 `https://new.kwaklabs.com/`과 `/app/?test=1`을 열어 본다. 이때 `/etc/investor-game/env`의 `API_CORS_ORIGINS`에 `https://new.kwaklabs.com`도 더한다

## 7. 전환 (점검 시간 10~20분)

1. **하루 전**: DNS에서 `game.kwaklabs.com`의 TTL을 300초로 낮춘다
2. 맥 운영 서버를 멈춘다(새 기록이 쌓이지 않게)
3. 맥에서 마지막 덤프 → 서버로 보내 `restore.sh` (6단계 1·2와 같다)
4. DNS의 `game.kwaklabs.com` A 레코드를 `<IP>`로 바꾸고, IPv6를 쓰면 AAAA도 Lightsail IPv6로 바꾼다(아니면 AAAA를 지운다)
5. 새 주소가 퍼지면(`dig +short game.kwaklabs.com`이 `<IP>`) 서버에서 인증서를 받는다. 갱신은 certbot이 알아서 한다:
   ```bash
   sudo certbot --nginx -d game.kwaklabs.com --redirect
   ```
6. 확인: `https://game.kwaklabs.com/`, `/app/?test=1`(테스트판), `/admin`, 안드로이드 본 앱에서 이어 하기(쿠키·CORS)
7. 저장소 **Settings → Variables → Actions**에 `DEPLOY_TARGET` = `lightsail`. 이제 main에 머지하면 Lightsail로 배포되고 맥 배포는 돌지 않는다
8. AdMob SSV 콜백 주소·카카오 등 외부 서비스는 도메인이 같으므로 바꿀 것이 없다

## 요금 폭탄 막기 (꼭 한다)

Lightsail은 월 정액이지만 포함 트래픽(2GB 플랜 3TB)을 넘긴 **나가는 트래픽**은 따로 받는다. 그리고 계정이 털리면 다른 서비스로 큰 요금이 나올 수 있다.

1. **AWS 로그인에 MFA**(2단계 인증)를 켠다. 액세스 키는 만들지 않는다(이 구성은 쓰지 않는다)
2. **Billing → Budgets → Create budget**: 월 비용 예산 $20, 80%·100%에서 메일
3. Lightsail 인스턴스 **Metrics → Network out → Add alarm**: 5분 동안 1GB가 넘으면 메일(평소보다 훨씬 높은 값)
4. 서버 쪽은 setup.sh가 해 둔다: 열린 포트 22·80·443, SSH는 키로만, nginx가 IP마다 요청 수 제한(넘으면 429), 보안 업데이트 자동 설치
5. (권장) **Cloudflare(무료)를 앞에 둔다**: 화면 파일·그림을 Cloudflare가 대신 내보내 서버 트래픽이 거의 나가지 않고, DDoS를 먼저 받아 낸다. 이때 nginx가 보는 주소가 Cloudflare의 것이 되므로, 요청 제한과 접속 IP 기록이 맞으려면 nginx에 Cloudflare 주소 대역의 `set_real_ip_from`과 `real_ip_header CF-Connecting-IP`를 넣어야 한다(그때 따로 고친다)

## 8. 정리 (며칠 뒤)

- 맥의 self-hosted runner(`investor-prod`)를 저장소에서 지우고 맥 운영 서버를 끈다. 맥의 마지막 덤프는 보관한다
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

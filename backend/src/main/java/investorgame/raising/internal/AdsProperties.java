package investorgame.raising.internal;

import java.net.URI;
import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 보상형 광고의 서버 측 확인 (decisions.md 741번).
 *
 * @param required 참이면 광고 보상은 AdMob 콜백으로 확인된 표가 있어야 준다. 거짓이면 화면의 말을 믿는다(589번)
 * @param keysUrl AdMob이 서명에 쓰는 공개 키 목록
 * @param keysTtl 받아 둔 공개 키를 다시 받기까지. 모르는 키 번호가 오면 그 전에라도 다시 받는다
 * @param claimWait 보상 요청이 콜백보다 먼저 오면 이만큼 기다린다
 */
@ConfigurationProperties("ads.ssv")
record AdsProperties(boolean required, URI keysUrl, Duration keysTtl, Duration claimWait) {}

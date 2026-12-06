package investorgame.session;

import java.net.URI;
import java.time.Duration;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 구글 계정 연결 (decisions.md 751번).
 *
 * @param clientId 구글 Cloud의 "웹 애플리케이션" OAuth 클라이언트 ID. 앱이 ID 토큰을 이 대상으로 받고 서버는 토큰의 aud가 이 값인지 본다.
 *     비어 있으면 계정 연결이 꺼진다
 * @param keysUrl 구글이 ID 토큰에 서명하는 공개 키 목록(JWK)
 * @param keysTtl 키 목록을 다시 받는 간격
 */
@ConfigurationProperties("google")
public record GoogleProperties(String clientId, URI keysUrl, Duration keysTtl) {

  public boolean enabled() {
    return clientId != null && !clientId.isBlank();
  }
}

package investorgame.session.internal;

import investorgame.common.error.InvalidRequestException;
import investorgame.session.GoogleProperties;
import java.nio.charset.StandardCharsets;
import java.security.PublicKey;
import java.security.Signature;
import java.time.Clock;
import java.util.Base64;
import java.util.Set;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * 구글 ID 토큰(JWT, RS256)을 확인하고 계정 번호(sub)를 꺼낸다 (decisions.md 751번). 서명, 발급자, 대상(aud = 우리 클라이언트 ID),
 * 만료를 본다.
 */
@Component
class GoogleIdTokens {

  private static final Set<String> ISSUERS =
      Set.of("accounts.google.com", "https://accounts.google.com");

  /** 기기 시계가 조금 어긋나도 받는다. */
  private static final long SKEW_SECONDS = 60;

  private final GoogleKeys keys;
  private final GoogleProperties props;
  private final JsonMapper json;
  private final Clock clock;

  GoogleIdTokens(GoogleKeys keys, GoogleProperties props, JsonMapper json, Clock clock) {
    this.keys = keys;
    this.props = props;
    this.json = json;
    this.clock = clock;
  }

  /** 올바른 토큰이면 구글 계정 번호(sub). 아니면 InvalidRequestException. */
  String subject(String idToken) {
    String[] parts = idToken == null ? new String[0] : idToken.split("\\.");
    if (parts.length != 3) throw invalid();
    try {
      Base64.Decoder url = Base64.getUrlDecoder();
      JsonNode header = json.readTree(url.decode(parts[0]));
      JsonNode claims = json.readTree(url.decode(parts[1]));
      if (!"RS256".equals(header.path("alg").asString())) throw invalid();
      PublicKey key = keys.key(header.path("kid").asString());
      if (key == null) throw invalid();
      Signature verifier = Signature.getInstance("SHA256withRSA");
      verifier.initVerify(key);
      verifier.update((parts[0] + "." + parts[1]).getBytes(StandardCharsets.US_ASCII));
      if (!verifier.verify(url.decode(parts[2]))) throw invalid();

      long now = clock.instant().getEpochSecond();
      if (!ISSUERS.contains(claims.path("iss").asString())) throw invalid();
      if (!audience(claims.path("aud"))) throw invalid();
      if (claims.path("exp").asLong(0) + SKEW_SECONDS < now) throw invalid();
      String sub = claims.path("sub").asString();
      if (sub == null || sub.isBlank()) throw invalid();
      return sub;
    } catch (InvalidRequestException e) {
      throw e;
    } catch (Exception e) {
      throw invalid();
    }
  }

  private boolean audience(JsonNode aud) {
    if (aud.isArray()) {
      for (JsonNode a : aud) if (props.clientId().equals(a.asString())) return true;
      return false;
    }
    return props.clientId().equals(aud.asString());
  }

  private static InvalidRequestException invalid() {
    return new InvalidRequestException("구글 로그인을 확인하지 못했다");
  }
}

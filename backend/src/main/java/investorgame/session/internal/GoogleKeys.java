package investorgame.session.internal;

import investorgame.session.GoogleProperties;
import java.math.BigInteger;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.spec.RSAPublicKeySpec;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/**
 * 구글이 ID 토큰에 서명하는 RSA 공개 키 (decisions.md 751번). 처음 쓸 때 받아 두고 google.keys-ttl마다, 또는 모르는 키 번호(kid)가
 * 오면 다시 받는다(구글은 키를 자주 바꾼다). 목록 꼴: {@code {"keys":[{"kid":…,"n":…,"e":…}]}} (JWK).
 */
@Component
class GoogleKeys {

  private static final Logger LOG = LoggerFactory.getLogger(GoogleKeys.class);

  /** 모르는 키 번호로 목록을 너무 자주 받지 않게: 다시 받고 이만큼은 그대로 쓴다. */
  private static final Duration REFETCH_GAP = Duration.ofMinutes(1);

  private final GoogleProperties props;
  private final JsonMapper json;
  private final Clock clock;
  private final HttpClient http =
      HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();

  private Map<String, PublicKey> keys = Map.of();
  private Instant fetchedAt = Instant.EPOCH;

  GoogleKeys(GoogleProperties props, JsonMapper json, Clock clock) {
    this.props = props;
    this.json = json;
    this.clock = clock;
  }

  /** 키 번호의 공개 키. 받지 못했거나 없는 번호면 null. */
  synchronized PublicKey key(String kid) {
    Instant now = clock.instant();
    boolean stale = now.isAfter(fetchedAt.plus(props.keysTtl()));
    boolean unknown = !keys.containsKey(kid) && now.isAfter(fetchedAt.plus(REFETCH_GAP));
    if (stale || unknown) {
      fetchedAt = now;
      try {
        keys = parse(fetch());
      } catch (Exception e) {
        LOG.warn("google-keys fetch failed: {}", e.toString());
      }
    }
    return keys.get(kid);
  }

  /** 키 목록을 받는다. 테스트는 이것을 바꿔 끼운다. */
  String fetch() throws Exception {
    HttpRequest request =
        HttpRequest.newBuilder(props.keysUrl()).timeout(Duration.ofSeconds(10)).GET().build();
    HttpResponse<String> response = http.send(request, HttpResponse.BodyHandlers.ofString());
    if (response.statusCode() != 200) {
      throw new IllegalStateException("status " + response.statusCode());
    }
    return response.body();
  }

  Map<String, PublicKey> parse(String body) throws Exception {
    Map<String, PublicKey> parsed = new HashMap<>();
    KeyFactory factory = KeyFactory.getInstance("RSA");
    Base64.Decoder url = Base64.getUrlDecoder();
    for (JsonNode key : json.readTree(body).path("keys")) {
      if (!"RSA".equals(key.path("kty").asString())) continue;
      BigInteger n = new BigInteger(1, url.decode(key.path("n").asString()));
      BigInteger e = new BigInteger(1, url.decode(key.path("e").asString()));
      parsed.put(key.path("kid").asString(), factory.generatePublic(new RSAPublicKeySpec(n, e)));
    }
    return Map.copyOf(parsed);
  }
}

package investorgame.raising.internal;

import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.spec.X509EncodedKeySpec;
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
 * AdMob이 SSV 콜백에 서명하는 공개 키 (decisions.md 741번). 처음 쓸 때 받아 두고 ads.ssv.keys-ttl마다, 또는 모르는 키 번호가 오면 다시
 * 받는다 (구글은 키를 가끔 바꾼다). 키 목록 꼴: {@code {"keys":[{"keyId":…,"base64":"…"}]}}.
 */
@Component
class AdmobKeys {

  private static final Logger LOG = LoggerFactory.getLogger(AdmobKeys.class);

  /** 모르는 키 번호로 키 목록을 너무 자주 받지 않게: 다시 받고 이만큼은 그대로 쓴다. */
  private static final Duration REFETCH_GAP = Duration.ofMinutes(1);

  private final AdsProperties props;
  private final JsonMapper json;
  private final Clock clock;
  private final HttpClient http =
      HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();

  private Map<Long, PublicKey> keys = Map.of();
  private Instant fetchedAt = Instant.EPOCH;

  AdmobKeys(AdsProperties props, JsonMapper json, Clock clock) {
    this.props = props;
    this.json = json;
    this.clock = clock;
  }

  /** 키 번호의 공개 키. 받지 못했거나 없는 번호면 null. */
  synchronized PublicKey key(long keyId) {
    Instant now = clock.instant();
    boolean stale = now.isAfter(fetchedAt.plus(props.keysTtl()));
    boolean unknown = !keys.containsKey(keyId) && now.isAfter(fetchedAt.plus(REFETCH_GAP));
    if (stale || unknown) {
      fetchedAt = now;
      try {
        keys = parse(fetch());
      } catch (Exception e) {
        LOG.warn("admob-keys fetch failed: {}", e.toString());
      }
    }
    return keys.get(keyId);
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

  Map<Long, PublicKey> parse(String body) throws Exception {
    Map<Long, PublicKey> parsed = new HashMap<>();
    KeyFactory factory = KeyFactory.getInstance("EC");
    for (JsonNode key : json.readTree(body).path("keys")) {
      byte[] der = Base64.getDecoder().decode(key.path("base64").asString());
      parsed.put(key.path("keyId").asLong(), factory.generatePublic(new X509EncodedKeySpec(der)));
    }
    return Map.copyOf(parsed);
  }
}

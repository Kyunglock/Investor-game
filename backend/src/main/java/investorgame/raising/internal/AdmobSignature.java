package investorgame.raising.internal;

import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.PublicKey;
import java.security.Signature;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;
import java.util.function.LongFunction;

/**
 * AdMob SSV 콜백의 서명 확인 (https://developers.google.com/admob/android/ssv). 서명한 내용은 쿼리 문자열의 처음부터
 * {@code &signature=} 앞까지이고, signature와 key_id는 늘 맨 뒤에 온다. 서명은 ECDSA(SHA-256)이고 URL용 base64다.
 */
final class AdmobSignature {

  private static final String SIGNATURE = "&signature=";

  private AdmobSignature() {}

  /** 확인된 콜백의 값. */
  record Callback(String transactionId, String customData, String adUnit) {}

  /**
   * 서명이 맞으면 콜백의 값을, 아니면 빈 값을 돌려준다.
   *
   * @param keys 키 번호로 공개 키를 찾는다. 모르는 번호면 null
   */
  static Optional<Callback> verify(String rawQuery, LongFunction<PublicKey> keys) {
    if (rawQuery == null) return Optional.empty();
    int at = rawQuery.indexOf(SIGNATURE);
    if (at <= 0) return Optional.empty();
    Map<String, String> tail = parse(rawQuery.substring(at + 1));
    String signature = tail.get("signature");
    String keyId = tail.get("key_id");
    if (signature == null || keyId == null) return Optional.empty();
    try {
      PublicKey key = keys.apply(Long.parseLong(keyId));
      if (key == null) return Optional.empty();
      Signature verifier = Signature.getInstance("SHA256withECDSA");
      verifier.initVerify(key);
      verifier.update(rawQuery.substring(0, at).getBytes(StandardCharsets.UTF_8));
      if (!verifier.verify(Base64.getUrlDecoder().decode(signature))) return Optional.empty();
    } catch (IllegalArgumentException | GeneralSecurityException e) {
      return Optional.empty();
    }
    Map<String, String> params = parse(rawQuery.substring(0, at));
    String transactionId = params.get("transaction_id");
    if (transactionId == null || transactionId.isBlank()) return Optional.empty();
    return Optional.of(
        new Callback(
            transactionId,
            params.getOrDefault("custom_data", ""),
            params.getOrDefault("ad_unit", "")));
  }

  private static Map<String, String> parse(String query) {
    Map<String, String> params = new HashMap<>();
    for (String pair : query.split("&")) {
      if (pair.isEmpty()) continue;
      int eq = pair.indexOf('=');
      String name = eq < 0 ? pair : pair.substring(0, eq);
      String value = eq < 0 ? "" : pair.substring(eq + 1);
      params.putIfAbsent(
          URLDecoder.decode(name, StandardCharsets.UTF_8),
          URLDecoder.decode(value, StandardCharsets.UTF_8));
    }
    return params;
  }
}

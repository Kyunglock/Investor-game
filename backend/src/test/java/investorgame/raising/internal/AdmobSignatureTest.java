package investorgame.raising.internal;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.charset.StandardCharsets;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.PrivateKey;
import java.security.Signature;
import java.security.spec.ECGenParameterSpec;
import java.util.Base64;
import org.junit.jupiter.api.Test;

/** AdMob SSV 콜백의 서명 확인 (decisions.md 742번). */
class AdmobSignatureTest {

  static final long KEY_ID = 3335741209L;

  static KeyPair keyPair() throws Exception {
    KeyPairGenerator generator = KeyPairGenerator.getInstance("EC");
    generator.initialize(new ECGenParameterSpec("secp256r1"));
    return generator.generateKeyPair();
  }

  /** AdMob처럼 쿼리 문자열에 서명을 붙인다: 서명한 내용 뒤에 signature, key_id 차례. */
  static String signed(String content, PrivateKey key, long keyId) throws Exception {
    Signature signer = Signature.getInstance("SHA256withECDSA");
    signer.initSign(key);
    signer.update(content.getBytes(StandardCharsets.UTF_8));
    String signature = Base64.getUrlEncoder().withoutPadding().encodeToString(signer.sign());
    return content + "&signature=" + signature + "&key_id=" + keyId;
  }

  static String content(String transactionId, String customData) {
    return "ad_network=5450213213286189855&ad_unit=1234567890&custom_data="
        + customData
        + "&reward_amount=1&reward_item=Reward&timestamp=1765000000000&transaction_id="
        + transactionId
        + "&user_id=";
  }

  @Test
  void 맞는_서명이면_거래와_표를_돌려준다() throws Exception {
    KeyPair pair = keyPair();
    String token = "0b9d2c1e-6f5a-4a51-9c7e-3d2f1a0b9c8d";
    String query = signed(content("tx-1", token), pair.getPrivate(), KEY_ID);

    var callback = AdmobSignature.verify(query, id -> id == KEY_ID ? pair.getPublic() : null);

    assertThat(callback).hasValue(new AdmobSignature.Callback("tx-1", token, "1234567890"));
  }

  @Test
  void 내용을_바꾸거나_다른_키로_서명했거나_키를_모르면_받지_않는다() throws Exception {
    KeyPair pair = keyPair();
    KeyPair other = keyPair();
    String query = signed(content("tx-1", "a"), pair.getPrivate(), KEY_ID);

    assertThat(AdmobSignature.verify(query.replace("tx-1", "tx-2"), id -> pair.getPublic()))
        .isEmpty();
    assertThat(AdmobSignature.verify(query, id -> other.getPublic())).isEmpty();
    assertThat(AdmobSignature.verify(query, id -> null)).isEmpty();
    assertThat(AdmobSignature.verify(content("tx-1", "a"), id -> pair.getPublic())).isEmpty();
    assertThat(AdmobSignature.verify(null, id -> pair.getPublic())).isEmpty();
    assertThat(AdmobSignature.verify(query + "x", id -> pair.getPublic())).isEmpty();
  }

  @Test
  void 쿼리의_값은_디코딩해서_돌려준다() throws Exception {
    KeyPair pair = keyPair();
    String query = signed(content("tx%2F1", "a%20b"), pair.getPrivate(), KEY_ID);

    var callback = AdmobSignature.verify(query, id -> pair.getPublic());

    assertThat(callback.map(AdmobSignature.Callback::transactionId)).hasValue("tx/1");
    assertThat(callback.map(AdmobSignature.Callback::customData)).hasValue("a b");
  }
}

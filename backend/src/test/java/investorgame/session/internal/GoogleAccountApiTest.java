package investorgame.session.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import investorgame.TestcontainersConfiguration;
import investorgame.session.GoogleProperties;
import jakarta.servlet.http.Cookie;
import java.math.BigInteger;
import java.nio.charset.StandardCharsets;
import java.security.KeyPair;
import java.security.KeyPairGenerator;
import java.security.Signature;
import java.security.interfaces.RSAPublicKey;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.Base64;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.json.JsonMapper;

/** 구글 계정 연결 (decisions.md 751번): 묶기, 다른 기기에서 계정의 회사 불러오기, 틀린 토큰, 묶인 세션은 만료되지 않음. */
@SpringBootTest(properties = "google.client-id=test-client.apps.googleusercontent.com")
@Import({TestcontainersConfiguration.class, GoogleAccountApiTest.Keys.class})
class GoogleAccountApiTest {

  static final String CLIENT_ID = "test-client.apps.googleusercontent.com";
  static final String KID = "test-kid";
  static final KeyPair PAIR = keyPair();
  static final KeyPair OTHER = keyPair();

  static KeyPair keyPair() {
    try {
      KeyPairGenerator generator = KeyPairGenerator.getInstance("RSA");
      generator.initialize(2048);
      return generator.generateKeyPair();
    } catch (Exception e) {
      throw new ExceptionInInitializerError(e);
    }
  }

  /** 구글의 키 목록 대신 시험 키를 준다. */
  @TestConfiguration
  static class Keys {
    @Bean
    @Primary
    GoogleKeys testGoogleKeys(GoogleProperties props, JsonMapper json, Clock clock) {
      return new GoogleKeys(props, json, clock) {
        @Override
        String fetch() {
          RSAPublicKey key = (RSAPublicKey) PAIR.getPublic();
          return "{\"keys\":[{\"kty\":\"RSA\",\"kid\":\"%s\",\"n\":\"%s\",\"e\":\"%s\"}]}"
              .formatted(
                  KID, b64(unsigned(key.getModulus())), b64(unsigned(key.getPublicExponent())));
        }
      };
    }
  }

  @Autowired WebApplicationContext context;
  @Autowired JdbcClient jdbc;

  MockMvc mvc;

  @BeforeEach
  void setUp() {
    mvc = MockMvcBuilders.webAppContextSetup(context).build();
  }

  @Test
  void 처음_연결하면_지금_회사가_계정에_묶인다() throws Exception {
    Cookie device = sessionWithCompany();
    String company = companyId(device);
    assertThat(account(device).<Boolean>read("$.linked")).isFalse();
    assertThat(account(device).<String>read("$.googleClientId")).isEqualTo(CLIENT_ID);

    MockHttpServletResponse res = signIn(device, token("sub-first", CLIENT_ID, 3600, PAIR));
    assertThat(res.getStatus()).isEqualTo(200);
    assertThat(JsonPath.<Boolean>read(res.getContentAsString(), "$.switched")).isFalse();
    assertThat(res.getCookie("IG_SESSION")).isNull(); // 쿠키는 그대로
    assertThat(account(device).<Boolean>read("$.linked")).isTrue();
    assertThat(companyId(device)).isEqualTo(company);
  }

  @Test
  void 다른_기기에서_들어오면_계정의_회사를_쓰고_옛_기기는_끊긴다() throws Exception {
    Cookie phone = sessionWithCompany();
    String company = companyId(phone);
    signIn(phone, token("sub-move", CLIENT_ID, 3600, PAIR));

    Cookie newPhone = sessionWithCompany();
    assertThat(companyId(newPhone)).isNotEqualTo(company);
    MockHttpServletResponse res = signIn(newPhone, token("sub-move", CLIENT_ID, 3600, PAIR));
    assertThat(JsonPath.<Boolean>read(res.getContentAsString(), "$.switched")).isTrue();
    Cookie switched = cookie(res);
    assertThat(companyId(switched)).isEqualTo(company);
    assertThat(account(switched).<Boolean>read("$.linked")).isTrue();
    // 옛 기기의 쿠키는 더는 그 회사에 닿지 않는다.
    mvc.perform(get("/api/company").cookie(phone)).andExpect(status().isNotFound());
  }

  @Test
  void 묶인_세션은_오래_쉬어도_만료되지_않는다() throws Exception {
    Cookie device = sessionWithCompany();
    String company = companyId(device);
    signIn(device, token("sub-old", CLIENT_ID, 3600, PAIR));
    jdbc.sql(
            """
            UPDATE session_info SET last_seen_at = :old
            WHERE id = (SELECT session_id FROM session_google_account WHERE sub = 'sub-old')
            """)
        .param("old", OffsetDateTime.now().minusDays(400))
        .update();
    assertThat(companyId(device)).isEqualTo(company);
  }

  @Test
  void 틀린_토큰은_400이다() throws Exception {
    Cookie device = sessionWithCompany();
    assertThat(signIn(device, token("sub-x", "someone-else", 3600, PAIR)).getStatus())
        .isEqualTo(400);
    assertThat(signIn(device, token("sub-x", CLIENT_ID, -3600, PAIR)).getStatus()).isEqualTo(400);
    assertThat(signIn(device, token("sub-x", CLIENT_ID, 3600, OTHER)).getStatus()).isEqualTo(400);
    assertThat(signIn(device, "not-a-token").getStatus()).isEqualTo(400);
    assertThat(account(device).<Boolean>read("$.linked")).isFalse();
  }

  // ── 도우미 ──────────────────────────────────────────────────────────────

  private Cookie sessionWithCompany() throws Exception {
    Cookie c = mvc.perform(post("/api/sessions")).andReturn().getResponse().getCookie("IG_SESSION");
    Cookie session = new Cookie(c.getName(), c.getValue());
    mvc.perform(post("/api/company").cookie(session)).andExpect(status().isCreated());
    return session;
  }

  private String companyId(Cookie session) throws Exception {
    String body =
        mvc.perform(get("/api/company").cookie(session))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    return JsonPath.read(body, "$.companyId");
  }

  private com.jayway.jsonpath.DocumentContext account(Cookie session) throws Exception {
    return JsonPath.parse(
        mvc.perform(get("/api/account").cookie(session))
            .andReturn()
            .getResponse()
            .getContentAsString());
  }

  private MockHttpServletResponse signIn(Cookie session, String idToken) throws Exception {
    return mvc.perform(
            post("/api/account/google")
                .cookie(session)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"idToken\":\"" + idToken + "\"}"))
        .andReturn()
        .getResponse();
  }

  private static Cookie cookie(MockHttpServletResponse res) {
    Cookie c = res.getCookie("IG_SESSION");
    return new Cookie(c.getName(), c.getValue());
  }

  static String token(String sub, String aud, long expiresIn, KeyPair pair) throws Exception {
    long now = System.currentTimeMillis() / 1000;
    String header =
        b64(
            "{\"alg\":\"RS256\",\"kid\":\"%s\",\"typ\":\"JWT\"}"
                .formatted(KID)
                .getBytes(StandardCharsets.UTF_8));
    String claims =
        b64(
            ("{\"iss\":\"https://accounts.google.com\",\"aud\":\"%s\",\"sub\":\"%s\",\"iat\":%d,\"exp\":%d}")
                .formatted(aud, sub, now, now + expiresIn)
                .getBytes(StandardCharsets.UTF_8));
    Signature signer = Signature.getInstance("SHA256withRSA");
    signer.initSign(pair.getPrivate());
    signer.update((header + "." + claims).getBytes(StandardCharsets.US_ASCII));
    return header + "." + claims + "." + b64(signer.sign());
  }

  static String b64(byte[] bytes) {
    return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
  }

  static byte[] unsigned(BigInteger value) {
    byte[] bytes = value.toByteArray();
    if (bytes[0] == 0 && bytes.length > 1) {
      byte[] trimmed = new byte[bytes.length - 1];
      System.arraycopy(bytes, 1, trimmed, 0, trimmed.length);
      return trimmed;
    }
    return bytes;
  }
}

package investorgame.raising.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import investorgame.TestcontainersConfiguration;
import jakarta.servlet.http.Cookie;
import java.security.KeyPair;
import java.time.Clock;
import java.util.Base64;
import java.util.UUID;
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
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.json.JsonMapper;

/** 광고 보상의 서버 측 확인을 켠 서버 (decisions.md 741번): AdMob 콜백으로 확인된 표만 보상한다. */
@SpringBootTest(properties = {"ads.ssv.required=true", "ads.ssv.claim-wait=300ms"})
@Import({TestcontainersConfiguration.class, AdRewardsApiTest.Keys.class})
class AdRewardsApiTest {

  static final KeyPair PAIR;

  static {
    try {
      PAIR = AdmobSignatureTest.keyPair();
    } catch (Exception e) {
      throw new ExceptionInInitializerError(e);
    }
  }

  /** 구글의 키 목록 대신 시험 키를 준다. */
  @TestConfiguration
  static class Keys {
    @Bean
    @Primary
    AdmobKeys testAdmobKeys(AdsProperties props, JsonMapper json, Clock clock) {
      return new AdmobKeys(props, json, clock) {
        @Override
        String fetch() {
          return "{\"keys\":[{\"keyId\":%d,\"base64\":\"%s\"}]}"
              .formatted(
                  AdmobSignatureTest.KEY_ID,
                  Base64.getEncoder().encodeToString(PAIR.getPublic().getEncoded()));
        }
      };
    }
  }

  @Autowired WebApplicationContext context;
  @Autowired JdbcClient jdbc;

  MockMvc mvc;
  Cookie session;

  @BeforeEach
  void setUp() throws Exception {
    mvc = MockMvcBuilders.webAppContextSetup(context).build();
    Cookie cookie =
        mvc.perform(post("/api/sessions")).andReturn().getResponse().getCookie("IG_SESSION");
    session = new Cookie(cookie.getName(), cookie.getValue());
    mvc.perform(post("/api/company").cookie(session)).andExpect(status().isCreated());
  }

  private ResultActions callback(String query) throws Exception {
    return mvc.perform(get("/api/ads/admob/ssv?" + query));
  }

  private ResultActions adDraw(String token) throws Exception {
    String body = token == null ? "{\"ad\":true}" : "{\"ad\":true,\"adToken\":\"" + token + "\"}";
    return mvc.perform(
        post("/api/company/cat/draw")
            .cookie(session)
            .contentType(MediaType.APPLICATION_JSON)
            .content(body));
  }

  private String watched(String token) throws Exception {
    String tx = UUID.randomUUID().toString();
    callback(
            AdmobSignatureTest.signed(
                AdmobSignatureTest.content(tx, token),
                PAIR.getPrivate(),
                AdmobSignatureTest.KEY_ID))
        .andExpect(status().isOk());
    return tx;
  }

  @Test
  void 콜백으로_확인된_표로만_한_번_보상한다() throws Exception {
    String token = UUID.randomUUID().toString();

    adDraw(null).andExpect(status().isBadRequest());
    adDraw(token).andExpect(status().isBadRequest());

    watched(token);
    adDraw(token).andExpect(status().isOk());
    // 같은 표는 두 번 쓰지 못한다.
    adDraw(token).andExpect(status().isBadRequest());
  }

  @Test
  void 같은_거래가_다시_와도_한_줄이고_서명이_틀리면_400이다() throws Exception {
    String token = UUID.randomUUID().toString();
    String query =
        AdmobSignatureTest.signed(
            AdmobSignatureTest.content("tx-again-" + token, token),
            PAIR.getPrivate(),
            AdmobSignatureTest.KEY_ID);

    callback(query).andExpect(status().isOk());
    callback(query).andExpect(status().isOk());
    callback(query.replace("reward_amount=1", "reward_amount=9"))
        .andExpect(status().isBadRequest());
    callback("").andExpect(status().isBadRequest());

    long rows =
        jdbc.sql("SELECT count(*) FROM raising_ad_reward WHERE token = :token")
            .param("token", token)
            .query(Long.class)
            .single();
    assertThat(rows).isEqualTo(1);
  }

  @Test
  void 환생과_광고_스킬도_표를_요구한다() throws Exception {
    mvc.perform(
            post("/api/company/idle/active")
                .cookie(session)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"code\":\"boostFire\",\"ad\":true}"))
        .andExpect(status().isBadRequest());

    String token = UUID.randomUUID().toString();
    watched(token);
    mvc.perform(
            post("/api/company/idle/active")
                .cookie(session)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"code\":\"boostFire\",\"ad\":true,\"adToken\":\"" + token + "\"}"))
        .andExpect(status().isOk());
  }
}

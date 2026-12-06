package investorgame.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import investorgame.TestcontainersConfiguration;
import jakarta.servlet.http.Cookie;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;

/** 접속 신호는 바뀐 조각만 보낸다 (decisions.md 741번). */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class CompanyDeltaApiTest {

  @Autowired WebApplicationContext context;
  @Autowired JsonMapper json;

  MockMvc mvc;
  Cookie session;
  final String runId = UUID.randomUUID().toString();
  long sequence;

  @BeforeEach
  void setUp() throws Exception {
    mvc = MockMvcBuilders.webAppContextSetup(context).build();
    Cookie cookie =
        mvc.perform(post("/api/sessions")).andReturn().getResponse().getCookie(SessionCookies.NAME);
    session = new Cookie(cookie.getName(), cookie.getValue());
    mvc.perform(post("/api/company").cookie(session)).andExpect(status().isCreated());
  }

  private JsonNode beat(String path, String action, Map<String, String> known) throws Exception {
    Map<String, Object> body = new LinkedHashMap<>();
    body.put("runId", runId);
    body.put("sequence", ++sequence);
    body.put("action", action);
    if (known != null) body.put("known", known);
    String res =
        mvc.perform(
                post(path)
                    .cookie(session)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(json.writeValueAsString(body)))
            .andExpect(status().isOk())
            .andReturn()
            .getResponse()
            .getContentAsString();
    return json.readTree(res);
  }

  private static Map<String, String> hashes(JsonNode delta) {
    Map<String, String> out = new LinkedHashMap<>();
    delta.get("hashes").properties().forEach(e -> out.put(e.getKey(), e.getValue().asString()));
    return out;
  }

  /** hashes·gone을 뺀 나머지 칸의 이름. idle·pass는 아래 칸까지 `idle.cats`처럼 잇는다. */
  private static List<String> sent(JsonNode delta) {
    List<String> out = new java.util.ArrayList<>();
    delta
        .properties()
        .forEach(
            e -> {
              if (e.getKey().equals("hashes") || e.getKey().equals("gone")) return;
              if (CompanyDeltas.SPLIT.contains(e.getKey()) && e.getValue().isObject()) {
                e.getValue().propertyNames().forEach(n -> out.add(e.getKey() + "." + n));
              } else {
                out.add(e.getKey());
              }
            });
    return out;
  }

  @Test
  void 지문을_비워_보내면_회사_전체와_지문을_보낸다() throws Exception {
    JsonNode full = beat("/api/company/idle", "start", null);
    JsonNode delta = beat("/api/company/idle", "tick", Map.of());

    ObjectNode company = (ObjectNode) delta.deepCopy();
    company.remove(List.of("hashes", "gone"));
    assertThat(company.propertyNames()).containsExactlyElementsOf(full.propertyNames());
    assertThat(company.get("idle").propertyNames())
        .containsExactlyElementsOf(full.get("idle").propertyNames());
    assertThat(company.get("idle").get("cats")).isEqualTo(full.get("idle").get("cats"));
    assertThat(hashes(delta).keySet()).containsExactlyElementsOf(sent(delta));
    assertThat(delta.get("gone")).isEmpty();
  }

  @Test
  void 지문이_같은_조각은_다시_보내지_않는다() throws Exception {
    JsonNode first = beat("/api/company/idle", "start", Map.of());
    Map<String, String> known = hashes(first);

    JsonNode second = beat("/api/company/idle", "tick", known);

    List<String> sent = sent(second);
    assertThat(sent).doesNotContain("idle.cats", "pass.steps", "gacha", "weapons", "achievements");
    assertThat(sent).contains("idle.sequence");
    assertThat(hashes(second).keySet()).containsExactlyElementsOf(sent);
    assertThat(sent.size()).isLessThan(known.size() / 3);
    assertThat(json.writeValueAsString(second).length())
        .isLessThan(json.writeValueAsString(first).length() / 5);
    assertThat(second.get("gone")).isEmpty();
  }

  @Test
  void 화면이_아는데_없어진_조각은_지우라고_알린다() throws Exception {
    JsonNode delta = beat("/api/company/idle", "start", Map.of("history", "abc"));

    assertThat(delta.get("gone").get(0).asString()).isEqualTo("history");
  }

  @Test
  void 회사_응답에는_쓰지_않는_연표와_시대가_없다() throws Exception {
    JsonNode full = beat("/api/company/idle", "start", null);

    assertThat(full.has("history")).isFalse();
    assertThat(full.has("era")).isFalse();
  }
}

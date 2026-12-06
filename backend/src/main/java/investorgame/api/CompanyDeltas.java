package investorgame.api;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ArrayNode;
import tools.jackson.databind.node.ObjectNode;

/**
 * 접속 신호가 회사 전체 대신 바뀐 조각만 보내게 한다 (decisions.md 741번). 회사 JSON을 조각(최상위 칸, `idle`·`pass`는 그 아래 칸)으로 나눠
 * 조각마다 짧은 지문을 만든다. 화면이 지난 답에서 받은 지문을 실어 보내면 지문이 같은 조각은 빼고 보낸다. 서버는 아무것도 기억하지 않는다: 지문을 안 실으면(처음, 다른
 * 요청으로 회사가 바뀐 뒤) 모든 조각을 보낸다.
 */
@Component
class CompanyDeltas {

  /** 아래 칸까지 나누는 최상위 칸. 매초 바뀌는 값(벌이·벽·남은 초)과 거의 안 바뀌는 큰 값(고양이 목록·패스 단계표)이 같이 들어 있다. */
  static final Set<String> SPLIT = Set.of("idle", "pass");

  private static final int HASH_BYTES = 6;

  private final JsonMapper json;

  CompanyDeltas(JsonMapper json) {
    this.json = json;
  }

  /**
   * 회사와 같은 꼴에 지문이 다르거나 화면이 모르는 칸만 남긴다. `idle`은 바뀐 아래 칸만 담는다. 덧붙는 두 칸:
   *
   * <ul>
   *   <li>{@code hashes}: 실은 조각의 새 지문. 이름은 `capital`, `idle.cats`처럼 점으로 잇는다
   *   <li>{@code gone}: 화면이 지문을 보냈지만 이제 없는 조각(예: `idle`이 null이 되면 `idle.cats` 등). 화면이 지운다
   * </ul>
   */
  ObjectNode of(Object view, Map<String, String> known) {
    Map<String, JsonNode> all = parts(json.valueToTree(view));
    ObjectNode out = json.createObjectNode();
    ObjectNode hashes = json.createObjectNode();
    all.forEach(
        (path, value) -> {
          String hash = hash(json.writeValueAsString(value));
          if (hash.equals(known.get(path))) {
            return;
          }
          hashes.put(path, hash);
          int dot = path.indexOf('.');
          if (dot < 0) {
            out.set(path, value);
          } else {
            String top = path.substring(0, dot);
            ObjectNode parent = out.get(top) instanceof ObjectNode o ? o : out.putObject(top);
            parent.set(path.substring(dot + 1), value);
          }
        });
    out.set("hashes", hashes);
    ArrayNode gone = out.putArray("gone");
    known.keySet().stream().filter(p -> !all.containsKey(p)).sorted().forEach(gone::add);
    return out;
  }

  static Map<String, JsonNode> parts(JsonNode root) {
    Map<String, JsonNode> parts = new LinkedHashMap<>();
    root.properties()
        .forEach(
            top -> {
              JsonNode value = top.getValue();
              if (SPLIT.contains(top.getKey()) && value.isObject()) {
                value
                    .properties()
                    .forEach(sub -> parts.put(top.getKey() + "." + sub.getKey(), sub.getValue()));
              } else {
                parts.put(top.getKey(), value);
              }
            });
    return parts;
  }

  static String hash(String text) {
    try {
      byte[] digest =
          MessageDigest.getInstance("SHA-256").digest(text.getBytes(StandardCharsets.UTF_8));
      return Base64.getUrlEncoder()
          .withoutPadding()
          .encodeToString(java.util.Arrays.copyOf(digest, HASH_BYTES));
    } catch (NoSuchAlgorithmException e) {
      throw new IllegalStateException(e);
    }
  }
}

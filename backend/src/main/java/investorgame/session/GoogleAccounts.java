package investorgame.session;

import java.util.Optional;
import java.util.UUID;

/** 익명 세션을 구글 계정에 묶는다 (decisions.md 751번). 회사는 세션에 묶여 있으므로 세션을 묶으면 회사가 따라온다. 연결된 세션은 만료되지 않는다. */
public interface GoogleAccounts {

  /** 계정 연결이 켜져 있으면 앱이 쓸 클라이언트 ID. */
  Optional<String> clientId();

  /** 이 세션이 구글 계정에 묶여 있는지. */
  boolean linked(UUID sessionId);

  /**
   * 구글 ID 토큰으로 들어온다. 그 계정에 묶인 세션이 있으면 그 세션의 새 토큰을 준다: 이 기기의 회사는 버리고 계정 쪽 회사를 쓴다(사용자 선택). 다른 기기가 쓰던
   * 토큰은 더는 통하지 않는다(한 번에 기기 하나). 묶인 세션이 없으면 지금 세션을 묶는다. 지금 세션이 없거나 이미 다른 계정에 묶여 있으면 새 세션을 만들어 묶는다.
   *
   * @throws investorgame.common.error.InvalidRequestException 토큰이 올바르지 않을 때
   * @throws investorgame.common.error.NotFoundException 계정 연결이 꺼져 있을 때
   */
  GoogleSignIn signIn(Optional<UUID> currentSession, String idToken, String ip);

  /**
   * @param sessionId 이제 이 기기가 쓰는 세션
   * @param token 쿠키를 바꿔야 하면 새 토큰, 지금 쿠키 그대로면 null
   * @param switched 다른 회사(계정 쪽)로 바뀌었는지
   */
  record GoogleSignIn(UUID sessionId, String token, boolean switched) {}
}

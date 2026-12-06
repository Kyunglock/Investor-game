package investorgame.session.internal;

import investorgame.common.error.NotFoundException;
import investorgame.session.GoogleAccounts;
import investorgame.session.GoogleProperties;
import investorgame.session.SessionService;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class JdbcGoogleAccounts implements GoogleAccounts {

  private final JdbcClient jdbc;
  private final Clock clock;
  private final GoogleProperties props;
  private final GoogleIdTokens tokens;
  private final SessionService sessions;

  JdbcGoogleAccounts(
      JdbcClient jdbc,
      Clock clock,
      GoogleProperties props,
      GoogleIdTokens tokens,
      SessionService sessions) {
    this.jdbc = jdbc;
    this.clock = clock;
    this.props = props;
    this.tokens = tokens;
    this.sessions = sessions;
  }

  @Override
  public Optional<String> clientId() {
    return props.enabled() ? Optional.of(props.clientId()) : Optional.empty();
  }

  @Override
  @Transactional(readOnly = true)
  public boolean linked(UUID sessionId) {
    return accountOf(sessionId).isPresent();
  }

  @Override
  @Transactional
  public GoogleSignIn signIn(Optional<UUID> currentSession, String idToken, String ip) {
    if (!props.enabled()) throw new NotFoundException("구글 계정 연결이 꺼져 있다");
    String sub = tokens.subject(idToken);

    Optional<UUID> linkedSession =
        jdbc.sql("SELECT session_id FROM session_google_account WHERE sub = :sub")
            .param("sub", sub)
            .query(UUID.class)
            .optional();
    if (linkedSession.isPresent()) {
      UUID id = linkedSession.get();
      if (currentSession.filter(id::equals).isPresent()) {
        return new GoogleSignIn(id, null, false);
      }
      // 계정 쪽 회사를 쓴다: 그 세션에 새 토큰을 준다. 전에 쓰던 기기의 토큰은 더는 통하지 않는다.
      String token = SessionTokens.newToken();
      jdbc.sql(
              """
              UPDATE session_info
              SET token_hash = :tokenHash, last_seen_at = :now, last_ip = COALESCE(:ip, last_ip)
              WHERE id = :id
              """)
          .param("tokenHash", SessionTokens.hash(token))
          .param("now", now())
          .param("ip", ip)
          .param("id", id)
          .update();
      return new GoogleSignIn(id, token, true);
    }

    // 처음 연결: 지금 세션(과 회사)을 묶는다. 세션이 없거나 이미 다른 계정에 묶였으면 새 세션을 묶는다.
    Optional<UUID> free = currentSession.filter(id -> accountOf(id).isEmpty());
    UUID id;
    String token = null;
    if (free.isPresent()) {
      id = free.get();
    } else {
      var issued = sessions.issue(ip);
      id = issued.sessionId();
      token = issued.token();
    }
    jdbc.sql(
            """
            INSERT INTO session_google_account (sub, session_id, created_at)
            VALUES (:sub, :sessionId, :now)
            """)
        .param("sub", sub)
        .param("sessionId", id)
        .param("now", now())
        .update();
    return new GoogleSignIn(id, token, token != null);
  }

  private Optional<String> accountOf(UUID sessionId) {
    return jdbc.sql("SELECT sub FROM session_google_account WHERE session_id = :id")
        .param("id", sessionId)
        .query(String.class)
        .optional();
  }

  private OffsetDateTime now() {
    return OffsetDateTime.ofInstant(clock.instant(), ZoneOffset.UTC);
  }
}

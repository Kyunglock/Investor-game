package investorgame.session.internal;

import investorgame.session.IssuedSession;
import investorgame.session.SessionProperties;
import investorgame.session.SessionService;
import investorgame.session.SessionSummary;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class JdbcSessionService implements SessionService {

  private static final int TOKEN_BYTES = 32;

  private final JdbcClient jdbc;
  private final Clock clock;
  private final SessionProperties properties;
  private final SecureRandom secureRandom = new SecureRandom();

  JdbcSessionService(JdbcClient jdbc, Clock clock, SessionProperties properties) {
    this.jdbc = jdbc;
    this.clock = clock;
    this.properties = properties;
  }

  @Override
  @Transactional
  public IssuedSession issue(String ip) {
    UUID id = UUID.randomUUID();
    String token = newToken();
    OffsetDateTime now = now();
    jdbc.sql(
            """
            INSERT INTO session_info (id, token_hash, created_at, last_seen_at, first_ip, last_ip)
            VALUES (:id, :tokenHash, :now, :now, :ip, :ip)
            """)
        .param("id", id)
        .param("tokenHash", hash(token))
        .param("now", now)
        .param("ip", ip)
        .update();
    return new IssuedSession(id, token);
  }

  /**
   * 유효한 세션이면 그 ID. 마지막 접속 시각과 IP는 지난 기록에서 touchInterval(한 시간)이 지났을 때만 고쳐 쓴다 (decisions.md 744번): 1초
   * 접속 신호마다 한 줄씩 쓰던 것을 없앤다. 만료(ttl 30일)는 그만큼 일찍 올 수 있지만 한 시간이라 티가 나지 않는다.
   */
  @Override
  @Transactional
  public Optional<UUID> resolve(String token, String ip) {
    OffsetDateTime now = now();
    String tokenHash = hash(token);
    Optional<Seen> seen =
        jdbc.sql(
                """
                SELECT id, last_seen_at FROM session_info
                WHERE token_hash = :tokenHash AND last_seen_at > :expiredBefore
                """)
            .param("tokenHash", tokenHash)
            .param("expiredBefore", now.minus(properties.ttl()))
            .query(
                (rs, i) ->
                    new Seen(
                        rs.getObject("id", UUID.class),
                        rs.getObject("last_seen_at", OffsetDateTime.class)))
            .optional();
    seen.filter(s -> !s.lastSeenAt().isAfter(now.minus(properties.touchInterval())))
        .ifPresent(
            s ->
                jdbc.sql(
                        """
                        UPDATE session_info
                        SET last_seen_at = :now, last_ip = COALESCE(:ip, last_ip)
                        WHERE id = :id
                        """)
                    .param("now", now)
                    .param("ip", ip)
                    .param("id", s.id())
                    .update());
    return seen.map(Seen::id);
  }

  private record Seen(UUID id, OffsetDateTime lastSeenAt) {}

  @Override
  @Transactional(readOnly = true)
  public List<SessionSummary> recent(int limit) {
    return jdbc.sql(
            """
            SELECT id, created_at, last_seen_at, first_ip, last_ip FROM session_info
            ORDER BY last_seen_at DESC
            LIMIT :limit
            """)
        .param("limit", limit)
        .query(SessionSummary.class)
        .list();
  }

  private OffsetDateTime now() {
    return OffsetDateTime.ofInstant(clock.instant(), ZoneOffset.UTC);
  }

  private String newToken() {
    byte[] bytes = new byte[TOKEN_BYTES];
    secureRandom.nextBytes(bytes);
    return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
  }

  private static String hash(String token) {
    try {
      byte[] digest =
          MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
      return HexFormat.of().formatHex(digest);
    } catch (NoSuchAlgorithmException e) {
      throw new IllegalStateException("모든 JVM은 SHA-256을 제공해야 한다", e);
    }
  }
}

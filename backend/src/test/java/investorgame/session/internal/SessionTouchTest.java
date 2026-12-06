package investorgame.session.internal;

import static org.assertj.core.api.Assertions.assertThat;

import investorgame.TestcontainersConfiguration;
import investorgame.session.IssuedSession;
import investorgame.session.SessionProperties;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;

/** 마지막 접속 시각과 IP는 한 시간에 한 번만 다시 적는다 (decisions.md 744번). */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class SessionTouchTest {

  @Autowired JdbcClient jdbc;
  @Autowired SessionProperties properties;

  /** 손으로 돌리는 시계. */
  static class Hands extends Clock {
    Instant at = Instant.parse("2026-12-06T00:00:00Z");

    @Override
    public ZoneId getZone() {
      return ZoneOffset.UTC;
    }

    @Override
    public Clock withZone(ZoneId zone) {
      return this;
    }

    @Override
    public Instant instant() {
      return at;
    }
  }

  @Test
  void 한_시간_안의_요청은_접속_시각과_IP를_다시_적지_않는다() {
    Hands clock = new Hands();
    JdbcSessionService sessions = new JdbcSessionService(jdbc, clock, properties);
    Instant issuedAt = clock.at;
    IssuedSession issued = sessions.issue("1.1.1.1");

    clock.at = issuedAt.plus(Duration.ofMinutes(59));
    assertThat(sessions.resolve(issued.token(), "2.2.2.2")).contains(issued.sessionId());
    assertThat(lastSeen(issued.sessionId())).isEqualTo(issuedAt);
    assertThat(lastIp(issued.sessionId())).isEqualTo("1.1.1.1");

    clock.at = issuedAt.plus(Duration.ofHours(1));
    assertThat(sessions.resolve(issued.token(), "2.2.2.2")).contains(issued.sessionId());
    assertThat(lastSeen(issued.sessionId())).isEqualTo(clock.at);
    assertThat(lastIp(issued.sessionId())).isEqualTo("2.2.2.2");
  }

  @Test
  void 만료는_마지막으로_적은_시각부터_센다() {
    Hands clock = new Hands();
    JdbcSessionService sessions = new JdbcSessionService(jdbc, clock, properties);
    Instant issuedAt = clock.at;
    IssuedSession issued = sessions.issue(null);

    // 한 시간이 지난 요청이 접속 시각을 새로 적어, 처음 발급부터 30일이 지나도 살아 있다.
    clock.at = issuedAt.plus(Duration.ofDays(29));
    assertThat(sessions.resolve(issued.token(), null)).isPresent();
    clock.at = issuedAt.plus(Duration.ofDays(31));
    assertThat(sessions.resolve(issued.token(), null)).isPresent();

    clock.at = clock.at.plus(properties.ttl()).plusSeconds(1);
    assertThat(sessions.resolve(issued.token(), null)).isEmpty();
  }

  private Instant lastSeen(UUID id) {
    return jdbc.sql("SELECT last_seen_at FROM session_info WHERE id = :id")
        .param("id", id)
        .query(OffsetDateTime.class)
        .single()
        .toInstant();
  }

  private String lastIp(UUID id) {
    return jdbc.sql("SELECT last_ip FROM session_info WHERE id = :id")
        .param("id", id)
        .query(String.class)
        .single();
  }
}

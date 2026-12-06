package investorgame.raising.internal;

import java.time.Clock;
import java.time.OffsetDateTime;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** raising_ad_reward. AdMob이 확인해 준 광고 시청(표 하나에 한 줄)과 그 표를 어느 세션이 썼는지 (decisions.md 742번). */
@Repository
class AdRewardRepository {

  private final JdbcClient jdbc;
  private final Clock clock;

  AdRewardRepository(JdbcClient jdbc, Clock clock) {
    this.jdbc = jdbc;
    this.clock = clock;
  }

  /** 확인된 시청을 적는다. 같은 거래나 같은 표가 이미 있으면 그대로 둔다. */
  void record(String transactionId, String token, String adUnit) {
    jdbc.sql(
            """
            INSERT INTO raising_ad_reward (transaction_id, token, ad_unit, verified_at)
            VALUES (:transactionId, :token, :adUnit, :now)
            ON CONFLICT DO NOTHING
            """)
        .param("transactionId", transactionId)
        .param("token", token)
        .param("adUnit", adUnit)
        .param("now", OffsetDateTime.now(clock))
        .update();
  }

  /** 확인됐고 아직 쓰지 않은 표를 이 세션이 쓴다. 썼으면 true. */
  boolean claim(String token, UUID sessionId) {
    return jdbc.sql(
                """
                UPDATE raising_ad_reward SET claimed_by = :sessionId, claimed_at = :now
                WHERE token = :token AND claimed_by IS NULL
                """)
            .param("token", token)
            .param("sessionId", sessionId)
            .param("now", OffsetDateTime.now(clock))
            .update()
        == 1;
  }
}

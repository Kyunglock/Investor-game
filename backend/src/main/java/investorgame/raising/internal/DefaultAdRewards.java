package investorgame.raising.internal;

import investorgame.common.error.InvalidRequestException;
import investorgame.raising.AdRewards;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/** AdMob 서버 측 확인 (decisions.md 742번). */
@Service
class DefaultAdRewards implements AdRewards {

  private static final Logger PLAY = LoggerFactory.getLogger("investorgame.play");

  /** 앱이 만드는 표는 UUID다. 콜백과 보상 요청 어느 쪽이든 이 꼴이 아니면 적지도 쓰지도 않는다. */
  private static final Pattern TOKEN = Pattern.compile("[0-9a-fA-F-]{36}");

  private static final long POLL_MS = 250;

  private final AdsProperties props;
  private final AdmobKeys keys;
  private final AdRewardRepository rewards;

  DefaultAdRewards(AdsProperties props, AdmobKeys keys, AdRewardRepository rewards) {
    this.props = props;
    this.keys = keys;
    this.rewards = rewards;
  }

  @Override
  public boolean verify(String rawQuery) {
    Optional<AdmobSignature.Callback> callback = AdmobSignature.verify(rawQuery, keys::key);
    if (callback.isEmpty()) {
      PLAY.info("ad-ssv rejected");
      return false;
    }
    AdmobSignature.Callback c = callback.get();
    // AdMob 콘솔의 "확인" 단추가 보내는 시험 콜백에는 표가 없다: 서명만 맞으면 받아 준다.
    if (TOKEN.matcher(c.customData()).matches()) {
      rewards.record(c.transactionId(), c.customData(), c.adUnit());
    }
    PLAY.info("ad-ssv verified transaction={} unit={}", c.transactionId(), c.adUnit());
    return true;
  }

  @Override
  public boolean claim(UUID sessionId, boolean ad, String token) {
    if (!ad) return false;
    boolean valid = token != null && TOKEN.matcher(token).matches();
    if (!props.required()) {
      // 아직 화면의 말을 믿는다(589번). 확인이 실제로 도는지 보려고 표를 쓰고 기록만 남긴다.
      if (valid) {
        PLAY.info("ad-claim session={} verified={}", sessionId, rewards.claim(token, sessionId));
      }
      return true;
    }
    if (valid && waitAndClaim(token, sessionId)) return true;
    PLAY.info("ad-claim session={} verified=false token={}", sessionId, valid);
    throw new InvalidRequestException("광고 시청을 확인하지 못했어요. 잠시 후 다시 시도해 주세요.");
  }

  /** AdMob의 콜백은 광고가 닫힌 뒤 조금 늦게 올 수 있다: ads.ssv.claim-wait까지 기다린다. */
  private boolean waitAndClaim(String token, UUID sessionId) {
    long deadline = System.nanoTime() + props.claimWait().toNanos();
    while (true) {
      if (rewards.claim(token, sessionId)) return true;
      if (System.nanoTime() >= deadline) return false;
      try {
        Thread.sleep(POLL_MS);
      } catch (InterruptedException e) {
        Thread.currentThread().interrupt();
        return false;
      }
    }
  }
}

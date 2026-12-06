package investorgame.raising;

import java.util.UUID;

/**
 * 보상형 광고를 서버에서 확인한다 (AdMob 서버 측 확인 SSV, decisions.md 741번, #888).
 *
 * <p>앱은 광고를 받을 때 광고마다 새 표(customData)를 실어 보낸다. 광고를 끝까지 보면 AdMob이 서버의 콜백 주소를 부르고({@link #verify}),
 * 서버는 구글의 공개 키로 서명을 확인해 그 표를 적어 둔다. 앱은 보상을 청할 때 같은 표(adToken)를 보내고({@link #claim}), 서버는 적어 둔 표를 한
 * 번만 쓴다.
 */
public interface AdRewards {

  /**
   * AdMob이 부른 콜백의 쿼리 문자열(디코딩하지 않은 그대로)을 확인한다. 서명이 맞으면 표를 적어 두고 true, 맞지 않으면 false. 같은 거래를 다시 불러도
   * true다(AdMob은 응답을 받지 못하면 다시 부른다).
   */
  boolean verify(String rawQuery);

  /**
   * 광고 보상 요청(ad가 참)을 받아도 되는가. 확인을 켰으면(ads.ssv.required) 확인된 표를 한 번 쓴다: 콜백이 늦으면 잠깐 기다리고, 끝내 없으면
   * 400이다. 확인을 끄면 전처럼 ad를 믿되, 표가 확인됐는지 기록만 남긴다. ad가 거짓이면 아무것도 하지 않고 false다.
   */
  boolean claim(UUID sessionId, boolean ad, String token);
}

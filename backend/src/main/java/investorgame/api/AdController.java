package investorgame.api;

import investorgame.raising.AdRewards;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * AdMob 서버 측 확인(SSV) 콜백 (decisions.md 742번). 광고를 끝까지 보면 AdMob이 이 주소를 GET으로 부른다. 서명이 맞으면 200, 아니면
 * 400. AdMob 콘솔의 광고 단위 설정에 {@code https://<운영 주소>/api/ads/admob/ssv}를 적는다.
 */
@RestController
class AdController {

  private final AdRewards ads;

  AdController(AdRewards ads) {
    this.ads = ads;
  }

  @GetMapping("/api/ads/admob/ssv")
  ResponseEntity<Void> admobSsv(HttpServletRequest request) {
    // 서명은 디코딩하지 않은 쿼리 문자열에 걸려 있다: 매개변수를 다시 엮지 않고 받은 그대로 넘긴다.
    return ads.verify(request.getQueryString())
        ? ResponseEntity.ok().build()
        : ResponseEntity.badRequest().build();
  }
}

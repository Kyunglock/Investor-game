/**
 * 광고 표 (decisions.md 741번). 앱은 보상형 광고를 받을 때 광고마다 새 표를 AdMob에 실어 보내고, 끝까지 보면 AdMob이 그 표를 서버에 알린다.
 * 광고를 끝까지 본 직후 `keepAdToken`으로 표를 맡겨 두면, 이어 보내는 광고 보상 요청(뽑기·스킬·환생)이 `adBody`로 표를 실어 간다. 표는 한 번만 쓴다.
 *
 * 광고 SDK가 없는 곳(브라우저)에서는 표가 없다: 서버가 확인을 켜 두지 않았으면 전처럼 ad만으로 받는다.
 */
let token: string | null = null

export function keepAdToken(value: string | null) {
  token = value
}

/** 광고 보상 요청의 몸통에 넣을 값. ad가 참이면 맡겨 둔 표를 꺼내 싣는다. */
export function adBody(ad: boolean): { ad: boolean; adToken?: string } {
  if (!ad) return { ad }
  const adToken = token
  token = null
  return adToken ? { ad, adToken } : { ad }
}

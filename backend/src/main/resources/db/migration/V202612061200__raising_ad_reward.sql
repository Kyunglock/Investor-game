-- AdMob이 확인해 준 광고 시청 (decisions.md 741번). 앱이 광고마다 만든 표(token)를 콜백이 실어 오고, 보상 요청이 그 표를 한 번 쓴다.
CREATE TABLE raising_ad_reward (
  transaction_id text PRIMARY KEY,
  token text NOT NULL UNIQUE,
  ad_unit text NOT NULL,
  verified_at timestamptz NOT NULL,
  claimed_by uuid,
  claimed_at timestamptz
);

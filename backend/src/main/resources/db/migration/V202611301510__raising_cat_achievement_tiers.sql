-- 종전 5단계는 45종 완주 보상까지 받은 회사다. 새 중간 보상도 이미 받은 몫에 들어 있다.
UPDATE raising_company
SET state = jsonb_set(state, '{achieved,cats}', '9'::jsonb)
WHERE state #> '{achieved,cats}' = '5'::jsonb;

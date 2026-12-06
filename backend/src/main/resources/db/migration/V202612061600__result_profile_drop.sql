-- 옛 행동 프로필(result_profile)과 그것만 쓰던 pgvector 확장을 지운다 (decisions.md 743번).
-- 코드는 #292에서 이미 걷어냈다. 이 표를 만들던 V202610271500__result_profile.sql은 지웠으므로
-- 새 DB에는 처음부터 없고(IF EXISTS), 그 파일이 적용된 DB에서만 실제로 지운다.
-- 이제 일반 PostgreSQL에서 돈다.
DROP TABLE IF EXISTS result_profile;
DROP EXTENSION IF EXISTS vector;

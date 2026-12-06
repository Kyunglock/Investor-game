-- 구글 계정 연결 (decisions.md 751번). 구글 계정(sub) 하나에 세션 하나. 연결된 세션은 만료되지 않는다.
-- 이메일·이름은 받지 않는다: 계정을 알아보는 데는 sub만 있으면 된다.
CREATE TABLE session_google_account (
    sub        TEXT        PRIMARY KEY,
    session_id UUID        NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL
);

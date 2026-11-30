CREATE TABLE account (
    id UUID PRIMARY KEY,
    email VARCHAR(254) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,
    display_name VARCHAR(120) NOT NULL,
    role VARCHAR(16) NOT NULL CHECK (role IN ('STUDENT', 'MANAGER', 'ADMIN')),
    blocked BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE auth_session (
    token_hash CHAR(64) PRIMARY KEY,
    account_id UUID NOT NULL REFERENCES account (id) ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX auth_session_account_idx ON auth_session (account_id);
CREATE INDEX auth_session_expiry_idx ON auth_session (expires_at);

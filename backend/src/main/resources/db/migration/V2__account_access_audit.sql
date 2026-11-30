CREATE TABLE account_access_audit (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    actor_id UUID NOT NULL REFERENCES account (id),
    account_id UUID NOT NULL REFERENCES account (id),
    old_role VARCHAR(16) NOT NULL,
    new_role VARCHAR(16) NOT NULL,
    old_blocked BOOLEAN NOT NULL,
    new_blocked BOOLEAN NOT NULL,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

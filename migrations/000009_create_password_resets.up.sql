-- One row per "forgot password" mail. Only a SHA-256 hash of the link's token
-- is stored, so someone who reads this table cannot use the links. A row is
-- deleted when its link is used; deleting a user deletes their rows too.
CREATE TABLE password_resets (
    token_hash TEXT PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at TIMESTAMPTZ NOT NULL
);

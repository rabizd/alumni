package model

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"time"

	"github.com/jackc/pgx/v5"
)

// ResetLength is how long a password-reset link works.
const ResetLength = time.Hour

// PasswordResetStore reads and writes the password_resets table, from
// migrations/000009_create_password_resets.up.sql.
type PasswordResetStore struct{}

var PasswordResets = &PasswordResetStore{}

// hashToken is what the table stores instead of the token itself.
func hashToken(token string) string {
	sum := sha256.Sum256([]byte(token))
	return hex.EncodeToString(sum[:])
}

// Create makes a new reset token for the user and returns it; it goes into
// the link in the mail. The user's older links stop working.
func (s *PasswordResetStore) Create(userID int) (string, error) {
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	token := hex.EncodeToString(b)

	tx, err := db.Begin(context.Background())
	if err != nil {
		return "", err
	}
	defer tx.Rollback(context.Background())
	if _, err := tx.Exec(context.Background(), "DELETE FROM password_resets WHERE user_id = $1", userID); err != nil {
		return "", err
	}
	if _, err := tx.Exec(context.Background(),
		"INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES ($1, $2, $3)",
		hashToken(token), userID, time.Now().Add(ResetLength)); err != nil {
		return "", err
	}
	return token, tx.Commit(context.Background())
}

// Valid reports whether the token belongs to a link that is not used or expired.
func (s *PasswordResetStore) Valid(token string) (bool, error) {
	var userID int
	err := db.QueryRow(context.Background(),
		"SELECT user_id FROM password_resets WHERE token_hash = $1 AND expires_at > now()",
		hashToken(token)).Scan(&userID)
	if errors.Is(err, pgx.ErrNoRows) {
		return false, nil
	}
	return err == nil, err
}

// Use sets the new password hash for the token's user, deletes the user's
// reset links and signs them out everywhere, all at once. The bool is false
// when the token is unknown or expired.
func (s *PasswordResetStore) Use(token, passwordHash string) (bool, error) {
	ctx := context.Background()
	tx, err := db.Begin(ctx)
	if err != nil {
		return false, err
	}
	defer tx.Rollback(ctx)

	var userID int
	err = tx.QueryRow(ctx,
		"DELETE FROM password_resets WHERE token_hash = $1 AND expires_at > now() RETURNING user_id",
		hashToken(token)).Scan(&userID)
	if errors.Is(err, pgx.ErrNoRows) {
		return false, nil
	}
	if err != nil {
		return false, err
	}
	if _, err := tx.Exec(ctx, "UPDATE users SET password_hash = $1 WHERE id = $2", passwordHash, userID); err != nil {
		return false, err
	}
	if _, err := tx.Exec(ctx, "DELETE FROM password_resets WHERE user_id = $1", userID); err != nil {
		return false, err
	}
	if _, err := tx.Exec(ctx, "DELETE FROM sessions WHERE user_id = $1", userID); err != nil {
		return false, err
	}
	return true, tx.Commit(ctx)
}

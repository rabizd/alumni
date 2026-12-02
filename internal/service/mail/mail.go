// Package mail is the first outside service: it sends email. Controllers call
// Send or SendLater; they do not know whether the mail goes out through
// Mailtrap or only to the terminal.
package mail

import (
	"log"
	"os"
	"strings"
)

// Mailer sends one plain-text mail.
type Mailer interface {
	Send(to, subject, body string) error
}

// current is the mailer Send uses. Setup picks it at startup; until then, and
// when there is no Mailtrap token, mails only go to the log.
var current Mailer = logMailer{}

// Setup chooses the mailer. The Mailtrap API token is a secret, so it is not
// an environment variable: it is read from the file MAILTRAP_API_TOKEN_FILE
// points at (secrets/mailtrap_api_token.txt), like the database password.
// A missing or empty file means mails are only logged.
func Setup() error {
	token, err := os.ReadFile(env("MAILTRAP_API_TOKEN_FILE", "secrets/mailtrap_api_token.txt"))
	if err != nil || strings.TrimSpace(string(token)) == "" {
		log.Print("mail: no Mailtrap API token, mails are only logged")
		return nil
	}
	m, err := newMailtrapMailer(strings.TrimSpace(string(token)),
		env("MAIL_FROM", "hello@demomailtrap.co"),
		env("MAIL_FROM_NAME", "İÜ Mezun Ağı"))
	if err != nil {
		return err
	}
	current = m
	return nil
}

// Send sends a mail with the chosen mailer.
func Send(to, subject, body string) error {
	return current.Send(to, subject, body)
}

// SendLater sends in the background, so a slow or broken mail service never
// holds up or breaks the request. A failure is only logged.
func SendLater(to, subject, body string) {
	go func() {
		if err := Send(to, subject, body); err != nil {
			log.Printf("mail to %s (%q): %v", to, subject, err)
		}
	}()
}

func env(key, fallback string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return fallback
}

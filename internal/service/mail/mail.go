// Package mail is the first outside service: it sends email. Controllers call
// Send or SendLater; they do not know whether the mail goes out through
// Gmail (SMTP), Mailtrap, or only to the terminal.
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

// Setup chooses the mailer, in this order:
//  1. SMTP_HOST is set: send over SMTP (Gmail). The password is read from
//     SMTP_PASSWORD_FILE (secrets/smtp_password.txt).
//  2. secrets/mailtrap_api_token.txt is not empty: send through Mailtrap.
//  3. Otherwise mails are only logged.
//
// Passwords and tokens are secrets, so they are files, not environment
// variables, like the database password.
func Setup() error {
	fromName := env("MAIL_FROM_NAME", "İÜ Mezun Ağı")

	if host := os.Getenv("SMTP_HOST"); host != "" {
		password, err := os.ReadFile(env("SMTP_PASSWORD_FILE", "secrets/smtp_password.txt"))
		if err != nil {
			return err
		}
		current = smtpMailer{
			host:     host,
			port:     env("SMTP_PORT", "587"),
			user:     os.Getenv("SMTP_USER"),
			password: strings.TrimSpace(string(password)),
			fromName: fromName,
		}
		log.Printf("mail: sending over SMTP (%s)", host)
		return nil
	}

	token, err := os.ReadFile(env("MAILTRAP_API_TOKEN_FILE", "secrets/mailtrap_api_token.txt"))
	if err != nil || strings.TrimSpace(string(token)) == "" {
		log.Print("mail: no SMTP_HOST and no Mailtrap API token, mails are only logged")
		return nil
	}
	m, err := newMailtrapMailer(strings.TrimSpace(string(token)), env("MAIL_FROM", "hello@demomailtrap.co"), fromName)
	if err != nil {
		return err
	}
	current = m
	log.Print("mail: sending through Mailtrap")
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

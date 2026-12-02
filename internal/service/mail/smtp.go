package mail

import (
	"fmt"
	"mime"
	"net/smtp"
	"time"
)

// smtpMailer sends through an SMTP server, for example Gmail
// (smtp.gmail.com:587 with an app password). It reaches every address
// without a domain of our own.
type smtpMailer struct {
	host, port, user, password, fromName string
}

func (m smtpMailer) Send(to, subject, body string) error {
	// Headers must be ASCII, so Turkish text is encoded (=?utf-8?q?...?=).
	msg := "From: " + mime.QEncoding.Encode("utf-8", m.fromName) + " <" + m.user + ">\r\n" +
		"To: " + to + "\r\n" +
		"Subject: " + mime.QEncoding.Encode("utf-8", subject) + "\r\n" +
		"Date: " + time.Now().Format(time.RFC1123Z) + "\r\n" +
		"MIME-Version: 1.0\r\n" +
		"Content-Type: text/plain; charset=utf-8\r\n" +
		"\r\n" + body

	// SendMail switches to TLS (STARTTLS) before it sends the password.
	auth := smtp.PlainAuth("", m.user, m.password, m.host)
	if err := smtp.SendMail(m.host+":"+m.port, auth, m.user, []string{to}, []byte(msg)); err != nil {
		return fmt.Errorf("smtp %s:%s: %w", m.host, m.port, err)
	}
	return nil
}

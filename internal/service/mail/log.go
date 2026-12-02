package mail

import "fmt"

// logMailer sends nothing: it prints the mail to the terminal. It is used
// when there is no Mailtrap token, so the app runs without a mail account.
type logMailer struct{}

func (logMailer) Send(to, subject, body string) error {
	fmt.Printf("mail (not sent, no Mailtrap token)\n  to: %s\n  subject: %s\n%s\n", to, subject, body)
	return nil
}

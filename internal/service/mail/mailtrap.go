package mail

import (
	"context"
	"time"

	"github.com/mailtrap/mailtrap-go"
)

// mailtrapMailer sends through Mailtrap's Email API. The sent mails show up
// at https://mailtrap.io/sending/email_logs.
type mailtrapMailer struct {
	client *mailtrap.Client
	from   mailtrap.Address
}

func newMailtrapMailer(token, fromEmail, fromName string) (mailtrapMailer, error) {
	client, err := mailtrap.NewClient(token)
	if err != nil {
		return mailtrapMailer{}, err
	}
	return mailtrapMailer{client: client, from: mailtrap.Address{Email: fromEmail, Name: fromName}}, nil
}

func (m mailtrapMailer) Send(to, subject, body string) error {
	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()
	_, _, err := m.client.Send(ctx, &mailtrap.SendRequest{
		From:     m.from,
		To:       []mailtrap.Address{{Email: to}},
		Subject:  subject,
		Text:     body,
		Category: "Alumni",
	})
	return err
}

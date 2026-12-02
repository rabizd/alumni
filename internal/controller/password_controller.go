package controller

import (
	"fmt"
	"net/http"
	"os"
	"strings"
	"unicode/utf8"

	"golang.org/x/crypto/bcrypt"

	"github.com/rabizd/alumni/internal/model"
	"github.com/rabizd/alumni/internal/service/mail"
	"github.com/rabizd/alumni/internal/view"
)

// PasswordController serves "forgot password": /forgot-password asks for an
// email and mails a one-time link, /reset-password?token=... sets a new password.
type PasswordController struct{}

// passwordForm is what forgot_password.html and reset_password.html need.
type passwordForm struct {
	Email string
	Token string
	Sent  bool
	Error string
}

// ShowForgot: GET /forgot-password -> the email form
func (PasswordController) ShowForgot(w http.ResponseWriter, r *http.Request) {
	view.HTML(w, r, http.StatusOK, "forgot_password.html", passwordForm{})
}

// SendLink: POST /forgot-password -> mail a reset link if the email has an
// account. The page says the same thing either way, so it does not tell a
// stranger which emails are registered.
func (PasswordController) SendLink(w http.ResponseWriter, r *http.Request) {
	email := strings.TrimSpace(r.FormValue("email"))
	u, _, found, err := model.Users.FindForLogin(email)
	if err != nil {
		dbError(w, err)
		return
	}
	if found {
		token, err := model.PasswordResets.Create(u.ID)
		if err != nil {
			dbError(w, err)
			return
		}
		mail.SendLater(u.Email, "İÜ Mezun Ağı: şifre sıfırlama", resetMail(u, appURL()+"/reset-password?token="+token))
	}
	view.HTML(w, r, http.StatusOK, "forgot_password.html", passwordForm{Email: email, Sent: true})
}

// ShowReset: GET /reset-password?token=... -> the new-password form, or an
// error when the link is unknown, used or expired
func (PasswordController) ShowReset(w http.ResponseWriter, r *http.Request) {
	form := passwordForm{Token: r.URL.Query().Get("token")}
	ok, err := model.PasswordResets.Valid(form.Token)
	if err != nil {
		dbError(w, err)
		return
	}
	if !ok {
		view.HTML(w, r, http.StatusNotFound, "reset_password.html", passwordForm{Error: badLink})
		return
	}
	view.HTML(w, r, http.StatusOK, "reset_password.html", form)
}

// Reset: POST /reset-password -> check the new password, save it, sign the
// user out everywhere, then send them to /login
func (PasswordController) Reset(w http.ResponseWriter, r *http.Request) {
	form := passwordForm{Token: r.FormValue("token")}
	password := r.FormValue("password")

	switch {
	case utf8.RuneCountInString(password) < minPasswordLength:
		form.Error = fmt.Sprintf("şifre en az %d karakter olmalı", minPasswordLength)
	case password != r.FormValue("passwordConfirm"):
		form.Error = "iki şifre aynı değil"
	}
	if form.Error != "" {
		view.HTML(w, r, http.StatusBadRequest, "reset_password.html", form)
		return
	}

	hash, err := bcrypt.GenerateFromPassword([]byte(password), bcrypt.DefaultCost)
	if err != nil {
		form.Error = "şifre çok uzun"
		view.HTML(w, r, http.StatusBadRequest, "reset_password.html", form)
		return
	}
	ok, err := model.PasswordResets.Use(form.Token, string(hash))
	if err != nil {
		dbError(w, err)
		return
	}
	if !ok {
		view.HTML(w, r, http.StatusNotFound, "reset_password.html", passwordForm{Error: badLink})
		return
	}
	http.Redirect(w, r, "/login?reset=1", http.StatusSeeOther)
}

const badLink = "bu bağlantı geçersiz ya da süresi dolmuş; yeni bir bağlantı iste"

// appURL is the address the links in mails point at: APP_URL, or this
// machine's address while developing.
func appURL() string {
	if u := os.Getenv("APP_URL"); u != "" {
		return strings.TrimRight(u, "/")
	}
	port := os.Getenv("APP_PORT")
	if port == "" {
		port = "8080"
	}
	return "http://localhost:" + port
}

func resetMail(u model.User, link string) string {
	return fmt.Sprintf(`Merhaba %s,

İÜ Mezun Ağı hesabın için şifre sıfırlama istendi. Yeni şifreni belirlemek
için bu bağlantıyı aç (1 saat geçerli, bir kez kullanılabilir):

%s

Bunu sen istemediysen bu maili yok say; şifren değişmez.

İÜ Mezun Ağı
`, u.Name, link)
}

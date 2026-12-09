package controller

import (
	"errors"
	"fmt"
	"log"
	"net/http"
	netmail "net/mail"
	"strings"
	"time"

	"github.com/rabizd/alumni/internal/model"
	"github.com/rabizd/alumni/internal/service/mail"
	"github.com/rabizd/alumni/internal/view"
)

// AdminController serves /admin, the panel only admins can open (the route
// is guarded by middleware.RequireRole). The panel's forms post to the
// existing routes with back=/admin, so after a change the admin lands here again.
type AdminController struct{}

// adminPage is what admin.html needs.
type adminPage struct {
	RoleCounts    map[string]int
	Users         []model.User
	Photos        map[int]string // user id -> profile photo address
	Postings      []model.JobPosting
	Announcements []model.Announcement
	Applications  int
	Roles         []string

	// the "Mail testi" form: the address it last sent to, and how it went
	MailTo    string
	MailSent  bool
	MailError string
}

// Index: GET /admin -> counts, every user with a role form, postings and announcements
func (AdminController) Index(w http.ResponseWriter, r *http.Request) {
	me, _ := model.CurrentUser(r.Context())
	renderAdmin(w, r, http.StatusOK, adminPage{MailTo: me.Email})
}

// MailTest: POST /admin/mail-test -> send a test mail to the given address and
// show on the panel whether it went out. It waits for the mail service (no
// SendLater), so the admin sees the real error when sending fails.
func (AdminController) MailTest(w http.ResponseWriter, r *http.Request) {
	page := adminPage{MailTo: strings.TrimSpace(r.FormValue("to"))}
	if _, err := netmail.ParseAddress(page.MailTo); err != nil {
		page.MailError = "geçerli bir e-posta adresi yaz"
		renderAdmin(w, r, http.StatusBadRequest, page)
		return
	}

	me, _ := model.CurrentUser(r.Context())
	body := fmt.Sprintf(`Bu bir deneme mailidir.

%s yönetim panelinden %s tarihinde gönderdi.
Bu maili aldıysan İÜ Mezun Ağı'nın mail gönderimi çalışıyor.
`, me.Name, time.Now().Format("02.01.2006 15:04"))
	if err := mail.Send(page.MailTo, "İÜ Mezun Ağı: deneme maili", body); err != nil {
		log.Printf("admin mail test to %s: %v", page.MailTo, err)
		page.MailError = "mail gönderilemedi: " + err.Error()
		renderAdmin(w, r, http.StatusBadGateway, page)
		return
	}
	page.MailSent = true
	renderAdmin(w, r, http.StatusOK, page)
}

// renderAdmin fills the lists and counts into page and shows the panel.
func renderAdmin(w http.ResponseWriter, r *http.Request, status int, page adminPage) {
	users, err1 := model.Users.List()
	postings, err2 := model.JobPostings.List()
	announcements, err3 := model.Announcements.List()
	applications, err4 := model.Applications.List()
	photos, err5 := model.Users.PhotoURLs()
	if err := errors.Join(err1, err2, err3, err4, err5); err != nil {
		dbError(w, err)
		return
	}

	page.RoleCounts = map[string]int{}
	for _, u := range users {
		page.RoleCounts[u.Role]++
	}
	page.Users, page.Postings, page.Announcements = users, postings, announcements
	page.Photos = photos
	page.Applications, page.Roles = len(applications), model.Roles
	view.HTML(w, r, status, "admin.html", page)
}

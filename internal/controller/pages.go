package controller

import (
	"errors"
	"fmt"
	"log"
	"net/http"
	"strconv"
	"unicode"

	"github.com/rabizd/alumni/internal/model"
	"github.com/rabizd/alumni/internal/view"
)

// homePage is what main.html needs: how many of each thing there are and the
// newest postings and announcements. Live is false when the database could not
// be read; the page then shows only its fixed text instead of failing.
type homePage struct {
	Live                                      bool
	Graduates, Users, Postings, Announcements int
	LatestPostings                            []model.JobPosting
	LatestAnnouncements                       []model.Announcement
	// Graduates counts the verified graduates: users with the graduate role
	// (admins included). Their names scroll on the LED boards of the metro intro;
	// only signed-in graduates and admins get them, the same people who may open /graduates.
	GraduateNames []string
}

func home(w http.ResponseWriter, r *http.Request) {
	var p homePage
	users, err1 := model.Users.List()
	postings, err2 := model.JobPostings.List()
	announcements, err3 := model.Announcements.List()
	if err := errors.Join(err1, err2, err3); err != nil {
		log.Printf("home page without live data: %v", err)
	} else {
		var names []string
		for _, u := range users {
			if u.HasRole(model.RoleGraduate) {
				names = append(names, u.Name)
			}
		}
		p = homePage{true, len(names), len(users), len(postings), len(announcements),
			postings[:min(6, len(postings))], announcements[:min(6, len(announcements))], nil}
		if u, ok := model.CurrentUser(r.Context()); ok && u.HasRole(model.RoleGraduate) {
			p.GraduateNames = names
		}
	}
	view.HTML(w, r, http.StatusOK, "main.html", p)
}

// GET / -> the landing page
func Root(w http.ResponseWriter, r *http.Request) {
	home(w, r)
}

// GET /main -> the page the temporary redirect points at
func Main(w http.ResponseWriter, r *http.Request) {
	home(w, r)
}

// GET /about -> a temporary about page
func About(w http.ResponseWriter, r *http.Request) {
	view.HTML(w, r, http.StatusOK, "about.html", nil)
}

// GET /map -> where graduates work, on a world map. The data is still the
// sample in static/js/alumni-map-sample.js; the alumni table has no city or
// employer yet.
func Map(w http.ResponseWriter, r *http.Request) {
	view.HTML(w, r, http.StatusOK, "map.html", nil)
}

// GET /404 -> the page browsers are redirected to when something is not found.
// NotFoundGuardian puts the reason and the requested path in the query.
func NotFound(w http.ResponseWriter, r *http.Request) {
	view.HTML(w, r, http.StatusNotFound, "not_found.html", struct{ Reason, Path string }{
		r.URL.Query().Get("reason"), r.URL.Query().Get("path"),
	})
}

// GET /hello -> Hello, World!
func Hello(w http.ResponseWriter, r *http.Request) {
	fmt.Fprint(w, "Hello, World!")
}

// GET /hello/{name} -> Hello, Emre!
func HelloName(w http.ResponseWriter, r *http.Request) {
	name := r.PathValue("name")
	fmt.Fprintf(w, "Hello, %s!", capitalize(name))
}

// capitalize upper-cases the first letter so /hello/emre answers "Hello, Emre!".
func capitalize(s string) string {
	if s == "" {
		return s
	}
	r := []rune(s)
	r[0] = unicode.ToUpper(r[0])
	return string(r)
}

// GET /sum/{number1}/{number2} -> the sum of the two numbers
func Sum(w http.ResponseWriter, r *http.Request) {
	a, err := strconv.Atoi(r.PathValue("number1"))
	if err != nil {
		http.Error(w, "number1 must be a whole number", http.StatusBadRequest)
		return
	}

	b, err := strconv.Atoi(r.PathValue("number2"))
	if err != nil {
		http.Error(w, "number2 must be a whole number", http.StatusBadRequest)
		return
	}

	fmt.Fprintf(w, "%d", a+b)
}

// GET /temporary -> temporary redirect to the main page
func Temporary(w http.ResponseWriter, r *http.Request) {
	http.Redirect(w, r, "/main", http.StatusTemporaryRedirect)
}

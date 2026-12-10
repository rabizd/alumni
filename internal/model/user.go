// Package model is the M in MVC: the data the app works with and the rules
// that keep it valid. It knows nothing about HTTP, HTML, or JSON responses.
package model

import (
	"context"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
)

// User is one account on the network.
type User struct {
	ID             int    `json:"id"`
	Name           string `json:"name"`
	Email          string `json:"email"`
	Department     string `json:"department"`
	StartYear      int    `json:"startYear"`
	GraduationYear int    `json:"graduationYear"`
	// DoubleMajor (ÇAP), Minor (yandal) and Advisor (the ÇAP danışmanı) are
	// optional; "" means none. DepartmentAdvisor (the main department's danışman)
	// is required: every student has one.
	DoubleMajor       string `json:"doubleMajor"`
	Minor             string `json:"minor"`
	Advisor           string `json:"advisor"`
	DepartmentAdvisor string `json:"departmentAdvisor"`
	// PrepExempt is true when the user was exempt from the English prep year.
	PrepExempt bool `json:"prepExempt"`
	// Role is what the user may do: member, graduate or admin. The database
	// gives every new account "member"; only SetRole changes it, so a role sent
	// in a create or update body is ignored.
	Role string `json:"role"`
}

// The roles a user can have. A visitor who is not signed in is a "guest", but
// guests have no account, so that role is never stored.
const (
	RoleMember   = "member"   // signed up, graduation not verified yet
	RoleGraduate = "graduate" // verified Istanbul University graduate
	RoleAdmin    = "admin"    // runs the platform
)

// Roles lists every role a user can have, lowest first.
var Roles = []string{RoleMember, RoleGraduate, RoleAdmin}

// ValidRole reports whether r is one of Roles.
func ValidRole(r string) bool {
	for _, role := range Roles {
		if r == role {
			return true
		}
	}
	return false
}

// firstYear is the earliest start year the form accepts.
const firstYear = 1900

// Validate trims the text fields and reports the first rule the user breaks.
func (u *User) Validate() error {
	u.Name = strings.TrimSpace(u.Name)
	u.Email = strings.TrimSpace(u.Email)
	u.Department = strings.TrimSpace(u.Department)
	u.DoubleMajor = strings.TrimSpace(u.DoubleMajor)
	u.Minor = strings.TrimSpace(u.Minor)
	u.Advisor = strings.TrimSpace(u.Advisor)
	u.DepartmentAdvisor = strings.TrimSpace(u.DepartmentAdvisor)

	thisYear := time.Now().Year()
	switch {
	case u.Name == "":
		return errors.New("name is required")
	case u.Email == "":
		return errors.New("email is required")
	case u.Department == "":
		return errors.New("department is required")
	case u.StartYear == 0:
		return errors.New("startYear is required")
	case u.StartYear < firstYear || u.StartYear > thisYear:
		return fmt.Errorf("startYear must be between %d and %d", firstYear, thisYear)
	case u.GraduationYear == 0:
		return errors.New("graduationYear is required")
	case u.GraduationYear < u.StartYear:
		return errors.New("graduationYear cannot be before startYear")
	case u.GraduationYear > thisYear:
		return errors.New("graduationYear cannot be in the future")
	case u.DepartmentAdvisor == "":
		return errors.New("departmentAdvisor is required")
	}
	return nil
}

// UserPatch is the body of a PATCH. Every field is a pointer so the handler can
// tell "the client sent an empty name" (pointer to "") from "the client did not
// mention name at all" (nil), which is the whole difference between PATCH
// and PUT.
type UserPatch struct {
	Name              *string `json:"name"`
	Email             *string `json:"email"`
	Department        *string `json:"department"`
	StartYear         *int    `json:"startYear"`
	GraduationYear    *int    `json:"graduationYear"`
	DoubleMajor       *string `json:"doubleMajor"`
	Minor             *string `json:"minor"`
	Advisor           *string `json:"advisor"`
	DepartmentAdvisor *string `json:"departmentAdvisor"`
	PrepExempt        *bool   `json:"prepExempt"`
}

// Validate rejects a patch that would change nothing. The field rules are
// checked by User.Validate on the patched user, because some of them (a
// graduation year before the start year) need both old and new values.
func (p *UserPatch) Validate() error {
	// An empty body would silently do nothing, which is more likely a mistake
	// than an intention.
	if *p == (UserPatch{}) {
		return errors.New("send at least one field to change")
	}
	return nil
}

// Apply returns u with every field the patch mentions replaced.
func (u User) Apply(p UserPatch) User {
	if p.Name != nil {
		u.Name = *p.Name
	}
	if p.Email != nil {
		u.Email = *p.Email
	}
	if p.Department != nil {
		u.Department = *p.Department
	}
	if p.StartYear != nil {
		u.StartYear = *p.StartYear
	}
	if p.GraduationYear != nil {
		u.GraduationYear = *p.GraduationYear
	}
	if p.DoubleMajor != nil {
		u.DoubleMajor = *p.DoubleMajor
	}
	if p.Minor != nil {
		u.Minor = *p.Minor
	}
	if p.Advisor != nil {
		u.Advisor = *p.Advisor
	}
	if p.DepartmentAdvisor != nil {
		u.DepartmentAdvisor = *p.DepartmentAdvisor
	}
	if p.PrepExempt != nil {
		u.PrepExempt = *p.PrepExempt
	}
	return u
}

// UserStore reads and writes the users table in PostgreSQL, so users survive
// a restart. The table comes from migrations/000001_create_users.up.sql, the
// sample rows from the seeder.
type UserStore struct{}

var Users = &UserStore{}

const userColumns = "id, name, email, department, start_year, graduation_year, double_major, minor, advisor, prep_exempt, role, department_advisor"

func scanUser(row interface{ Scan(...any) error }) (User, error) {
	var u User
	err := row.Scan(&u.ID, &u.Name, &u.Email, &u.Department, &u.StartYear, &u.GraduationYear,
		&u.DoubleMajor, &u.Minor, &u.Advisor, &u.PrepExempt, &u.Role, &u.DepartmentAdvisor)
	return u, err
}

func (s *UserStore) List() ([]User, error) {
	rows, err := db.Query(context.Background(), "SELECT "+userColumns+" FROM users ORDER BY id")
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := []User{}
	for rows.Next() {
		u, err := scanUser(rows)
		if err != nil {
			return nil, err
		}
		out = append(out, u)
	}
	return out, rows.Err()
}

// Add stores the user. The database gives it the next id.
func (s *UserStore) Add(u User) (User, error) {
	return scanUser(db.QueryRow(context.Background(),
		`INSERT INTO users (name, email, department, start_year, graduation_year, double_major, minor, advisor, prep_exempt, department_advisor)
		 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING `+userColumns,
		u.Name, u.Email, u.Department, u.StartYear, u.GraduationYear, u.DoubleMajor, u.Minor, u.Advisor, u.PrepExempt, u.DepartmentAdvisor))
}

// Find returns the user with the given id. The bool reports whether it existed.
func (s *UserStore) Find(id int) (User, bool, error) {
	return foundUser(scanUser(db.QueryRow(context.Background(),
		"SELECT "+userColumns+" FROM users WHERE id = $1", id)))
}

// Remove deletes the user with the given id, reporting whether it existed.
func (s *UserStore) Remove(id int) (bool, error) {
	tag, err := db.Exec(context.Background(), "DELETE FROM users WHERE id = $1", id)
	return tag.RowsAffected() > 0, err
}

// Replace overwrites every field of the user with the given id. The bool
// reports whether such a user existed.
func (s *UserStore) Replace(id int, u User) (User, bool, error) {
	return foundUser(scanUser(db.QueryRow(context.Background(),
		`UPDATE users SET name = $1, email = $2, department = $3, start_year = $4, graduation_year = $5,
		 double_major = $6, minor = $7, advisor = $8, prep_exempt = $9, department_advisor = $10
		 WHERE id = $11 RETURNING `+userColumns,
		u.Name, u.Email, u.Department, u.StartYear, u.GraduationYear, u.DoubleMajor, u.Minor, u.Advisor, u.PrepExempt, u.DepartmentAdvisor, id)))
}

// foundUser turns "no row" into found=false instead of an error.
func foundUser(u User, err error) (User, bool, error) {
	if errors.Is(err, pgx.ErrNoRows) {
		return User{}, false, nil
	}
	return u, err == nil, err
}

// EmailTaken reports whether a user already has this email, ignoring case.
func (s *UserStore) EmailTaken(email string) (bool, error) {
	var taken bool
	err := db.QueryRow(context.Background(),
		"SELECT EXISTS (SELECT 1 FROM users WHERE lower(email) = lower($1))", email).Scan(&taken)
	return taken, err
}

// Register stores a new user together with the bcrypt hash of their password.
func (s *UserStore) Register(u User, passwordHash string) (User, error) {
	return scanUser(db.QueryRow(context.Background(),
		`INSERT INTO users (name, email, department, start_year, graduation_year, double_major, minor, advisor, prep_exempt, password_hash, department_advisor)
		 VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING `+userColumns,
		u.Name, u.Email, u.Department, u.StartYear, u.GraduationYear, u.DoubleMajor, u.Minor, u.Advisor, u.PrepExempt, passwordHash, u.DepartmentAdvisor))
}

// SetRole changes the role of the user with the given id. The bool reports
// whether such a user existed. The caller checks the role with ValidRole first.
func (s *UserStore) SetRole(id int, role string) (User, bool, error) {
	return foundUser(scanUser(db.QueryRow(context.Background(),
		"UPDATE users SET role = $1 WHERE id = $2 RETURNING "+userColumns, role, id)))
}

// HasRole reports whether u has at least the given role. Roles are ordered
// member < graduate < admin, so an admin may do everything a graduate may.
func (u User) HasRole(role string) bool {
	return roleRank(u.Role) >= roleRank(role)
}

// roleRank is the position of r in Roles, starting at 1; unknown roles are 0.
func roleRank(r string) int {
	for i, role := range Roles {
		if r == role {
			return i + 1
		}
	}
	return 0
}

// PhotoURL returns the address of the user's profile photo, ” when there is none.
func (s *UserStore) PhotoURL(id int) (string, error) {
	var url string
	err := db.QueryRow(context.Background(), "SELECT photo_url FROM users WHERE id = $1", id).Scan(&url)
	if errors.Is(err, pgx.ErrNoRows) {
		return "", nil
	}
	return url, err
}

// PhotoURLs returns every user's photo address by user id (users with a photo only).
func (s *UserStore) PhotoURLs() (map[int]string, error) {
	rows, err := db.Query(context.Background(), "SELECT id, photo_url FROM users WHERE photo_url <> ''")
	if err != nil {
		return nil, err
	}
	urls := map[int]string{}
	for rows.Next() {
		var id int
		var url string
		if err := rows.Scan(&id, &url); err != nil {
			return nil, err
		}
		urls[id] = url
	}
	return urls, rows.Err()
}

// SetPhotoURL saves the address of the user's profile photo; ” removes it.
func (s *UserStore) SetPhotoURL(id int, url string) error {
	_, err := db.Exec(context.Background(), "UPDATE users SET photo_url = $1 WHERE id = $2", url, id)
	return err
}

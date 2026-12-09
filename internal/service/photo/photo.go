// Package photo is the second outside service: profile photos are stored on
// Cloudinary, which crops them around the face and serves them from its CDN.
// The app only keeps the photo's address (users.photo_url).
package photo

import (
	"context"
	"errors"
	"fmt"
	"io"
	"log"
	"os"
	"strings"
	"time"

	"github.com/cloudinary/cloudinary-go/v2"
	"github.com/cloudinary/cloudinary-go/v2/api"
	"github.com/cloudinary/cloudinary-go/v2/api/uploader"
)

// ErrOff is returned when Cloudinary is not set up.
var ErrOff = errors.New("photo upload is off: secrets/cloudinary_url.txt is empty")

var cld *cloudinary.Cloudinary

// Setup connects to Cloudinary. CLOUDINARY_URL (cloudinary://key:secret@cloud)
// holds the API secret, so it is a file, not an environment variable: the one
// CLOUDINARY_URL_FILE points at (secrets/cloudinary_url.txt). An empty file
// turns photo upload off.
func Setup() error {
	path := os.Getenv("CLOUDINARY_URL_FILE")
	if path == "" {
		path = "secrets/cloudinary_url.txt"
	}
	raw, err := os.ReadFile(path)
	if err != nil || strings.TrimSpace(string(raw)) == "" {
		log.Print("photo: no Cloudinary URL, photo upload is off")
		return nil
	}
	// The dashboard shows it as CLOUDINARY_URL=cloudinary://...; both forms work.
	url := strings.TrimPrefix(strings.TrimSpace(string(raw)), "CLOUDINARY_URL=")
	cld, err = cloudinary.NewFromURL(url)
	if err != nil {
		return err
	}
	log.Printf("photo: uploading to Cloudinary (%s)", cld.Config.Cloud.CloudName)
	return nil
}

// Enabled reports whether photos can be uploaded.
func Enabled() bool { return cld != nil }

// publicID is the photo's name on Cloudinary: one per user, so a new upload
// replaces the old photo. CLOUDINARY_FOLDER keeps the live site's photos apart
// from local ones (same account, same user ids): "alumni-live" on the server.
func publicID(userID int) string {
	folder := os.Getenv("CLOUDINARY_FOLDER")
	if folder == "" {
		folder = "alumni"
	}
	return fmt.Sprintf("%s/users/%d", folder, userID)
}

// Upload stores the image as the user's photo, cropped to 400×400 around the
// face, and returns its https address.
func Upload(userID int, image io.Reader) (string, error) {
	if cld == nil {
		return "", ErrOff
	}
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	res, err := cld.Upload.Upload(ctx, image, uploader.UploadParams{
		PublicID:       publicID(userID),
		Overwrite:      api.Bool(true),
		Invalidate:     api.Bool(true),
		AllowedFormats: api.CldAPIArray{"jpg", "jpeg", "png", "webp"},
		Transformation: "c_fill,g_face,w_400,h_400/q_auto",
	})
	if err != nil {
		return "", err
	}
	if res.Error.Message != "" { // Cloudinary answers errors in the body
		return "", errors.New(res.Error.Message)
	}
	return res.SecureURL, nil
}

// Delete removes the user's photo from Cloudinary.
func Delete(userID int) error {
	if cld == nil {
		return ErrOff
	}
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()
	res, err := cld.Upload.Destroy(ctx, uploader.DestroyParams{PublicID: publicID(userID), Invalidate: api.Bool(true)})
	if err != nil {
		return err
	}
	if res.Error.Message != "" {
		return errors.New(res.Error.Message)
	}
	return nil
}

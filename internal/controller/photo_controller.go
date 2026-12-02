package controller

import (
	"bytes"
	"io"
	"log"
	"net/http"

	"github.com/rabizd/alumni/internal/model"
	"github.com/rabizd/alumni/internal/service/photo"
)

// maxPhotoSize is the largest photo /me/photo accepts.
const maxPhotoSize = 5 << 20 // 5 MB

// photoMessages are the notes /me shows after ?photo=..., so a redirect can
// say how the upload went.
var photoMessages = map[string]string{
	"ok":       "Fotoğrafın yüklendi.",
	"removed":  "Fotoğrafın kaldırıldı.",
	"too-big":  "Fotoğraf en fazla 5 MB olabilir.",
	"bad-type": "Sadece JPG, PNG veya WebP fotoğraf yüklenebilir.",
	"failed":   "Fotoğraf yüklenemedi; biraz sonra tekrar dene.",
	"off":      "Fotoğraf yükleme şu an kapalı.",
}

// UploadPhoto: POST /me/photo -> send the chosen image to Cloudinary and save
// its address as the signed-in user's photo, then back to /me
func (MeController) UploadPhoto(w http.ResponseWriter, r *http.Request) {
	me, _ := model.CurrentUser(r.Context())
	back := func(code string) { http.Redirect(w, r, "/me?photo="+code+"#photo", http.StatusSeeOther) }

	if !photo.Enabled() {
		back("off")
		return
	}
	r.Body = http.MaxBytesReader(w, r.Body, maxPhotoSize+1<<20) // room for the form around the file
	file, header, err := r.FormFile("photo")
	if err != nil {
		back("too-big")
		return
	}
	defer file.Close()
	if header.Size > maxPhotoSize {
		back("too-big")
		return
	}

	// Trust the bytes, not the file name: the first 512 bytes tell the type.
	head := make([]byte, 512)
	n, _ := io.ReadFull(file, head)
	switch http.DetectContentType(head[:n]) {
	case "image/jpeg", "image/png", "image/webp":
	default:
		back("bad-type")
		return
	}

	url, err := photo.Upload(me.ID, io.MultiReader(bytes.NewReader(head[:n]), file))
	if err != nil {
		log.Printf("photo upload for user %d: %v", me.ID, err)
		back("failed")
		return
	}
	if err := model.Users.SetPhotoURL(me.ID, url); err != nil {
		dbError(w, err)
		return
	}
	back("ok")
}

// DeletePhoto: POST /me/photo/delete -> remove the photo from Cloudinary and
// from the user, then back to /me
func (MeController) DeletePhoto(w http.ResponseWriter, r *http.Request) {
	me, _ := model.CurrentUser(r.Context())
	if err := photo.Delete(me.ID); err != nil {
		// The address is cleared anyway, so the page stops showing the photo.
		log.Printf("photo delete for user %d: %v", me.ID, err)
	}
	if err := model.Users.SetPhotoURL(me.ID, ""); err != nil {
		dbError(w, err)
		return
	}
	http.Redirect(w, r, "/me?photo=removed#photo", http.StatusSeeOther)
}

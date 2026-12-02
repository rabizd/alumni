-- The address of the user's profile photo on Cloudinary; '' when there is none.
ALTER TABLE users ADD COLUMN photo_url TEXT NOT NULL DEFAULT '';

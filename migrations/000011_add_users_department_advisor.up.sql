-- The advisor of the main department; the existing advisor column is the ÇAP advisor.
ALTER TABLE users ADD COLUMN department_advisor TEXT NOT NULL DEFAULT '';

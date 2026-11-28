CREATE TABLE hsk_draft_reviews (
  draft_sequence bigint PRIMARY KEY REFERENCES hsk_word_drafts(sequence),
  submitted_by text REFERENCES "user"(id) ON DELETE SET NULL,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  decision text CHECK (decision IN ('approved', 'returned')),
  reviewed_by text REFERENCES "user"(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 600),
  CHECK ((decision IS NULL) = (reviewed_at IS NULL)),
  CHECK (decision IS DISTINCT FROM 'returned' OR char_length(btrim(note)) > 0),
  CHECK (submitted_by IS DISTINCT FROM reviewed_by OR reviewed_by IS NULL)
);

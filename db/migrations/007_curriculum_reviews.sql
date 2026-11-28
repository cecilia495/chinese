CREATE TABLE hsk_word_reviews (
  sequence bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  submission_id uuid NOT NULL UNIQUE,
  word_serial integer NOT NULL CHECK (word_serial BETWEEN 1 AND 1000),
  teacher_id text REFERENCES "user"(id) ON DELETE SET NULL,
  decision text NOT NULL CHECK (decision IN ('verified', 'needs_check')),
  note text NOT NULL CHECK (char_length(note) <= 600),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (decision <> 'needs_check' OR char_length(btrim(note)) > 0)
);

CREATE INDEX hsk_word_reviews_history_idx ON hsk_word_reviews (word_serial, sequence DESC);

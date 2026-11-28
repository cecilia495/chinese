CREATE TABLE hsk_word_drafts (
  sequence bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  submission_id uuid NOT NULL UNIQUE,
  word_serial integer NOT NULL CHECK (word_serial BETWEEN 1 AND 1000),
  previous_sequence bigint NOT NULL CHECK (previous_sequence >= 0),
  teacher_id text REFERENCES "user"(id) ON DELETE SET NULL,
  gloss text NOT NULL CHECK (char_length(btrim(gloss)) BETWEEN 1 AND 400),
  example text NOT NULL CHECK (char_length(btrim(example)) BETWEEN 1 AND 300),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (word_serial, previous_sequence)
);

CREATE INDEX hsk_word_drafts_history_idx ON hsk_word_drafts (word_serial, sequence DESC);

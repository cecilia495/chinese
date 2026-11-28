CREATE TABLE curriculum_publisher_roles (
  user_id text PRIMARY KEY REFERENCES teacher_roles(user_id) ON DELETE CASCADE
);

ALTER TABLE hsk_word_drafts ADD CONSTRAINT hsk_word_drafts_serial_sequence_unique UNIQUE (word_serial, sequence);

CREATE TABLE hsk_word_publications (
  word_serial integer PRIMARY KEY CHECK (word_serial BETWEEN 1 AND 1000),
  draft_sequence bigint REFERENCES hsk_draft_reviews(draft_sequence),
  FOREIGN KEY (word_serial, draft_sequence) REFERENCES hsk_word_drafts(word_serial, sequence)
);

CREATE TABLE hsk_word_publication_events (
  sequence bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  word_serial integer NOT NULL,
  draft_sequence bigint NOT NULL REFERENCES hsk_draft_reviews(draft_sequence),
  publisher_id text REFERENCES "user"(id) ON DELETE SET NULL,
  action text NOT NULL CHECK (action IN ('publish', 'withdraw')),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (word_serial, draft_sequence) REFERENCES hsk_word_drafts(word_serial, sequence)
);

CREATE INDEX hsk_word_publication_history_idx ON hsk_word_publication_events (word_serial, sequence DESC);

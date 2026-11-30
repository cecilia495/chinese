CREATE TABLE curriculum_lesson_revisions (
  lesson_id text NOT NULL,
  revision text NOT NULL,
  topic_id text NOT NULL,
  level smallint NOT NULL CHECK (level BETWEEN 1 AND 9),
  content jsonb NOT NULL,
  imported_by text REFERENCES "user"(id) ON DELETE SET NULL,
  imported_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (lesson_id, revision)
);

CREATE TABLE curriculum_lesson_releases (
  lesson_id text PRIMARY KEY,
  revision text NOT NULL,
  published_by text REFERENCES "user"(id) ON DELETE SET NULL,
  published_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (lesson_id, revision) REFERENCES curriculum_lesson_revisions
);

CREATE INDEX curriculum_lesson_topics ON curriculum_lesson_revisions (level, topic_id);

CREATE TABLE curriculum_lesson_views (
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  lesson_id text NOT NULL REFERENCES curriculum_lesson_releases(lesson_id),
  first_viewed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, lesson_id)
);

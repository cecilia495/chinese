CREATE TABLE hsk1_beta_publication (
  course_id text PRIMARY KEY CHECK (course_id = 'L1-food'),
  revision text NOT NULL,
  teacher_id text REFERENCES "user"(id) ON DELETE SET NULL,
  published_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE hsk1_beta_course_views (
  user_id text NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  course_id text NOT NULL CHECK (course_id = 'L1-food'),
  first_viewed_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, course_id)
);

CREATE TABLE hsk1_beta_assignments (
  teacher_id text NOT NULL,
  learner_id text NOT NULL,
  course_id text NOT NULL REFERENCES hsk1_beta_publication(course_id),
  assigned_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (teacher_id, learner_id, course_id),
  FOREIGN KEY (teacher_id, learner_id) REFERENCES teacher_students(teacher_id, learner_id) ON DELETE CASCADE
);

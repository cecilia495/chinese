ALTER TABLE practice_sessions ADD COLUMN topic_feedback jsonb
  CHECK (topic_feedback IS NULL OR (kind = 'topic' AND jsonb_typeof(topic_feedback) = 'object'));

ALTER TABLE practice_sessions ADD COLUMN retry_of uuid REFERENCES practice_sessions(id) ON DELETE SET NULL
  CHECK (retry_of IS NULL OR kind = 'topic');

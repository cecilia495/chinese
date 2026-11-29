ALTER TABLE learner_profiles
  ADD COLUMN support_language text
  CHECK (support_language IN ('zh', 'en', 'fr', 'ru', 'ar', 'es'));

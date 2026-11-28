CREATE INDEX hsk_draft_reviews_pending_idx
  ON hsk_draft_reviews (draft_sequence)
  WHERE decision IS NULL;

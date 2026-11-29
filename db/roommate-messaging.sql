-- Roommate messaging: lets a conversation be about a roommate ad instead of a listing.
-- Safe to run more than once. The server also runs it on startup.
ALTER TABLE conversations ALTER COLUMN listing_id DROP NOT NULL;
ALTER TABLE conversations ADD COLUMN IF NOT EXISTS roommate_post_id INTEGER REFERENCES roommate_posts(id) ON DELETE CASCADE;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'conversations_one_subject') THEN
    ALTER TABLE conversations ADD CONSTRAINT conversations_one_subject
      CHECK ((listing_id IS NOT NULL) <> (roommate_post_id IS NOT NULL));
  END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS conversations_roommate_unique
  ON conversations (roommate_post_id, buyer_id, seller_id) WHERE roommate_post_id IS NOT NULL;

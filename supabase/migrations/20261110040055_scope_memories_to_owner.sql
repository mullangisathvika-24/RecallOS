/*
# Scope memories to their owner

1. Modified Tables
- `memories`: adds `user_id` (uuid, references auth.users, cascades on account deletion). Defaults to the signed-in user so inserts record the owner automatically.

2. Security
- Removes the public anon policies created earlier. The anon role no longer has any access to memories.
- Grants SELECT, INSERT, UPDATE, DELETE to `authenticated` only.
- Four policies (select, insert, update, delete) each check `auth.uid() = user_id`, so users only see and change their own memories.

3. Notes
- The table had no rows when this migration was written, so the NOT NULL constraint is safe to add.
- An index on (user_id, created_at) supports the per-user library and dashboard queries.
*/

ALTER TABLE memories ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE DEFAULT auth.uid();
ALTER TABLE memories ALTER COLUMN user_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS memories_user_created_idx ON memories (user_id, created_at DESC);

REVOKE ALL ON memories FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON memories TO authenticated;

DROP POLICY IF EXISTS "anon_select_memories" ON memories;
DROP POLICY IF EXISTS "anon_insert_memories" ON memories;
DROP POLICY IF EXISTS "anon_update_memories" ON memories;
DROP POLICY IF EXISTS "anon_delete_memories" ON memories;

DROP POLICY IF EXISTS "select_own_memories" ON memories;
CREATE POLICY "select_own_memories" ON memories FOR SELECT
  TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "insert_own_memories" ON memories;
CREATE POLICY "insert_own_memories" ON memories FOR INSERT
  TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "update_own_memories" ON memories;
CREATE POLICY "update_own_memories" ON memories FOR UPDATE
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "delete_own_memories" ON memories;
CREATE POLICY "delete_own_memories" ON memories FOR DELETE
  TO authenticated USING (auth.uid() = user_id);

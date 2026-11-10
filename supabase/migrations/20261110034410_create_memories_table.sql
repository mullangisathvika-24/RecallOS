/*
# Create memories table

1. New Tables
- `memories`: one saved piece of information captured by the user.
  - `id` (uuid, primary key)
  - `title` (text, required, up to 200 characters)
  - `body` (text, the full content of the memory)
  - `category` (text: Learning, Decisions, Projects, Experiences, Goals, Personal, Other)
  - `category_source` (text: 'manual' or 'ai', records who chose the category)
  - `tags` (text array)
  - `source` (text, where the information came from, e.g. "Typed note" or a file name)
  - `source_type` (text: 'text', 'document' or 'voice')
  - `created_at` / `updated_at` (timestamps)

2. Security
- Row level security enabled on `memories`.
- Grants: anon and authenticated get SELECT, INSERT, UPDATE, DELETE. service_role gets full access for the memory-ai edge function.
- Policies are open to anon and authenticated because the app has no sign-in and the data is intentionally shared within this app.

3. Notes
- Indexes on created_at and category to keep the library and dashboard fast.
*/

CREATE TABLE IF NOT EXISTS memories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 200),
  body text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'Other' CHECK (category IN ('Learning', 'Decisions', 'Projects', 'Experiences', 'Goals', 'Personal', 'Other')),
  category_source text NOT NULL DEFAULT 'manual' CHECK (category_source IN ('manual', 'ai')),
  tags text[] NOT NULL DEFAULT '{}',
  source text NOT NULL DEFAULT 'Typed note',
  source_type text NOT NULL DEFAULT 'text' CHECK (source_type IN ('text', 'document', 'voice')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS memories_created_at_idx ON memories (created_at DESC);
CREATE INDEX IF NOT EXISTS memories_category_idx ON memories (category);

ALTER TABLE memories ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON memories TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON memories TO service_role;

DROP POLICY IF EXISTS "anon_select_memories" ON memories;
CREATE POLICY "anon_select_memories" ON memories FOR SELECT
  TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "anon_insert_memories" ON memories;
CREATE POLICY "anon_insert_memories" ON memories FOR INSERT
  TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_memories" ON memories;
CREATE POLICY "anon_update_memories" ON memories FOR UPDATE
  TO anon, authenticated USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_memories" ON memories;
CREATE POLICY "anon_delete_memories" ON memories FOR DELETE
  TO anon, authenticated USING (true);

-- Add owner_id to houses table if it doesn't exist
-- SQL to be run in Supabase SQL Editor
ALTER TABLE houses ADD COLUMN IF NOT EXISTS "owner_id" uuid;

-- Update the house creation logic to ensure owner is set (this is handled in app code, but good to know)

-- Verify permissions (if RLS is enabled, you might need policies)
-- Example policy to allow owners to delete members:
-- This is complex with Supabase policies, but for now we rely on the app logic and 'public' access policies we set earlier.
-- If you need strict security:
-- create policy "Owners can delete members" on house_members
-- for delete using (
--   auth.uid() in (select owner_id from houses where id = house_members.house_id)
-- );

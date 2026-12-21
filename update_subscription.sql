-- Add subscription_tier to app_users table
ALTER TABLE app_users ADD COLUMN IF NOT EXISTS "subscription_tier" text default 'FREE';

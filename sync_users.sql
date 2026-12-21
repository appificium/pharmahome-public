-- Script to backfill app_users from auth.users
-- Run this in Supabase SQL Editor to ensure all authenticated users have a profile in app_users

insert into public.app_users (id, username, password, subscription_tier)
select 
  id, 
  coalesce(raw_user_meta_data ->> 'username', email, 'user_' || substr(id::text, 1, 8)),
  'UseSupabaseAuth',
  'FREE'
from auth.users
where id not in (select id from public.app_users);

-- Verifico il risultato
select count(*) as users_synced from app_users;

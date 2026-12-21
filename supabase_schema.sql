-- Create the medicines table with CamelCase columns to match TypeScript interface
create table houses (
  "id" uuid primary key default gen_random_uuid(),
  "name" text not null,
  "owner_id" uuid,
  "created_at" bigint default (extract(epoch from now()) * 1000)
);

create table medicines (
  "id" uuid primary key default gen_random_uuid(),
  "name" text not null,
  "description" text,
  "expiryDate" date, -- Stores YYYY-MM-DD strings
  "tags" text[],
  "addedAt" bigint, -- Stores Date.now()
  "quantity" integer default 0,
  "quantityType" text,
  "category" text,
  "isPediatric" boolean default false,
  "image" text, -- Stores Base64 string
  "location" text,
  "house_id" uuid references houses(id) on delete cascade
);

-- Enable RLS
alter table medicines enable row level security;
alter table houses enable row level security;

-- Policy for Public Access (since we use custom hardcoded auth currently)
create policy "Enable all access for all users"
on "medicines"
as permissive
for all
to public
using (true)
with check (true);

create policy "Enable all access for houses"
on "houses"
as permissive
for all
to public
using (true)
with check (true);

-- Create a simple table for app_users
create table app_users (
    "id" uuid primary key default gen_random_uuid(),
    "username" text unique not null,
    "password" text not null, -- Storing simple password as per request for this household app
    "subscription_tier" text default 'FREE' -- 'FREE', 'PLUS', 'FAMILY'
);

-- Create table for linking users to houses
create table house_members (
    "id" uuid primary key default gen_random_uuid(),
    "house_id" uuid references houses(id) on delete cascade,
    "user_id" uuid references app_users(id) on delete cascade,
    unique(house_id, user_id)
);

-- Enable RLS for users and members
alter table app_users enable row level security;
alter table house_members enable row level security;

-- Allow read access to verify credentials
create policy "Enable read access for all users"
on "app_users"
for select
to public
using (true);

create policy "Allow insert for own profile"
on app_users
for insert
to public
with check ( auth.uid() = id );

create policy "Allow update own profile"
on app_users
for update
to public
using ( auth.uid() = id );

create policy "Enable all access for house_members"
on "house_members"
as permissive
for all
to public
using (true)
with check (true);

-- Insert the default test user
insert into app_users ("username", "password") values ('user', 'password');

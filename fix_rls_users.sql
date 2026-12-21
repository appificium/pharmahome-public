-- Allow authenticated users to insert their own profile
create policy "Allow insert for own profile"
on app_users
for insert
to public
with check ( auth.uid() = id );

-- Allow users to update their own profile
create policy "Allow update own profile"
on app_users
for update
to public
using ( auth.uid() = id );

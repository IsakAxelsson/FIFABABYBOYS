-- Testläget (Marlin 2026-12-24): en egen rad bredvid den riktiga statistiken, så att mobil och dator ser samma testmatch.
-- Rör inte babyboys_state. Ta bort igen: drop table public.babyboys_test_state;
create table public.babyboys_test_state (
 id integer primary key default 1 check (id = 1),
 data jsonb not null default '{}'::jsonb
);
alter table public.babyboys_test_state enable row level security;
revoke all on public.babyboys_test_state from anon, authenticated;
grant select on public.babyboys_test_state to anon;
grant select, update on public.babyboys_test_state to authenticated;
create policy "Admin can read test state" on public.babyboys_test_state for select to authenticated
 using (exists (select 1 from public.babyboys_admins a where a.user_id = (select auth.uid())));
create policy "Admin can edit test state" on public.babyboys_test_state for update to authenticated
 using (exists (select 1 from public.babyboys_admins a where a.user_id = (select auth.uid())))
 with check (exists (select 1 from public.babyboys_admins a where a.user_id = (select auth.uid())));
insert into public.babyboys_test_state (id) values (1);

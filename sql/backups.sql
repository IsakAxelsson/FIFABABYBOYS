-- Automatiska säkerhetskopior (Marlin 2026-12-25). Databasen tar kopiorna själv, så det spelar ingen roll
-- vilken enhet som avslutar kvällen eller om sidan stängs direkt efteråt.
--   kvall              när en spelkväll avslutas (de 20 senaste kvällarna sparas, högst 3 kopior per kväll)
--   fore_borttagning   hur det såg ut precis innan en kväll eller minst två matcher försvann (de 20 senaste)
--   fore_aterstallning hur det såg ut precis innan en återställning (de 20 senaste)
-- Testläget har en egen tabell (babyboys_test_state) och ger därför aldrig några kopior.
create table public.babyboys_backups (
 id bigint generated always as identity primary key,
 created_at timestamptz not null default now(),
 kind text not null check (kind in ('kvall','fore_borttagning','fore_aterstallning')),
 evening_id text,
 evening_date text,
 matches integer not null,
 data jsonb not null
);
-- Admin får läsa. Ingen får skriva: det gör bara funktionerna här nedanför.
alter table public.babyboys_backups enable row level security;
revoke all on public.babyboys_backups from public, anon, authenticated;
grant select on public.babyboys_backups to authenticated;
create policy "Admin can read backups" on public.babyboys_backups for select to authenticated
 using (exists (select 1 from public.babyboys_admins a where a.user_id = (select auth.uid())));

create function public.bb_count_matches(d jsonb) returns integer language sql immutable set search_path = '' as
$$ select count(*)::integer from pg_catalog.jsonb_path_query(d, 'lax $.evenings[*].tournaments[*].matches[*]') $$;

-- Själva siffrorna, utan prisutdelningens text som skrivs strax efter att kvällen avslutats.
create function public.bb_core_stats(d jsonb) returns jsonb language sql immutable set search_path = '' as
$$ select pg_catalog.jsonb_build_array(
  (select pg_catalog.jsonb_agg(e - 'babyboyAward' order by n) from pg_catalog.jsonb_path_query(d, 'lax $.evenings[*]') with ordinality x(e, n)),
  d->'derbyMatches', d->'histOverrides') $$;

create function public.bb_store_backup(p_kind text, d jsonb, p_evening jsonb) returns void
language plpgsql set search_path = '' as $$
begin
 insert into public.babyboys_backups (kind, evening_id, evening_date, matches, data)
 values (p_kind, p_evening->>'id', p_evening->>'date', public.bb_count_matches(d), d);
 delete from public.babyboys_backups b using (
  select id, dense_rank() over (order by newest desc, evening_id) as night, nr from (
   select id, evening_id, max(id) over (partition by evening_id) as newest,
    row_number() over (partition by evening_id order by id desc) as nr
   from public.babyboys_backups where kind = 'kvall') q) r
 where b.id = r.id and (r.night > 20 or r.nr > 3);
 delete from public.babyboys_backups where kind <> 'kvall' and id not in (
  select id from public.babyboys_backups where kind <> 'kvall' order by id desc limit 20);
end $$;

create function public.bb_auto_backup() returns trigger
language plpgsql security definer set search_path = '' as $$
declare ended jsonb; last_id bigint;
begin
 if current_setting('bb.restoring', true) = '1' then return null; end if;
 if tg_op = 'DELETE' then
  perform public.bb_store_backup('fore_borttagning', old.data, null);
  return null;
 end if;
 if old.data is not distinct from new.data then return null; end if;
 -- Försvann en kväll, eller mer än en match (en enstaka match kan avbrytas under spel)?
 if public.bb_count_matches(new.data) < public.bb_count_matches(old.data) - 1 or exists (
  select 1 from jsonb_path_query(old.data, 'lax $.evenings[*].id') i
  where i not in (select jsonb_path_query(new.data, 'lax $.evenings[*].id'))) then
  perform public.bb_store_backup('fore_borttagning', old.data, null);
 end if;
 -- Avslutades en kväll?
 if old.data->>'activeEvening' is not null and old.data->>'activeEvening' is distinct from new.data->>'activeEvening' then
  select e into ended from jsonb_path_query(new.data, 'lax $.evenings[*]') e where e->>'id' = old.data->>'activeEvening';
  if ended is not null then perform public.bb_store_backup('kvall', new.data, ended); end if;
 elsif new.data->>'activeEvening' is null then
  -- Prisutdelning och annat som hör till kvällen sparas strax efteråt. Det kommer med i kvällens kopia,
  -- men bara så länge siffrorna är exakt desamma.
  select id into last_id from public.babyboys_backups where kind = 'kvall' order by id desc limit 1;
  update public.babyboys_backups b set data = new.data
  where b.id = last_id and b.created_at > now() - interval '12 hours'
   and public.bb_core_stats(b.data) = public.bb_core_stats(new.data);
 end if;
 return null;
exception when others then
 -- En kopia som misslyckas får aldrig hindra att ett mål sparas.
 raise warning 'Säkerhetskopian misslyckades: %', sqlerrm;
 return null;
end $$;
create trigger babyboys_auto_backup after update or delete on public.babyboys_state
 for each row execute function public.bb_auto_backup();

-- Återställer en kopia. Hur det ser ut just nu sparas alltid först; går inte det blir det ingen återställning.
create function public.bb_restore_backup(p_id bigint) returns void
language plpgsql security definer set search_path = '' as $$
declare now_data jsonb; copy jsonb;
begin
 if not exists (select 1 from public.babyboys_admins a where a.user_id = (select auth.uid())) then
  raise exception 'Admin krävs' using errcode = '42501';
 end if;
 select data into now_data from public.babyboys_state where id = 1 for update;
 if exists (select 1 from jsonb_path_query(now_data, 'lax $.evenings[*]') e
  where e->>'id' = now_data->>'activeEvening') then
  raise exception 'Avsluta spelkvällen först';
 end if;
 select data into copy from public.babyboys_backups where id = p_id;
 if copy is null then raise exception 'Kopian finns inte längre'; end if;
 perform set_config('bb.restoring', '1', true);
 if now_data is not null then perform public.bb_store_backup('fore_aterstallning', now_data, null); end if;
 copy := copy || '{"admin":false,"activeEvening":null,"activeTournament":null,"activeMatch":null,"lastLiveEvent":null,"pendingLiveAssist":null}';
 insert into public.babyboys_state (id, data) values (1, copy) on conflict (id) do update set data = excluded.data;
 perform set_config('bb.restoring', '', true);
end $$;

revoke all on function public.bb_count_matches(jsonb), public.bb_core_stats(jsonb), public.bb_store_backup(text,jsonb,jsonb),
 public.bb_auto_backup(), public.bb_restore_backup(bigint) from public, anon, authenticated;
grant execute on function public.bb_restore_backup(bigint) to authenticated;

-- Första kopian direkt, märkt med den senaste spelkvällen.
select public.bb_store_backup('kvall', s.data, (select e from jsonb_path_query(s.data, 'lax $.evenings[*]') e order by e->>'date' desc limit 1))
from public.babyboys_state s where s.id = 1;

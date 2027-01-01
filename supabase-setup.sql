-- Database setup for the online version. Paste everything into the Supabase SQL Editor and press Run.
-- Running it again does no harm: it never removes a collection.

-- One row for each specimen, list entry or number counter. Every row belongs to one collector.
create table if not exists public.records (
  user_id    uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  col        text        not null check (col in ('specimens','minerals','localities','people','shops','sources','statuses','sizes','numbers')),
  id         text        not null check (id ~ '^[A-Za-z0-9_-]{1,64}$'),
  data       jsonb       not null check (jsonb_typeof(data) = 'object' and length(data::text) < 50000),
  changed_at timestamptz not null default clock_timestamp(),
  primary key (user_id, col, id)
);

create or replace function public.records_touch() returns trigger language plpgsql set search_path = '' as
$$ begin new.changed_at := clock_timestamp(); return new; end $$;
drop trigger if exists records_touch on public.records;
create trigger records_touch before insert or update on public.records for each row execute function public.records_touch();

-- Privacy: a collector reaches only their own rows. Without a login nothing is reachable.
alter table public.records enable row level security;
revoke all on public.records from anon, authenticated;
grant select, insert, update, delete on public.records to authenticated;
drop policy if exists "own records" on public.records;
create policy "own records" on public.records for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Changes when anything in the collection changes; laptop and phone ask for this to see if they must reload.
create or replace function public.collection_stamp() returns text language sql stable security invoker set search_path = '' as
$$ select count(*) || ' ' || coalesce(max(changed_at)::text, '') || ' ' || coalesce(sum(extract(epoch from changed_at)), 0) from public.records where user_id = (select auth.uid()) $$;

-- Changes only the given fields, so a photo added on the phone can't undo an edit on the laptop.
create or replace function public.patch_record(p_col text, p_id text, p_data jsonb) returns boolean language plpgsql security invoker set search_path = '' as
$$ begin
  update public.records set data = data || p_data where user_id = (select auth.uid()) and col = p_col and id = p_id;
  return found;
end $$;

-- Puts a backup back: replaces the whole collection, or nothing at all if something is wrong.
create or replace function public.replace_records(p_rows jsonb) returns void language plpgsql security invoker set search_path = '' set statement_timeout = '60s' as
$$ begin
  delete from public.records where user_id = (select auth.uid());
  insert into public.records (user_id, col, id, data)
    select (select auth.uid()), r->>'col', r->>'id', r->'data' from jsonb_array_elements(p_rows) r;
end $$;

revoke execute on function public.records_touch(), public.collection_stamp(), public.patch_record(text, text, jsonb), public.replace_records(jsonb) from public, anon;
grant execute on function public.collection_stamp(), public.patch_record(text, text, jsonb), public.replace_records(jsonb) to authenticated;

-- Photos: a private store where every collector has their own folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('photos', 'photos', false, 5242880, array['image/jpeg'])
  on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "own photos: see" on storage.objects;
drop policy if exists "own photos: add" on storage.objects;
drop policy if exists "own photos: delete" on storage.objects;
create policy "own photos: see" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own photos: add" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "own photos: delete" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

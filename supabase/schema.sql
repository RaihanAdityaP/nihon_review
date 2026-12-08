-- ============================================================================
-- NihonReview — skema Supabase.  Jalankan SEKALI di: Dashboard → SQL Editor → New query → Run.
-- Aman dijalankan ulang (idempotent).
-- ============================================================================

-- ── 1. Konten (dibaca semua orang, hanya kamu yang bisa mengubah) ───────────
-- Kolom data bertipe JSON (bukan JSONB) supaya URUTAN KEY terjaga (penting untuk H, KT, dst).
create table if not exists public.content (
  key        text primary key,                 -- nama const di data.js (KOTOBA, BUNPOU, KANJI, …) + '_manifest'
  data       json not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.kensetsu_sections (
  id         text primary key,                 -- "3.2.9"
  ch_n       int  not null,                    -- nomor bab
  ch_title   text not null,
  ord        int  not null,                    -- urutan global sub-bab
  data       json not null,                    -- objek sub-bab lengkap: {id, t, b:[blok…]}; blok 'f' elemen ke-3 = path gambar
  updated_at timestamptz not null default now()
);
create index if not exists kensetsu_sections_ord on public.kensetsu_sections (ord);

-- satu angka versi: berubah tiap ada perubahan konten → app tahu kapan harus mengunduh ulang
create table if not exists public.content_version (
  id int primary key default 1 check (id = 1),
  v  bigint not null default 0
);
insert into public.content_version (id, v) values (1, 0) on conflict (id) do nothing;

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = public as $$
begin new.updated_at = now(); return new; end $$;

create or replace function public.bump_content_version() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update public.content_version set v = (extract(epoch from clock_timestamp()) * 1000)::bigint where id = 1;
  return null;
end $$;

drop trigger if exists content_touch on public.content;
create trigger content_touch before update on public.content for each row execute function public.touch_updated_at();
drop trigger if exists ksec_touch on public.kensetsu_sections;
create trigger ksec_touch before update on public.kensetsu_sections for each row execute function public.touch_updated_at();
drop trigger if exists content_bump on public.content;
create trigger content_bump after insert or update or delete on public.content for each statement execute function public.bump_content_version();
drop trigger if exists ksec_bump on public.kensetsu_sections;
create trigger ksec_bump after insert or update or delete on public.kensetsu_sections for each statement execute function public.bump_content_version();

alter table public.content           enable row level security;
alter table public.kensetsu_sections enable row level security;
alter table public.content_version   enable row level security;

drop policy if exists "konten dibaca semua orang" on public.content;
create policy "konten dibaca semua orang" on public.content for select to anon, authenticated using (true);
drop policy if exists "kensetsu dibaca semua orang" on public.kensetsu_sections;
create policy "kensetsu dibaca semua orang" on public.kensetsu_sections for select to anon, authenticated using (true);
drop policy if exists "versi dibaca semua orang" on public.content_version;
create policy "versi dibaca semua orang" on public.content_version for select to anon, authenticated using (true);
-- Tidak ada policy INSERT/UPDATE/DELETE untuk anon/authenticated → mereka TIDAK bisa mengubah konten.
-- Yang bisa menulis: service_role (tools/push.mjs) dan Table Editor di dashboard.

grant select on public.content, public.kensetsu_sections, public.content_version to anon, authenticated;

-- ── 2. Data pengguna (progres & preferensi per akun) ────────────────────────
create table if not exists public.user_data (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  key        text not null,
  value      jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);
alter table public.user_data enable row level security;

drop policy if exists "user_data: baca milik sendiri" on public.user_data;
create policy "user_data: baca milik sendiri"   on public.user_data for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "user_data: tulis milik sendiri" on public.user_data;
create policy "user_data: tulis milik sendiri"  on public.user_data for insert to authenticated with check ((select auth.uid()) = user_id);
drop policy if exists "user_data: ubah milik sendiri" on public.user_data;
create policy "user_data: ubah milik sendiri"   on public.user_data for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "user_data: hapus milik sendiri" on public.user_data;
create policy "user_data: hapus milik sendiri"  on public.user_data for delete to authenticated using ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.user_data to authenticated;

-- ── 3. Storage untuk gambar buku (publik dibaca, hanya service_role yang upload) ─
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('book-images', 'book-images', true, 5242880, array['image/webp','image/jpeg','image/png'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "gambar buku dibaca semua orang" on storage.objects;
create policy "gambar buku dibaca semua orang" on storage.objects for select to anon, authenticated using (bucket_id = 'book-images');

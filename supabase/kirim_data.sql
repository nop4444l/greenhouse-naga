-- ============================================================
-- ESP32 -> Supabase langsung lewat WiFi (HTTPS), tanpa MQTT/Node-RED.
-- Jalankan SEKALI di Supabase > SQL Editor > New query > Run.
--
-- Cara kerja keamanan:
--   * ESP32 memanggil fungsi kirim_data / kirim_event dengan publishable key (sama dengan website)
--     DITAMBAH token alat.
--   * Fungsi hanya bisa MENAMBAH data sensor/kejadian pompa. Tidak bisa membaca, mengubah,
--     atau menghapus data lain.
--   * Token disimpan sebagai hash di schema "private" yang tidak bisa diakses dari internet.
--   * Website tetap hanya bisa membaca (RLS dari WEBSITE_PLAN.md tidak berubah).
-- ============================================================

-- 1) Tempat token alat (schema private tidak dibuka ke Data API)
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table if not exists private.device_token (
  id          int primary key default 1 check (id = 1),
  token_hash  text not null,
  created_at  timestamptz not null default now()
);

-- 2) Pembuat token: menghasilkan token acak, menyimpan hash-nya, dan menampilkan token SEKALI.
--    Menjalankannya lagi = token lama tidak berlaku (berguna kalau token bocor).
create or replace function private.buat_token_alat()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  t text := encode(extensions.gen_random_bytes(24), 'hex');
begin
  insert into private.device_token (id, token_hash)
  values (1, extensions.crypt(t, extensions.gen_salt('bf')))
  on conflict (id) do update set token_hash = excluded.token_hash, created_at = now();
  return t;
end;
$$;
revoke all on function private.buat_token_alat() from public, anon, authenticated;

-- 3) Pemeriksa token (dipakai dua fungsi di bawah)
create or replace function private.token_valid(p_token text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from private.device_token
    where p_token is not null
      and token_hash = extensions.crypt(p_token, token_hash)
  );
$$;
revoke all on function private.token_valid(text) from public, anon, authenticated;

-- 4) Data sensor berkala -> readings (dipanggil ESP32 tiap 60 detik)
create or replace function public.kirim_data(
  p_token    text,
  p_temp_c   real,
  p_rh       real,
  p_soil_pct smallint,
  p_soil_raw smallint,
  p_pump_on  boolean,
  p_mode     text,
  p_tank_ok  boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.token_valid(p_token) then
    raise exception 'token alat salah' using errcode = '28000';
  end if;
  if p_mode not in ('AUTO', 'MANUAL', 'REMOTE') then
    raise exception 'mode tidak dikenal: %', p_mode;
  end if;

  insert into public.readings (temp_c, rh, soil_pct, soil_raw, pump_on, mode, tank_ok)
  values (p_temp_c, p_rh, p_soil_pct, p_soil_raw, p_pump_on, p_mode, p_tank_ok);

  update public.device_status set online = true, updated_at = now() where id = 1;
end;
$$;

-- 5) Kejadian pompa -> pump_events.
--    p_ago_ms: berapa milidetik lalu kejadian itu terjadi (ESP32 menunda kirim saat pompa menyala),
--    supaya waktu yang tersimpan tetap waktu kejadian, bukan waktu kirim.
create or replace function public.kirim_event(
  p_token  text,
  p_state  text,
  p_source text,
  p_reason text,
  p_ago_ms bigint default 0
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.token_valid(p_token) then
    raise exception 'token alat salah' using errcode = '28000';
  end if;

  insert into public.pump_events (created_at, state, source, reason)
  values (
    now() - make_interval(secs => least(greatest(coalesce(p_ago_ms, 0), 0), 86400000) / 1000.0),
    p_state,
    p_source,
    left(p_reason, 100)
  );
end;
$$;

revoke all on function public.kirim_data(text, real, real, smallint, smallint, boolean, text, boolean) from public;
revoke all on function public.kirim_event(text, text, text, text, bigint) from public;
grant execute on function public.kirim_data(text, real, real, smallint, smallint, boolean, text, boolean) to anon;
grant execute on function public.kirim_event(text, text, text, text, bigint) to anon;

-- 6) Buat token alat dan tampilkan. SALIN hasilnya ke DEVICE_TOKEN di greenhouse_naga_v2.ino.
select private.buat_token_alat() as token_alat;

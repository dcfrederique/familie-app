-- Filmstudio (docs/filmstudio.md): een ouder zet ze per kind aan (standaard uit). De films zelf staan enkel op de tablet:
-- er komt geen beeld of geluid op de server. Geen sterren, niets in het puntenlog of het activiteitlog.

create table public.filmstudio_instelling (
  kind_id uuid primary key references public.gebruikers (id) on delete cascade,
  gezin_id uuid not null references public.gezinnen (id) on delete cascade,
  aan boolean not null default false
);

create function public.filmstudio_instellen(p_kind uuid, p_aan boolean, p_pin text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_ouder uuid := public.ouder_controle(p_pin);
  v_kind public.gebruikers;
begin
  if v_ouder is null then return 'pincode_fout'; end if;
  select * into v_kind from public.gebruikers where id = p_kind and gezin_id = public.mijn_gezin() and rol = 'kind';
  if not found then raise exception 'kind niet gevonden'; end if;
  insert into public.filmstudio_instelling (kind_id, gezin_id, aan) values (p_kind, v_kind.gezin_id, p_aan)
  on conflict (kind_id) do update set aan = excluded.aan;
  return 'ingesteld';
end $$;

alter table public.filmstudio_instelling enable row level security;
create policy "eigen gezin lezen" on public.filmstudio_instelling for select to authenticated using (gezin_id = public.mijn_gezin());
revoke all on public.filmstudio_instelling from anon, authenticated;
grant select on public.filmstudio_instelling to authenticated;
revoke execute on function public.filmstudio_instellen(uuid, boolean, text) from public, anon;
grant execute on function public.filmstudio_instellen(uuid, boolean, text) to authenticated;

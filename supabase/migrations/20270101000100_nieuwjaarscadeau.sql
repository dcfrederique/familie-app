-- Nieuwjaarscadeau 2027 (docs/nieuwjaar.md, gevraagd door Frederique op 1 januari 2027): van 1 tot en met 6 januari krijgt elk kind
-- gratis feestkleren voor het figuurtje. Het zijn aankopen met prijs 0, zoals het cadeautje van de dag: geen sterren erbij of eraf.
-- Ze hoeven niet vrijgegeven te zijn: dit cadeau vroeg een ouder zelf. Vaker vragen mag, het kind krijgt elk stuk één keer.
-- `p_stukken` ('soort:sleutel') = wat de app al kan tonen; iets anders dan de lijst hieronder geeft de server nooit.
create function public.nieuwjaarscadeau(p_kind uuid, p_stukken text[]) returns text[]
language plpgsql security definer set search_path = '' as $$
declare
  v_kind public.gebruikers;
  v_geeft text[];
begin
  select * into v_kind from public.gebruikers
  where id = p_kind and gezin_id = public.mijn_gezin() and rol = 'kind'
  for update;
  if not found then raise exception 'kind niet gevonden'; end if;

  if (public.nu() at time zone 'Europe/Brussels')::date not between date '2027-01-01' and date '2027-01-06' then
    return '{}';
  end if;

  select coalesce(array_agg(s.soort || ':' || s.sleutel order by array_position(p_stukken, s.soort || ':' || s.sleutel)), '{}') into v_geeft
  from public.figuurtje_stukken s
  where s.soort || ':' || s.sleutel in ('shirt:glinsterjas', 'hoofd:nieuwjaarshoed', 'extra:sprankelstokje')
    and s.soort || ':' || s.sleutel = any (p_stukken);

  insert into public.aankopen (gezin_id, kind_id, soort, sleutel, prijs, tijdstip)
  select v_kind.gezin_id, p_kind, split_part(g, ':', 1), split_part(g, ':', 2), 0, public.nu()
  from unnest(v_geeft) g
  where not exists (select 1 from public.aankopen a
                    where a.kind_id = p_kind and a.soort = split_part(g, ':', 1) and a.sleutel = split_part(g, ':', 2));
  return v_geeft;
end $$;
revoke execute on function public.nieuwjaarscadeau(uuid, text[]) from public, anon;
grant execute on function public.nieuwjaarscadeau(uuid, text[]) to authenticated;

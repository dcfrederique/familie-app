-- Oefening van vandaag (docs/oefening.md): elke dag een korte oefening op maat. Wat fout ging, komt na 1, 3 en 7 dagen terug.
-- De app maakt de vragen; de server bewaart korte sleutels ('tafels:7 × 8'), de trappen per soort en geeft de sterren (5, één keer per dag).

create table public.oefening_instelling (
  kind_id uuid primary key references public.gebruikers (id) on delete cascade,
  gezin_id uuid not null references public.gezinnen (id) on delete cascade,
  aan boolean not null default true,
  -- null = vanzelf
  niveau text check (niveau in ('kleuter', 'eerste', 'tweede', 'derde')),
  uit text[] not null default '{}',
  trappen jsonb not null default '{}'
);
create table public.oefening_dag (
  kind_id uuid not null references public.gebruikers (id) on delete cascade,
  dag date not null,
  gezin_id uuid not null references public.gezinnen (id) on delete cascade,
  primary key (kind_id, dag)
);
create table public.oefening_antwoord (
  id bigint generated always as identity primary key,
  kind_id uuid not null references public.gebruikers (id) on delete cascade,
  gezin_id uuid not null references public.gezinnen (id) on delete cascade,
  dag date not null,
  sleutel text not null check (length(sleutel) between 3 and 80),
  trap smallint not null,
  goed boolean not null
);
create index oefening_antwoord_kind on public.oefening_antwoord (kind_id, dag);
create table public.oefening_fout (
  kind_id uuid not null references public.gebruikers (id) on delete cascade,
  sleutel text not null check (length(sleutel) between 3 and 80),
  gezin_id uuid not null references public.gezinnen (id) on delete cascade,
  doos smallint not null default 0,
  terug_op date not null,
  primary key (kind_id, sleutel)
);

-- Lezen mag het eigen gezin, schrijven gaat enkel via de functies.
do $$
declare t text;
begin
  foreach t in array array['oefening_instelling', 'oefening_dag', 'oefening_antwoord', 'oefening_fout'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "eigen gezin lezen" on public.%I for select to authenticated using (gezin_id = public.mijn_gezin())', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop;
end $$;

alter table public.activiteitlog drop constraint activiteitlog_activiteit_check;
alter table public.activiteitlog add constraint activiteitlog_activiteit_check check (activiteit in
  ('memory', 'penalty_schieten', 'penalty_keepen', 'rekenen', 'verhaal', 'kleurplaat', 'tekenen',
   'racen', 'basket', 'koken', 'touwspringen', 'huisdier', 'puzzel', 'pompoen', 'bladeren', 'ketting', 'schoen', 'weg', 'lichtjes', 'schaduw', 'verkleed', 'doolhof', 'winterslaap', 'kastanjes', 'pakjesschuiven', 'stippen', 'inpakken', 'daken', 'delen', 'lantaarns', 'kistslot', 'buizen', 'verschillen', 'vieropeenrij', 'weegschaal', 'torens', 'rooster', 'geheim', 'zoeken', 'hekjes', 'vlek', 'schuif', 'bruggen', 'slingers', 'spiegel', 'kalaha', 'patroon', 'piramide', 'lampionlied', 'klok', 'knikkers', 'eikels', 'domino', 'pijltjes', 'raadselprent', 'eenlijn', 'verfmengen', 'glijden', 'nim', 'snoeppotjes', 'sets', 'bezorgen', 'karvrij', 'snoepruilen', 'lichtstraal', 'ontwarren', 'pakjesrij', 'gelijkplaatje', 'linten', 'omsluiten', 'dammen', 'middernacht', 'treinrennen', 'zelf_gelezen', 'schrijven', 'oefening', 'springen'));

create or replace function public.activiteit_omschrijving(p_activiteit text, p_inhoud jsonb) returns text
language sql immutable set search_path = '' as $$
  select case p_activiteit
    when 'rekenen' then 'Rekenen: ' || coalesce(p_inhoud ->> 'goed', '0') || ' van '
                        || coalesce(p_inhoud ->> 'sommen', '10') || ' in één keer goed'
    when 'verhaal' then 'Verhaal: ' || coalesce(p_inhoud ->> 'titel', 'uitgelezen')
    when 'zelf_gelezen' then 'Zelf gelezen: ' || coalesce(p_inhoud ->> 'titel', 'verhaal')
                             || coalesce(' (' || (p_inhoud ->> 'goed') || ' van ' || (p_inhoud ->> 'woorden') || ' woorden)', '')
    when 'kleurplaat' then 'Kleurplaat: ' || coalesce(p_inhoud ->> 'titel', 'afgewerkt')
    when 'schrijven' then 'Schrijven'
    when 'oefening' then 'Oefening van vandaag: ' || coalesce(p_inhoud ->> 'goed', '0') || ' van '
                         || coalesce(p_inhoud ->> 'sommen', '0') || ' in één keer goed'
    when 'memory' then 'Memory'
    when 'penalty_schieten' then 'Penalty''s schieten'
    when 'penalty_keepen' then 'Penalty''s keepen'
    when 'racen' then 'Racen'
    when 'basket' then 'Basket'
    when 'koken' then 'Koken' || coalesce(': ' || (p_inhoud ->> 'titel'), '')
    when 'touwspringen' then 'Touwspringen'
    when 'huisdier' then 'Huisdier wassen' || coalesce(': ' || (p_inhoud ->> 'titel'), '')
    when 'puzzel' then 'Puzzel' || coalesce(': ' || (p_inhoud ->> 'titel'), '')
    when 'pompoen' then 'Pompoenen maken'
    when 'bladeren' then 'Bladeren sorteren'
    when 'ketting' then 'Herfstketting'
    when 'schoen' then 'Schoen vullen'
    when 'weg' then 'Wat is er weg?'
    when 'lichtjes' then 'Lichtjesboom'
    when 'schaduw' then 'Wie is de schaduw?'
    when 'verkleed' then 'Verkleedkist'
    when 'doolhof' then 'Doolhof van de eekhoorn'
    when 'winterslaap' then 'Winterslaap'
    when 'kastanjes' then 'Kastanjes vangen'
    when 'pakjesschuiven' then 'Pakjes schuiven'
    when 'stippen' then 'Lampion tekenen'
    when 'inpakken' then 'Inpakpuzzel'
    when 'daken' then 'Paard op het dak'
    when 'delen' then 'Eerlijk delen'
    when 'lantaarns' then 'Lantaarns aansteken'
    when 'kistslot' then 'Het kleurenslot'
    when 'buizen' then 'Chocomelkbuizen'
    when 'verschillen' then 'Zoek de verschillen'
    when 'vieropeenrij' then 'Vier op een rij'
    when 'weegschaal' then 'Weegschaal'
    when 'torens' then 'Pakjestoren'
    when 'rooster' then 'Kleurenrooster'
    when 'geheim' then 'Geheime prent'
    when 'zoeken' then 'Pepernoten zoeken'
    when 'hekjes' then 'Hekjes zetten'
    when 'vlek' then 'Verflopen'
    when 'schuif' then 'Schuifpuzzel'
    when 'bruggen' then 'Bruggen bouwen'
    when 'slingers' then 'Slingers ophangen'
    when 'spiegel' then 'Spiegelprent'
    when 'kalaha' then 'Kalaha'
    when 'patroon' then 'Wat komt erna?'
    when 'piramide' then 'Rekenpiramide'
    when 'lampionlied' then 'Lampionnenlied'
    when 'klok' then 'Hoe laat is het?'
    when 'knikkers' then 'Knikkers sorteren'
    when 'eikels' then 'Eikeltjes springen'
    when 'domino' then 'Pepernotendomino'
    when 'pijltjes' then 'Pijltjesroute'
    when 'raadselprent' then 'Raadselprent'
    when 'eenlijn' then 'In één lijn'
    when 'verfmengen' then 'Verf mengen'
    when 'glijden' then 'Glijden op het ijs'
    when 'nim' then 'De laatste pepernoot'
    when 'snoeppotjes' then 'Snoeppotjes'
    when 'sets' then 'Pakjessets'
    when 'bezorgen' then 'Pakjes bezorgen'
    when 'karvrij' then 'Kar vrij!'
    when 'snoepruilen' then 'Snoepjes ruilen'
    when 'lichtstraal' then 'Lichtstraal'
    when 'ontwarren' then 'Draden ontwarren'
    when 'pakjesrij' then 'Rode en groene pakjes'
    when 'gelijkplaatje' then 'Gelijk plaatje'
    when 'linten' then 'Linten verbinden'
    when 'omsluiten' then 'Blaadjes en vlokjes'
    when 'dammen' then 'Dammen met kerstballen'
    when 'middernacht' then 'Middernachtlampjes'
    when 'treinrennen' then 'Treinrennen' || coalesce(': ' || (p_inhoud ->> 'titel'), '')
    when 'springen' then 'Springland' || coalesce(': ' || (p_inhoud ->> 'titel'), '')
    else 'Tekenen'
  end
$$;

create or replace function public.activiteit_opslaan(p_kind uuid, p_activiteit text, p_inhoud jsonb default '{}',
                                                     p_duur_seconden int default 0)
returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_gezin public.gezinnen;
  v_nu timestamptz := public.nu();
  v_dag date;
  v_sterren int;
  v_al int;
  v_limiet int;
  v_bij int := 0;
  v_id uuid;
begin
  select * into v_gezin from public.gezinnen where id = public.mijn_gezin();
  if not found then raise exception 'geen gezin'; end if;
  v_dag := (v_nu at time zone v_gezin.tijdzone)::date;
  if not exists (select 1 from public.gebruikers where id = p_kind and gezin_id = v_gezin.id and rol = 'kind') then
    raise exception 'kind niet gevonden';
  end if;

  perform 1 from public.gebruikers where id = p_kind for update;
  v_sterren := case p_activiteit
    when 'rekenen' then least(10, greatest(0, coalesce((p_inhoud ->> 'goed')::int, 0))) / 2
    when 'verhaal' then 5
    when 'zelf_gelezen' then 5
    when 'kleurplaat' then 3
    when 'schrijven' then case when coalesce((p_inhoud ->> 'items')::int, 0) >= 5 then 3 else 0 end
    -- de oefening van vandaag: één keer per dag
    when 'oefening' then case when exists (select 1 from public.activiteitlog where kind_id = p_kind and dag = v_dag and activiteit = 'oefening')
                              then 0 else 5 end
    else 0
  end;

  if v_sterren > 0 then
    select coalesce(sum(sterren), 0) into v_al from public.activiteitlog
    where kind_id = p_kind and dag = v_dag and status in ('ingediend', 'goedgekeurd');
    v_sterren := greatest(0, least(v_sterren, v_gezin.activiteit_sterren_per_dag - v_al));
    -- Limiet van de ouders voor dit spelletje: eerst die voor dit kind, anders die voor het gezin.
    select max_sterren into v_limiet from public.activiteit_limiet
    where gezin_id = v_gezin.id and activiteit = p_activiteit and (kind_id = p_kind or kind_id is null)
    order by kind_id nulls last limit 1;
    if v_limiet is not null then
      select coalesce(sum(sterren), 0) into v_al from public.activiteitlog
      where kind_id = p_kind and dag = v_dag and activiteit = p_activiteit and status in ('ingediend', 'goedgekeurd');
      v_sterren := greatest(0, least(v_sterren, v_limiet - v_al));
    end if;
    v_bij := greatest(0, least(v_sterren, v_gezin.max_saldo - public.saldo(p_kind)));
  end if;

  insert into public.activiteitlog (gezin_id, kind_id, activiteit, inhoud, duur_seconden, sterren, status, tijdstip, dag,
                                    beoordeeld_op)
  values (v_gezin.id, p_kind, p_activiteit, coalesce(p_inhoud, '{}'),
          least(greatest(coalesce(p_duur_seconden, 0), 0), 4 * 3600), v_sterren,
          case when v_sterren > 0 then 'goedgekeurd'::public.inzending_status end, v_nu, v_dag,
          case when v_sterren > 0 then v_nu end)
  returning id into v_id;
  if v_bij > 0 then
    insert into public.puntenlog (gezin_id, kind_id, delta, reden, bron, bron_id, tijdstip)
    values (v_gezin.id, p_kind, v_bij,
            public.activiteit_omschrijving(p_activiteit, coalesce(p_inhoud, '{}'))
              || case when v_bij < v_sterren then ' (spaarmaximum bereikt)' else '' end,
            'activiteit', v_id, v_nu);
  end if;
  return v_bij;
end $$;

alter table public.activiteit_limiet drop constraint activiteit_limiet_activiteit_check;
alter table public.activiteit_limiet add constraint activiteit_limiet_activiteit_check
  check (activiteit in ('rekenen', 'verhaal', 'zelf_gelezen', 'kleurplaat', 'schrijven', 'oefening'));

-- Het kind van het eigen gezin, of een fout.
create function public.oefening_kind(p_kind uuid) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare v_gezin uuid := public.mijn_gezin();
begin
  if v_gezin is null or not exists (select 1 from public.gebruikers where id = p_kind and gezin_id = v_gezin and rol = 'kind') then
    raise exception 'kind niet gevonden';
  end if;
  return v_gezin;
end $$;

create function public.oefening_vandaag(p_gezin uuid) returns date
language sql stable security definer set search_path = '' as $$
  select (public.nu() at time zone tijdzone)::date from public.gezinnen where id = p_gezin
$$;

-- Zet een vraag (terug) vooraan: ze komt morgen. Hoogstens 200 per kind.
create function public.oefening_fout_bij(p_gezin uuid, p_kind uuid, p_sleutel text, p_dag date) returns void
language sql security definer set search_path = '' as $$
  insert into public.oefening_fout (kind_id, gezin_id, sleutel, doos, terug_op)
  select p_kind, p_gezin, p_sleutel, 0, p_dag + 1
  where (select count(*) from public.oefening_fout where kind_id = p_kind) < 200
     or exists (select 1 from public.oefening_fout where kind_id = p_kind and sleutel = p_sleutel)
  on conflict (kind_id, sleutel) do update set doos = 0, terug_op = excluded.terug_op
$$;

create function public.oefening_fouten(p_kind uuid, p_sleutels text[]) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_gezin uuid := public.oefening_kind(p_kind);
  v_sleutel text;
begin
  if coalesce(cardinality(p_sleutels), 0) > 20 then raise exception 'te veel vragen'; end if;
  for v_sleutel in select distinct s from unnest(p_sleutels) s where s is not null loop
    perform public.oefening_fout_bij(v_gezin, p_kind, v_sleutel, public.oefening_vandaag(v_gezin));
  end loop;
end $$;

-- De oefening van vandaag is klaar. Een tweede keer op dezelfde dag verandert niets.
create function public.oefening_opslaan(p_kind uuid, p_antwoorden jsonb, p_trappen jsonb, p_duur_seconden int default 0) returns int
language plpgsql security definer set search_path = '' as $$
declare
  v_gezin uuid := public.oefening_kind(p_kind);
  v_dag date := public.oefening_vandaag(v_gezin);
  v_na int[] := array[1, 3, 7];
  v_rij record;
  v_doos int;
begin
  if jsonb_typeof(p_antwoorden) is distinct from 'array' or jsonb_array_length(p_antwoorden) not between 1 and 20 then
    raise exception 'geen geldige oefening';
  end if;
  if jsonb_typeof(p_trappen) is distinct from 'object' or length(p_trappen::text) > 4000 then raise exception 'geen geldige trappen'; end if;
  insert into public.oefening_dag (kind_id, dag, gezin_id) values (p_kind, v_dag, v_gezin) on conflict do nothing;
  if not found then return 0; end if;

  for v_rij in select a ->> 'sleutel' as sleutel, coalesce((a ->> 'trap')::int, 0) as trap, coalesce((a ->> 'goed')::boolean, false) as goed
               from jsonb_array_elements(p_antwoorden) a loop
    insert into public.oefening_antwoord (kind_id, gezin_id, dag, sleutel, trap, goed) values (p_kind, v_gezin, v_dag, v_rij.sleutel, v_rij.trap, v_rij.goed);
    if not v_rij.goed then
      perform public.oefening_fout_bij(v_gezin, p_kind, v_rij.sleutel, v_dag);
    else
      select doos + 1 into v_doos from public.oefening_fout where kind_id = p_kind and sleutel = v_rij.sleutel;
      if v_doos >= cardinality(v_na) then
        delete from public.oefening_fout where kind_id = p_kind and sleutel = v_rij.sleutel;
      elsif v_doos is not null then
        update public.oefening_fout set doos = v_doos, terug_op = v_dag + v_na[v_doos + 1] where kind_id = p_kind and sleutel = v_rij.sleutel;
      end if;
    end if;
  end loop;

  insert into public.oefening_instelling (kind_id, gezin_id, trappen) values (p_kind, v_gezin, p_trappen)
  on conflict (kind_id) do update set trappen = excluded.trappen;
  return public.activiteit_opslaan(p_kind, 'oefening', jsonb_build_object(
    'goed', (select count(*) from jsonb_array_elements(p_antwoorden) a where (a ->> 'goed')::boolean), 'sommen', jsonb_array_length(p_antwoorden)), p_duur_seconden);
end $$;

create function public.oefening_instellen(p_kind uuid, p_aan boolean, p_niveau text, p_uit text[], p_pin text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_ouder uuid := public.ouder_controle(p_pin);
  v_gezin uuid;
begin
  if v_ouder is null then return 'pincode_fout'; end if;
  v_gezin := public.oefening_kind(p_kind);
  if coalesce(cardinality(p_uit), 0) > 30 then raise exception 'te veel soorten'; end if;
  insert into public.oefening_instelling (kind_id, gezin_id, aan, niveau, uit) values (p_kind, v_gezin, p_aan, p_niveau, coalesce(p_uit, '{}'))
  on conflict (kind_id) do update set aan = excluded.aan, niveau = excluded.niveau, uit = excluded.uit;
  return 'ingesteld';
end $$;

revoke execute on function public.oefening_kind(uuid), public.oefening_vandaag(uuid), public.oefening_fout_bij(uuid, uuid, text, date) from public, anon, authenticated;
revoke execute on function public.oefening_fouten(uuid, text[]), public.oefening_opslaan(uuid, jsonb, jsonb, int), public.oefening_instellen(uuid, boolean, text, text[], text) from public, anon;
grant execute on function public.oefening_fouten(uuid, text[]), public.oefening_opslaan(uuid, jsonb, jsonb, int), public.oefening_instellen(uuid, boolean, text, text[], text) to authenticated;

-- Tien spelletjes blijven (gevraagd door Frederique, 31 december 2026). De andere zijn niet meer te koop en worden niet meer
-- gemeld; de rijen en de aankopen blijven staan. Dezelfde lijst staat in src/data/spelletjes.ts (spelKeuze); een test houdt ze gelijk.
-- Een nieuw spelletje hoort er pas bij als het hier in_keuze = true krijgt.
alter table public.spel_prijzen add column in_keuze boolean not null default false;
update public.spel_prijzen set in_keuze = true where sleutel in
  ('springen', 'treinrennen', 'memory', 'puzzel', 'penalty', 'racen', 'koken', 'touwspringen', 'vieropeenrij', 'doolhof', 'rekenen');

-- Zoals in 20261024001700_mijn_huis, nu met de keuze: een spelletje erbuiten ligt nooit in de winkel, ook niet als het ooit vrijgegeven werd.
create or replace function public.in_aanbod(p_kind uuid, p_soort text, p_sleutel text) returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(
           (select a.vrijgegeven from public.aanbod a join public.gebruikers g on g.gezin_id = a.gezin_id
            where g.id = p_kind and a.soort = p_soort and a.sleutel = p_sleutel),
           case when p_soort = 'spel' then (select standaard_vrij from public.spel_prijzen where sleutel = p_sleutel)
                when public.is_huis_soort(p_soort)
                  then (select standaard_vrij from public.huis_stukken where soort = p_soort and sleutel = p_sleutel)
                else (select standaard_vrij from public.figuurtje_stukken where soort = p_soort and sleutel = p_sleutel) end,
           false)
     and (p_soort <> 'spel' or exists (select 1 from public.spel_prijzen where sleutel = p_sleutel and in_keuze))
     and not exists (select 1 from public.aanbod_verborgen
                     where kind_id = p_kind and soort = p_soort and sleutel = p_sleutel)
$$;

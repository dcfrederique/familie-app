-- Sterren terug voor de spelletjes buiten de tien (beslist door Frederique, 31 december 2026: "Sterren terug, spelletjes weg").
-- Elk kind krijgt precies terug wat het zelf betaalde, in één regel met bron 'ouder', zodat het een melding op zijn startscherm
-- krijgt. Cadeautjes en wat vroeger vrijgespeeld was (prijs 0) verdwijnen zonder sterren. Eenmalig: de aankopen gaan naar
-- aankopen_terugbetaald, dus een tweede keer draaien geeft niets meer. Alles in één opdracht: ofwel alles, ofwel niets.
create table public.aankopen_terugbetaald (
  like public.aankopen including defaults including constraints,
  terugbetaald_op timestamptz not null default now(),
  primary key (id)
);
-- Alleen als bewijs: geen policy, dus niemand leest of schrijft dit vanuit de app.
alter table public.aankopen_terugbetaald enable row level security;
revoke all on public.aankopen_terugbetaald from anon, authenticated;

with weg as (
  delete from public.aankopen a
  using public.spel_prijzen p
  where a.soort = 'spel' and p.sleutel = a.sleutel and not p.in_keuze
  returning a.*
), bewaard as (
  insert into public.aankopen_terugbetaald (id, gezin_id, kind_id, soort, sleutel, prijs, tijdstip)
  select id, gezin_id, kind_id, soort, sleutel, prijs, tijdstip from weg
)
insert into public.puntenlog (gezin_id, kind_id, delta, reden, bron, tijdstip)
select gezin_id, kind_id, sum(prijs)::int,
       'Van mama of papa erbij: sterren terug voor ' || case count(*) when 1 then 'je oude spelletje' else 'je ' || count(*) || ' oude spelletjes' end,
       'ouder', now()
from weg where prijs > 0
group by gezin_id, kind_id;

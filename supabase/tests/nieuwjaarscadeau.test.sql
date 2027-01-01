-- Tests voor het nieuwjaarscadeau. Draaien met scripts/test-db.sh.
\set ON_ERROR_STOP on
\set QUIET on

create function pg_temp.gelijk(echt anyelement, verwacht anyelement, wat text) returns void language plpgsql as $$
begin
  if echt is distinct from verwacht then
    raise exception '%: verwachtte %, kreeg %', wat, verwacht, echt;
  end if;
end $$;

insert into auth.users values ('00000000-0000-0000-0000-0000000002f1');
select set_config('app.nu', '2026-12-31 23:30+01', false);
set role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000002f1', false),
       set_config('request.jwt.claims', '{"is_anonymous": false}', false);
select public.gezin_aanmaken('Nieuwjaar', 'Ouder', '[{"naam": "Nia"}]') as gezin \gset
select id as nia from public.gebruikers where naam = 'Nia' \gset

\echo '1. Op oudejaar nog niets'
select pg_temp.gelijk(public.nieuwjaarscadeau(:'nia', array['shirt:glinsterjas']), '{}'::text[], 'te vroeg');

\echo '2. Op nieuwjaar: alleen wat op de lijst staat, gratis'
reset role;
select set_config('app.nu', '2027-01-01 00:10+01', false);
set role authenticated;
select pg_temp.gelijk(public.nieuwjaarscadeau(:'nia', array['shirt:glinsterjas', 'hoofd:kroon']), array['shirt:glinsterjas'], 'de jas, niet de kroon');
select pg_temp.gelijk((select sum(prijs)::int from public.aankopen where kind_id = :'nia'), 0, 'gratis');

\echo '3. Nog eens vragen geeft geen dubbel, een later stuk komt erbij'
select pg_temp.gelijk(public.nieuwjaarscadeau(:'nia', array['shirt:glinsterjas', 'hoofd:nieuwjaarshoed']), array['shirt:glinsterjas', 'hoofd:nieuwjaarshoed'], 'jas en hoed');
select pg_temp.gelijk((select count(*)::int from public.aankopen where kind_id = :'nia'), 2, 'elk stuk één keer');

\echo '4. Na 6 januari niets meer'
reset role;
select set_config('app.nu', '2027-01-07 00:10+01', false);
set role authenticated;
select pg_temp.gelijk(public.nieuwjaarscadeau(:'nia', array['extra:sprankelstokje']), '{}'::text[], 'te laat');
reset role;
\echo 'Nieuwjaarscadeau: alles ok'

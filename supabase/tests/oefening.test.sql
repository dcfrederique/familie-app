-- Tests voor de oefening van vandaag (docs/oefening.md). Draaien met scripts/test-db.sh.
\set ON_ERROR_STOP on
\set QUIET on

create function pg_temp.fout(sql text, verwacht text) returns void language plpgsql as $$
begin
  execute sql;
  raise exception 'verwachtte fout "%" maar het lukte: %', verwacht, sql;
exception when others then
  if sqlerrm not like '%' || verwacht || '%' then
    raise exception 'verwachtte fout "%" maar kreeg "%" bij: %', verwacht, sqlerrm, sql;
  end if;
end $$;

create function pg_temp.gelijk(echt anyelement, verwacht anyelement, wat text) returns void language plpgsql as $$
begin
  if echt is distinct from verwacht then
    raise exception '%: verwachtte %, kreeg %', wat, verwacht, echt;
  end if;
end $$;

create function pg_temp.als(p_user text, p_anoniem boolean) returns void language sql as $$
  select set_config('request.jwt.claim.sub', p_user, false),
         set_config('request.jwt.claims', json_build_object('is_anonymous', p_anoniem)::text, false);
$$;

-- Eigen gezin: ouder (e-mail) en tablet (anoniem)
insert into auth.users values ('00000000-0000-0000-0000-00000000ef01'), ('00000000-0000-0000-0000-00000000ef02');
select set_config('app.nu', '2026-10-21 16:00+02', false);
set role authenticated;

select pg_temp.als('00000000-0000-0000-0000-00000000ef01', false);
select public.gezin_aanmaken('Oefenaars', 'OefOuder', '[{"naam": "Oef1"}, {"naam": "Oef2"}]') as gezin \gset
select public.pin_instellen('1357');
select id as kim from public.gebruikers where naam = 'Oef1' \gset
select id as noor from public.gebruikers where naam = 'Oef2' \gset
select id as ouder from public.gebruikers where naam = 'OefOuder' \gset
select public.koppelcode_maken('tablet') as code \gset
select pg_temp.als('00000000-0000-0000-0000-00000000ef02', true);
select public.koppelen(:'code');



\echo '1. Klaar geeft 5 sterren, één keer per dag'
select pg_temp.gelijk(public.oefening_opslaan(:'kim', '[{"sleutel":"tafels:7 × 8","trap":2,"goed":false},{"sleutel":"tafels:6 × 7","trap":2,"goed":true}]', '{"tafels":{"trap":2,"reeks":[false,true]}}', 120), 5, 'eerste keer');
select pg_temp.gelijk(public.oefening_opslaan(:'kim', '[{"sleutel":"tafels:3 × 8","trap":2,"goed":false}]', '{}', 120), 0, 'tweede keer');
select pg_temp.gelijk(public.activiteit_opslaan(:'kim', 'oefening', '{}', 1), 0, 'ook niet langs een omweg');
select pg_temp.gelijk((select string_agg(sleutel || ' ' || doos || ' ' || terug_op, ';') from public.oefening_fout where kind_id = :'kim'), 'tafels:7 × 8 0 2026-10-22', 'fout komt morgen terug');
select pg_temp.gelijk((select reden from public.puntenlog where kind_id = :'kim' and bron = 'activiteit'), 'Oefening van vandaag: 1 van 2 in één keer goed', 'reden');
select pg_temp.gelijk((select trappen -> 'tafels' ->> 'trap' from public.oefening_instelling where kind_id = :'kim'), '2', 'trappen');

\echo '2. Na 1, 3 en 7 dagen terug, na drie keer goed geleerd'
select set_config('app.nu', '2026-10-22 16:00+02', false);
select pg_temp.gelijk(public.oefening_opslaan(:'kim', '[{"sleutel":"tafels:7 × 8","trap":0,"goed":true}]', '{}', 1), 5, 'dag 2');
select pg_temp.gelijk((select doos || ' ' || terug_op from public.oefening_fout where kind_id = :'kim'), '1 2026-10-25', 'na 3 dagen');
select set_config('app.nu', '2026-10-25 16:00+01', false);
select public.oefening_opslaan(:'kim', '[{"sleutel":"tafels:7 × 8","trap":0,"goed":true}]', '{}', 1);
select pg_temp.gelijk((select doos || ' ' || terug_op from public.oefening_fout where kind_id = :'kim'), '2 2026-11-01', 'na 7 dagen');
select set_config('app.nu', '2026-11-01 16:00+01', false);
select public.oefening_opslaan(:'kim', '[{"sleutel":"tafels:7 × 8","trap":0,"goed":true}]', '{}', 1);
select pg_temp.gelijk((select count(*)::int from public.oefening_fout where kind_id = :'kim'), 0, 'geleerd');

\echo '3. Fouten uit Rekenen'
select public.oefening_fouten(:'noor', array['tot20:8 + 5', 'tot20:8 + 5', 'tot20:9 + 4']);
select pg_temp.gelijk((select count(*)::int from public.oefening_fout where kind_id = :'noor'), 2, 'twee sommen');

\echo '4. Instellen: enkel met pincode of als ouder'
select pg_temp.gelijk(public.oefening_instellen(:'noor', false, 'eerste', array['klok'], '0000'), 'pincode_fout', 'foute pin');
select pg_temp.gelijk(public.oefening_instellen(:'noor', false, 'eerste', array['klok'], '1357'), 'ingesteld', 'juiste pin');
select pg_temp.fout(format('select public.oefening_instellen(%L, true, ''zesde'', null, ''1357'')', :'noor'), 'niveau_check');
select pg_temp.fout(format('select public.oefening_opslaan(%L, ''[]'', ''{}'', 1)', :'noor'), 'geen geldige oefening');
select pg_temp.fout(format('insert into public.oefening_dag (kind_id, dag, gezin_id) values (%L, ''2026-01-01'', %L)', :'noor', :'gezin'), 'permission denied');
select pg_temp.fout('select public.oefening_opslaan(''00000000-0000-0000-0000-000000000001'', ''[{}]'', ''{}'', 1)', 'kind niet gevonden');

\echo 'Alle oefeningtests geslaagd.'

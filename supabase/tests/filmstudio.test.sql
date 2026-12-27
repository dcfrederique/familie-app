-- Tests voor de Filmstudio (aan of uit per kind). Draaien met scripts/test-db.sh.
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
  if echt is distinct from verwacht then raise exception '%: verwachtte %, kreeg %', wat, verwacht, echt; end if;
end $$;

insert into public.gezinnen (id, naam) values ('00000000-0000-0000-0000-0000000027aa', 'Film'), ('00000000-0000-0000-0000-0000000027ab', 'Buren');
insert into public.gebruikers (id, gezin_id, naam, rol, kan_lezen) values
  ('00000000-0000-0000-0000-0000000027a1', '00000000-0000-0000-0000-0000000027aa', 'Mama', 'ouder', true),
  ('00000000-0000-0000-0000-0000000027a2', '00000000-0000-0000-0000-0000000027aa', 'Luca', 'kind', true),
  ('00000000-0000-0000-0000-0000000027b1', '00000000-0000-0000-0000-0000000027ab', 'Papa', 'ouder', true);
insert into public.ouder_pins values ('00000000-0000-0000-0000-0000000027a1', extensions.crypt('1234', extensions.gen_salt('bf')));
insert into auth.users values ('00000000-0000-0000-0000-0000000027f2'), ('00000000-0000-0000-0000-0000000027f3');
insert into public.accounts values
  ('00000000-0000-0000-0000-0000000027f2', '00000000-0000-0000-0000-0000000027aa', 'tablet', null),
  ('00000000-0000-0000-0000-0000000027f3', '00000000-0000-0000-0000-0000000027ab', 'ouder', '00000000-0000-0000-0000-0000000027b1');
\set luca '''00000000-0000-0000-0000-0000000027a2'''
set role authenticated;

\echo '1. Alleen een ouder (of de pincode) zet de Filmstudio aan'
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000027f2', false);
select pg_temp.gelijk(public.filmstudio_instellen(:luca, true), 'pincode_fout', 'tablet zonder pin');
select pg_temp.gelijk((select count(*) from public.filmstudio_instelling), 0::bigint, 'nog niets aan');
select pg_temp.gelijk(public.filmstudio_instellen(:luca, true, '1234'), 'ingesteld', 'tablet met pin');
select pg_temp.gelijk((select aan from public.filmstudio_instelling), true, 'aan');
select pg_temp.gelijk(public.filmstudio_instellen(:luca, false, '1234'), 'ingesteld', 'weer uit');
select pg_temp.gelijk((select aan from public.filmstudio_instelling), false, 'uit');
select pg_temp.fout(format('update public.filmstudio_instelling set aan = true where kind_id = %L', :luca), 'permission denied');

\echo '2. Een ander gezin ziet en wijzigt niets'
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000027f3', false);
select pg_temp.gelijk((select count(*) from public.filmstudio_instelling), 0::bigint, 'buren zien niets');
select pg_temp.fout(format('select public.filmstudio_instellen(%L, true)', :luca), 'kind niet gevonden');
\echo 'Filmstudio: alles in orde'

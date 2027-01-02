-- Dieetassistent (docs/dieetassistent.md): geslacht en activiteit in het eigen gezondheidsprofiel, enkel om de
-- dagbehoefte te schatten. De RLS van 20261024001000_gewicht blijft gelden: alleen de ouder zelf ziet ze.
alter table public.gezondheid_profielen
  add column if not exists geslacht text check (geslacht in ('vrouw', 'man')),
  add column if not exists activiteit text check (activiteit in ('weinig', 'gewoon', 'veel'));
grant update (geslacht, activiteit) on public.gezondheid_profielen to authenticated;

-- Körd 2026-12-20 i FIFABABYBOYS-projektet (Marlins ok). Märker AI-nyheter "Från redaktionens AI".
alter table public.babyboys_news add column if not exists source text not null default 'redaktionen';
alter table public.babyboys_news add constraint babyboys_news_source_check check (source in ('redaktionen','ai'));
-- 15 första AI-nyheterna lades in med is_active=false och source='ai' (bilder i /ai/news/, image_path 'site:ai/news/<namn>.webp').
-- Aktivera när PR:en är sammanslagen:
-- update public.babyboys_news set is_active=true where source='ai';

-- Privat plats för spelarnas egna målljud (Marlin 2026-12-28). Bara servern (api/_malljud.js) läser och skriver.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('babyboys-malljud','babyboys-malljud',false,262144,array['audio/wav'])
on conflict (id) do nothing;

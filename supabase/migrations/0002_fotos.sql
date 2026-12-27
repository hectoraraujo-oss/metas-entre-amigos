-- Fotos privadas. Solo las ve el grupo y solo las sube o quita su dueño.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', false, 3145728, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy "ver las de mi grupo" on storage.objects for select to authenticated using (bucket_id = 'fotos' and public.mi_carpeta(name, false));
create policy "subir las mias" on storage.objects for insert to authenticated with check (bucket_id = 'fotos' and public.mi_carpeta(name, true));
create policy "quitar las mias" on storage.objects for delete to authenticated using (bucket_id = 'fotos' and public.puedo_quitar(name));

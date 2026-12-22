-- Archivo generado por scripts/generar-seed.mjs. Ejecutar después de crear los usuarios en Authentication → Users.
insert into public.perfiles (id, nombre, rol)
select u.id, d.nombre, d.rol::public.rol_personal
from (values
  ('dueno@sierramorena.demo', 'Dueño', 'dueno'),
  ('mesero1@sierramorena.demo', 'Luis', 'mesero'),
  ('mesero2@sierramorena.demo', 'Ana', 'mesero'),
  ('cocina@sierramorena.demo', 'Cocina', 'cocina')
) as d (correo, nombre, rol)
join auth.users u on lower(u.email) = d.correo
on conflict (id) do update set nombre = excluded.nombre, rol = excluded.rol, activo = true;

select d.correo, p.rol as rol_asignado
from (values
  ('dueno@sierramorena.demo', 'Dueño', 'dueno'),
  ('mesero1@sierramorena.demo', 'Luis', 'mesero'),
  ('mesero2@sierramorena.demo', 'Ana', 'mesero'),
  ('cocina@sierramorena.demo', 'Cocina', 'cocina')
) as d (correo, nombre, rol)
left join auth.users u on lower(u.email) = d.correo
left join public.perfiles p on p.id = u.id
order by d.correo;
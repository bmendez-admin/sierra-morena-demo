-- Archivo generado por scripts/generar-seed.mjs. No editar a mano: edita data/*.json y vuelve a generar.
begin;

insert into public.negocio (id, nombre, horario, telefono, whatsapp, direccion, redes, url_resenas) values
  (1, 'Sierra Morena Restaurant', null, null, null, null, '[]'::jsonb, null)
on conflict (id) do update set nombre = excluded.nombre, horario = excluded.horario, telefono = excluded.telefono, whatsapp = excluded.whatsapp, direccion = excluded.direccion, redes = excluded.redes, url_resenas = excluded.url_resenas;

insert into public.categorias (id, nombre, orden, activa) values
  ('pozole', 'Pozole', 0, true),
  ('tostadas', 'Tostadas', 1, true),
  ('enchiladas', 'Enchiladas', 2, true),
  ('tacos-dorados', 'Tacos dorados', 3, true),
  ('flautas', 'Flautas', 4, true),
  ('pellizcadas', 'Pellizcadas', 5, true),
  ('refrescos', 'Refrescos', 6, true),
  ('aguas-frescas', 'Aguas frescas', 7, true),
  ('postres', 'Postres', 8, true),
  ('extras', 'Extras', 9, true)
on conflict (id) do update set nombre = excluded.nombre, orden = excluded.orden, activa = excluded.activa;

update public.categorias set activa = false where id not in ('pozole', 'tostadas', 'enchiladas', 'tacos-dorados', 'flautas', 'pellizcadas', 'refrescos', 'aguas-frescas', 'postres', 'extras');

insert into public.productos (id, categoria_id, nombre, descripcion, precio_base, unidad, foto_url, etiqueta, disponible, activo, orden) values
  ('pozole', 'pozole', 'Pozole', 'Pozole tradicional servido con sus complementos.', 85, null, null, 'El más pedido', true, true, 0),
  ('tostadas', 'tostadas', 'Tostadas', 'Orden de tostadas con la carne de tu elección.', 70, 'la orden', null, null, true, true, 0),
  ('enchiladas', 'enchiladas', 'Enchiladas', 'Orden de enchiladas con el relleno de tu elección.', 80, 'la orden', null, null, true, true, 0),
  ('tacos-dorados', 'tacos-dorados', 'Tacos dorados', 'Orden de tacos dorados con la carne de tu elección.', 70, 'la orden', null, null, true, true, 0),
  ('flautas', 'flautas', 'Flautas', 'Orden de flautas con el relleno de tu elección.', 75, 'la orden', null, null, true, true, 0),
  ('pellizcadas', 'pellizcadas', 'Pellizcadas', 'Pellizcada con la carne de tu elección.', 45, 'cada una', null, null, true, true, 0),
  ('refresco', 'refrescos', 'Refresco', 'Refresco de vidrio o de tapa rosca.', 30, null, null, null, true, true, 0),
  ('agua-fresca', 'aguas-frescas', 'Agua fresca', 'Agua fresca de sabor del día.', 40, null, null, null, true, true, 0),
  ('pay-de-queso', 'postres', 'Pay de queso', null, 45, null, null, null, true, true, 0),
  ('arroz-con-leche', 'postres', 'Arroz con leche', null, 45, null, null, null, true, true, 1),
  ('gelatina-mosaico', 'postres', 'Gelatina mosaico', null, 45, null, null, null, true, true, 2),
  ('flan', 'postres', 'Flan', null, 45, null, null, null, false, true, 3),
  ('granos-de-pozole', 'extras', 'Granos de pozole', null, 20, null, null, null, true, true, 0),
  ('cafe-de-molino', 'extras', 'Café de molino', null, 25, null, null, null, true, true, 1),
  ('cafe-de-grano', 'extras', 'Café de grano', null, 30, null, null, null, true, true, 2),
  ('nanchis', 'extras', 'Nanchis', null, 40, null, null, null, true, true, 3),
  ('ciruelas', 'extras', 'Ciruelas', null, 40, null, null, null, true, true, 4)
on conflict (id) do update set categoria_id = excluded.categoria_id, nombre = excluded.nombre, descripcion = excluded.descripcion, precio_base = excluded.precio_base, unidad = excluded.unidad, foto_url = excluded.foto_url, etiqueta = excluded.etiqueta, disponible = excluded.disponible, activo = excluded.activo, orden = excluded.orden;

update public.productos set activo = false where id not in ('pozole', 'tostadas', 'enchiladas', 'tacos-dorados', 'flautas', 'pellizcadas', 'refresco', 'agua-fresca', 'pay-de-queso', 'arroz-con-leche', 'gelatina-mosaico', 'flan', 'granos-de-pozole', 'cafe-de-molino', 'cafe-de-grano', 'nanchis', 'ciruelas');

delete from public.grupos_opciones where id not in ('pozole.tamano', 'pozole.carne', 'pozole.indicaciones', 'tostadas.carne', 'tostadas.indicaciones', 'enchiladas.relleno', 'enchiladas.indicaciones', 'tacos-dorados.carne', 'tacos-dorados.indicaciones', 'flautas.relleno', 'flautas.indicaciones', 'pellizcadas.carne', 'pellizcadas.indicaciones', 'refresco.presentacion', 'refresco.sabor', 'agua-fresca.tamano', 'agua-fresca.sabor', 'nanchis.preparacion', 'nanchis.tamano', 'ciruelas.preparacion', 'ciruelas.tamano');

insert into public.grupos_opciones (id, producto_id, nombre, seleccion, requerido, orden) values
  ('pozole.tamano', 'pozole', 'Tamaño', 'unica', true, 0),
  ('pozole.carne', 'pozole', 'Carne', 'unica', true, 1),
  ('pozole.indicaciones', 'pozole', 'Indicaciones', 'multiple', false, 2),
  ('tostadas.carne', 'tostadas', 'Carne', 'unica', true, 0),
  ('tostadas.indicaciones', 'tostadas', 'Indicaciones', 'multiple', false, 1),
  ('enchiladas.relleno', 'enchiladas', 'Relleno', 'unica', true, 0),
  ('enchiladas.indicaciones', 'enchiladas', 'Indicaciones', 'multiple', false, 1),
  ('tacos-dorados.carne', 'tacos-dorados', 'Carne', 'unica', true, 0),
  ('tacos-dorados.indicaciones', 'tacos-dorados', 'Indicaciones', 'multiple', false, 1),
  ('flautas.relleno', 'flautas', 'Relleno', 'unica', true, 0),
  ('flautas.indicaciones', 'flautas', 'Indicaciones', 'multiple', false, 1),
  ('pellizcadas.carne', 'pellizcadas', 'Carne', 'unica', true, 0),
  ('pellizcadas.indicaciones', 'pellizcadas', 'Indicaciones', 'multiple', false, 1),
  ('refresco.presentacion', 'refresco', 'Presentación', 'unica', true, 0),
  ('refresco.sabor', 'refresco', 'Sabor', 'unica', true, 1),
  ('agua-fresca.tamano', 'agua-fresca', 'Tamaño', 'unica', true, 0),
  ('agua-fresca.sabor', 'agua-fresca', 'Sabor', 'unica', true, 1),
  ('nanchis.preparacion', 'nanchis', 'Preparación', 'unica', true, 0),
  ('nanchis.tamano', 'nanchis', 'Tamaño', 'unica', true, 1),
  ('ciruelas.preparacion', 'ciruelas', 'Preparación', 'unica', true, 0),
  ('ciruelas.tamano', 'ciruelas', 'Tamaño', 'unica', true, 1)
on conflict (id) do update set producto_id = excluded.producto_id, nombre = excluded.nombre, seleccion = excluded.seleccion, requerido = excluded.requerido, orden = excluded.orden;

delete from public.opciones where id not in ('pozole.tamano.mediano', 'pozole.tamano.grande', 'pozole.carne.pierna', 'pozole.carne.lengua', 'pozole.carne.pata', 'pozole.carne.cabeza', 'pozole.carne.surtido', 'pozole.carne.cuero', 'pozole.carne.trompa', 'pozole.indicaciones.con-todo', 'pozole.indicaciones.sin-cebolla', 'pozole.indicaciones.sin-rabano', 'pozole.indicaciones.caldo-aparte', 'tostadas.carne.pierna', 'tostadas.carne.pollo', 'tostadas.carne.lengua', 'tostadas.carne.pata', 'tostadas.carne.cabeza', 'tostadas.carne.surtido', 'tostadas.carne.cuero', 'tostadas.carne.trompa', 'tostadas.indicaciones.con-todo', 'tostadas.indicaciones.sin-crema', 'tostadas.indicaciones.salsa-aparte', 'enchiladas.relleno.pierna', 'enchiladas.relleno.pollo', 'enchiladas.relleno.queso', 'enchiladas.indicaciones.sin-cebolla', 'enchiladas.indicaciones.sin-crema', 'enchiladas.indicaciones.salsa-aparte', 'tacos-dorados.carne.pierna', 'tacos-dorados.carne.pollo', 'tacos-dorados.indicaciones.con-todo', 'tacos-dorados.indicaciones.sin-crema', 'tacos-dorados.indicaciones.salsa-aparte', 'flautas.relleno.pierna', 'flautas.relleno.pollo', 'flautas.relleno.requeson', 'flautas.indicaciones.con-todo', 'flautas.indicaciones.sin-crema', 'flautas.indicaciones.salsa-aparte', 'pellizcadas.carne.pierna', 'pellizcadas.carne.pollo', 'pellizcadas.carne.lengua', 'pellizcadas.carne.pata', 'pellizcadas.carne.cabeza', 'pellizcadas.carne.surtido', 'pellizcadas.carne.cuero', 'pellizcadas.carne.trompa', 'pellizcadas.indicaciones.con-todo', 'pellizcadas.indicaciones.sin-cebolla', 'pellizcadas.indicaciones.salsa-aparte', 'refresco.presentacion.vidrio', 'refresco.presentacion.tapa-rosca', 'refresco.sabor.coca', 'refresco.sabor.fanta', 'refresco.sabor.sprite', 'refresco.sabor.sidral', 'refresco.sabor.fresca', 'agua-fresca.tamano.1-2-litro', 'agua-fresca.tamano.1-litro', 'agua-fresca.sabor.horchata', 'agua-fresca.sabor.jamaica', 'agua-fresca.sabor.fresa', 'agua-fresca.sabor.limon', 'agua-fresca.sabor.pina', 'agua-fresca.sabor.melon', 'agua-fresca.sabor.guayaba', 'nanchis.preparacion.enmielados', 'nanchis.preparacion.con-chile', 'nanchis.tamano.1-4-litro', 'nanchis.tamano.1-2-litro', 'nanchis.tamano.1-litro', 'ciruelas.preparacion.enmieladas', 'ciruelas.preparacion.con-chile', 'ciruelas.tamano.1-4-litro', 'ciruelas.tamano.1-2-litro', 'ciruelas.tamano.1-litro');

insert into public.opciones (id, grupo_id, nombre, precio_extra, disponible, orden) values
  ('pozole.tamano.mediano', 'pozole.tamano', 'Mediano', 0, true, 0),
  ('pozole.tamano.grande', 'pozole.tamano', 'Grande', 25, true, 1),
  ('pozole.carne.pierna', 'pozole.carne', 'Pierna', 0, true, 0),
  ('pozole.carne.lengua', 'pozole.carne', 'Lengua', 0, true, 1),
  ('pozole.carne.pata', 'pozole.carne', 'Pata', 0, true, 2),
  ('pozole.carne.cabeza', 'pozole.carne', 'Cabeza', 0, true, 3),
  ('pozole.carne.surtido', 'pozole.carne', 'Surtido', 0, true, 4),
  ('pozole.carne.cuero', 'pozole.carne', 'Cuero', 0, true, 5),
  ('pozole.carne.trompa', 'pozole.carne', 'Trompa', 0, false, 6),
  ('pozole.indicaciones.con-todo', 'pozole.indicaciones', 'Con todo', 0, true, 0),
  ('pozole.indicaciones.sin-cebolla', 'pozole.indicaciones', 'Sin cebolla', 0, true, 1),
  ('pozole.indicaciones.sin-rabano', 'pozole.indicaciones', 'Sin rábano', 0, true, 2),
  ('pozole.indicaciones.caldo-aparte', 'pozole.indicaciones', 'Caldo aparte', 0, true, 3),
  ('tostadas.carne.pierna', 'tostadas.carne', 'Pierna', 0, true, 0),
  ('tostadas.carne.pollo', 'tostadas.carne', 'Pollo', 0, true, 1),
  ('tostadas.carne.lengua', 'tostadas.carne', 'Lengua', 0, true, 2),
  ('tostadas.carne.pata', 'tostadas.carne', 'Pata', 0, true, 3),
  ('tostadas.carne.cabeza', 'tostadas.carne', 'Cabeza', 0, true, 4),
  ('tostadas.carne.surtido', 'tostadas.carne', 'Surtido', 0, true, 5),
  ('tostadas.carne.cuero', 'tostadas.carne', 'Cuero', 0, true, 6),
  ('tostadas.carne.trompa', 'tostadas.carne', 'Trompa', 0, true, 7),
  ('tostadas.indicaciones.con-todo', 'tostadas.indicaciones', 'Con todo', 0, true, 0),
  ('tostadas.indicaciones.sin-crema', 'tostadas.indicaciones', 'Sin crema', 0, true, 1),
  ('tostadas.indicaciones.salsa-aparte', 'tostadas.indicaciones', 'Salsa aparte', 0, true, 2),
  ('enchiladas.relleno.pierna', 'enchiladas.relleno', 'Pierna', 0, true, 0),
  ('enchiladas.relleno.pollo', 'enchiladas.relleno', 'Pollo', 0, true, 1),
  ('enchiladas.relleno.queso', 'enchiladas.relleno', 'Queso', 0, true, 2),
  ('enchiladas.indicaciones.sin-cebolla', 'enchiladas.indicaciones', 'Sin cebolla', 0, true, 0),
  ('enchiladas.indicaciones.sin-crema', 'enchiladas.indicaciones', 'Sin crema', 0, true, 1),
  ('enchiladas.indicaciones.salsa-aparte', 'enchiladas.indicaciones', 'Salsa aparte', 0, true, 2),
  ('tacos-dorados.carne.pierna', 'tacos-dorados.carne', 'Pierna', 0, true, 0),
  ('tacos-dorados.carne.pollo', 'tacos-dorados.carne', 'Pollo', 0, true, 1),
  ('tacos-dorados.indicaciones.con-todo', 'tacos-dorados.indicaciones', 'Con todo', 0, true, 0),
  ('tacos-dorados.indicaciones.sin-crema', 'tacos-dorados.indicaciones', 'Sin crema', 0, true, 1),
  ('tacos-dorados.indicaciones.salsa-aparte', 'tacos-dorados.indicaciones', 'Salsa aparte', 0, true, 2),
  ('flautas.relleno.pierna', 'flautas.relleno', 'Pierna', 0, true, 0),
  ('flautas.relleno.pollo', 'flautas.relleno', 'Pollo', 0, true, 1),
  ('flautas.relleno.requeson', 'flautas.relleno', 'Requesón', 0, true, 2),
  ('flautas.indicaciones.con-todo', 'flautas.indicaciones', 'Con todo', 0, true, 0),
  ('flautas.indicaciones.sin-crema', 'flautas.indicaciones', 'Sin crema', 0, true, 1),
  ('flautas.indicaciones.salsa-aparte', 'flautas.indicaciones', 'Salsa aparte', 0, true, 2),
  ('pellizcadas.carne.pierna', 'pellizcadas.carne', 'Pierna', 0, true, 0),
  ('pellizcadas.carne.pollo', 'pellizcadas.carne', 'Pollo', 0, true, 1),
  ('pellizcadas.carne.lengua', 'pellizcadas.carne', 'Lengua', 0, true, 2),
  ('pellizcadas.carne.pata', 'pellizcadas.carne', 'Pata', 0, true, 3),
  ('pellizcadas.carne.cabeza', 'pellizcadas.carne', 'Cabeza', 0, true, 4),
  ('pellizcadas.carne.surtido', 'pellizcadas.carne', 'Surtido', 0, true, 5),
  ('pellizcadas.carne.cuero', 'pellizcadas.carne', 'Cuero', 0, true, 6),
  ('pellizcadas.carne.trompa', 'pellizcadas.carne', 'Trompa', 0, true, 7),
  ('pellizcadas.indicaciones.con-todo', 'pellizcadas.indicaciones', 'Con todo', 0, true, 0),
  ('pellizcadas.indicaciones.sin-cebolla', 'pellizcadas.indicaciones', 'Sin cebolla', 0, true, 1),
  ('pellizcadas.indicaciones.salsa-aparte', 'pellizcadas.indicaciones', 'Salsa aparte', 0, true, 2),
  ('refresco.presentacion.vidrio', 'refresco.presentacion', 'Vidrio', 0, true, 0),
  ('refresco.presentacion.tapa-rosca', 'refresco.presentacion', 'Tapa rosca', 5, true, 1),
  ('refresco.sabor.coca', 'refresco.sabor', 'Coca', 0, true, 0),
  ('refresco.sabor.fanta', 'refresco.sabor', 'Fanta', 0, true, 1),
  ('refresco.sabor.sprite', 'refresco.sabor', 'Sprite', 0, true, 2),
  ('refresco.sabor.sidral', 'refresco.sabor', 'Sidral', 0, true, 3),
  ('refresco.sabor.fresca', 'refresco.sabor', 'Fresca', 0, true, 4),
  ('agua-fresca.tamano.1-2-litro', 'agua-fresca.tamano', '1/2 litro', 0, true, 0),
  ('agua-fresca.tamano.1-litro', 'agua-fresca.tamano', '1 litro', 25, true, 1),
  ('agua-fresca.sabor.horchata', 'agua-fresca.sabor', 'Horchata', 0, true, 0),
  ('agua-fresca.sabor.jamaica', 'agua-fresca.sabor', 'Jamaica', 0, true, 1),
  ('agua-fresca.sabor.fresa', 'agua-fresca.sabor', 'Fresa', 0, true, 2),
  ('agua-fresca.sabor.limon', 'agua-fresca.sabor', 'Limón', 0, true, 3),
  ('agua-fresca.sabor.pina', 'agua-fresca.sabor', 'Piña', 0, true, 4),
  ('agua-fresca.sabor.melon', 'agua-fresca.sabor', 'Melón', 0, true, 5),
  ('agua-fresca.sabor.guayaba', 'agua-fresca.sabor', 'Guayaba', 0, true, 6),
  ('nanchis.preparacion.enmielados', 'nanchis.preparacion', 'Enmielados', 0, true, 0),
  ('nanchis.preparacion.con-chile', 'nanchis.preparacion', 'Con chile', 0, true, 1),
  ('nanchis.tamano.1-4-litro', 'nanchis.tamano', '1/4 litro', 0, true, 0),
  ('nanchis.tamano.1-2-litro', 'nanchis.tamano', '1/2 litro', 30, true, 1),
  ('nanchis.tamano.1-litro', 'nanchis.tamano', '1 litro', 90, true, 2),
  ('ciruelas.preparacion.enmieladas', 'ciruelas.preparacion', 'Enmieladas', 0, true, 0),
  ('ciruelas.preparacion.con-chile', 'ciruelas.preparacion', 'Con chile', 0, true, 1),
  ('ciruelas.tamano.1-4-litro', 'ciruelas.tamano', '1/4 litro', 0, true, 0),
  ('ciruelas.tamano.1-2-litro', 'ciruelas.tamano', '1/2 litro', 30, true, 1),
  ('ciruelas.tamano.1-litro', 'ciruelas.tamano', '1 litro', 90, true, 2)
on conflict (id) do update set grupo_id = excluded.grupo_id, nombre = excluded.nombre, precio_extra = excluded.precio_extra, disponible = excluded.disponible, orden = excluded.orden;

insert into public.mesas (id, numero, token_qr, activa) values
  ('mesa-1', 1, '3f8c2a91-6d4e-4b7a-9c1f-2e5d8a7b4c10'::uuid, true),
  ('mesa-2', 2, 'a7d1e5c3-2b9f-4e6a-8d0c-1f4b7e9a3c22'::uuid, true),
  ('mesa-3', 3, '5b9e7f2d-8c1a-4d3e-b6f0-9a2c4e8d1b37'::uuid, true),
  ('mesa-4', 4, 'c2e4a8f6-1d7b-4a9c-8e3f-6b0d2a5c9e48'::uuid, true),
  ('mesa-5', 5, 'e9a3c7b5-4f2d-4c8e-a1b6-3d7f9c2e5a59'::uuid, true)
on conflict (id) do update set numero = excluded.numero, token_qr = excluded.token_qr, activa = excluded.activa;

update public.mesas set activa = false where id not in ('mesa-1', 'mesa-2', 'mesa-3', 'mesa-4', 'mesa-5');

commit;
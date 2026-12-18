-- =============================================================================
-- DATOS FICTICIOS DE PRUEBA (SEED)
-- 30 equipos, 10 personas (9 activas, 1 inactiva) y 15 préstamos (incluye atrasados)
-- =============================================================================

-- Limpia registros previos de prueba para cargar el set limpio
TRUNCATE TABLE public.prestamos, public.equipos, public.personas RESTART IDENTITY CASCADE;

-- -----------------------------------------------------------------------------
-- 1. 30 EQUIPOS FICTICIOS
-- Nota: Los equipos que tendrán préstamos activos se insertan como 'Disponible'
-- para que el trigger automático los pase a 'Prestado' al crear el préstamo.
-- -----------------------------------------------------------------------------
INSERT INTO public.equipos (tipo, marca, modelo, numero_serie, estado) VALUES
  -- 10 Notebooks
  ('Notebook', 'Lenovo', 'ThinkPad T14 Gen 4', 'SEED-NB-001', 'Disponible'),
  ('Notebook', 'Lenovo', 'ThinkPad T14 Gen 4', 'SEED-NB-002', 'Disponible'),
  ('Notebook', 'Dell', 'Latitude 5440', 'SEED-NB-003', 'Disponible'),
  ('Notebook', 'Dell', 'Latitude 5440', 'SEED-NB-004', 'Disponible'),
  ('Notebook', 'HP', 'EliteBook 840 G10', 'SEED-NB-005', 'Disponible'),
  ('Notebook', 'HP', 'EliteBook 840 G10', 'SEED-NB-006', 'Disponible'),
  ('Notebook', 'Apple', 'MacBook Air M2', 'SEED-NB-007', 'Disponible'),
  ('Notebook', 'Apple', 'MacBook Air M2', 'SEED-NB-008', 'Disponible'),
  ('Notebook', 'Lenovo', 'ThinkPad X1 Carbon', 'SEED-NB-009', 'Disponible'),
  ('Notebook', 'Dell', 'XPS 13', 'SEED-NB-010', 'Disponible'),

  -- 8 Monitores
  ('Monitor', 'Dell', 'P2422H 24"', 'SEED-MN-011', 'Disponible'),
  ('Monitor', 'Dell', 'P2422H 24"', 'SEED-MN-012', 'Disponible'),
  ('Monitor', 'LG', 'UltraWide 29"', 'SEED-MN-013', 'Disponible'),
  ('Monitor', 'LG', 'UltraWide 29"', 'SEED-MN-014', 'Disponible'),
  ('Monitor', 'Samsung', 'ViewFinity S6 27"', 'SEED-MN-015', 'Disponible'),
  ('Monitor', 'HP', 'E24 G5 24"', 'SEED-MN-016', 'Disponible'),
  ('Monitor', 'Dell', 'U2723QE 27"', 'SEED-MN-017', 'En reparación'),
  ('Monitor', 'LG', '27UP650 27"', 'SEED-MN-018', 'En reparación'),

  -- 4 Docks
  ('Dock', 'Dell', 'WD19S USB-C', 'SEED-DK-019', 'Disponible'),
  ('Dock', 'Lenovo', 'ThinkPad Universal USB-C', 'SEED-DK-020', 'Disponible'),
  ('Dock', 'HP', 'USB-C Dock G5', 'SEED-DK-021', 'Disponible'),
  ('Dock', 'Dell', 'WD19TBS', 'SEED-DK-022', 'En reparación'),

  -- 3 Mouse
  ('Mouse', 'Logitech', 'MX Master 3S', 'SEED-MS-023', 'Disponible'),
  ('Mouse', 'Logitech', 'M720 Triathlon', 'SEED-MS-024', 'Disponible'),
  ('Mouse', 'HP', 'Wireless 280', 'SEED-MS-025', 'De baja'),

  -- 3 Teclados
  ('Teclado', 'Logitech', 'MX Keys S', 'SEED-TC-026', 'Disponible'),
  ('Teclado', 'Keychron', 'K2 Pro', 'SEED-TC-027', 'Disponible'),
  ('Teclado', 'Dell', 'KB216', 'SEED-TC-028', 'De baja'),

  -- 2 Audífonos
  ('Audífonos', 'Jabra', 'Evolve2 65', 'SEED-AU-029', 'Disponible'),
  ('Audífonos', 'Poly', 'Voyager 4320', 'SEED-AU-030', 'De baja');

-- -----------------------------------------------------------------------------
-- 2. 10 PERSONAS FICTICIAS (9 activas, 1 inactiva)
-- -----------------------------------------------------------------------------
INSERT INTO public.personas (nombre, correo, area, activo) VALUES
  ('Camila Rojas', 'camila.rojas@ejemplo.com', 'Operaciones', true),
  ('Matías Fuentes', 'matias.fuentes@ejemplo.com', 'Finanzas', true),
  ('Valentina Castro', 'valentina.castro@ejemplo.com', 'Comercial', true),
  ('Diego Morales', 'diego.morales@ejemplo.com', 'Informática', true),
  ('Francisca Silva', 'francisca.silva@ejemplo.com', 'Recursos Humanos', true),
  ('Sebastián Herrera', 'sebastian.herrera@ejemplo.com', 'Marketing', true),
  ('Javiera Paredes', 'javiera.paredes@ejemplo.com', 'Legal', true),
  ('Nicolás Araya', 'nicolas.araya@ejemplo.com', 'Operaciones', true),
  ('Paula Muñoz', 'paula.munoz@ejemplo.com', 'Comercial', true),
  ('Sofía Vega', 'sofia.vega@ejemplo.com', 'Finanzas', false);

-- -----------------------------------------------------------------------------
-- 3. 15 PRÉSTAMOS FICTICIOS
-- - 4 Activos ATRASADOS (sin fecha_devolucion_real y fecha esperada vencida)
-- - 5 Activos AL DÍA (sin fecha_devolucion_real y fecha esperada vigente)
-- - 6 DEVUELTOS (historial cerrado)
-- -----------------------------------------------------------------------------

-- A) 4 Préstamos ACTIVOS y ATRASADOS
INSERT INTO public.prestamos (equipo_id, persona_id, fecha_prestamo, fecha_devolucion_esperada, observaciones)
SELECT e.id, p.id, CURRENT_DATE - 20, CURRENT_DATE - 6, 'Pendiente de devolución tras viaje'
FROM public.equipos e, public.personas p
WHERE e.numero_serie = 'SEED-NB-001' AND p.correo = 'camila.rojas@ejemplo.com';

INSERT INTO public.prestamos (equipo_id, persona_id, fecha_prestamo, fecha_devolucion_esperada, observaciones)
SELECT e.id, p.id, CURRENT_DATE - 15, CURRENT_DATE - 3, 'Incluye cargador original'
FROM public.equipos e, public.personas p
WHERE e.numero_serie = 'SEED-NB-002' AND p.correo = 'matias.fuentes@ejemplo.com';

INSERT INTO public.prestamos (equipo_id, persona_id, fecha_prestamo, fecha_devolucion_esperada, observaciones)
SELECT e.id, p.id, CURRENT_DATE - 25, CURRENT_DATE - 10, 'Préstamo para teletrabajo'
FROM public.equipos e, public.personas p
WHERE e.numero_serie = 'SEED-MN-011' AND p.correo = 'valentina.castro@ejemplo.com';

INSERT INTO public.prestamos (equipo_id, persona_id, fecha_prestamo, fecha_devolucion_esperada, observaciones)
SELECT e.id, p.id, CURRENT_DATE - 12, CURRENT_DATE - 1, 'Entrega con mochila'
FROM public.equipos e, public.personas p
WHERE e.numero_serie = 'SEED-NB-003' AND p.correo = 'sebastian.herrera@ejemplo.com';

-- B) 5 Préstamos ACTIVOS AL DÍA
INSERT INTO public.prestamos (equipo_id, persona_id, fecha_prestamo, fecha_devolucion_esperada, observaciones)
SELECT e.id, p.id, CURRENT_DATE - 2, CURRENT_DATE + 5, 'Asignación semanal'
FROM public.equipos e, public.personas p
WHERE e.numero_serie = 'SEED-NB-004' AND p.correo = 'diego.morales@ejemplo.com';

INSERT INTO public.prestamos (equipo_id, persona_id, fecha_prestamo, fecha_devolucion_esperada, observaciones)
SELECT e.id, p.id, CURRENT_DATE - 1, CURRENT_DATE + 10, 'Capacitación interna'
FROM public.equipos e, public.personas p
WHERE e.numero_serie = 'SEED-NB-005' AND p.correo = 'francisca.silva@ejemplo.com';

INSERT INTO public.prestamos (equipo_id, persona_id, fecha_prestamo, fecha_devolucion_esperada, observaciones)
SELECT e.id, p.id, CURRENT_DATE, CURRENT_DATE + 7, 'Reemplazo temporal'
FROM public.equipos e, public.personas p
WHERE e.numero_serie = 'SEED-NB-006' AND p.correo = 'javiera.paredes@ejemplo.com';

INSERT INTO public.prestamos (equipo_id, persona_id, fecha_prestamo, fecha_devolucion_esperada, observaciones)
SELECT e.id, p.id, CURRENT_DATE - 3, CURRENT_DATE + 14, 'Trabajo remoto'
FROM public.equipos e, public.personas p
WHERE e.numero_serie = 'SEED-MN-012' AND p.correo = 'nicolas.araya@ejemplo.com';

INSERT INTO public.prestamos (equipo_id, persona_id, fecha_prestamo, fecha_devolucion_esperada, observaciones)
SELECT e.id, p.id, CURRENT_DATE - 1, CURRENT_DATE + 12, 'Incluye cable HDMI'
FROM public.equipos e, public.personas p
WHERE e.numero_serie = 'SEED-MN-013' AND p.correo = 'paula.munoz@ejemplo.com';

-- C) 6 Préstamos DEVUELTOS (historial)
INSERT INTO public.prestamos (equipo_id, persona_id, fecha_prestamo, fecha_devolucion_esperada, fecha_devolucion_real, observaciones)
SELECT e.id, p.id, CURRENT_DATE - 40, CURRENT_DATE - 30, CURRENT_DATE - 31, 'Devuelto en perfecto estado'
FROM public.equipos e, public.personas p
WHERE e.numero_serie = 'SEED-NB-007' AND p.correo = 'camila.rojas@ejemplo.com';

INSERT INTO public.prestamos (equipo_id, persona_id, fecha_prestamo, fecha_devolucion_esperada, fecha_devolucion_real, observaciones)
SELECT e.id, p.id, CURRENT_DATE - 35, CURRENT_DATE - 25, CURRENT_DATE - 24, 'Devuelto con 1 día de retraso'
FROM public.equipos e, public.personas p
WHERE e.numero_serie = 'SEED-NB-008' AND p.correo = 'sofia.vega@ejemplo.com';

INSERT INTO public.prestamos (equipo_id, persona_id, fecha_prestamo, fecha_devolucion_esperada, fecha_devolucion_real, observaciones)
SELECT e.id, p.id, CURRENT_DATE - 28, CURRENT_DATE - 20, CURRENT_DATE - 20, 'Devuelto con adaptador de corriente'
FROM public.equipos e, public.personas p
WHERE e.numero_serie = 'SEED-DK-019' AND p.correo = 'diego.morales@ejemplo.com';

INSERT INTO public.prestamos (equipo_id, persona_id, fecha_prestamo, fecha_devolucion_esperada, fecha_devolucion_real, observaciones)
SELECT e.id, p.id, CURRENT_DATE - 22, CURRENT_DATE - 15, CURRENT_DATE - 16, 'Sin observaciones'
FROM public.equipos e, public.personas p
WHERE e.numero_serie = 'SEED-MS-023' AND p.correo = 'francisca.silva@ejemplo.com';

INSERT INTO public.prestamos (equipo_id, persona_id, fecha_prestamo, fecha_devolucion_esperada, fecha_devolucion_real, observaciones)
SELECT e.id, p.id, CURRENT_DATE - 18, CURRENT_DATE - 10, CURRENT_DATE - 10, 'Devuelto en buen estado'
FROM public.equipos e, public.personas p
WHERE e.numero_serie = 'SEED-TC-026' AND p.correo = 'javiera.paredes@ejemplo.com';

INSERT INTO public.prestamos (equipo_id, persona_id, fecha_prestamo, fecha_devolucion_esperada, fecha_devolucion_real, observaciones)
SELECT e.id, p.id, CURRENT_DATE - 14, CURRENT_DATE - 7, CURRENT_DATE - 7, 'Incluye receptor USB'
FROM public.equipos e, public.personas p
WHERE e.numero_serie = 'SEED-AU-029' AND p.correo = 'nicolas.araya@ejemplo.com';
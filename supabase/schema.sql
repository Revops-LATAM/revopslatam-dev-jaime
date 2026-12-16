-- =============================================================================
-- SISTEMA DE INVENTARIO Y PRÉSTAMO DE EQUIPOS TI
-- Script de estructura, reglas de negocio y seguridad (RLS) para Supabase
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. TABLA: equipos
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.equipos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tipo TEXT NOT NULL CHECK (char_length(trim(tipo)) > 0),
  marca TEXT NOT NULL CHECK (char_length(trim(marca)) > 0),
  modelo TEXT NOT NULL CHECK (char_length(trim(modelo)) > 0),
  numero_serie TEXT NOT NULL UNIQUE CHECK (char_length(trim(numero_serie)) > 0),
  estado TEXT NOT NULL DEFAULT 'Disponible'
    CHECK (estado IN ('Disponible', 'Prestado', 'En reparación', 'De baja')),
  fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT now(),
  fecha_actualizacion TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 2. TABLA: personas
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.personas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nombre TEXT NOT NULL CHECK (char_length(trim(nombre)) > 0),
  correo TEXT NOT NULL UNIQUE CHECK (correo ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  area TEXT NOT NULL CHECK (char_length(trim(area)) > 0),
  activo BOOLEAN NOT NULL DEFAULT true,
  fecha_creacion TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 3. TABLA: prestamos
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.prestamos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  equipo_id UUID NOT NULL REFERENCES public.equipos(id) ON DELETE RESTRICT,
  persona_id UUID NOT NULL REFERENCES public.personas(id) ON DELETE RESTRICT,
  fecha_prestamo DATE NOT NULL DEFAULT CURRENT_DATE,
  fecha_devolucion_esperada DATE NOT NULL,
  fecha_devolucion_real DATE NULL,
  observaciones TEXT NULL,
  CONSTRAINT chk_fechas_esperada CHECK (fecha_devolucion_esperada >= fecha_prestamo),
  CONSTRAINT chk_fechas_real CHECK (
    fecha_devolucion_real IS NULL OR fecha_devolucion_real >= fecha_prestamo
  )
);

-- Impide que un mismo equipo tenga más de un préstamo abierto al mismo tiempo
CREATE UNIQUE INDEX IF NOT EXISTS idx_prestamos_un_abierto_por_equipo
  ON public.prestamos (equipo_id)
  WHERE fecha_devolucion_real IS NULL;

-- Índices para acelerar filtros en el panel
CREATE INDEX IF NOT EXISTS idx_prestamos_persona ON public.prestamos (persona_id);
CREATE INDEX IF NOT EXISTS idx_equipos_estado ON public.equipos (estado);
CREATE INDEX IF NOT EXISTS idx_personas_activo ON public.personas (activo);

-- -----------------------------------------------------------------------------
-- 4. FUNCIONES Y TRIGGERS (REGLAS AUTOMÁTICAS)
-- -----------------------------------------------------------------------------

-- A) Actualizar fecha_actualizacion automáticamente al modificar un equipo
CREATE OR REPLACE FUNCTION public.fn_actualizar_fecha_equipo()
RETURNS TRIGGER AS $$
BEGIN
  NEW.fecha_actualizacion := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_equipos_fecha_actualizacion ON public.equipos;
CREATE TRIGGER trg_equipos_fecha_actualizacion
  BEFORE UPDATE ON public.equipos
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_actualizar_fecha_equipo();

-- B) Validar antes de prestar que el equipo esté 'Disponible' y la persona activa
CREATE OR REPLACE FUNCTION public.fn_validar_prestamo()
RETURNS TRIGGER AS $$
DECLARE
  v_estado_actual TEXT;
  v_persona_activa BOOLEAN;
BEGIN
  IF NEW.fecha_devolucion_real IS NULL THEN
    SELECT estado INTO v_estado_actual
    FROM public.equipos
    WHERE id = NEW.equipo_id
    FOR UPDATE;

    IF v_estado_actual IS NULL THEN
      RAISE EXCEPTION 'El equipo especificado no existe.';
    END IF;

    IF v_estado_actual <> 'Disponible' THEN
      RAISE EXCEPTION 'No se puede prestar el equipo porque su estado actual es: %', v_estado_actual;
    END IF;

    SELECT activo INTO v_persona_activa
    FROM public.personas
    WHERE id = NEW.persona_id;

    IF v_persona_activa IS NULL THEN
      RAISE EXCEPTION 'La persona especificada no existe.';
    END IF;

    IF v_persona_activa = false THEN
      RAISE EXCEPTION 'No se puede prestar un equipo a una persona inactiva.';
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_validar_prestamo ON public.prestamos;
CREATE TRIGGER trg_validar_prestamo
  BEFORE INSERT ON public.prestamos
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_validar_prestamo();

-- C) Cambiar estado del equipo a 'Prestado' al registrar un préstamo abierto
CREATE OR REPLACE FUNCTION public.fn_marcar_equipo_prestado()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.fecha_devolucion_real IS NULL THEN
    UPDATE public.equipos
    SET estado = 'Prestado'
    WHERE id = NEW.equipo_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_marcar_equipo_prestado ON public.prestamos;
CREATE TRIGGER trg_marcar_equipo_prestado
  AFTER INSERT ON public.prestamos
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_marcar_equipo_prestado();

-- D) Cambiar estado del equipo a 'Disponible' al registrar la devolución
CREATE OR REPLACE FUNCTION public.fn_marcar_equipo_devuelto()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.fecha_devolucion_real IS NULL AND NEW.fecha_devolucion_real IS NOT NULL THEN
    UPDATE public.equipos
    SET estado = 'Disponible'
    WHERE id = NEW.equipo_id
      AND estado = 'Prestado';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_marcar_equipo_devuelto ON public.prestamos;
CREATE TRIGGER trg_marcar_equipo_devuelto
  AFTER UPDATE OF fecha_devolucion_real ON public.prestamos
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_marcar_equipo_devuelto();

-- -----------------------------------------------------------------------------
-- 5. SEGURIDAD: ROW LEVEL SECURITY (RLS)
-- -----------------------------------------------------------------------------
ALTER TABLE public.equipos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.personas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prestamos ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Usuarios autenticados gestionan equipos" ON public.equipos;
CREATE POLICY "Usuarios autenticados gestionan equipos"
  ON public.equipos
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Usuarios autenticados gestionan personas" ON public.personas;
CREATE POLICY "Usuarios autenticados gestionan personas"
  ON public.personas
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "Usuarios autenticados gestionan prestamos" ON public.prestamos;
CREATE POLICY "Usuarios autenticados gestionan prestamos"
  ON public.prestamos
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);
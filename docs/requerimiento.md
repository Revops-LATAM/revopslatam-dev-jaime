# ESTÁNDAR DE REQUERIMIENTOS
**Estándares de Desarrollo · Revops LATAM**

* **Cliente:** Revops LATAM (Uso Interno — Área de Informática)
* **Fecha de creación:** 16 de diciembre de 2026
* **Fecha de última modificación:** 16 de diciembre de 2026
* **Definido por:** Jaime (Desarrollador)
* **Requerido por:** Área de Desarrollo / Informática — Revops LATAM
* **Prioridad:** Alta

---

## Historial del documento

| Versión | Fecha | Autor | Descripción |
|---|---|---|---|
| 1.0 | 16-12-2026 | Jaime | Creación inicial del requerimiento para el Sistema de Inventario y Préstamo de Equipos TI. |

---

## Tipo de desarrollo

| Tipo | Código | Marcar con X |
|---|---|---|
| CRM Card | `card` | |
| Workflow custom code | `flow` | |
| Integración API | `api` | |
| Zapier | `zap` | |
| Lovable *(Aplicación Web asistida por IA — Gemini)* | `lov` | **X** |
| Desarrollo de Agentes | `agt` | |

*(Nota: Repositorio asignado por ejercicio de onboarding: `revopslatam-dev-jaime`).*

---

## Requerimientos

### Nombre del requerimiento
Creación de Aplicación Web de Sistema de Inventario y Préstamo de Equipos de Informática.

### Objetivo del requerimiento
El área de informática necesita una aplicación web centralizada y protegida por inicio de sesión para registrar los activos tecnológicos (notebooks, monitores y accesorios), gestionar las personas que reciben equipos, controlar a quién se presta cada activo y registrar cuándo se devuelve, visibilizando en tiempo real la disponibilidad del inventario y los préstamos atrasados.

### Especificaciones del requerimiento
Para el cumplimiento del objetivo, se desarrollará una aplicación web en **Next.js (TypeScript + Tailwind CSS)** asistida por **Gemini** (sin consumo de la API de Gemini en tiempo de ejecución), conectada a **Supabase (PostgreSQL + Auth)** y desplegada en **Vercel**.

El MVP debe incluir los siguientes módulos y reglas de negocio:

1. **Base de Datos Relacional y Seguridad (Supabase):**
   * **Tabla `equipos`:** `id` (PK), `tipo` (obligatorio), `marca` (obligatorio), `modelo` (obligatorio), `numero_serie` (obligatorio, único), `estado` (`Disponible`, `Prestado`, `En reparación`, `De baja`; por defecto `Disponible`), `fecha_creacion`.
   * **Tabla `personas`:** `id` (PK), `nombre` (obligatorio), `correo` (obligatorio, único), `area` (obligatorio), `fecha_creacion`.
   * **Tabla `prestamos`:** `id` (PK), `equipo_id` (FK a `equipos`), `persona_id` (FK a `personas`), `fecha_prestamo` (obligatorio), `fecha_devolucion_esperada` (obligatorio), `fecha_devolucion_real` (nullable), `observaciones` (nullable).
   * **Integridad en BD:** Restricciones y triggers en PostgreSQL que impidan registrar un préstamo sobre un equipo que no esté `Disponible`, bloqueen la existencia de dos préstamos abiertos (`fecha_devolucion_real IS NULL`) para el mismo equipo, y actualicen automáticamente el estado del equipo al prestarlo (`Prestado`) y al devolverlo (`Disponible` u otro estado indicado).
   * **Row Level Security (RLS):** Activado en las tres tablas, permitiendo lectura y escritura exclusivamente a usuarios autenticados (`authenticated`).

2. **Autenticación y Control de Acceso:**
   * Pantalla de inicio de sesión mediante correo y contraseña con Supabase Auth.
   * Sin formulario de registro público (usuarios creados únicamente por administración).
   * Bloqueo total de vistas y operaciones de datos para visitantes sin sesión activa.

3. **Gestión de Equipos y Personas (CRUD + Baja Lógica):**
   * Pantallas para listar, crear, editar y dar de baja lógica (`De baja`) equipos y gestionar personas.
   * Validación en interfaz y base de datos que impida campos obligatorios vacíos, números de serie repetidos o correos duplicados.

4. **Registro de Préstamos y Devoluciones:**
   * Formulario de préstamo que solo permita seleccionar equipos en estado `Disponible`.
   * Acción de devolución que registre `fecha_devolucion_real`, observaciones opcionales y actualice el estado del equipo (`Disponible`, `En reparación` o `De baja`).

5. **Panel de Control (Dashboard) y Exportación:**
   * Tarjetas resumen con el conteo exacto de equipos por estado (`Disponible`, `Prestado`, `En reparación`, `De baja`).
   * Sección de alerta con préstamos atrasados (`fecha_devolucion_real IS NULL` y `fecha_devolucion_esperada < fecha actual`).
   * Buscador con filtros dinámicos y botón para descargar el historial en formato Excel (`.xlsx`).

6. **Datos de Prueba:**
   * Carga de datos 100% ficticios: 30 equipos, 10 personas y 15 préstamos (incluyendo préstamos activos, devueltos y atrasados).

### Consideraciones
* Un equipo con historial de préstamos no debe eliminarse físicamente (`DELETE`), sino pasar al estado `De baja` para conservar la trazabilidad histórica.
* En el navegador/cliente web jamás se utilizará la clave secreta `service_role` de Supabase; únicamente se emplearán `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`, delegando la seguridad a las políticas RLS.
* Los scripts SQL deberán quedar versionados dentro del repositorio en `supabase/schema.sql` y la documentación final en `docs/documentacion.md`.
* El flujo de trabajo Git se realizará sobre la rama `test` y se integrará hacia `main` mediante un Pull Request (sin auto-aprobación) una vez ejecutado el Test Script oficial.

### Supuestos importantes
* El repositorio en GitHub (`revopslatam-dev-jaime`) debe permanecer **público** para permitir el despliegue en el plan gratuito (Hobby) de Vercel.
* La gestión de cuentas de usuario se realiza directamente desde el panel de Supabase Auth (creación manual del usuario de prueba), ya que no existe auto-registro público.
* Se utilizará una cuenta de Vercel asociada al correo empresarial.

### Riesgos
* **Exposición de credenciales o datos reales en repositorio público:** Al ser un repositorio público, subir por error archivos `.env`, tokens o datos reales de colaboradores/clientes comprometería la seguridad de forma permanente en el historial de Git. *Mitigación:* Configurar `.gitignore` desde el primer commit, subir únicamente `.env.example` sin valores, usar exclusivamente datos ficticios y rotar claves de inmediato en caso de exposición accidental.
* **Desincronización entre estado del equipo y préstamos abiertos:** Si la validación dependiera solo del frontend, llamadas concurrentes o errores de red podrían dejar un equipo prestado dos veces. *Mitigación:* Implementar índice único parcial y triggers directamente en PostgreSQL (Supabase) para garantizar consistencia transaccional.
* **Modificación directa sobre rama productiva (`main`):** Trabajar directamente en `main` podría romper el despliegue publicado sin revisión previa. *Mitigación:* Desarrollar y ejecutar el Test Script íntegramente sobre la rama `test` antes de abrir el Pull Request.

---

## Referencia cruzada
* Repositorio asignado al ejercicio: `https://github.com/Revops-LATAM/revopslatam-dev-jaime.git`.
* La ejecución y evidencia de pruebas sobre este requerimiento se registrará según el **Documento 2 — Estándar de Test Script** antes de abrir el Pull Request de `test` a `main`.
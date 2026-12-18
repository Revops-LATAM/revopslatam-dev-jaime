# Test Script — Inventario y Préstamo de Equipos TI

- **Aplicación:** Sistema de Inventario y Préstamo de Equipos TI
- **URL de producción:** `https://TU-URL-DE-VERCEL.vercel.app`
- **Ambiente probado:** Producción (Vercel + Supabase PostgreSQL)
- **Fecha de ejecución:** 2026-12-18

---

## 1. Seguridad y Autenticación

| ID | Caso de prueba | Pasos | Resultado esperado | Estado |
|---|---|---|---|---|
| **T-01** | Bloqueo sin sesión | Abrir la URL raíz (`/`) o `/equipos` en ventana de incógnito. | Redirige automáticamente a `/login`. No muestra datos. | [ ] Aprobado |
| **T-02** | Registro público deshabilitado | Revisar pantalla `/login` y configuración de Supabase Auth. | No existe botón de registro y `Allow new users to sign up` está desactivado. | [ ] Aprobado |
| **T-03** | Credenciales inválidas | Ingresar correo válido con contraseña incorrecta en `/login`. | Muestra mensaje de error y bloquea el acceso. | [ ] Aprobado |
| **T-04** | Inicio y cierre de sesión | Ingresar con cuenta autorizada y luego hacer clic en **Salir**. | Accede al Panel; al salir cierra sesión y devuelve a `/login`. | [ ] Aprobado |

---

## 2. Gestión de Equipos (`/equipos`)

| ID | Caso de prueba | Pasos | Resultado esperado | Estado |
|---|---|---|---|---|
| **T-05** | Crear equipo válido | Completar tipo, marca, modelo, N° de serie único y estado `Disponible`. | Se guarda en Supabase y aparece en la tabla. | [ ] Aprobado |
| **T-06** | Bloqueo de serie duplicada | Intentar crear un equipo con un `numero_serie` ya existente. | Muestra aviso rojo de serie duplicada y no inserta el registro. | [ ] Aprobado |
| **T-07** | Editar y dar de baja | Editar un equipo disponible y luego presionar **Dar de baja**. | Actualiza datos y cambia el estado a `De baja` sin borrar historial. | [ ] Aprobado |
| **T-08** | Bloqueo de baja si está prestado | Intentar dar de baja un equipo con estado `Prestado`. | Bloquea la acción indicando que debe devolverse primero. | [ ] Aprobado |

---

## 3. Gestión de Personas (`/personas`)

| ID | Caso de prueba | Pasos | Resultado esperado | Estado |
|---|---|---|---|---|
| **T-09** | Crear persona válida | Completar nombre, correo único y área. | Se guarda como `Activo` y aparece en la tabla. | [ ] Aprobado |
| **T-10** | Bloqueo de correo duplicado | Intentar crear una persona con un correo ya registrado. | Muestra error rojo y no guarda el duplicado. | [ ] Aprobado |
| **T-11** | Baja lógica y reactivación | Presionar **Dar de baja** y luego **Reactivar** en una persona. | Cambia el estado entre `Inactivo` y `Activo` conservando historial. | [ ] Aprobado |

---

## 4. Préstamos y Devoluciones (`/prestamos`)

| ID | Caso de prueba | Pasos | Resultado esperado | Estado |
|---|---|---|---|---|
| **T-12** | Registrar préstamo válido | Seleccionar un equipo `Disponible` y una persona `Activa`, definir fechas y guardar. | Crea el préstamo y el trigger cambia el equipo a `Prestado` automáticamente. | [ ] Aprobado |
| **T-13** | Impedir doble préstamo | Verificar el selector de equipos tras T-12 y probar `INSERT` directo en SQL Editor. | El equipo no aparece en disponibles y PostgreSQL rechaza un segundo préstamo abierto. | [ ] Aprobado |
| **T-14** | Impedir préstamo a persona inactiva | Verificar selector de personas y probar `INSERT` directo con persona `activo = false`. | No aparece en el selector y el trigger de BD bloquea la inserción. | [ ] Aprobado |
| **T-15** | Registrar devolución | Presionar **Devolver** en un préstamo activo, elegir fecha real y estado final (`Disponible` o `En reparación`). | Cierra el préstamo y actualiza automáticamente el estado del equipo. | [ ] Aprobado |

---

## 5. Panel Principal y Exportación (`/`)

| ID | Caso de prueba | Pasos | Resultado esperado | Estado |
|---|---|---|---|---|
| **T-16** | Contadores por estado | Comparar las 4 tarjetas del Panel con la tabla `equipos` en Supabase. | Los números coinciden exactamente (15 Disponibles, 9 Prestados, 3 En reparación, 3 De baja con `seed.sql`). | [ ] Aprobado |
| **T-17** | Alerta de atrasados | Revisar la sección **Préstamos atrasados**. | Muestra únicamente préstamos abiertos con fecha esperada menor a hoy y calcula los días de atraso. | [ ] Aprobado |
| **T-18** | Buscador y filtros | Filtrar por texto (serie/persona), estado del préstamo y tipo de equipo. | La tabla se filtra en tiempo real sin errores. | [ ] Aprobado |
| **T-19** | Exportación a Excel | Hacer clic en **Descargar Excel (.xlsx)**. | Descarga archivo `.xlsx` con los registros filtrados y columnas legibles. | [ ] Aprobado |
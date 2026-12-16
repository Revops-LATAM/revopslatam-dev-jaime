# Sistema de Inventario y Préstamo de Equipos TI

Aplicación web desarrollada con Next.js, TypeScript, Tailwind CSS y Supabase para la gestión de activos informáticos, control de préstamos y seguimiento de devoluciones.

## Estructura del Proyecto
- `/src`: Código fuente de la aplicación web (App Router).
- `/supabase`: Scripts SQL de esquema (`schema.sql`), reglas de negocio y datos ficticios (`seed.sql`).
- `/docs`: Requerimiento estándar, test script y documentación técnica.

## Ejecución Local
1. Instalar dependencias: `npm install`
2. Copiar `.env.example` a `.env.local` y configurar `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Ejecutar `npm run dev` y abrir `http://localhost:3000`.
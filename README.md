# armandopepe-api

API REST (Node + Express + TypeScript) para el sitio inmobiliario, con **PostgreSQL** y **Prisma**.

## Requisitos

- Node.js 20+
- PostgreSQL (local o remoto), sin Docker obligatorio

## Puesta en marcha

1. Clonar o copiar este repositorio y en la raíz:

   ```bash
   npm install
   ```

2. Copiar variables de entorno:

   ```bash
   copy .env.example .env
   ```

   En PowerShell: `Copy-Item .env.example .env`. Editá `DATABASE_URL` con tu usuario, contraseña, host, puerto (5432) y nombre de base (creá la base `armandopepe` o la que uses).

3. Aplicar esquema y datos de prueba:

   ```bash
   npx prisma migrate dev
   npx prisma db seed
   ```

4. Levantar el servidor:

   ```bash
   npm run dev
   ```

La API queda en `http://localhost:3000` (o el `PORT` que definas).

## Variables de entorno

| Variable | Descripción |
|----------|-------------|
| `DATABASE_URL` | Cadena `postgresql://...` de Prisma |
| `PORT` | Puerto HTTP (default 3000) |
| `CORS_ORIGIN` | Origen del front en dev, ej. `http://localhost:5173` (múltiples: separar por coma) |
| `CLOUDINARY_CLOUD_NAME` | Cloud name de Cloudinary |
| `CLOUDINARY_API_KEY` | API key de Cloudinary |
| `CLOUDINARY_API_SECRET` | API secret de Cloudinary |
| `CLOUDINARY_FOLDER` | Carpeta para imágenes (default `armandopepe/properties`) |

## Endpoints (fase 1)

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/api/health` | Comprueba servicio y conexión a la base |
| `GET` | `/api/properties` | Listado con paginación: query `page`, `pageSize` (1–50, default 12) |
| `GET` | `/api/properties/:id` | Detalle de una propiedad |
| `POST` | `/api/admin/uploads/property-image` | Sube una imagen JPG/PNG (máx 8MB) a Cloudinary |
| `POST` | `/api/admin/properties` | Crea propiedad con imágenes |
| `PUT` | `/api/admin/properties/:id` | Actualiza propiedad e imágenes |
| `DELETE` | `/api/admin/properties/:id` | Elimina propiedad de DB (no borra Cloudinary) |

### Contrato JSON (resumen)

**Listado** — respuesta 200:

```json
{
  "data": [ { "id", "operation", "type", "title", "description", "price", "currency", "neighborhood", "city", "rooms", "coveredM2", "totalM2", "createdAt", "updatedAt", "images": [ { "id", "url", "sortOrder" } ] } ],
  "page": 1,
  "pageSize": 12,
  "total": 0,
  "totalPages": 1
}
```

- `operation`: `sale` | `rent`
- `currency`: `ARS` | `USD`
- `price`, `coveredM2`, `totalM2` se devuelven como **string** para no perder decimales.

**Detalle** — respuesta 200:

```json
{ "data": { ...misma forma de un ítem del listado... } }
```

404: `{ "error": "Propiedad no encontrada" }`

## Scripts

- `npm run dev` — servidor con recarga
- `npm run build` / `npm start` — compilación y ejecución en producción
- `npx prisma migrate dev` — migraciones en desarrollo
- `npm run db:seed` — re-ejecutar seed (vuelve a borrar y recrear datos demo)

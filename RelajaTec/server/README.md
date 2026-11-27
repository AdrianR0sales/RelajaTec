# RelajaTEC – Backend (SISCO + Foro)

## 1. Crear la base de datos (Postgres)

Sirve con cualquier Postgres gratis (Neon, Supabase, etc.):

1. Crea un proyecto en [neon.com](https://neon.com) (o Supabase).
2. Copia la **connection string** que te dan (algo como
   `postgresql://usuario:password@host/basedatos?sslmode=require`).
3. Abre el "SQL editor" de esa base y ejecuta:
   ```
   server/sql/01_crear_base_postgres.sql
   ```
4. Debe crear las tablas:
   - `sisco_respuestas`
   - `foro_mensajes`

> ¿Prefieres SQL Server? El script equivalente sigue en
> `server/sql/01_crear_base_sqlserver.sql`, pero el código actual del
> servidor (`db.js`) ya solo habla con Postgres.

## 2. Configurar el servidor Node

```bash
cd server
npm install
```

Crea un archivo `.env` (puedes copiar `config.example.env`):

```env
PORT=3000
DB_ENABLED=true
DATABASE_URL=postgresql://usuario:password@host/basedatos?sslmode=require

ADMIN_USER=admin
ADMIN_PASSWORD=TuPasswordSeguro
```

```bash
npm start
```

Abre http://localhost:3000

Si falta `DATABASE_URL` o la conexión falla, el servidor **sigue
funcionando** guardando todo en archivos JSON dentro de `server/data/`.

## 3. API

| Método | Ruta | Descripción | Protegida |
|--------|------|-------------|-----------|
| POST | `/api/sisco` | Guardar inventario | No |
| GET | `/api/sisco/:codigo` | Historial pre/post (el propio código) | No |
| GET | `/api/sisco` | Listado completo (investigación) | Sí (ADMIN_USER/PASSWORD) |
| GET | `/api/foro` | Mensajes del foro | No |
| POST | `/api/foro` | Publicar (con censura) | No |
| GET | `/api/health` | Estado + tipo de storage | No |
| GET/\* | `/admin-sisco.html` | Panel de resultados | Sí (ADMIN_USER/PASSWORD) |

Las rutas protegidas piden usuario/contraseña vía HTTP Basic Auth,
tomados de las variables de entorno `ADMIN_USER` y `ADMIN_PASSWORD`.
**Si no las defines, quedan bloqueadas por defecto** (nunca abiertas
por accidente).

## 4. Censura del foro

Archivo `profanity.js`: lista de groserías comunes en español de México.
Las sustituye por formas tipo `p**o`. Puedes ampliar el arreglo `GROSERIAS`.

## 5. Despliegue gratuito (sin tarjeta)

- Backend: [Render](https://render.com) (Web Service gratuito, se conecta
  directo a GitHub).
- Base de datos: [Neon](https://neon.com) (Postgres gratuito).

En Render, define las mismas variables de entorno de arriba
(`DB_ENABLED`, `DATABASE_URL`, `ADMIN_USER`, `ADMIN_PASSWORD`); no hace
falta `PORT`, Render lo asigna solo.

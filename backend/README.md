# SportCore — API

API REST de SportCore (Express 5 + MySQL 8). Multi-club: cada registro lleva `tenant_id`.

## Puesta en marcha

```bash
cp .env.example .env   # completar credenciales
npm install
npm run dev            # http://localhost:3000/api/v1/health
```

## Tests de integración

Corren contra una base **descartable** (el nombre debe contener `test`; nunca producción).

```bash
# 1. Crear una base local y cargarle el esquema (sirve el dump de producción sin datos sensibles)
mysql -u root -e "CREATE DATABASE clubes_test"
mysql -u root clubes_test < esquema.sql

# 2. Variables en .env.test (DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME=clubes_test, JWT_SECRET)
npm test
```

Cubren: login, aislamiento entre clubes, validación de cobros/ventas/egresos/turnos,
morosidad derivada, portería, importador, sesiones revocables, sitio institucional y bootstrap público.

## Estructura

```
src/
  routes/        rutas públicas (core) y de panel (admin, requieren JWT + club activo)
  controllers/   adaptan HTTP <-> repositorios
  repositories/  SQL parametrizado, siempre filtrado por tenant_id
  services/      lógica compuesta (alta de club, importador Excel, login)
  schemas/       validación Zod de toda entrada que modifica datos
  middlewares/   auth (recarga usuario en cada request), tenant, RBAC, rate-limit, errores
  utils/         fechas en hora argentina, estado efectivo del socio
migrations/      SQL versionado, ejecución manual
test/            tests de integración (node:test)
```

## Reglas del dominio

- **Estado del socio**: `suspended` e `inactive` son decisiones administrativas. Fuera de eso,
  el estado se calcula al leer: categoría exenta → al día; `paid_until` vencido → con deuda.
- **"Hoy"** se calcula en `APP_TIMEZONE`, nunca con `CURDATE()` ni `toISOString()` (UTC).
- Las columnas `DATE` viajan como `"YYYY-MM-DD"`; el frontend las formatea sin pasar por `Date`.

## Módulos y permisos

`requireModule()` acepta: `members`, `bookings`, `canteen`, `access_control`, `finance`, `all`.
`superadmin` y `club_admin` acceden a todo; un rol con `modules: ["all"]` también.

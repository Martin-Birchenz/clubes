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

## Mercado Pago

Cada club vincula **su propia cuenta** ("Sitio del club" → "Vincular mi Mercado Pago"): la plata de cuotas y señas
va directo al club. SportCore no cobra comisión ni toca el dinero.

Configuración (una sola vez, para toda la plataforma):

1. Ejecutar `migrations/004_mercadopago.sql` (y antes la 003 para las señas de turnos).
2. En [developers.mercadopago.com](https://www.mercadopago.com.ar/developers/panel/app) crear una aplicación
   ("Tus integraciones") de tipo pagos online / Checkout Pro.
3. En "URLs de redireccionamiento" de la app cargar: `https://<PUBLIC_API_URL>/api/v1/mercadopago/oauth/callback`.
4. Completar en el servidor `MP_CLIENT_ID`, `MP_CLIENT_SECRET`, `MP_TOKEN_KEY`, `PUBLIC_API_URL` y `FRONTEND_URL`.
5. Opcional: en la app, Webhooks → copiar la clave secreta a `MP_WEBHOOK_SECRET`.

Cómo se confirma un pago: Mercado Pago avisa a `POST /api/v1/mercadopago/webhook?t=<club>`; la API **siempre**
vuelve a consultar el pago con el token del club y verifica referencia, importe y moneda antes de acreditarlo.
Si la notificación no llega, la página de regreso (`/c/<slug>/pago`) busca el pago por su referencia.
Cada pago se acredita una sola vez aunque llegue varias veces.

Reserva online: el turno queda apartado 20 minutos mientras se paga la seña; si vence o se rechaza el pago, se libera.
Si la seña se acredita tarde y el turno ya fue tomado, el cobro queda marcado para devolver.

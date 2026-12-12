# Changelog

## Avisos de cuota por WhatsApp (12/12/2026)

- Nueva sección "Avisos de cuota": socios que vencen en los próximos 7 días y socios con deuda (hasta 90 días),
  sin exentos ni suspendidos.
- Aviso en tanda: el sistema abre los chats de WhatsApp uno atrás del otro con el mensaje armado
  (editable, con nombre, vencimiento, monto y link de pago de Mercado Pago si el club lo tiene vinculado).
  Sin costo: se envía desde el teléfono de secretaría.
- Registro de avisos (requiere `migrations/007_avisos.sql`): marca a quién ya se avisó para ese vencimiento
  y se reinicia solo cuando el socio paga y tiene un vencimiento nuevo.
- Botón "Avisar a todos" en el inicio.
- 3 tests nuevos. Total: 53.

## Escuelitas y clases (12/12/2026)

Requiere `migrations/006_escuelitas.sql` (no destructiva) para asistencia, cupo y cuota de la actividad.
Sin ella se pueden armar grupos e inscribir alumnos.

- Grupos por disciplina con profe, días y horarios, edades, cupo y cuota mensual de la actividad.
- Inscripción de alumnos con DNI (se vincula solo si es socio), fecha de nacimiento, tutor, celular y ficha médica.
- Asistencia por clase pensada para el celular del profe: todos arrancan presentes y se tocan los que faltaron;
  se puede corregir un día anterior. Porcentaje de asistencia de los últimos 30 días por alumno.
- Cuota de la actividad: estado al día / debe por vencimiento y cobro por meses.
- Rol nuevo **Profesor / Entrenador**: ve los grupos y toma asistencia; no arma grupos, no cobra y no ve socios.
- Web del club: sección "Escuelitas y clases" con los grupos publicados, cupo completo y botón para inscribirse
  por WhatsApp (sin datos de los alumnos).
- Eliminar un club también borra asistencias y cobros de escuelitas.
- 5 tests nuevos. Total: 50.

## Usuarios del club (12/12/2026)

- Nueva sección "Usuarios" (sólo Administrador General): alta de usuarios con email y contraseña inicial sugerida,
  rol (Administrador, Secretaría, Tesorería, Cantina, Portería), cambio de rol, desactivar/reactivar y
  cambio de contraseña.
- Rol nuevo **Portería** (sólo escanear carnets); se agrega solo a los clubes existentes.
- "Cambiar mi contraseña" para cualquier usuario desde el menú.
- Al cambiar una contraseña se cierran las sesiones abiertas de ese usuario.
- Protecciones: nadie puede desactivarse ni cambiarse el rol a sí mismo, y el club nunca se queda sin un
  Administrador General activo. Los roles de otro club no se pueden asignar.
- El inicio muestra a cada rol sólo lo suyo (ej. cantina no ve la recaudación de cuotas), también en la API.
- 9 tests nuevos. Total: 45.

## Web comercial con el diseño nuevo (11/12/2026)

- Web comercial (/promo) rediseñada con la identidad del sistema: cancha verde, papel y tinta, banderita.
- Contenido actualizado a lo que el sistema hace hoy: cobro con Mercado Pago (sin comisión), carnet protegido,
  turnos para todas las disciplinas, web del club con la cancha de su deporte.
- Se quitaron promesas que el sistema no cumple: el "Chatbot con IA" pasó a "En desarrollo" junto con escuelitas
  y avisos automáticos; se sacaron "usuarios por rol" (todavía no hay pantalla para crear usuarios del club),
  "dominio propio" y el sello "Más elegido".
- Los ejemplos del carnet y la agenda están marcados como ilustrativos.

## Login, consola de superadmin y baja de clubes (11/12/2026)

- Inicio de sesión y consola de SportCore con el diseño nuevo (marca SportCore, cancha verde).
- Consola: alta de club con selección de módulos (antes no se podían elegir), avisos en vez de mensajes sueltos,
  confirmación al suspender.
- **Eliminar club** (sólo superadmin): el club tiene que estar suspendido y hay que escribir su dirección web
  para confirmar. Borra todos sus datos en una sola transacción, en el orden correcto (borrar sólo el club
  fallaba por las relaciones entre tablas). Probado sobre una copia del dump real con los clubes 2 y 3.
- 2 tests nuevos. Total: 37.

## Web del club y carnet con el diseño nuevo + código de carnet (11/12/2026)

- Web pública rediseñada con la identidad del panel: barra con banderita a bastones y escudo, portada con la cancha
  del deporte principal (o la foto de portada del club), accesos rápidos, historia, disciplinas con dibujo de su
  cancha cuando no tienen foto, franja "ser socio", preguntas frecuentes plegables y pie con contacto.
- Se quitó la foto de stock externa que se usaba como portada por defecto.
- Carnet digital nuevo: tarjeta con los colores del club, QR, sello AL DÍA / CON DEUDA / SUSPENDIDO.
- **Seguridad del carnet** (requiere `migrations/005`): con el DNI solo se ve el estado de cuota y se puede pagar;
  el QR se muestra con un código de 6 números que genera secretaría desde la ficha del socio (y lo manda por
  WhatsApp). El celular queda recordado; generar un código nuevo invalida el anterior y los celulares recordados.
  Se bloquea 30 minutos tras 8 intentos fallidos. El código se guarda como HMAC, nunca en claro.
- Turnos públicos y página de resultado de pago con el estilo nuevo.
- 5 tests nuevos. Total: 35.

## Mercado Pago en todo el sistema (11/12/2026)

Requiere `migrations/004_mercadopago.sql` (no destructiva) y la configuración de la app de Mercado Pago
(ver `backend/README.md`). Sin eso, todo sigue funcionando con cobro manual.

- Vinculación de la cuenta de cada club por OAuth (botón "Vincular mi Mercado Pago"); la plata va directo al club,
  sin comisión de la plataforma. Tokens cifrados (AES-256-GCM) y renovación automática.
- Cuotas: el socio paga 1, 2, 3, 6 o 12 meses desde "Mi carnet"; secretaría puede mandar un link de pago por WhatsApp
  desde el cobro de cuota y desde "Vencen esta semana". El pago acreditado actualiza el vencimiento solo.
- Turnos: reserva online desde la web con seña; el turno queda apartado 20 minutos y se libera si no se paga
  o se rechaza. La agenda muestra "Esperando seña online".
- Notificaciones de Mercado Pago con firma verificada (opcional) y verificación del pago contra la API:
  referencia, importe y moneda. Idempotente.
- Página de regreso del pago con el resultado (y consulta automática si quedó pendiente).
- "Últimos cobros online" en Sitio del club, con aviso de cobros a revisar o devolver.
- Se quitó el botón "Pagar con Mercado Pago" decorativo que no hacía nada.
- 6 tests nuevos contra un simulador de la API de Mercado Pago. Total: 30.

## Turnos para todas las disciplinas (11/12/2026)

Requiere `migrations/003_turnos.sql` (no destructiva). Sin ella el turnero sigue funcionando en modo básico (carga manual).

- Cada cancha o espacio tiene su configuración: duración del turno, cada cuánto empiezan, precio, seña,
  descuento para socios, cupo y si se muestra en la web.
- Horarios de apertura por día de la semana, con varias franjas por día y cierre después de medianoche (hasta las 02:00).
- Agenda del día por cancha: turnos libres para tocar y reservar, ocupados tachados, filtro por disciplina,
  navegación por fecha, "Cobrado" y "Cancelar" por reserva.
- Turnos fijos semanales: se crean para N semanas, saltean fechas ya ocupadas (y avisan cuáles),
  se listan con los turnos que quedan y se dan de baja desde una fecha.
- Espacios con cupo (pileta libre, gimnasio): se reservan lugares; el precio es por persona y no se sobrevende.
- Web del club: muestra los turnos libres reales de cada cancha publicada (sin datos de quién reservó)
  y arma el mensaje de WhatsApp con el horario y la seña.
- API: `GET /admin/availability`, `GET|PUT /admin/facilities/:id/config`, `GET|POST /admin/reservation-series`,
  `POST /admin/reservation-series/:id/cancel`, `GET /public/c/:slug/bookings/slots`.
- 10 tests nuevos (motor de turnos + integración). Total: 24.

## Diseño "de club" — panel (11/12/2026)

- Nueva identidad del panel (propuesta D · Combinada): papel crema, tipografía de cartel (Alfa Slab One + Work Sans),
  menú lateral oscuro con banderita a bastones en los colores del club y escudo (logo o iniciales).
- Colores del panel tomados de cada club, con texto legible calculado automáticamente.
- Encabezado con fondo deportivo según el deporte principal: fútbol, pádel, básquet, pileta o liso
  (se elige en "Sitio del club"; requiere `migrations/002`, sin ella queda "liso").
- Inicio rediseñado: resumen en talones, turnos de hoy filtrables por disciplina, socios que vencen en 7 días
  con botón "Avisar por WhatsApp" (gratis, desde el teléfono de la secretaría).
- Resto de pantallas del panel adaptadas a la nueva paleta.

## Bloque 1 — Seguridad y correcciones críticas (10/12/2026)

### Seguridad
- Validación Zod en todos los endpoints que mueven dinero o stock: cobros (meses 1–36, importe ≥ 0,
  medio de pago válido), ventas (cantidad entera ≥ 1), productos, egresos, apertura/cierre de caja,
  estado de turnos, FAQs, contenido del sitio y estado de suscripción.
- Sesiones revocables: el JWT ya no transporta permisos; usuario y rol se recargan de la base en cada
  request (desactivar o cambiar el rol tiene efecto inmediato).
- Rate-limit en login (10 fallidos / 15 min), consulta pública por DNI (15 / 10 min) y resto de endpoints públicos.
- Login con tiempo constante (no revela si el email existe).
- Headers de seguridad (helmet), límite de tamaño de body, CORS configurable (`ALLOWED_ORIGINS`,
  `ALLOW_VERCEL_PREVIEWS`), validación de ids numéricos en rutas.
- Subida de archivos: sólo imágenes JPG/PNG/WEBP/GIF y sólo Administrador General.
- Aislamiento multi-club en cantina: un club no puede abrir caja ni crear productos en el punto de venta de otro;
  los egresos sólo se imputan a cajas abiertas del mismo club.
- Bootstrap público con columnas explícitas (antes `SELECT tc.*` incluía `mp_access_token`); se eliminó la definición duplicada.
- SSL a MySQL verificable con `DB_SSL_CA`.
- Dependencias: `cloudinary` 1.x → 2.x (vulnerabilidad de inyección de argumentos); se quitaron `mercadopago` y
  `multer-storage-cloudinary` (sin uso); `node_modules` del backend fuera del repositorio.

### Correcciones
- Editor del sitio: precarga el contenido actual y guarda en forma parcial (antes vaciaba lo no enviado).
- Nuevo `GET /admin/site`; el link "Ver Portal Público" funciona para administradores de club.
- Morosidad automática: el estado se deriva de `paid_until` al leer (listado, filtro, dashboard, portería, portal).
- Zona horaria argentina para "hoy", vencimientos, turnos y KPIs del mes (antes UTC: de 21 a 24 h era "mañana").
- Fechas `DATE` sin corrimiento de un día en pantalla.
- Importador: rechaza filas cuyo N° de socio ya pertenece a otra persona (antes pisaba sus datos); máximo 5.000 filas; errores de archivo → 400.
- Turnos: la hora de fin debe ser posterior a la de inicio.
- Portería visible para Secretaría (módulos `access_control` o `members`); DNI tipeado con puntos se normaliza.
- Un socio suspendido sigue suspendido aunque pague; un socio exento pero suspendido no ingresa.
- Cierre de caja informa sobrante/faltante.

### Funcionalidades
- Alta y edición individual de socios (ficha con historial de pagos y regeneración de carnet QR).
- Importe de cobro editable (descuentos, recargos, pagos parciales) y medio "Mercado Pago" manual.
- Editor del sitio: escudo, colores, CBU, titular, Instagram y Facebook.
- Dashboard: socios por vencer en 7 días y cantidad de cobros del mes.
- Avisos (toasts) en lugar de `alert()`; errores de validación legibles.

### Calidad
- 13 tests de integración (`npm test` en `backend/`) contra MySQL/MariaDB.
- Frontend: 0 errores de lint (antes 23).
- `migrations/001` (índice, no destructiva, **no ejecutada en producción**).

# SportCore — Auditoría integral y plan de transformación

_Fecha: 10/12/2026 · Commit auditado: `5c8e166` · Alcance: repo completo + dump `clubesdb` (MySQL 8.4, Aiven)_

---

## 1. Diagnóstico general

**Qué es:** SportCore es un SaaS multi-club (multi-tenant por `tenant_id`) para clubes de barrio argentinos. Lo opera "MB Software" desde una consola SuperAdmin; cada club tiene panel de staff y un portal público con branding propio ("Modo Camaleón").

**Stack:** Node + Express 5 + mysql2 (SQL a mano, patrón controller → repository/service), Zod, JWT, bcrypt, Cloudinary, SheetJS. Frontend React 19 + Vite 8 + Tailwind 4 + React Router 7, desplegado en Vercel. Base MySQL en Aiven.

**Tamaño real:** ~2.600 líneas de backend, ~6.200 de frontend (1.435 son la landing comercial). 19 tablas. Sin tests, sin migraciones versionadas, sin README técnico.

**Veredicto:** es un MVP con buen olfato de producto y algunas decisiones técnicas sólidas (transacciones con `FOR UPDATE` en cobros, ventas y reservas; queries parametrizadas; aislamiento por `tenant_id` aplicado de forma bastante consistente). Pero hoy **no es vendible como producto profesional**: hay huecos de seguridad que exponen la credencial de acceso de cualquier socio, endpoints de dinero sin validación (se puede "cobrar" meses negativos o vender cantidades negativas), la morosidad nunca se calcula sola, faltan operaciones básicas (dar de alta un socio a mano, editarlo, ver su historial) y varias pantallas dependen de `alert()` o fallan en silencio. La landing promete cosas (chatbot IA, reservas online) que el producto todavía no hace.

### Fortalezas
- Modelo multi-tenant simple y correcto en lo esencial (índices compuestos `tenant_id, …`, `UNIQUE (tenant_id, dni)`).
- Operaciones críticas en transacción con bloqueo de fila (cobro de cuota, venta POS con stock, anti-solapamiento de turnos).
- Importador de padrón desde Excel tolerante a encabezados variados, con reporte de errores por fila.
- Branding por club en runtime (CSS variables) + feature flags por plan.
- Portal público por club: historia, disciplinas, FAQs, carnet QR, disponibilidad de canchas.
- POS de cantina con apertura/cierre de caja, egresos y arqueo por medio de pago.

### Debilidades principales
1. Seguridad del portal público (ver §4, riesgo **crítico**).
2. Ausencia de validación en endpoints que mueven dinero y stock.
3. Estado de socio (al día / moroso) estático: depende de que alguien lo cambie a mano o reimporte.
4. Gestión de socios incompleta: no hay alta/edición/baja individual, ni historial de pagos, ni grupo familiar real.
5. Sin tests, sin migraciones, `node_modules` del backend commiteado (7.825 archivos).
6. Zona horaria: "hoy" se calcula en UTC (Node y MySQL) → de 21:00 a 00:00 en Argentina el sistema vive en "mañana".
7. Tablas sin uso (`sport_groups`, `sport_students`) y flags sin módulo (colonia, tienda, subcomisiones).

---

## 2. Evaluación de arquitectura

| Área | Estado | Comentario |
|---|---|---|
| Capas | 🟡 | Controller/repository bien separado en la mayoría; pero `admin.routes.js` mezcla 150 líneas de SQL inline (site-content, FAQs, upload, dashboard). |
| Multi-tenant | 🟢/🟡 | Casi todo filtra por `tenant_id`. Excepciones: `openRegister`/`createProduct` aceptan un `posId` de otro club (FK lo permite). |
| Validación | 🔴 | Zod sólo en login, alta de club, disciplinas, instalaciones y reservas. Cobros, ventas, productos, egresos, cierres de caja, FAQs, estado de turno y estado de suscripción: sin validar. |
| Autorización | 🟡 | Permisos viajan dentro del JWT (12 h): si desactivás un usuario o le cambiás el rol, sigue entrando hasta que vence. Front y back usan códigos de módulo distintos para Portería (`access_control` vs `members`). |
| Errores | 🟢 | Middleware central, oculta 500 en producción. |
| Datos | 🟡 | Esquema razonable. Falta: historial de cambios, soft-delete, `created_at` en varias tablas, índice por `member_payments(member_id)` para historial. Duplicado de rol `superadmin` (id 1 y 2). |
| Código duplicado | 🟡 | `getPublicBootstrapBySlug` está definido dos veces en `tenant.repository.js` (la segunda pisa a la primera y hace `SELECT tc.*`, incluyendo `mp_access_token`). |
| Migraciones | 🔴 | No existen; el esquema sólo vive en la base de producción. |
| Tests | 🔴 | Cero. |
| Dependencias | 🟡 | `xlsx@0.18.5` (prototype pollution + ReDoS, sin fix en npm), `cloudinary@1.x` (inyección de argumentos, fix en 2.x). `mercadopago` y `multer-storage-cloudinary` instalados pero sin uso. |
| Rendimiento | 🟢 para la escala actual | Listado de socios con `LIMIT 200` sin paginación real; bundle frontend de 504 KB sin code-splitting (la landing pesa para el panel). |

---

## 3. Evaluación de diseño y UX

**Lo bueno:** estética coherente (Tailwind, Lucide), mobile-first en el portal público, KPIs en dashboard, menú responsive.

**Problemas concretos:**
- **Editor de sitio destructivo:** el formulario arranca vacío (no carga los datos actuales) y el `PUT` sobreescribe con `NULL` todo campo vacío. Guardar para cambiar el WhatsApp borra la historia del club.
- **Link "Ver sitio" roto para admins de club:** el layout busca `user.tenantSlug`, pero el login devuelve `user.tenant.slug`; cae a `GET /admin/site`, que no existe.
- **Portería invisible para Secretaría:** el menú pide el módulo `access_control`, que ningún rol tiene.
- **Feedback:** 17 `alert()` y varios `console.error` silenciosos; no hay toasts, confirmaciones ni estados vacíos consistentes.
- **Cobro de cuota:** el monto se calcula en el cliente y no se puede ajustar (descuentos, recargos, pagos parciales).
- **Turnos públicos:** franjas horarias hardcodeadas (09–22 h con huecos), sin horarios por instalación; la reserva es un link de WhatsApp.
- **Portería:** no usa la cámara; depende de un lector físico o de tipear.
- **Accesibilidad:** inputs sin `label` asociado en varios formularios, contraste bajo en textos `slate-400`, modales sin foco atrapado ni cierre con Esc.
- **Lint:** 23 errores / 6 warnings en el frontend.

---

## 4. Problemas y riesgos detectados (priorizados)

### 🔴 Críticos
1. **Credencial de acceso expuesta por DNI.** `GET /public/c/:slug/members/:dni` es público, sin límite de intentos, y devuelve `qr_token` (lo que la portería acepta como credencial), nombre, estado y vencimiento. Cualquiera que sepa o pruebe DNIs puede obtener el QR de otro socio y entrar, además de enumerar el padrón. → _Requiere decisión de negocio sobre cómo se identifica el socio (ver §9)._
2. **Endpoints de dinero sin validación:** `monthsCovered` negativo retrasa el vencimiento; `quantity` negativa en ventas **suma** stock y genera ventas negativas; montos negativos en egresos inflan la caja; `NaN` llega a la base.
3. **Sesiones no revocables:** usuario desactivado o con rol cambiado conserva acceso hasta 12 h.
4. **Sin rate-limit** en login ni en endpoints públicos (fuerza bruta / enumeración).
5. **Editor de sitio borra datos** (ver §3).

### 🟠 Altos
6. Upload de archivos sin control de tipo y accesible para cualquier rol (incluido cantina).
7. CORS acepta cualquier `*.vercel.app` (incluidas apps de terceros).
8. `mp_access_token` del club guardado en texto plano y leído con `tc.*` en un endpoint público (hoy no se serializa, pero basta un cambio para filtrarlo).
9. Importador: el upsert `ON DUPLICATE KEY` también dispara por `member_number`; si un número de socio del Excel coincide con el de **otro** socio, se pisa nombre y categoría de esa otra persona.
10. Zona horaria UTC: accesos, dashboard, turnos y vencimientos se calculan con un día de diferencia entre las 21 y las 24 h.
11. Reserva con `endTime <= startTime` aceptada.
12. Dependencias vulnerables (`xlsx`, `cloudinary`).
13. `node_modules` en el repo; SSL a la base con `rejectUnauthorized: false`.

### 🟡 Medios
14. Morosidad no automática (KPI "con deuda" casi siempre en 0).
15. `paid_until NULL` + estado activo = acceso permanente.
16. POS acepta `posId` de otro club.
17. Dashboard con datos financieros visible para cualquier rol.
18. Datos de prueba en producción (FAQs duplicadas, "Lorem ipsum", rol superadmin duplicado).

---

## 5. Funcionalidades existentes que necesitan mejoras

| Módulo | Mejora |
|---|---|
| Socios | Alta/edición/baja individual, ficha con historial de pagos y accesos, foto, fecha de nacimiento, contacto de emergencia, grupo familiar vinculado, paginación y exportación. |
| Cuotas | Morosidad derivada de `paid_until`; monto editable; recibo imprimible/compartible; anulación de cobro con auditoría. |
| Turnos | Horarios configurables por instalación, vista calendario semanal, turnos fijos que se repiten de verdad (`fixed_weekly` hoy es sólo una etiqueta), señas. |
| Cantina | Precio socio (el campo existe y no se usa), edición/baja de productos, alertas de stock bajo, ticket, historial de cajas. |
| Portería | Escaneo con cámara, modo kiosco, aforo del día. |
| Sitio | Carga de datos actuales, logo/colores editables por el club, CMS de disciplinas (el endpoint existe pero no hay pantalla), orden de FAQs. |
| SuperAdmin | Métricas MRR/churn, historial de facturación, edición de flags y plan. |

## 6. Funcionalidades nuevas recomendadas

**Núcleo (plan base):** gestión de usuarios/staff y roles desde el panel; reportes exportables (padrón, recaudación, morosos, caja); auditoría de acciones; recordatorios de vencimiento.

**Diferenciales (Pro / Full):**
- **Cobro online de cuotas con Mercado Pago** (Checkout Pro + webhook que actualiza `paid_until`). Es lo que más ahorra tiempo a tesorería y lo que ofrecen Clubbi y CuotaQ.
- **Débito recurrente / suscripción MP** para socios.
- **Reserva online con seña** (como AlquiláTuCancha / ATC).
- **Escuelitas y disciplinas:** grupos, alumnos, asistencia, cuota de actividad (las tablas `sport_groups`/`sport_students` ya existen).
- **Colonia de vacaciones:** inscripción online, ficha médica, autorizaciones.
- **Avisos por WhatsApp** (link prearmado hoy; API oficial de WhatsApp Business como add-on pago).
- **Portal del socio con login real** (magic link por email/WhatsApp), PWA instalable con carnet offline.

## 7. Oportunidades de IA y automatización

Priorizadas por utilidad / costo / viabilidad:

1. **Automatizaciones sin IA (primero):** morosidad diaria, recordatorios 3 días antes del vencimiento, cierre de caja con alerta de diferencia, resumen semanal por email a la comisión directiva.
2. **Predicción de baja de socios (churn):** reglas simples + score (meses de atraso, caída de asistencia en portería). Barato, alto valor para retención.
3. **Asistente de consultas** (el "chatbot IA" que promete la landing): responde con FAQs, horarios y disponibilidad reales del club. Requiere API de un LLM (costo por uso) + WhatsApp Business API (costo por conversación). Debe ser add-on documentado.
4. **Detección de anomalías de caja:** diferencias recurrentes entre efectivo esperado y declarado por operador.
5. **Importación inteligente de padrones** desordenados (mapeo de columnas asistido).

> Nada de esto se integra sin que vos autorices el proveedor y el costo (regla §6 del brief).

## 8. Comparación con la industria

| Capacidad | SportCore hoy | Clubbi / CuotaQ (AR) | AlquiláTuCancha / ATC (AR) | Playtomic Manager / Clubspot |
|---|---|---|---|---|
| Padrón y cuotas | ✅ básico | ✅ | ➖ | ✅ |
| Cobro online MP / recurrente | ❌ | ✅ | ✅ (señas) | ✅ (Stripe) |
| Avisos WhatsApp | 🟡 links | ✅ API | ✅ | ✅ |
| Reserva online autónoma | ❌ (WhatsApp) | ➖ | ✅ | ✅ |
| Carnet digital QR + portería | ✅ | 🟡 | 🟡 | ✅ |
| Cantina / POS | ✅ | ❌ | ✅ | ✅ |
| Web institucional del club | ✅ diferencial | ❌ | 🟡 | ✅ |
| Escuelitas / colonia | ❌ | 🟡 | 🟡 | ✅ |
| Reportes / analítica | 🟡 | ✅ | ✅ | ✅ |

**Posicionamiento posible:** ninguno de los locales combina _club social_ (padrón, cuotas, portería, web institucional) con _complejo deportivo_ (turnos, cantina). Ese "todo-en-uno para el club de barrio con identidad propia" es el hueco. Para ganarlo hay que cerrar cobro online y reserva online, que hoy son las dos diferencias más visibles contra la competencia.

## 9. Plan de transformación priorizado

**Bloque 1 — Seguridad y correcciones críticas** ✅ _(implementado; detalle en `CHANGELOG.md`)_
Validación de todos los endpoints de dinero/stock, sesiones revocables, rate-limit, headers de seguridad, uploads restringidos a imágenes, aislamiento de POS por club, morosidad derivada, zona horaria argentina, editor de sitio no destructivo, fix del importador, fix de navegación, alta/edición de socios, limpieza de dependencias, tests de integración.

**Bloque 2 — Gestión completa del día a día**
Ficha de socio con historial, staff y roles desde el panel, edición de productos y precio socio, recibos, reportes exportables, toasts/confirmaciones, paginación.

**Bloque 3 — Ingresos online** _(requiere tu autorización: credenciales MP por club)_
Checkout de cuotas + webhook, señas de turnos, reserva online autónoma.

**Bloque 4 — Módulos de plan Full**
Escuelitas/asistencia, colonia, CMS de disciplinas, portal del socio con login.

**Bloque 5 — Automatización e IA**
Jobs diarios, recordatorios, churn score, asistente de consultas (add-on).

**Transversal:** migraciones versionadas, CI con tests + lint + build, code-splitting del frontend, documentación operativa.

## 10. Visión del producto

> _"El sistema operativo del club de barrio argentino."_
Un socio paga la cuota desde el celular, recibe el carnet en el WhatsApp y entra con el QR; la secretaria ve en un tablero quién está por vencer y le llega el aviso automático; el tesorero cierra la caja de la cantina con la diferencia ya calculada; la comisión directiva recibe los lunes un resumen de recaudación, morosidad y ocupación de canchas; y el club tiene una web propia con su historia y sus colores. Todo por un abono mensual escalonado por plan (Base / Pro / Full) que se paga solo con la reducción de morosidad.

---

## Registro de decisiones pendientes (requieren tu OK)

1. **Identificación del socio en el portal público.** Hoy alcanza con un DNI para ver el carnet QR de cualquiera. Opciones: (a) DNI + número de socio no derivado del DNI; (b) magic link al email/WhatsApp registrado; (c) cuenta con contraseña. Mientras tanto, en este PR el endpoint queda con rate-limit.
2. **Mercado Pago:** cuenta de la plataforma (marketplace con comisión) vs. credenciales de cada club.
3. **Migraciones sobre producción:** este PR incluye scripts SQL **no ejecutados**; corrélos vos tras un backup.
4. **Limpieza de datos de prueba** en producción (FAQs, rol superadmin duplicado).

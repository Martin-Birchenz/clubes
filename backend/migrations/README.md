# Migraciones

Scripts SQL versionados. **Ninguno se ejecuta automáticamente**: corrélos a mano,
en orden, después de un backup (`mysqldump`), primero en una copia de la base.

| Archivo | Tipo | Qué hace |
|---|---|---|
| `001_indices_historial.sql` | No destructiva | Índice para listar pagos por socio |
| `002_header_pattern.sql` | No destructiva | Fondo deportivo del encabezado por club |
| `003_turnos.sql` | No destructiva | Horarios por cancha, seña, cupo y turnos fijos |
| `004_mercadopago.sql` | No destructiva | Cuentas de Mercado Pago por club, cobros online, reservas apartadas |
| `005_codigo_carnet.sql` | No destructiva | Código de 6 números para ver el carnet QR en la web |
| `006_escuelitas.sql` | No destructiva | Cupo y edades de grupos, asistencia y cuota de la actividad |
| `007_avisos.sql` | No destructiva | Registro de avisos de vencimiento enviados |

## Limpieza de datos de prueba (pendiente de tu autorización)

En el dump del 10/12/2026 hay datos que no deberían estar en producción:

- `roles` id 2: duplicado de `superadmin` (id 1). Verificá que ningún usuario lo use
  (`SELECT * FROM users WHERE role_id = 2`) antes de borrarlo.
- `tenant_faqs` ids 1–3 (club 5): FAQs de prueba duplicadas.
- `tenant_config.history_text` del club 5: texto "Lorem ipsum".

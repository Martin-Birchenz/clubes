-- 001 — Índice para el historial de pagos por socio (ficha del socio)
-- NO destructiva. Ejecutar manualmente tras un backup:
--   mysql -h $DB_HOST -P $DB_PORT -u $DB_USER -p $DB_NAME < migrations/001_indices_historial.sql
CREATE INDEX idx_mpay_tenant_member_date
  ON member_payments (tenant_id, member_id, created_at);

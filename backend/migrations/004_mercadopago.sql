-- 004 — Cobros online con Mercado Pago (cuotas y señas de turnos)
-- NO destructiva: amplía una columna, agrega columnas y una tabla, y suma un
-- valor nuevo al estado de las reservas. Ejecutar tras un backup.

-- Credenciales de la cuenta de Mercado Pago de cada club (cifradas por la API)
ALTER TABLE tenant_config
  MODIFY mp_access_token TEXT COLLATE utf8mb4_unicode_ci NULL,
  ADD COLUMN mp_refresh_token TEXT COLLATE utf8mb4_unicode_ci NULL,
  ADD COLUMN mp_user_id VARCHAR(40) COLLATE utf8mb4_unicode_ci NULL,
  ADD COLUMN mp_token_expires_at DATETIME NULL,
  ADD COLUMN mp_connected_at DATETIME NULL;

-- Cada intento de cobro online (cuota o seña)
CREATE TABLE online_payments (
  id INT NOT NULL AUTO_INCREMENT,
  tenant_id INT NOT NULL,
  kind ENUM('member_fee','reservation_deposit') COLLATE utf8mb4_unicode_ci NOT NULL,
  reference CHAR(36) COLLATE utf8mb4_unicode_ci NOT NULL COMMENT 'external_reference enviado a Mercado Pago',
  member_id INT DEFAULT NULL,
  reservation_id INT DEFAULT NULL,
  months SMALLINT DEFAULT NULL,
  amount DECIMAL(12,2) NOT NULL,
  description VARCHAR(200) COLLATE utf8mb4_unicode_ci NOT NULL,
  status ENUM('pending','approved','rejected','cancelled','expired') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'pending',
  mp_preference_id VARCHAR(80) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  mp_payment_id VARCHAR(40) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  init_point TEXT COLLATE utf8mb4_unicode_ci,
  notes VARCHAR(255) COLLATE utf8mb4_unicode_ci DEFAULT NULL,
  applied_at DATETIME DEFAULT NULL,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_op_reference (reference),
  KEY idx_op_tenant (tenant_id, status, created_at),
  CONSTRAINT fk_op_tenant FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Reserva online: el turno queda apartado unos minutos mientras se paga la seña
ALTER TABLE reservations
  MODIFY status ENUM('confirmed','cancelled','completed','pending_payment') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'confirmed',
  ADD COLUMN hold_expires_at DATETIME NULL COMMENT 'UTC; vencido = el turno se libera';

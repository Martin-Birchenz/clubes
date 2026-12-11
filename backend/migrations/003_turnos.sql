-- 003 — Turnos para todas las disciplinas
-- NO destructiva: agrega columnas con valores por defecto y tablas nuevas.
-- Ejecutar tras un backup. Hasta que se ejecute, el turnero sigue funcionando
-- como antes y la configuración de horarios queda deshabilitada.

ALTER TABLE facilities
  ADD COLUMN slot_minutes SMALLINT NOT NULL DEFAULT 60 COMMENT 'Duración estándar del turno',
  ADD COLUMN slot_step_minutes SMALLINT NOT NULL DEFAULT 60 COMMENT 'Cada cuántos minutos puede empezar un turno',
  ADD COLUMN deposit_amount DECIMAL(12,2) NOT NULL DEFAULT 0.00 COMMENT 'Seña para reservar',
  ADD COLUMN capacity SMALLINT NOT NULL DEFAULT 1 COMMENT '1 = uso exclusivo; >1 = cupo compartido (pileta, gimnasio)',
  ADD COLUMN is_public TINYINT(1) NOT NULL DEFAULT 1 COMMENT 'Se muestra en la web del club';

CREATE TABLE facility_hours (
  id INT NOT NULL AUTO_INCREMENT,
  tenant_id INT NOT NULL,
  facility_id INT NOT NULL,
  weekday TINYINT NOT NULL COMMENT '0 = domingo … 6 = sábado',
  open_time TIME NOT NULL,
  close_time TIME NOT NULL COMMENT 'Hasta 26:00 para turnos después de medianoche',
  PRIMARY KEY (id),
  KEY idx_fh_facility (tenant_id, facility_id, weekday),
  CONSTRAINT fk_fh_facility FOREIGN KEY (facility_id) REFERENCES facilities (id) ON DELETE CASCADE,
  CONSTRAINT fk_fh_tenant FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE reservation_series (
  id INT NOT NULL AUTO_INCREMENT,
  tenant_id INT NOT NULL,
  facility_id INT NOT NULL,
  member_id INT DEFAULT NULL,
  created_by_user_id INT DEFAULT NULL,
  client_name VARCHAR(120) COLLATE utf8mb4_unicode_ci NOT NULL,
  client_phone VARCHAR(40) COLLATE utf8mb4_unicode_ci NOT NULL,
  weekday TINYINT NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  price DECIMAL(12,2) NOT NULL DEFAULT 0.00,
  status ENUM('active','ended') COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_rs_tenant (tenant_id, status),
  CONSTRAINT fk_rs_facility FOREIGN KEY (facility_id) REFERENCES facilities (id) ON DELETE RESTRICT,
  CONSTRAINT fk_rs_tenant FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE reservations
  ADD COLUMN series_id INT DEFAULT NULL,
  ADD COLUMN party_size SMALLINT NOT NULL DEFAULT 1 COMMENT 'Lugares que ocupa en espacios con cupo',
  ADD KEY idx_res_series (series_id),
  ADD CONSTRAINT fk_res_series FOREIGN KEY (series_id) REFERENCES reservation_series (id) ON DELETE SET NULL;

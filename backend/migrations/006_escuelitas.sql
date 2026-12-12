-- 006 — Escuelitas y clases: cupo, asistencia y cuota de la actividad
-- NO destructiva. Ejecutar tras un backup. Sin ella, se pueden armar grupos y
-- cargar alumnos, pero no tomar asistencia ni cobrar la cuota de la actividad.
ALTER TABLE sport_groups
  ADD COLUMN capacity SMALLINT NULL COMMENT 'Cupo máximo de alumnos (NULL = sin límite)',
  ADD COLUMN age_range VARCHAR(60) COLLATE utf8mb4_unicode_ci NULL COMMENT 'Ej: Sub-12, 6 a 9 años',
  ADD COLUMN is_public TINYINT(1) NOT NULL DEFAULT 1 COMMENT 'Se muestra en la web del club';

ALTER TABLE sport_students
  ADD COLUMN birth_date DATE NULL,
  ADD COLUMN paid_until DATE NULL;

CREATE TABLE sport_attendance (
  id INT NOT NULL AUTO_INCREMENT,
  tenant_id INT NOT NULL,
  group_id INT NOT NULL,
  student_id INT NOT NULL,
  class_date DATE NOT NULL,
  present TINYINT(1) NOT NULL DEFAULT 1,
  recorded_by_user_id INT DEFAULT NULL,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_att_student_date (student_id, class_date),
  KEY idx_att_group_date (tenant_id, group_id, class_date),
  CONSTRAINT fk_att_student FOREIGN KEY (student_id) REFERENCES sport_students (id) ON DELETE CASCADE,
  CONSTRAINT fk_att_tenant FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE sport_student_payments (
  id INT NOT NULL AUTO_INCREMENT,
  tenant_id INT NOT NULL,
  student_id INT NOT NULL,
  recorded_by_user_id INT DEFAULT NULL,
  amount DECIMAL(12,2) NOT NULL,
  months_covered INT NOT NULL DEFAULT 1,
  new_paid_until DATE NOT NULL,
  payment_method ENUM('efectivo','transferencia','mercadopago','debito') COLLATE utf8mb4_unicode_ci NOT NULL,
  created_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_ssp_tenant (tenant_id, created_at),
  KEY idx_ssp_student (student_id),
  CONSTRAINT fk_ssp_student FOREIGN KEY (student_id) REFERENCES sport_students (id) ON DELETE CASCADE,
  CONSTRAINT fk_ssp_tenant FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

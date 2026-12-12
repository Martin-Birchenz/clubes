-- 007 — Registro de avisos de vencimiento enviados a socios
-- NO destructiva. Sin ella, la pantalla de avisos funciona pero no recuerda
-- a quién ya se le avisó.
CREATE TABLE member_notices (
  id INT NOT NULL AUTO_INCREMENT,
  tenant_id INT NOT NULL,
  member_id INT NOT NULL,
  kind ENUM('expiring','overdue') COLLATE utf8mb4_unicode_ci NOT NULL,
  due_date DATE NOT NULL COMMENT 'Vencimiento al que se refiere el aviso',
  channel VARCHAR(20) COLLATE utf8mb4_unicode_ci NOT NULL DEFAULT 'whatsapp',
  sent_by_user_id INT DEFAULT NULL,
  sent_at TIMESTAMP NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_notice (member_id, kind, due_date),
  KEY idx_notice_tenant (tenant_id, sent_at),
  CONSTRAINT fk_notice_member FOREIGN KEY (member_id) REFERENCES members (id) ON DELETE CASCADE,
  CONSTRAINT fk_notice_tenant FOREIGN KEY (tenant_id) REFERENCES tenants (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

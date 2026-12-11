-- 005 — Código de 6 números para ver el carnet QR en la web del club
-- NO destructiva. Ejecutar tras un backup.
-- Con esta migración aplicada, la web deja de mostrar el QR con sólo el DNI:
-- el socio necesita el código que le pasa secretaría (desde su ficha).
ALTER TABLE members
  ADD COLUMN card_code_hash CHAR(64) COLLATE utf8mb4_unicode_ci NULL COMMENT 'HMAC del código, nunca el código',
  ADD COLUMN card_code_version INT NOT NULL DEFAULT 0 COMMENT 'Sube al regenerar: invalida los celulares recordados',
  ADD COLUMN card_failed_attempts SMALLINT NOT NULL DEFAULT 0,
  ADD COLUMN card_locked_until DATETIME NULL COMMENT 'UTC';

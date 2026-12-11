-- 002 — Fondo deportivo del encabezado del panel y la web de cada club
-- NO destructiva (agrega una columna con valor por defecto). Ejecutar tras un backup.
-- Hasta que se ejecute, el sistema funciona igual y usa el fondo "liso".
ALTER TABLE tenant_config
  ADD COLUMN header_pattern ENUM('futbol','padel','basquet','pileta','liso')
  NOT NULL DEFAULT 'liso';

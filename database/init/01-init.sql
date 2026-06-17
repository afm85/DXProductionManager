-- DXClean Production Manager - Esquema PostgreSQL
-- BR-01: numeric(18,4) para pesos, porcentajes y costos

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

COMMENT ON DATABASE dxclean_production IS 'Sistema de Control de Formulación e Inventario - DXClean Production Manager v1.0';

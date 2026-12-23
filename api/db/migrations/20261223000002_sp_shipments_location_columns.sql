-- Persiste departamento, municipio y poblado en `shipments`.
--
-- La pantalla "Nuevo Envio" (web y expo) envia department, municipality y town
-- en POST /api/shipments, pero sp_CreateShipment solo guardaba
-- recipientName/address y sp_GetShipmentsByUser no los devolvia: el destino
-- se perdia al recargar el historial (y `CALL sp_CreateShipment(...)` con 9
-- parametros respondia 500 "Unknown column 'department' in 'field list'").
--
-- `town` puede existir ya en la BD (agregada por una migracion inline); por eso
-- cada columna se agrega solo si falta. MySQL 8 no soporta
-- `ADD COLUMN IF NOT EXISTS` (solo MariaDB), asi que se consulta
-- information_schema.COLUMNS dentro de un procedimiento temporal, que si
-- acepta IF de control de flujo. Es idempotente y reversible.
--
-- MySQL no soporta CREATE OR REPLACE PROCEDURE: se redefinen con
-- DROP PROCEDURE IF EXISTS + CREATE PROCEDURE.

DELIMITER //

DROP PROCEDURE IF EXISTS sp_AddShipmentLocationColumns//
CREATE PROCEDURE sp_AddShipmentLocationColumns()
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'shipments' AND COLUMN_NAME = 'department'
    ) THEN
        ALTER TABLE shipments ADD COLUMN department VARCHAR(100) NOT NULL DEFAULT '';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'shipments' AND COLUMN_NAME = 'municipality'
    ) THEN
        ALTER TABLE shipments ADD COLUMN municipality VARCHAR(100) NOT NULL DEFAULT '';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'shipments' AND COLUMN_NAME = 'town'
    ) THEN
        ALTER TABLE shipments ADD COLUMN town VARCHAR(100) NOT NULL DEFAULT '';
    END IF;
END//

DROP PROCEDURE IF EXISTS sp_CreateShipment//
CREATE PROCEDURE sp_CreateShipment(
    IN p_id VARCHAR(255),
    IN p_userId VARCHAR(255),
    IN p_recipientName VARCHAR(255),
    IN p_department VARCHAR(100),
    IN p_municipality VARCHAR(100),
    IN p_town VARCHAR(100),
    IN p_address VARCHAR(255),
    IN p_status VARCHAR(50),
    IN p_cost DOUBLE
)
BEGIN
    INSERT INTO shipments (id, userId, recipientName, department, municipality, town, address, status, cost, createdAt)
    VALUES (p_id, p_userId, p_recipientName, p_department, p_municipality, p_town, p_address, p_status, p_cost, NOW());
END//

DROP PROCEDURE IF EXISTS sp_GetShipmentsByUser//
CREATE PROCEDURE sp_GetShipmentsByUser(
    IN p_userId VARCHAR(255)
)
BEGIN
    SELECT id, userId, recipientName, department, municipality, town, address, status, cost, createdAt
    FROM shipments
    WHERE userId = p_userId
    ORDER BY createdAt DESC;
END//

CALL sp_AddShipmentLocationColumns()//

DROP PROCEDURE IF EXISTS sp_AddShipmentLocationColumns//
DELIMITER ;

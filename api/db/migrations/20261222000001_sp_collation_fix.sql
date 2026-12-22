-- Corrige el error ER_CANT_AGGREGATE_2COLLATIONS (Illegal mix of collations
-- utf8mb4_0900_ai_ci,IMPLICIT and utf8mb4_unicode_ci,IMPLICIT for operation '=')
-- que lanzaban los SP al comparar una columna VARCHAR con su parametro: la
-- columna usa la collation de la tabla (utf8mb4_0900_ai_ci en MySQL 8) y el
-- parametro VARCHAR hereda la collation de la conexion (utf8mb4_unicode_ci).
-- El lado del parametro se fuerza a la collation de la columna, que es la
-- misma para todas las tablas del esquema.
--
-- MySQL no soporta CREATE OR REPLACE PROCEDURE: se redefinen con
-- DROP PROCEDURE IF EXISTS + CREATE PROCEDURE (idempotente y reversible).
-- Se usa DELIMITER igual que el script inicial del esquema.

DELIMITER //

DROP PROCEDURE IF EXISTS sp_GetIntegrationSettings//
CREATE PROCEDURE sp_GetIntegrationSettings(
    IN p_courier VARCHAR(50)
)
BEGIN
    SELECT courier, isEnabled, config
    FROM integration_settings
    WHERE courier = p_courier COLLATE utf8mb4_0900_ai_ci;
END//

DROP PROCEDURE IF EXISTS sp_GetUserByEmail//
CREATE PROCEDURE sp_GetUserByEmail(
    IN p_email VARCHAR(255)
)
BEGIN
    SELECT id, email, password, name, balance
    FROM users
    WHERE email = p_email COLLATE utf8mb4_0900_ai_ci;
END//

DROP PROCEDURE IF EXISTS sp_GetUserById//
CREATE PROCEDURE sp_GetUserById(
    IN p_id VARCHAR(36)
)
BEGIN
    SELECT id, email, password, name, balance
    FROM users
    WHERE id = p_id COLLATE utf8mb4_0900_ai_ci;
END//

DROP PROCEDURE IF EXISTS sp_GetShipmentsByUser//
CREATE PROCEDURE sp_GetShipmentsByUser(
    IN p_userId VARCHAR(255)
)
BEGIN
    SELECT id, userId, recipientName, address, status, cost, createdAt
    FROM shipments
    WHERE userId = p_userId COLLATE utf8mb4_0900_ai_ci
    ORDER BY createdAt DESC;
END//

DROP PROCEDURE IF EXISTS sp_GetPackagesByUser//
CREATE PROCEDURE sp_GetPackagesByUser(
    IN p_userId VARCHAR(255)
)
BEGIN
    SELECT p.id, p.shipmentId, p.type, p.content, p.weight, p.quantity
    FROM packages p
    INNER JOIN shipments s ON p.shipmentId = s.id
    WHERE s.userId = p_userId COLLATE utf8mb4_0900_ai_ci;
END//

DROP PROCEDURE IF EXISTS sp_GetGuidesByUser//
CREATE PROCEDURE sp_GetGuidesByUser(
    IN p_userId VARCHAR(255)
)
BEGIN
    SELECT id, userId, trackingNumber, courier, courierId, recipient, parcel, status, cost, pdf, createdAt, isCancelled
    FROM guides
    WHERE userId = p_userId COLLATE utf8mb4_0900_ai_ci
    ORDER BY createdAt DESC;
END//

DROP PROCEDURE IF EXISTS sp_GetGuideById//
CREATE PROCEDURE sp_GetGuideById(
    IN p_id VARCHAR(255)
)
BEGIN
    SELECT id, userId, trackingNumber, courier, courierId, recipient, parcel,
           status, cost, pdf, createdAt, isCancelled
    FROM guides
    WHERE id = p_id COLLATE utf8mb4_0900_ai_ci;
END//

DROP PROCEDURE IF EXISTS sp_UpdateGuide//
CREATE PROCEDURE sp_UpdateGuide(
    IN p_id VARCHAR(255),
    IN p_trackingNumber VARCHAR(255),
    IN p_status VARCHAR(50),
    IN p_isCancelled TINYINT,
    IN p_pdf LONGBLOB
)
BEGIN
    UPDATE guides
    SET trackingNumber = p_trackingNumber,
        status = p_status,
        isCancelled = p_isCancelled,
        pdf = p_pdf
    WHERE id = p_id COLLATE utf8mb4_0900_ai_ci;
END//

DROP PROCEDURE IF EXISTS sp_DeleteGuide//
CREATE PROCEDURE sp_DeleteGuide(
    IN p_id VARCHAR(255),
    IN p_userId VARCHAR(255)
)
BEGIN
    DELETE FROM guides
    WHERE id = p_id COLLATE utf8mb4_0900_ai_ci
      AND userId = p_userId COLLATE utf8mb4_0900_ai_ci;
END//

DROP PROCEDURE IF EXISTS CT_Orders_AssignGuides//
CREATE PROCEDURE CT_Orders_AssignGuides(
  IN p_orderId       VARCHAR(36),
  IN p_guideNumber   VARCHAR(64),
  IN p_typeOfService INT
)
BEGIN
  IF p_typeOfService = 0 THEN
    UPDATE guides
       SET status = 'cancelled'
     WHERE id = p_orderId COLLATE utf8mb4_0900_ai_ci;
  ELSE
    UPDATE guides
       SET trackingNumber = COALESCE(NULLIF(p_guideNumber, ''), trackingNumber),
           status = 'created'
     WHERE id = p_orderId COLLATE utf8mb4_0900_ai_ci;
  END IF;
END//

DELIMITER ;

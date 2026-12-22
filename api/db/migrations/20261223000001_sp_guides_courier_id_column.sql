-- Corrige el error ER_BAD_FIELD_ERROR "Unknown column 'courierId' in 'field list'"
-- que lanzaba `CALL sp_CreateGuide(...)` al generar una guia con un courier
-- valido (el backend respondia 500 y la guia nunca se persistia).
--
-- La tabla `guides` define la columna como `courier_id`
-- (20250523000001_add_courier_id_to_guides.sql, 20250524000000_full_setup.sql),
-- pero sp_CreateGuide insertaba en `courierId` y sp_GetGuideById /
-- sp_GetGuidesByUser seleccionaban `courierId`, por lo que la relectura
-- devolvia `courierId: undefined`.
--
-- MySQL no soporta CREATE OR REPLACE PROCEDURE: se redefinen con
-- DROP PROCEDURE IF EXISTS + CREATE PROCEDURE (idempotente y reversible).
-- Se conserva el COLLATE de la correccion de collations (20261222000001).

DELIMITER //

DROP PROCEDURE IF EXISTS sp_CreateGuide//
CREATE PROCEDURE sp_CreateGuide(
    IN p_id VARCHAR(255),
    IN p_userId VARCHAR(255),
    IN p_trackingNumber VARCHAR(255),
    IN p_courier VARCHAR(50),
    IN p_courierId BIGINT,
    IN p_recipient JSON,
    IN p_parcel JSON,
    IN p_status VARCHAR(50),
    IN p_cost DOUBLE,
    IN p_pdf LONGBLOB
)
BEGIN
    INSERT INTO guides (id, userId, trackingNumber, courier, courier_id, recipient, parcel, status, cost, pdf, createdAt, isCancelled)
    VALUES (p_id, p_userId, p_trackingNumber, p_courier, p_courierId, p_recipient, p_parcel, p_status, p_cost, p_pdf, NOW(), 0);
END//

DROP PROCEDURE IF EXISTS sp_GetGuidesByUser//
CREATE PROCEDURE sp_GetGuidesByUser(
    IN p_userId VARCHAR(255)
)
BEGIN
    SELECT id, userId, trackingNumber, courier, courier_id, recipient, parcel, status, cost, pdf, createdAt, isCancelled
    FROM guides
    WHERE userId = p_userId COLLATE utf8mb4_0900_ai_ci
    ORDER BY createdAt DESC;
END//

DROP PROCEDURE IF EXISTS sp_GetGuideById//
CREATE PROCEDURE sp_GetGuideById(
    IN p_id VARCHAR(255)
)
BEGIN
    SELECT id, userId, trackingNumber, courier, courier_id, recipient, parcel,
           status, cost, pdf, createdAt, isCancelled
    FROM guides
    WHERE id = p_id COLLATE utf8mb4_0900_ai_ci;
END//

DELIMITER ;
